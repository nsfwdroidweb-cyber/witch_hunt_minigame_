# Security implementation audit (debug scan)

Internal checklist after the HTTP hardening pass. Use this when manually testing.

## What was scanned

| Area | Files | Verdict |
|------|--------|---------|
| REST body size | `readBoundedJsonBody` | OK — 64 KiB cap; oversized bodies drained |
| REST rate limit | `api.ts` + `clientIp` | OK behind Caddy — per real client IP via `X-Forwarded-For` / `X-Real-IP` from loopback |
| ID validation | `security/ids.ts`, `api.ts`, WS connect | OK — lobby/player/ticket UUIDs; dev lobby id exception |
| Production boot | `assertProductionSecrets` | OK — weak secrets, dev FB/Reddit, **`MATCH_ID` blocked** |
| Dev surfaces | `devLobbyCreate` | OK — `POST /api/lobbies` 403 in prod without `ALLOW_DEV_LOBBY_CREATE` |
| Join tokens | HMAC + `timingSafeEqual` | OK — claims lobby/player validated on WS connect |
| Redis | `redis-room-registry` | OK — `room:{uuid}` only after `isValidLobbyId` |
| Security headers | `index.ts` | OK on HTTP — not on static (Caddy serves client) |

## Gaps (known — not all fixed)

| Severity | Issue | Notes |
|----------|--------|-------|
| Medium | **Per-process rate limits** | Multiple Node workers do not share counters (needs Redis for that) |
| ~~Medium~~ | ~~**Universal chat identity**~~ | **Fixed** — `sessionToken` required; `playerId` from signed session claims |
| ~~Medium~~ | ~~**No WebSocket rate limit**~~ | **Fixed** — per-connection limit (~35/10s match, ~25/10s universal) |
| Low | **Rate limiter map growth** | One bucket per IP per minute; no cap on distinct IPs |
| Low | **CORS** | Not set on API — same-origin client behind Caddy is fine; cross-origin embed must allowlist at edge |
| Low | **`devPlatformAuthAllowed` unused** | Logic duplicated in `platform-auth.ts` (inline env check) |
| Low | **Join claims in token** | Forged token needs secret; server now re-validates lobby/player shape on WS |

## Manual tests (suggested)

1. **Rate limit** — burst `POST /api/lobbies/{uuid}/join` (>40/min) → `429 rate_limited`.
2. **Oversized body** — POST with >64 KiB JSON → `413 body_too_large`.
3. **Bad lobby id** — `GET /api/lobbies/not-a-uuid` → `400 invalid_lobby_id`.
4. **Injection-shaped id** — join URL with `';DROP--` → `400`.
5. **WS huge frame** — send >16 KiB JSON on `/ws` → `message_too_large` error.
6. **Prod dev auth** — `POST /api/auth/session` `{platform:"dev"}` with `NODE_ENV=production` and no `ALLOW_DEV_PLATFORM_AUTH` → 400.
7. **Dev toolbar** — `[Lobby dev]` / `?dev=1`: Play as list = 14 roles only (Mesmerist / False Convert absent).
8. **Universal chat spoof** — `GET /ws?channel=universal&playerId=victim` without `sessionToken` → WS close `4401 session_token_required`.
9. **WS flood** — spam chat messages → `rate_limited` error; server stays responsive.

## Fixes applied in this audit pass

- Redis `resolveRoomHost` / `unregister` guard invalid lobby ids
- WS 16 KiB message cap (match + universal chat)
- Join token claims validated (`lobbyId`, `playerId`) on WebSocket connect
- Dev session `playerId` must pass `isValidPlayerId`
- Session fallback `playerId` rejected if malformed
- `MATCH_ID` refused at production startup
- `clientIp` accepts `X-Real-IP` from local proxy

See also [security.md](./security.md).