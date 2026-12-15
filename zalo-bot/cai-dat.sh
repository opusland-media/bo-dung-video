#!/usr/bin/env bash
# Cài bot Zalo lên VPS Ubuntu 22.04/24.04. Chạy bằng root, trong thư mục zalo-bot đã chép lên máy:
#   bash cai-dat.sh
set -euo pipefail
cd "$(dirname "$0")"
DIR="$(pwd)"

if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  apt-get update -y && apt-get install -y ca-certificates curl gnupg
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
timedatectl set-timezone Asia/Ho_Chi_Minh || true

npm ci --omit=dev
[ -f .env ] || { cp .env.example .env; sed -i "s/^NOTIFY_TOKEN=.*/NOTIFY_TOKEN=$(openssl rand -hex 24)/" .env; }
chmod 600 .env

cat > /etc/systemd/system/zalo-bot.service <<UNIT
[Unit]
Description=Bot Zalo Chuyen BDS
After=network-online.target
Wants=network-online.target

[Service]
WorkingDirectory=$DIR
ExecStart=$(command -v node) --env-file=$DIR/.env $DIR/bot.mjs
Restart=always
RestartSec=30
User=root

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable zalo-bot >/dev/null

if command -v ufw >/dev/null && ufw status | grep -q active; then
  ufw allow 22/tcp >/dev/null; ufw allow "$(grep ^PORT= .env | cut -d= -f2)"/tcp >/dev/null
fi
echo "Đã cài xong. Bước tiếp: npm run dang-nhap (quét QR), rồi: systemctl start zalo-bot"
