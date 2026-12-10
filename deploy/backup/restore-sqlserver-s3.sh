#!/usr/bin/env bash
# ==============================================================================
# Kịch bản Khôi phục Thảm họa (Disaster Recovery) từ bản sao lưu AWS S3 (.bak.gz)
# Cách chạy:
#   bash deploy/backup/restore-sqlserver-s3.sh s3://<bucket>/database-backups/2026/12/FlashTicketDb_....bak.gz
# ==============================================================================
set -euo pipefail
umask 077

if [ $# -lt 1 ]; then
  echo "Cách dùng: $0 <s3://bucket/path/to/backup.bak.gz>" >&2
  exit 1
fi

S3_SOURCE_URI="$1"
APP_DIR="${APP_DIR:-/opt/flashticket}"
ENV_FILE="${ENV_FILE:-${APP_DIR}/.env}"
SQL_CONTAINER="${SQL_CONTAINER:-flashticket-sqlserver}"
WORK_DIR="${WORK_DIR:-/tmp/flashticket-restore}"

read_env_var() {
  local key="$1"
  if [ -f "$ENV_FILE" ]; then
    grep -E "^${key}=" "$ENV_FILE" | tail -n 1 | cut -d '=' -f2- | tr -d '\r' | sed -E "s/^['\"]|['\"]$//g" || true
  fi
}

DB_NAME="${DB_NAME:-$(read_env_var DB_NAME)}"
DB_NAME="${DB_NAME:-FlashTicketDb}"
DB_PASSWORD="${DB_PASSWORD:-$(read_env_var DB_PASSWORD)}"

if [ -z "$DB_PASSWORD" ]; then
  echo "[ERROR] Thiếu biến môi trường DB_PASSWORD." >&2
  exit 1
fi

mkdir -p "$WORK_DIR"
HOST_GZ_PATH="${WORK_DIR}/restore_payload.bak.gz"
HOST_BAK_PATH="${WORK_DIR}/restore_payload.bak"
CONTAINER_BAK_PATH="/var/opt/mssql/backup/restore_payload.bak"

cleanup() {
  rm -f "$HOST_GZ_PATH" "$HOST_BAK_PATH"
  docker exec "$SQL_CONTAINER" rm -f "$CONTAINER_BAK_PATH" >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "==> [1/3] Tải bản sao lưu từ ${S3_SOURCE_URI} và giải nén..."
aws s3 cp "$S3_SOURCE_URI" "$HOST_GZ_PATH" --only-show-errors
gunzip -f "$HOST_GZ_PATH"

echo "==> [2/3] Đưa file .bak vào container ${SQL_CONTAINER}..."
docker exec "$SQL_CONTAINER" mkdir -p /var/opt/mssql/backup
docker cp "$HOST_BAK_PATH" "${SQL_CONTAINER}:${CONTAINER_BAK_PATH}"

echo "==> [3/3] Thực thi RESTORE DATABASE '${DB_NAME}'..."
SQL_RESTORE_QUERY="IF DB_ID(N'${DB_NAME}') IS NOT NULL ALTER DATABASE [${DB_NAME}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; RESTORE DATABASE [${DB_NAME}] FROM DISK = N'${CONTAINER_BAK_PATH}' WITH REPLACE, CHECKSUM, STATS = 25; ALTER DATABASE [${DB_NAME}] SET MULTI_USER;"

docker exec \
  -e SQLCMDPASSWORD="$DB_PASSWORD" \
  -e SQL_RESTORE_QUERY="$SQL_RESTORE_QUERY" \
  "$SQL_CONTAINER" bash -c '
  set -euo pipefail
  if [ -x /opt/mssql-tools18/bin/sqlcmd ]; then
    SQLCMD=("/opt/mssql-tools18/bin/sqlcmd" "-C")
  else
    SQLCMD=("/opt/mssql-tools/bin/sqlcmd")
  fi

  "${SQLCMD[@]}" -S localhost -U sa -b -Q "$SQL_RESTORE_QUERY"
'

echo "[SUCCESS] Khôi phục cơ sở dữ liệu '${DB_NAME}' thành công từ ${S3_SOURCE_URI}!"
