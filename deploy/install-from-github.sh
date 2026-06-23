#!/bin/bash
# Run on VPS as root — deploy / update from GitHub
# Usage: sudo bash install-from-github.sh https://github.com/YOUR_USER/choco-shootout.git

set -e

REPO_URL="${1:-}"
INSTALL_DIR="/var/www/choco-shootout"
SERVICE="choco-shootout"

if [ -z "$REPO_URL" ]; then
  echo "Usage: sudo bash install-from-github.sh <github-repo-url>"
  exit 1
fi

apt-get update -qq
apt-get install -y -qq git python3 nginx

if [ -d "$INSTALL_DIR/.git" ]; then
  echo "Updating existing install..."
  cd "$INSTALL_DIR"
  git pull
else
  echo "Cloning repository..."
  rm -rf "$INSTALL_DIR"
  git clone "$REPO_URL" "$INSTALL_DIR"
  cd "$INSTALL_DIR"
fi

mkdir -p data config
chown -R www-data:www-data "$INSTALL_DIR"

if [ ! -f config/email.json ]; then
  cp config/email.example.json config/email.json
  echo "Created config/email.json — edit SMTP password on the server."
fi

cp deploy/choco-shootout.service /etc/systemd/system/choco-shootout.service
systemctl daemon-reload
systemctl enable "$SERVICE"
systemctl restart "$SERVICE"

echo ""
echo "Game running on http://127.0.0.1:8765"
echo "Next: configure Nginx (see deploy/nginx-choco-shootout.conf) and SSL with certbot."
