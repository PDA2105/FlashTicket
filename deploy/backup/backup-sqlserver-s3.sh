#!/usr/bin/env bash
# ==============================================================================
# FlashTicket Automated Off-site SQL Server Backup -> AWS S3 (RPO < 24h)
# Luồng thực thi:
#   1. Tạo bản FULL BACKUP (.bak) kèm CHECKSUM bên trong container flashticket-sqlserver
#   2. Kiểm định tính toàn vẹn file sao lưu bằng RESTORE VERIFYONLY
#   3. Rút file ra máy chủ, xóa ngay bản tạm trong container và nén chuẩn gzip -9 (.bak.gz)
#   4. Đẩy lên AWS S3 kèm mã hóa phía máy chủ (--sse AES256)
# ==============================================================================
set -euo pipefail
umask 077

APP_DIR="${APP_DIR:-/opt/flashticket}"
ENV_FILE="${ENV_FILE:-${APP_DIR}/.env}"
SQL_CONTAINER="${SQL_CONTAINER:-flashticket-sqlserver}"
WORK_DIR="${WORK_DIR:-/tmp/flashticket-backups}"

read_env_var() {
  local key="$1"
  if [ -f "$ENV_FILE" ]; then
    grep -E "^${key}=" "$ENV_FILE" | tail -n 1 | cut -d '=' -f2- | tr -d '\r' | sed -E "s/^['\"]|['\"]$//g" || true
  fi
}

DB_NAME="${DB_NAME:-$(read_env_var DB_NAME)}"
DB_NAME="${DB_NAME:-FlashTicketDb}"
DB_PASSWORD="${DB_PASSWORD:-$(read_env_var DB_PASSWORD)}"
S3_BACKUP_BUCKET="${S3_BACKUP_BUCKET:-$(read_env_var S3_BACKUP_BUCKET)}"
S3_BACKUP_PREFIX="${S3_BACKUP_PREFIX:-$(read_env_var S3_BACKUP_PREFIX)}"
S3_BACKUP_PREFIX="${S3_BACKUP_PREFIX:-database-backups}"
AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-$(read_env_var AWS_REGION)}"
AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-ap-southeast-1}"
export AWS_DEFAULT_REGION

if [ -z "$DB_PASSWORD" ]; then
  echo "[ERROR] Thiếu biến môi trường DB_PASSWORD." >&2
  exit 1
fi

if [ -z "$S3_BACKUP_BUCKET" ]; then
  echo "[ERROR] Thiếu biến môi trường S3_BACKUP_BUCKET (tên bucket AWS S3 lưu trữ sao lưu)." >&2
  exit 1
fi

TIMESTAMP_UTC="$(date -u +%Y%m%dT%H%M%SZ)"
DATE_PARTITION="$(date -u +%Y/%m)"
BASE_NAME="${DB_NAME}_${TIMESTAMP_UTC}"
CONTAINER_BACKUP_DIR="/var/opt/mssql/backup"
CONTAINER_BAK_PATH="${CONTAINER_BACKUP_DIR}/${BASE_NAME}.bak"
HOST_BAK_PATH="${WORK_DIR}/${BASE_NAME}.bak"
HOST_GZ_PATH="${WORK_DIR}/${BASE_NAME}.bak.gz"
S3_TARGET_URI="s3://${S3_BACKUP_BUCKET}/${S3_BACKUP_PREFIX}/${DATE_PARTITION}/${BASE_NAME}.bak.gz"

mkdir -p "$WORK_DIR"

cleanup() {
  rm -f "$HOST_BAK_PATH" "$HOST_GZ_PATH"
  docker exec "$SQL_CONTAINER" rm -f "$CONTAINER_BAK_PATH" >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "[$(date -u -Iseconds)] ==> [1/4] Chuẩn bị thư mục tạm trong container ${SQL_CONTAINER}..."
docker exec "$SQL_CONTAINER" mkdir -p "$CONTAINER_BACKUP_DIR"

echo "[$(date -u -Iseconds)] ==> [2/4] Xuất FULL BACKUP + RESTORE VERIFYONLY cho DB '${DB_NAME}'..."
SQL_BACKUP_QUERY="BACKUP DATABASE [${DB_NAME}] TO DISK = N'${CONTAINER_BAK_PATH}' WITH NOFORMAT, INIT, NAME = N'${BASE_NAME}', SKIP, NOREWIND, NOUNLOAD, CHECKSUM, STATS = 25;"
SQL_VERIFY_QUERY="RESTORE VERIFYONLY FROM DISK = N'${CONTAINER_BAK_PATH}' WITH CHECKSUM;"

docker exec \
  -e SQLCMDPASSWORD="$DB_PASSWORD" \
  -e SQL_BACKUP_QUERY="$SQL_BACKUP_QUERY" \
  -e SQL_VERIFY_QUERY="$SQL_VERIFY_QUERY" \
  "$SQL_CONTAINER" bash -c '
  set -euo pipefail
  if [ -x /opt/mssql-tools18/bin/sqlcmd ]; then
    SQLCMD=("/opt/mssql-tools18/bin/sqlcmd" "-C")
  elif [ -x /opt/mssql-tools/bin/sqlcmd ]; then
    SQLCMD=("/opt/mssql-tools/bin/sqlcmd")
  else
    echo "Không tìm thấy công cụ sqlcmd trong container." >&2
    exit 1
  fi

  "${SQLCMD[@]}" -S localhost -U sa -b -Q "$SQL_BACKUP_QUERY"
  "${SQLCMD[@]}" -S localhost -U sa -b -Q "$SQL_VERIFY_QUERY"
'

echo "[$(date -u -Iseconds)] ==> [3/4] Sao chép ra máy chủ và nén chuẩn gzip..."
docker cp "${SQL_CONTAINER}:${CONTAINER_BAK_PATH}" "$HOST_BAK_PATH"
docker exec "$SQL_CONTAINER" rm -f "$CONTAINER_BAK_PATH"
gzip -9 -f "$HOST_BAK_PATH"

SHA256_SUM="$(sha256sum "$HOST_GZ_PATH" | awk '{print $1}')"
FILE_SIZE_HUMAN="$(du -h "$HOST_GZ_PATH" | awk '{print $1}')"

echo "[$(date -u -Iseconds)] ==> [4/4] Đẩy bản sao lưu (${FILE_SIZE_HUMAN}, sha256=${SHA256_SUM}) lên ${S3_TARGET_URI}..."
aws s3 cp "$HOST_GZ_PATH" "$S3_TARGET_URI" \
  --sse AES256 \
  --metadata "db-name=${DB_NAME},created-utc=${TIMESTAMP_UTC},sha256=${SHA256_SUM}" \
  --only-show-errors

echo "[$(date -u -Iseconds)] [SUCCESS] Hoàn tất sao lưu cơ sở dữ liệu lên AWS S3: ${S3_TARGET_URI}"
