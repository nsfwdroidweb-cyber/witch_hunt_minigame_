# Phase 1 — debug run log

**Branch:** `cursor/witch-hunt-docs-4676`  
**Date:** 2025-12-15 (UTC)  
**Agent scope:** Install, build, test, lobby REST smoke, token verify, client build — no OAuth / queue / Redis / UI implementation.

## Environment

| Item | Result |
| --- | --- |
| `npm ci` | **PASS** — lockfile OK, 63 packages |
| Node | workspace default |
| Server port (smoke) | `8787` via `PORT=8787 npm run start -w @witch-hunt/server` |

## Steps and results

### 1. Install

```bash
cd /workspace && npm ci
```

Exit code 0. `npm audit` reports 6 vulnerabilities (not addressed in this phase).

### 2. Build shared + unit tests

```bash
npm run build -w @witch-hunt/shared && npm test
```

| Step | Result |
| --- | --- |
| `@witch-hunt/shared` `tsc` | **PASS** |
| `vitest run` | **PASS** — 5 files, 13 tests |

### 3. Full monorepo build (after shared)

```bash
npm run build
```

| Package | Result |
| --- | --- |
| `@witch-hunt/shared` | **PASS** |
| `@witch-hunt/server` | **PASS** |
| `@witch-hunt/client` | **PASS** (tsc + vite production build) |

**Note:** A one-off `npm run build -w @witch-hunt/server` *before* rebuilding shared produced TS errors (`dayVoteOpen`, `subphase`, `PrivateEnvelope.day` missing in stale `packages/shared/dist`). Root `npm run build` always builds shared first and succeeds. **Not fixed** — operational ordering only; CI should use root `npm run build`.

### 4. Server startup

```bash
PORT=8787 npm run start -w @witch-hunt/server
```

Console output (no errors):

```text
Witch Hunt match server listening on :8787
REST  POST /api/lobbies, GET|join /api/lobbies/:id
WS    /ws?lobbyId=&playerToken=
```

`GET /health` → `{"ok":true}`.

### 5. Lobby REST smoke (8 seats + token verify)

```bash
# Create
curl -s -X POST http://localhost:8787/api/lobbies
# → {"lobbyId":"<uuid>"}

# Join Player1..Player8
curl -s -X POST "http://localhost:8787/api/lobbies/$LOBBY_ID/join" \
  -H 'Content-Type: application/json' -d '{"displayName":"PlayerN"}'
```

| Check | Result |
| --- | --- |
| `POST /api/lobbies` | **201** — `lobbyId` UUID |
| Joins 1–8 | **200** — unique `playerId`, `playerToken`, `seatIndex` 0–7 |
| `GET /api/lobbies/:id` | **200** — `fillCount:8`, `required:8`, `lobbyState:"ready"`, `phase:"lobby"` |
| 9th join | **409** — `{"error":"lobby_full"}` |

**Token verification** (HMAC payload + default secret `dev-join-secret-change-me`):

```bash
node -e "import { verifyJoinToken } from './packages/server/dist/auth/join-token.js'; ..."
```

Sample seat-0 token → `{ ok: true, claims: { playerId, lobbyId, seatIndex: 0, exp } }` — **PASS**.

### 6. WebSocket smoke (single client)

`ws://localhost:8787/ws?lobbyId=<id>&playerToken=<token>`

| Message | Notes |
| --- | --- |
| `cantor_line` | Welcome line, `phase:"lobby"` |
| `state_snapshot` | 8 seats with display names; `readyCount:0` |
| `private_state` | `roleId:null` in lobby (expected pre-deal) |

**Observation:** Public seats show `alive:false` until deal/start — matches engine defaults (`emptySeats()`); not a lobby join bug.

No server-side errors on connect.

### 7. Client package

`npm run build -w @witch-hunt/client` — **PASS** (Vite bundle ~7 kB JS).

Runtime UI not exercised in this phase (stub client; no dev-server browser pass).

## Bugs fixed in this run

**None.** No critical blockers required code changes without risking unrelated WIP on the branch (see below).

## Workspace state (informational)

At log time, `git status` showed **uncommitted** edits not part of this debug agent:

- `packages/server/src/match-room.ts`, `packages/shared/src/protocol.ts`, `packages/shared/src/match/engine.ts` — day-phase wire fields
- `packages/client/index.html`, `packages/client/src/style.css` — UI styling (out of scope)
- Untracked `packages/server/src/auth/platform-auth.ts`, `session-service.ts`, `session-token.ts`, `packages/shared/src/auth/session-claims.ts` — OAuth/session stubs (out of scope)

Full build + tests pass with this tree.

## Remaining issues for gameplay loop (other agents)

| Area | Gap / risk |
| --- | --- |
| **Ready → deal** | Requires 8× WS `{ type: "ready" }`; not validated end-to-end in this run |
| **Timers** | `MatchRoom` 1s tick; production timing / `instantTimers` in tests only |
| **Multi-tab E2E** | No automated 8-client ready/deal/night/day script |
| **Redis / multi-instance** | `RedisRoomRegistry` stub; `lobby_not_found` on WS if room not on same process |
| **Open matchmaking queue** | Not implemented (per `docs/production-readiness-inventory.md`) |
| **Platform auth** | Join API is display-name only; session/OAuth files untracked |
| **Client** | Stub circles; day subphase / vote UI may lag new `PublicEnvelope.day` fields |
| **Embed packages** | `embed-facebook` / `embed-reddit` are README stubs only |
| **Security** | Default `JOIN_TOKEN_SECRET`; npm audit vulnerabilities |

## Summary

| Gate | Pass/Fail |
| --- | --- |
| `npm ci` | **PASS** |
| `build -w @witch-hunt/shared` + `npm test` | **PASS** |
| Lobby create + 8 joins + tokens | **PASS** |
| `packages/client` build | **PASS** |
| Server startup errors | **None observed** |
| Critical fixes committed | **N/A** (no commit SHA) |

**Overall Phase 1 debug run: PASS** (scaffold lobby path healthy; gameplay loop completion deferred).