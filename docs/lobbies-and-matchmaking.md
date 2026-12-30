# Witch Hunt — Lobbies & matchmaking (v1)

**v1 lock:** fixed **8** players, **no** lobby role or teen pick; **Deal** assigns secret `role_id` and distinct `teen_id` ([automated-cantor.md](./automated-cantor.md#deal)). Automated Cantor only — no human host seat.

**See also:** [architecture.md](./architecture.md) · [server-operations.md](./server-operations.md) · [platform.md](./platform.md)

---

## Lobby purpose

A lobby is a **pre-match waiting room** that:

1. Collects exactly **8** authenticated players.
2. Tracks **ready** state per seat.
3. Transitions to **Deal** when start conditions are met.
4. Hands off to an authoritative **`matchId`** room for Night/Day loop.

---

## State machine

```mermaid
stateDiagram-v2
  [*] --> open: lobby created
  open --> filling: first join
  filling --> ready: 8/8 joined
  ready --> dealing: all ready OR start countdown
  dealing --> in_match: Deal complete
  in_match --> [*]: match ended / lobby destroyed

  filling --> abandoned: TTL expired
  ready --> abandoned: TTL expired + not started
  abandoned --> [*]
```

| State | Meaning | UI hint |
| --- | --- | --- |
| **open** | Lobby exists; seats available | Share invite / join code |
| **filling** | 1–7 players joined | `N/8` seats, ready count |
| **ready** | 8 joined | “All pilgrims present” |
| **dealing** | Server running Deal (roles + teens) | Cantor line; no actions |
| **in_match** | `phase !== lobby` | Full game UI |

Engine phase after Deal: `night` / `dawn` / `day` / `ended` ([implementation.md](./implementation.md#phase-diagram-implemented)).

---

## Queue vs invite models

### Open lobby browser pool

| Setting | Default | Behavior |
| --- | ---: | --- |
| `OPEN_LOBBY_POOL_MIN` / `OPEN_LOBBY_POOL_SIZE` | 10 | **Browser shows 10** not-full lobbies (`Lobby 1` … `Lobby 10`, oldest first) |
| `OPEN_LOBBY_POOL_MAX` | 32 | When lobby *n* hits **8/8** (or deals), spawn lobby *n+1* until 32 tables exist on the worker |
| Tick / seal | 15s + on fill | `replenishOpenLobbyPool` prunes extra empty shells from soak/restarts, bootstraps to 10, then +1 per capacity event |

### Production v1 (recommended mix)

| Mode | Use case | Behavior |
| --- | --- | --- |
| **Friends invite** | Facebook `inviteAsync` / share link with `matchId` | Create **private lobby**; inviter waits in `filling`; first 8 valid joins fill table |
| **Open queue** | “Play now” without friends | Player enters **queue**; matchmaker batches **8** players → new `matchId` |
| **Join code** | Reddit thread, Discord, deep link | Short code → `lobbyId` lookup → same as invite |

**Not in v1:** skill-based matchmaking, ranked MMR, variable player counts, role preference.

### Dev: `dev-lobby`

| Aspect | Dev | Production |
| --- | --- | --- |
| `matchId` | `MATCH_ID` env default `dev-lobby` | UUID per lobby/match |
| Auth | Query `playerId` only | Platform `playerToken` + server session |
| Discovery | Manual tabs / local URLs | Platform invites + queue API |
| Persistence | In-memory until process exit | Registry + optional Redis TTL |

Implementation anchor: `packages/server/src/index.ts` (`getOrCreateRoom`, `defaultMatchId`).

---

## Join and seat rules

1. **Authenticated join** only in production (`join.playerToken` validated).
2. **One seat per `accountId`** per lobby (reconnect reuses seat — below).
3. **Max 8 seats**; 9th join receives `lobby_full` error (already in engine).
4. **Display name** from platform profile (sanitized server-side).
5. **No swapping seats** in v1.

Semi-open hint in public snapshot: fixed deck description (`SEMI_OPEN_LOBBY_HINT` in shared constants) — not per-seat roles.

**After match (`phase === ended`):** Client disconnects from the finished lobby WebSocket, clears `lobbyId` / `playerToken` from the URL, and returns to **`#shell-lobby`** (lobby browser via `GET /api/lobbies`) so the player can pick or create another open lobby. Display name is kept for the next join.

---

## Ready gate & start

| Rule | v1 default |
| --- | --- |
| Required players | **8** joined |
| Start condition | **All 8 ready** OR **auto-start countdown** when 8/8 joined (product toggle; engine today: all ready → Deal on `setReady`) |
| Un-ready | Allowed in lobby only (optional); lock ready at 8/8 countdown |

Align Cantor copy at start: [automated-cantor.md § Deal](./automated-cantor.md#deal).

---

## Reconnect mid-match

```mermaid
sequenceDiagram
  participant C as Client
  participant S as MatchRoom

  Note over C,S: Disconnect (tab close, network)
  C->>S: WSS reconnect same playerId/account
  C->>S: join (idempotent)
  S-->>C: state_snapshot + private_state
  Note over S: If night window open for seat,<br/>private_state restores legalTargets
```

| Requirement | Spec |
| --- | --- |
| Identity key | Stable `playerId` / `accountId` bound at first join |
| Seat | Same `seatIndex`, `role_id`, `teen_id` |
| Phase | Current public phase + timers via `phase_tick` / snapshot |
| Private UI | Re-send `private_state` if actionable step open |
| Ghost state | Eliminated players reconnect read-only |

**Implementation gap:** server currently keys connections by `playerId` from query string but does not persist disconnected players differently from connected — engine seat remains; only WS map is cleared. Document **grace period** before AFK pass/kick (below).

---

## AFK & disconnect policy

| Situation | v1 policy (configure server-side) |
| --- | --- |
| Night step open, no submit | **Pass** at step deadline ([automated-cantor.md](./automated-cantor.md#night-action-ui-per-player)) |
| Disconnect during lobby | Seat held for **T_disconnect_lobby** (e.g. 2–5 min); then seat freed |
| Disconnect during match | Seat held for **T_disconnect_match** (e.g. full phase + next phase); night/day timers still run |
| Repeated AFK | Optional kick to ghost after **N** missed phases (post-v1) |

Timers should use server `Date.now()` / monotonic deadlines in `phaseEndsAtMs` (already used for day phases).

---

## Abandoned lobby TTL

| Condition | Action |
| --- | --- |
| Lobby never reaches 8 players | Delete lobby after **T_lobby_idle** (e.g. 30–60 min) |
| 8 players but not all ready | Same TTL refreshed on activity |
| Match **ended** | Lobby object destroyed; rematch creates **new** `matchId` |
| Empty lobby (0 connections, 0 seats) | Immediate GC |

**Sweeper:** background job on matchmaker or per-worker tick scanning registry (not implemented).

---

## Matchmaking API (v1)

Implemented in `packages/server` (`/api` prefix):

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/session` | Exchange platform identity → short-lived `sessionToken` |
| `POST` | `/api/lobbies` | Create private lobby; returns `lobbyId` |
| `POST` | `/api/lobbies/{id}/join` | Join seat; body may include `sessionToken`; returns `playerToken`, `seatIndex`, `playerId`, optional `wsUrl` |
| `POST` | `/api/matchmaking/enqueue` | Open queue; body `{ displayName, playerId?, sessionToken? }` → `{ queueTicket, position }` |
| `DELETE` | `/api/matchmaking/enqueue` | Cancel queue ticket (`?ticket=` or body `{ queueTicket }`) |
| `GET` | `/api/matchmaking/status?ticket=` | Poll: `queued` / `matched` / `cancelled`; when matched includes `lobbyId`, `playerToken`, optional `wsUrl` |
| `GET` | `/api/lobbies/{id}` | Poll lobby fill for invite landing page |

**Queue fill:** when **8** players are queued, the server auto-creates a lobby and assigns seats. Fill runs on enqueue and on a 2s background tick (v1 uses **HTTP poll**, not WebSocket push).

**Sticky join:** if `POST .../join` hits the wrong worker, response **409** `wrong_worker` with header `X-Match-Worker` and body `{ wsUrl, workerId }`. Re-post join on that host or connect WS to `wsUrl`.

WebSocket: `GET /ws?lobbyId=&playerToken=` (legacy: `matchId` + `playerId` when `MATCH_ID` set). **Ready** is WS-only.

### Platform session (`POST /api/auth/session`)

| `platform` | Body | Behavior |
| --- | --- | --- |
| `dev` | `{ displayName, playerId? }` | Always works locally; maps to HMAC `sessionToken` (1h TTL) |
| `facebook` | `{ platformToken }` | Requires `FB_APP_SECRET`; **501** if unset. With `FB_APP_SECRET=dev`, use `platformToken`: `dev-fb:{playerId}:{displayName}` |
| `reddit` | `{ platformToken }` | Requires `REDDIT_CLIENT_ID`; **501** if unset. With `REDDIT_CLIENT_ID=dev`, use `dev-reddit:{playerId}:{displayName}` |

Production SignedPlayerInfo / Reddit OAuth verification is **stubbed** (501 with clear message when secrets are real, non-`dev` values).

Embed helpers: `createPlatformSession()` in `@witch-hunt/embed-facebook` and `@witch-hunt/embed-reddit`.

---

## Alignment with automated Cantor

| Cantor stage | Lobby/matchmaking responsibility |
| --- | --- |
| Lobby | Seat + ready counts in `state_snapshot.lobby` |
| Deal | Triggered only when lobby start rules satisfied |
| Night/Day | No matchmaking; room is locked to 8 roster |

---

## Testing checklist

- [ ] 8-tab local smoke (see [deployment.md](./deployment.md#local-dev))
- [ ] 9th player rejected
- [ ] Reconnect same `playerId` restores private role
- [ ] Invite payload carries `matchId` (FB entry data)
- [ ] Queue forms two concurrent 8p matches under load test