#!/usr/bin/env bash
# Sync workspace → /opt/witch-hunt on the production droplet (tar over SSH).
# Requires deploy SSH env vars on the Cloud Agent (host, login name, private key).

set -euo pipefail

WORKSPACE_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$WORKSPACE_DIR"

# pragma: allowlist secret
for v in WITCH_HUNT_DEPLOY_HOST WITCH_HUNT_DEPLOY_USER WITCH_HUNT_DEPLOY_SSH_PRIVATE_KEY; do
  if [[ -z "${!v:-}" ]]; then
    echo "Missing env: $v" >&2
    exit 1
  fi
done

KEYFILE="$(mktemp)"
chmod 600 "$KEYFILE"
BODY="${WITCH_HUNT_DEPLOY_SSH_PRIVATE_KEY}" # pragma: allowlist secret
if printf '%s' "$BODY" | head -1 | grep -q 'BEGIN OPENSSH'; then
  printf '%s\n' "$BODY" >"$KEYFILE"
else
  {
    echo '-----BEGIN OPENSSH PRIVATE KEY-----'
    printf '%s\n' "$BODY"
    echo '-----END OPENSSH PRIVATE KEY-----'
  } >"$KEYFILE"
fi

HOST="${WITCH_HUNT_DEPLOY_HOST}" # pragma: allowlist secret
SSH_LOGIN="${WITCH_HUNT_DEPLOY_USER}" # pragma: allowlist secret
SSH_OPTS=(-i "$KEYFILE" -o BatchMode=yes -o ConnectTimeout=20 -o StrictHostKeyChecking=accept-new)

echo "Syncing to ${SSH_LOGIN}@${HOST}:/opt/witch-hunt …"
tar czf - \
  --exclude=node_modules \
  --exclude=.git \
  --exclude=packages/client/dist \
  --exclude=packages/server/dist \
  --exclude=packages/shared/dist \
  . | ssh "${SSH_OPTS[@]}" "${SSH_LOGIN}@${HOST}" 'tar xzf - -C /opt/witch-hunt'

echo "Building and restarting witch-hunt …"
ssh "${SSH_OPTS[@]}" "${SSH_LOGIN}@${HOST}" bash -s <<'REMOTE'
set -euo pipefail
cd /opt/witch-hunt
if ! id witch-hunt &>/dev/null; then
  useradd --system --home /opt/witch-hunt --shell /usr/sbin/nologin witch-hunt
fi
chown -R witch-hunt:witch-hunt /opt/witch-hunt
npm run build
chown -R witch-hunt:witch-hunt /opt/witch-hunt
if [[ -f /opt/witch-hunt/scripts/deploy/witch-hunt.service ]] && [[ ! -f /etc/systemd/system/witch-hunt.service ]]; then
  cp /opt/witch-hunt/scripts/deploy/witch-hunt.service /etc/systemd/system/witch-hunt.service
  systemctl daemon-reload
  systemctl enable witch-hunt
fi
systemctl restart witch-hunt
sleep 2
curl -sf http://127.0.0.1:8787/health
REMOTE

echo "Ensuring Caddy proxies /health* to Node …"
ssh "${SSH_OPTS[@]}" "${SSH_LOGIN}@${HOST}" bash -s <<'REMOTE'
set -euo pipefail
CADDY_FILE=""
for f in /etc/caddy/Caddyfile /etc/Caddy/Caddyfile; do
  if [[ -f "$f" ]]; then CADDY_FILE="$f"; break; fi
done
if [[ -z "$CADDY_FILE" ]]; then
  echo "No Caddyfile found — skip (curl :8787/health/assets still works on app port)"
  exit 0
fi
if grep -q 'handle /health\*' "$CADDY_FILE" || grep -q 'handle_path /health' "$CADDY_FILE"; then
  echo "Caddy already routes /health*"
else
  if grep -q 'handle /health {' "$CADDY_FILE"; then
    sed -i 's|handle /health {|handle /health* {|' "$CADDY_FILE"
    echo "Patched $CADDY_FILE (/health → /health*)"
  else
    echo "WARN: could not find handle /health block in $CADDY_FILE — add handle /health* manually"
    exit 0
  fi
fi
if systemctl is-active --quiet caddy 2>/dev/null; then
  systemctl reload caddy
elif command -v caddy >/dev/null; then
  caddy reload --config "$CADDY_FILE"
fi
REMOTE

echo "Public checks …"
curl -sf "http://${HOST}/health/assets" | head -c 120 || echo "WARN: /health/assets via :80 failed"
curl -sf "http://${HOST}/health" | head -c 80

rm -f "$KEYFILE"
echo "Deploy OK."