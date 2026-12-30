# @witch-hunt/embed-reddit (stub)

Future **Reddit** surface adapter (Devvit blocks/post UX and/or OAuth web shell). Mounts the same **`@witch-hunt/client`** and points realtime traffic at the **external** Witch Hunt match server.

## Responsibilities (planned)

| Area | Adapter owns | Client owns |
| --- | --- | --- |
| Devvit post/block “Play” entry, subreddit context | yes | — |
| Reddit OAuth → server session (if not Devvit-only token) | yes | — |
| Join codes from thread deep links | parse → `lobbyId` / `matchId` | — |
| Game UI & WebSocket protocol | — | yes |

## Server contract

Same as Facebook path: authoritative API + WSS on your domain; Reddit does not host match state.

1. `POST /v1/auth/reddit` (or Devvit-verified user payload).
2. Matchmaker join/queue endpoints → `matchId` + `wsUrl`.
3. CORS allowlist for Reddit web origins.

## Docs

- [docs/deployment.md](../../docs/deployment.md#reddit-devvit-path)
- [docs/design/references/social-games-platform.md](../../docs/design/references/social-games-platform.md)
- [docs/platform.md](../../docs/platform.md)

## Status

**Devvit app:** [`packages/devvit-app`](../devvit-app/README.md) — playtest scaffold (Redis lobby + transport adapter). This embed package remains the thin bootstrap helper for non-Devvit OAuth flows if needed later.