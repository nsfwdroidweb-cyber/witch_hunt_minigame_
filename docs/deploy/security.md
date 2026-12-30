# Production security

Witch Hunt’s match server is **Node + in-memory state**, with optional **Redis** for multi-instance room routing. There is **no SQL database** in this stack — “SQL injection” risk is addressed by **not exposing a query interface**, and by **strict ID validation** on every path that touches Redis keys or game state.

## Application layer

| Control | Implementation |
|--------|----------------|
| Request body size | 64 KiB max JSON (`readBoundedJsonBody`) |
| Rate limiting | Per-IP sliding window on `/api/*` (read + write buckets) |
| Lobby / player / ticket IDs | UUID (+ fixed dev lobby id); rejects injection-shaped strings |
| Redis keys | `room:{lobbyId}` only after `isValidLobbyId` |
| Production secrets | Process exits if default `JOIN_TOKEN_SECRET` / `SESSION_TOKEN_SECRET` |
| Dev auth / lobby create | Disabled in `NODE_ENV=production` unless `ALLOW_DEV_*=1` |
| HTTP headers | `nosniff`, `DENY` frame, referrer policy, CORP |
| WebSocket join | HMAC `playerToken` required (except legacy `MATCH_ID` dev) |

## Droplet / edge

- **`scripts/deploy/harden-droplet.sh`** — UFW (22/80/443), Fail2ban (sshd), unattended upgrades, SSH password auth off. Run once on the VPS with sudo.
- **`scripts/deploy/Caddyfile.example`** — TLS termination, strips `X-Powered-By`, forwards `X-Forwarded-For` for rate limits.
- **`scripts/deploy/witch-hunt.service`** — runs as the `witch-hunt` service account, systemd sandbox (`ProtectSystem`, `NoNewPrivileges`, …).

## Secrets

Keep `/etc/witch-hunt.env` mode `600`. Generate tokens with:

```bash
openssl rand -hex 32
```

Set `JOIN_TOKEN_SECRET` and `SESSION_TOKEN_SECRET` to distinct values.

## Deploy

From a Cloud Agent with deploy credentials:

```bash
bash scripts/deploy/push-production.sh
```

First-time on the droplet: copy `witch-hunt.env.example` → `/etc/witch-hunt.env`, install Caddy from the example, run `harden-droplet.sh`, enable `witch-hunt.service`.

**Hostname without buying a domain:** see [duckdns-setup.md](./duckdns-setup.md).

**Debug scan / test checklist:** [security-audit.md](./security-audit.md)