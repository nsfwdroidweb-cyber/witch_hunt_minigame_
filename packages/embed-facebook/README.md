# @witch-hunt/embed-facebook (stub)

Future **Facebook Instant Games** adapter. It will **not** duplicate game UI — it bootstraps `FBInstant`, resolves signed player identity, reads invite **entry-point data**, and mounts the same **`@witch-hunt/client`** bundle.

## Responsibilities (planned)

| Area | Adapter owns | Client owns |
| --- | --- | --- |
| `FBInstant.initializeAsync` / `startGameAsync` | yes | — |
| `getSignedPlayerInfoAsync` → server auth | yes | — |
| `inviteAsync` / `getEntryPointData` for `matchId` | yes | — |
| Sanctum render, phases, votes | — | yes |
| WebSocket to authoritative server | orchestrate URL + token | connect + protocol |

## Server contract

1. POST signed player payload to game API → **game session token**.
2. WebSocket `join` with `playerToken` per `packages/shared/src/protocol.ts`.
3. Backend domain **allowlisted** in Instant Games dashboard.

## Docs

- [docs/deployment.md](../../docs/deployment.md#facebook-instant-games-path)
- [docs/design/references/social-games-platform.md](../../docs/design/references/social-games-platform.md)
- [docs/platform.md](../../docs/platform.md)

## Status

**Not implemented.** Package exists as a structural placeholder for monorepo growth and CI packaging boundaries.