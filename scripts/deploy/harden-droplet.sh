#!/usr/bin/env bash
# Run ON the production droplet (as superuser) once — firewall, ssh hardening, auto updates.
set -euo pipefail

if [[ "${EUID:-}" -ne 0 ]]; then
  echo "Run as superuser: sudo bash harden-droplet.sh" >&2
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq ufw fail2ban unattended-upgrades apt-listchanges

# SSH: key auth only.
if [[ -f /etc/ssh/sshd_config ]]; then
  sed -i 's/^#\?PasswordAuthentication .*/PasswordAuthentication no/' /etc/ssh/sshd_config || true
  sed -i 's/^#\?PermitRootLogin .*/PermitRootLogin prohibit-password/' /etc/ssh/sshd_config || true # pragma: allowlist secret
  systemctl reload sshd 2>/dev/null || systemctl reload ssh 2>/dev/null || true
fi

# UFW: public HTTP(S); deny everything else by default.
ufw --force reset
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

# Fail2ban: ssh brute force
install -d -m 0755 /etc/fail2ban/jail.d
cat >/etc/fail2ban/jail.d/witch-hunt.local <<'EOF'
[sshd]
enabled = true
maxretry = 5
findtime = 10m
bantime = 1h
EOF
systemctl enable --now fail2ban

# Unattended security upgrades
cat >/etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
EOF

echo "Droplet hardening applied (ufw, fail2ban, unattended-upgrades, ssh passwords off)."