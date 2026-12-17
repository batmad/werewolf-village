#!/usr/bin/env bash
set -Eeuo pipefail

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run with sudo: sudo bash bootstrap-ubuntu.sh <name.duckdns.org>" >&2
  exit 2
fi
DOMAIN="${1:-}"
if [[ ! "$DOMAIN" =~ ^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.duckdns\.org$ ]]; then
  echo "Usage: sudo bash bootstrap-ubuntu.sh <your-subdomain.duckdns.org>" >&2
  exit 2
fi
if [[ ! -r /etc/os-release ]] || ! grep -q '^ID=ubuntu$' /etc/os-release; then
  echo "This bootstrap supports Ubuntu Server only (recommended: Ubuntu 24.04 LTS ARM64)." >&2
  exit 2
fi

DEPLOY_USER="${SUDO_USER:-ubuntu}"
if ! id "$DEPLOY_USER" >/dev/null 2>&1; then
  echo "Deployment user does not exist: $DEPLOY_USER" >&2
  exit 2
fi
read -r -s -p "DuckDNS token (input hidden): " DUCKDNS_TOKEN
printf '\n'
if [[ ! "$DUCKDNS_TOKEN" =~ ^[A-Za-z0-9-]{20,100}$ ]]; then
  echo "DuckDNS token format is invalid" >&2
  exit 2
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl gnupg python3 ufw

# Docker's official Ubuntu repository supports both amd64 and arm64.
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor --yes -o /etc/apt/keyrings/docker.gpg
chmod a+r /etc/apt/keyrings/docker.gpg
. /etc/os-release
ARCH="$(dpkg --print-architecture)"
printf 'deb [arch=%s signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu %s stable\n' "$ARCH" "$VERSION_CODENAME" > /etc/apt/sources.list.d/docker.list

# Official Caddy repository for automatic HTTPS.
apt-get install -y debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
chmod a+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt -o /etc/apt/sources.list.d/caddy-stable.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin caddy sqlite3
systemctl enable --now docker
systemctl enable --now caddy

install -d -m 0750 /etc/werewolf-staging
cat > /etc/werewolf-staging/duckdns.env <<EOF_ENV
DUCKDNS_DOMAIN=$DOMAIN
DUCKDNS_TOKEN=$DUCKDNS_TOKEN
EOF_ENV
chmod 0600 /etc/werewolf-staging/duckdns.env
unset DUCKDNS_TOKEN
cat > /etc/werewolf-staging/app.env <<'EOF_ENV'
TRUSTED_PROXY_IPS=127.0.0.1
EOF_ENV
chmod 0600 /etc/werewolf-staging/app.env

install -d -m 0755 /usr/local/lib/werewolf-staging
install -m 0755 "$(dirname "$0")/duckdns-update.py" /usr/local/lib/werewolf-staging/duckdns-update.py
install -m 0644 "$(dirname "$0")/duckdns-update.service" /etc/systemd/system/duckdns-update.service
install -m 0644 "$(dirname "$0")/duckdns-update.timer" /etc/systemd/system/duckdns-update.timer
install -m 0755 "$(dirname "$0")/deploy-remote.sh" /usr/local/sbin/werewolf-staging-deploy
install -m 0755 "$(dirname "$0")/backup-volume.sh" /usr/local/sbin/werewolf-staging-backup
install -m 0644 "$(dirname "$0")/backup-volume.service" /etc/systemd/system/werewolf-staging-backup.service
install -m 0644 "$(dirname "$0")/backup-volume.timer" /etc/systemd/system/werewolf-staging-backup.timer

install -d -o "$DEPLOY_USER" -g "$DEPLOY_USER" -m 0750 /opt/werewolf-staging/incoming
install -d -o root -g root -m 0755 /opt/werewolf-staging/releases
install -d -m 0755 /var/lib/werewolf-staging
printf '%s ALL=(root) NOPASSWD: /usr/local/sbin/werewolf-staging-deploy\n' "$DEPLOY_USER" > /etc/sudoers.d/werewolf-staging-deploy
chmod 0440 /etc/sudoers.d/werewolf-staging-deploy
visudo -cf /etc/sudoers.d/werewolf-staging-deploy >/dev/null

cat > /etc/caddy/Caddyfile <<EOF_CADDY
$DOMAIN {
    encode zstd gzip
    reverse_proxy 127.0.0.1:3000 {
        # The app trusts only this host-local Caddy peer; preserve per-client rate limiting.
        header_up X-Real-IP {remote_host}
    }
}
EOF_CADDY
caddy validate --config /etc/caddy/Caddyfile

systemctl daemon-reload
systemctl enable --now duckdns-update.timer
systemctl start duckdns-update.service
systemctl enable --now werewolf-staging-backup.timer
systemctl reload caddy

# Keep SSH available and expose only HTTP/HTTPS. Port 3000 stays loopback-only.
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

cat <<EOF_DONE

Bootstrap complete.
Domain: https://$DOMAIN
Deploy user: $DEPLOY_USER
The deploy user has narrowly scoped passwordless sudo for the root-owned deployment command only; Docker group membership is not granted.
App configuration: /etc/werewolf-staging/app.env
DuckDNS credentials: /etc/werewolf-staging/duckdns.env (root-only)
Deploy command: sudo /usr/local/sbin/werewolf-staging-deploy <40-char-commit-sha>

IMPORTANT: In the Oracle VCN Security List or Network Security Group, allow inbound TCP 80 and 443 from 0.0.0.0/0.
Keep TCP 3000 closed publicly. Keep TCP 22 restricted to your own IP.
EOF_DONE
