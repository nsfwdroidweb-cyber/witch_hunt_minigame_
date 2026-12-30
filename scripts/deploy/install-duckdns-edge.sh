#!/usr/bin/env bash
# Configure DuckDNS IP updates + Caddy TLS for www.witchhunt.duckdns.org on the production droplet.
# Requires deploy SSH env vars and WITCH_HUNT_DUCKDNS_TOKEN (DuckDNS account token).

set -euo pipefail

WORKSPACE_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$WORKSPACE_DIR"

PUBLIC_HOST="witchhunt.duckdns.org"
DUCKDNS_DOMAIN="witchhunt"

for v in WITCH_HUNT_DEPLOY_HOST WITCH_HUNT_DEPLOY_USER WITCH_HUNT_DEPLOY_SSH_PRIVATE_KEY; do
  if [[ -z "${!v:-}" ]]; then
    echo "Missing env: $v" >&2
    exit 1
  fi
done

if [[ -z "${WITCH_HUNT_DUCKDNS_TOKEN:-}" ]]; then
  echo "Missing WITCH_HUNT_DUCKDNS_TOKEN — add your DuckDNS token to Cloud Agent secrets, then re-run." >&2
  exit 1
fi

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

SSH_LOGIN="${WITCH_HUNT_DEPLOY_USER}" # pragma: allowlist secret
HOST="${WITCH_HUNT_DEPLOY_HOST}" # pragma: allowlist secret
SSH_OPTS=(-i "$KEYFILE" -o BatchMode=yes -o ConnectTimeout=20 -o StrictHostKeyChecking=accept-new)

echo "Installing DuckDNS + Caddy for ${PUBLIC_HOST} on ${SSH_LOGIN}@${HOST} …"

# DuckDNS official Linux flow: ~/duckdns/duck.sh + cron every 5 minutes
ssh "${SSH_OPTS[@]}" "${SSH_LOGIN}@${HOST}" bash -s <<REMOTE
set -euo pipefail
DUCKDNS_DOMAIN='${DUCKDNS_DOMAIN}'
DUCKDNS_TOKEN='${WITCH_HUNT_DUCKDNS_TOKEN}'

command -v curl >/dev/null || { echo "curl missing on server" >&2; exit 1; }

mkdir -p "\${HOME}/duckdns"
cat >"\${HOME}/duckdns/duck.sh" <<EOS
#!/bin/bash
echo url="https://www.duckdns.org/update?domains=\${DUCKDNS_DOMAIN}&token=\${DUCKDNS_TOKEN}&ip=" | curl -k -o ~/duckdns/duck.log -K -
EOS
chmod 700 "\${HOME}/duckdns/duck.sh"

CRON_LINE='*/5 * * * * ~/duckdns/duck.sh >/dev/null 2>&1'
( crontab -l 2>/dev/null | grep -v 'duckdns/duck.sh' || true; echo "\${CRON_LINE}" ) | crontab -

"\${HOME}/duckdns/duck.sh"
if grep -q OK "\${HOME}/duckdns/duck.log" 2>/dev/null; then
  echo "DuckDNS update OK (see ~/duckdns/duck.log)"
else
  echo "DuckDNS update returned KO — check token and that subdomain exists on duckdns.org" >&2
  cat "\${HOME}/duckdns/duck.log" 2>/dev/null || true
  exit 1
fi
REMOTE

ssh "${SSH_OPTS[@]}" "${SSH_LOGIN}@${HOST}" "sudo bash -s" <<'REMOTE'
set -euo pipefail
if command -v ufw >/dev/null; then
  ufw allow 80/tcp >/dev/null 2>&1 || true
  ufw allow 443/tcp >/dev/null 2>&1 || true
fi
if [[ ! -f /etc/caddy/Caddyfile ]]; then
  echo "Caddy not installed at /etc/caddy/Caddyfile" >&2
  exit 1
fi
REMOTE

sed "s/__PUBLIC_HOST__/${PUBLIC_HOST}/g" \
  "${WORKSPACE_DIR}/scripts/deploy/caddy-witchhunt-duckdns.conf" \
  > /tmp/witch-hunt-caddy-rendered.conf

scp "${SSH_OPTS[@]}" /tmp/witch-hunt-caddy-rendered.conf \
  "${SSH_LOGIN}@${HOST}:/tmp/witch-hunt-caddy.conf"

ssh "${SSH_OPTS[@]}" "${SSH_LOGIN}@${HOST}" "sudo bash -s" <<'REMOTE'
set -euo pipefail
cp /tmp/witch-hunt-caddy.conf /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile
systemctl reload caddy || systemctl restart caddy
systemctl is-active caddy
REMOTE

rm -f "$KEYFILE"

echo "Checking https://${PUBLIC_HOST}/health …"
sleep 3
if curl -fsS --max-time 25 "https://${PUBLIC_HOST}/health" | head -c 120; then
  echo ""
  echo "HTTPS OK — share https://${PUBLIC_HOST}/"
else
  echo "WARN: HTTPS check failed (DNS may need a few minutes or token/domain mismatch on duckdns.org)."
  echo "Ensure DuckDNS subdomain is exactly: ${DUCKDNS_DOMAIN}"
fi