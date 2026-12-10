#!/usr/bin/env bash
# ==============================================================================
# Cài đặt Cron Job sao lưu SQL Server hằng đêm & Áp dụng S3 Lifecycle Policy (14-30 ngày)
# Cách chạy trên EC2:
#   sudo bash /opt/flashticket/deploy/backup/setup-backup-cron.sh
# ==============================================================================
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/flashticket}"
ENV_FILE="${ENV_FILE:-${APP_DIR}/.env}"
BACKUP_SCRIPT="${APP_DIR}/deploy/backup/backup-sqlserver-s3.sh"
CRON_FILE="/etc/cron.d/flashticket-db-backup"
LOG_FILE="/var/log/flashticket-backup.log"

read_env_var() {
  local key="$1"
  if [ -f "$ENV_FILE" ]; then
    grep -E "^${key}=" "$ENV_FILE" | tail -n 1 | cut -d '=' -f2- | tr -d '\r' | sed -E "s/^['\"]|['\"]$//g" || true
  fi
}

S3_BACKUP_BUCKET="${S3_BACKUP_BUCKET:-$(read_env_var S3_BACKUP_BUCKET)}"
S3_BACKUP_PREFIX="${S3_BACKUP_PREFIX:-$(read_env_var S3_BACKUP_PREFIX)}"
S3_BACKUP_PREFIX="${S3_BACKUP_PREFIX:-database-backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-$(read_env_var BACKUP_RETENTION_DAYS)}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
# Mặc định chạy lúc 19:00 UTC (tức 02:00 sáng giờ Việt Nam GMT+7 - khung giờ thấp điểm nhất)
CRON_SCHEDULE="${BACKUP_CRON_UTC:-0 19 * * *}"

chmod +x "$BACKUP_SCRIPT"

if [ -n "$S3_BACKUP_BUCKET" ] && command -v aws >/dev/null 2>&1; then
  echo "==> Cấu hình AWS S3 Lifecycle tự động xóa bản sao lưu cũ quá ${RETENTION_DAYS} ngày trên s3://${S3_BACKUP_BUCKET}/${S3_BACKUP_PREFIX}/..."
  LIFECYCLE_JSON="$(mktemp)"
  cat > "$LIFECYCLE_JSON" <<EOF
{
  "Rules": [
    {
      "ID": "FlashTicketSqlBackupRetention",
      "Filter": {
        "Prefix": "${S3_BACKUP_PREFIX}/"
      },
      "Status": "Enabled",
      "Expiration": {
        "Days": ${RETENTION_DAYS}
      },
      "AbortIncompleteMultipartUpload": {
        "DaysAfterInitiation": 1
      }
    }
  ]
}
EOF
  aws s3api put-bucket-lifecycle-configuration \
    --bucket "$S3_BACKUP_BUCKET" \
    --lifecycle-configuration "file://${LIFECYCLE_JSON}"
  rm -f "$LIFECYCLE_JSON"
fi

echo "==> Đăng ký lịch Cron định kỳ tại ${CRON_FILE} (${CRON_SCHEDULE} UTC)..."
touch "$LOG_FILE"
chmod 600 "$LOG_FILE"

cat > "$CRON_FILE" <<EOF
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
${CRON_SCHEDULE} root APP_DIR=${APP_DIR} ${BACKUP_SCRIPT} >> ${LOG_FILE} 2>&1
EOF

chmod 644 "$CRON_FILE"
echo "[SUCCESS] Đã kích hoạt Cron sao lưu tự động hằng đêm và chính sách lưu trữ ${RETENTION_DAYS} ngày!"
