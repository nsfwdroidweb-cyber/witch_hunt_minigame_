# Witch Hunt — Engineering implementation (v1 scaffold)

Sprites and night transforms ship via **Pixel Lab** (external art). This repo runs **server-authoritative** matches with a **stub client** (colored circles + `teen_id` labels). See [platform.md](./platform.md) for Facebook/Reddit embed hooks.

---

## Repository layout

```text
witch-hunt/
├── package.json              # npm workspaces root
├── packages/
│   ├── shared/               # Types, deck constants, match engine, wire protocol
│   ├── server/               # Node WebSocket match server
│   ├── client/               # Vite + TS dev shell
│   ├── embed-facebook/       # Stub — Instant Games adapter (README only)
│   └── embed-reddit/         # Stub — Reddit/Devvit adapter (README only)
├── docs/                     # Game design + ship/ops authority
└── assets/                   # Reference art; Pixel Lab exports land under assets/teens, assets/roles
```

| Package | Responsibility |
| --- | --- |
| `@witch-hunt/shared` | `role_id` / `teen_id` constants, win/parity, `MatchEngine` state machine, JSON protocol types |
| `@witch-hunt/server` | `/ws` connections, per-match `MatchRoom`, public vs **private** payloads |
| `@witch-hunt/client` | Phase HUD, Cantor log, circle stub, night/day intent (no platform SDK yet) |

---

## Run locally

```bash
npm install
npm run build -w @witch-hunt/shared   # first time / after shared changes
npm run dev                           # server :8787 + client :5173
```

### Lobbies (API + WebSocket)

1. Start `npm run dev` (client proxies `/api` and `/ws` to `:8787`).
2. **v1 player UI** has no create-your-own lobby: open **Play** → pick a row from `GET /api/lobbies` → **Play** (join). For local multi-tab dev, use `?dev=1` on the client to show **Create**, or `POST /api/lobbies` via curl/REST. Repeat join in up to **8** tabs (same `lobbyId`, different display names).
3. Each join calls `POST /api/lobbies/:id/join` and stores `playerToken` in the URL/session.
4. WebSocket: `GET /ws?lobbyId=&playerToken=` then send `join` with the same token.
5. **Ready** is WebSocket-only (`{ type: "ready" }`) — not exposed over REST.

| REST | Purpose |
| --- | --- |
| `POST /api/lobbies` | Create lobby → `{ lobbyId }` — **not exposed in v1 player UI** (dev `?dev=1`, REST, or matchmaking auto-create) |
| `GET /api/lobbies` | List open lobbies on this worker → `{ lobbies: [...] }` |
| `POST /api/lobbies/:id/join` | Body `{ displayName }` (2–20 chars, moderated) → `{ playerToken, seatIndex, playerId }` or **400** `invalid_display_name` |
| `POST /api/profile/display-name` | Body `{ displayName, playerId }` (or `sessionToken`) → `{ ok, displayName, lobbySeatsUpdated }`; updates `UniversalChatHub` peer label + lobby-phase `MatchRoom` seats |
| `GET /api/lobbies/:id` | Public fill count + phase |

### Chat channels (WebSocket)

| Connection | When | Client → server | Server → clients |
| --- | --- | --- | --- |
| `/ws?channel=universal&playerId=&displayName=` | `#shell-intro` / `#shell-name` / `#shell-lobby` (no seat yet) | `{ type: "chat", text }`; `{ type: "profile_update", displayName }` (no reconnect) | `chat_line` (`channel: "universal"`) |
| `/ws?lobbyId=&playerToken=` | After join / in match | `{ type: "chat", text }`; `{ type: "profile_update", displayName }` in **lobby** phase | `chat_line` (`channel: "lobby"`, `lobbyId`) |

Universal chat uses `UniversalChatHub` (one room per worker). Lobby chat broadcasts only within the `MatchRoom` for that `lobbyId`. Chat is **not** mixed into Cantor log.

### Display name lifecycle (v1)

**Navigation:** `#shell-intro` (Play / Settings / Quit) → **Play** → `#shell-name` → `#shell-lobby` → join match. **`#shell-chat-stack` Back button** (under Chat, pre-match only): lobby → name → intro (confirm leave). **`#shell-match` has no Back** — use in-game flows only. World (**universal**) chat log is visible on intro/name/lobby before a seat exists; **sending** requires a validated name.

**Client `sessionStorage`:** **`playerId`** (stable UUID, minted once per tab) and **`displayName`** (after successful entry). Join flow also mirrors `{ lobbyId, playerToken, playerId, displayName }` under **`wh-lobby`**.

Validation: `@witch-hunt/shared` → `parseDisplayName()` (length, charset) + `validateDisplayName()` / `packages/shared/src/moderation/display-name.ts` (v1 blocklist + leetspeak normalization). Server rejects join, match `join`, and universal **chat sends** when validation fails (`invalid_display_name` / `display_name_required`).

| Step | Client | Server |
| --- | --- | --- |
| **Intro** | Universal WS listener only; chat input disabled + hint “Set a name to chat” | `UniversalChatHub` replays history; `canSendChat` false without `displayName` query |
| **Name entry** | `#shell-name` → persist `sessionStorage.displayName` → `profile_update` or universal WS reconnect → `POST /api/profile/display-name` | `UniversalChatHub` + lobby-phase seat renames |
| **Lobby** | Universal chat **send** enabled; join uses stored name | `POST …/join` + seat `displayName` |
| **Match WS** | `join` with same `displayName` | `validateDisplayName` on `join`; lobby `chat` uses seat name |
| **Snapshots** | Canvas nametag + vote rail read `state_snapshot.seats[].displayName` | `toPublicSeats()` includes `displayName` on every seat in broadcasts |

Chat UI renders lines as **`senderName: text`** (global and lobby). Sanctum stub canvas draws a stroked monospace nametag above each seated circle (`renderCircle()` in `packages/client/src/main.ts`); dead pilgrims use a grey label.

**Moderation (v1):** local blocklist only — no external API. Future: ML classifiers, human review queue, platform report hooks (see [platform.md](./platform.md)).

**Legacy dev room:** set server `MATCH_ID=dev-lobby` and open `/?embed=dev&matchId=dev-lobby&playerId=p0&name=Sky` (query `playerId` only; no join API).

Repeat until **8** players tap **Ready** → **Deal** → Night 1.

### Environment variables

| Variable | Default | Package |
| --- | --- | --- |
| `PORT` | `8787` | server |
| `MATCH_ID` | *(unset)* — optional `dev-lobby` for legacy tabs | server |
| `JOIN_TOKEN_SECRET` | `dev-join-secret-change-me` | server — HMAC for `playerToken` |
| `VITE_WS_URL` | proxy `/ws` → server | client |
| `VITE_API_URL` | `""` (same origin / Vite proxy) | client |

### Scripts

| Script | Action |
| --- | --- |
| `npm test` | Vitest — shared match loops |
| `npm run build` | shared → server → client |
| `npm run dev:server` / `dev:client` | Run one side |

---

## Phase diagram (implemented)

```mermaid
stateDiagram-v2
  [*] --> Lobby
  Lobby --> Night: 8/8 ready → Deal
  Night --> Dawn: resolve night
  Dawn --> Day: no win
  Day --> Night: vote resolved
  Dawn --> Ended: win
  Day --> Ended: win
  Night --> Ended: win after dawn
```

**Night 1:** `coven_meet` step only — **no kill**.  
**Night 2+:** Sister protect → Coven majority kill → Seer peek (wake order per [gameplay.md](./gameplay.md); v1 deck subset only).

---

## Wire protocol (summary)

Defined in `packages/shared/src/protocol.ts`.

| Client → server | Purpose |
| --- | --- |
| `join`, `ready` | Lobby |
| `night_action` | `{ pass }` or `{ target seatIndex }` for open step |
| `day_vote` | Execute vote (locked on submit) |
| `chat` | Universal hub or lobby room → `chat_line` broadcast |

| Server → client | Audience |
| --- | --- |
| `state_snapshot` | **Public** — seats with `teen_id`, never living `role_id` |
| `private_state` | **Owner only** — `role_id`, legal targets, Seer result, Coven ally seat indices |
| `cantor_line`, `chat_line`, `phase_tick`, `error` | All (chat_line audience = channel) |

Anti-leak rule: other players’ roles and night targets **must not** appear in broadcast payloads (enforced in `MatchRoom.buildPrivate` / `buildPublic`).

---

## Stubbed vs complete (v1 scaffold)

| Area | Status |
| --- | --- |
| 8-seat lobby + deal (v1 deck + distinct teens) | **Complete** |
| Night steps (herbalist, coven meet/kill, seer) | **Complete** (auto-advance simplified) |
| Dawn deaths + role reveal | **Complete** |
| Day discussion timer | **Stub** (timer fires → vote phase) |
| Day vote + Vendetta tie | **Complete** |
| Win detection | **Complete** |
| Elder 2× vote, other roles | **Not in v1 deck** |
| Platform OAuth / FB-R embed | **Documented only** — see below |
| Sprites / silhouettes / role transforms | **Teen day sprites shipped** (sliced sheet); silhouettes + role skins still Pixel Lab |

---

## Pixel Lab asset integration

**Teen roster (in repo):** Sky’s 12×8 seated sheet is under [`assets/teens/`](../assets/teens/) (source JPG, 96× RGBA crops + flat `tNN_seatNN_day.png`). Slice/regen via [`assets/pipeline/slice_teen_sheet.py`](../assets/pipeline/slice_teen_sheet.py). Naming and seat→column map: [`docs/design/character-seat-angles.md`](./design/character-seat-angles.md) · [`assets/teens/README.md`](../assets/teens/README.md).

Expected keys (see `packages/shared/src/constants.ts`):

| Key | Path pattern |
| --- | --- |
| Day teen (per seat) | `assets/teens/{t01..t12}_seat{01..08}_day.png` |
| Night silhouette | `assets/teens/{t01..t12}_seat{01..08}_silhouette.png` *(not yet in repo)* |
| Role night skin | `assets/roles/{role_id}_seat{01..08}_night.png` |

Client: `packages/client/src/main.ts` → `renderCircle()` loads `teenSpriteKey(teenId, seatIndex)` from `/assets/teens/…` (Vite serves repo `assets/` under `public/assets` symlink); falls back to colored circles if missing. Owner-only `role_id` night skin during private action window ([rules.md](./rules.md#online-night--role-transforms-private-views)).

---

## Target shell layout (v2 UI)

**Reference-first** — no client rewrite in the scaffold; Sky’s Pixel Lab shell is specified in [facebook-mafia-ui.md](./design/references/facebook-mafia-ui.md).

| Mode | Layout |
| --- | --- |
| **Intro / lobby** | `#room` (or static room art) **full viewport**; title plaque + `Play` / `Settings` / `Quit` centered vertically (bottom third). Dev-only `#lobby-dev` hidden when `embed` ≠ dev. |
| **In-match** | Canvas **left/center**; **right rail** (desktop) or bottom drawer (mobile): Cantor log, chat, vote list — `rgba` panels, not opaque `.hud` column. |
| **Vote** | Prefer rail-docked list + confirm; retire full-screen `#vote-overlay` when kit is wired. |

Reference captures: [`assets/reference/ui/`](../../assets/reference/ui/).

---

## Platform embed entrypoints

| Surface | Hook |
| --- | --- |
| **Facebook** | `createPlatformSession()` / `bootstrapFacebookDev()` in `@witch-hunt/embed-facebook` → `POST /api/auth/session` ([platform.md](./platform.md)) |
| **Reddit** | `createPlatformSession()` / `bootstrapRedditDev()` in `@witch-hunt/embed-reddit` |
| **Deep link** | `?lobbyId=` + `playerToken` on WebSocket; or `?embed=dev` for legacy query join |

**Server (`packages/server`):**

| Area | Status |
| --- | --- |
| `LobbyService` + private lobbies | Working |
| Open queue | `MatchmakingService` — `POST /api/matchmaking/enqueue`, poll `GET /api/matchmaking/status` |
| `InMemoryRoomRegistry` | Default when `REDIS_URL` unset |
| `RedisRoomRegistry` | When `REDIS_URL` + optional `ioredis`; sticky `wsUrl` / `X-Match-Worker` on wrong-worker join |
| Platform session | `POST /api/auth/session` — **dev** path working; FB/Reddit verify **stub** (501 or `dev` test tokens) |

Details: **[lobbies-and-matchmaking.md](./lobbies-and-matchmaking.md)** · **[server-operations.md](./server-operations.md)**.

Build, deploy, and platform ship checklists: **[packaging-and-build.md](./packaging-and-build.md)** · **[deployment.md](./deployment.md)** · **[production-readiness-inventory.md](./production-readiness-inventory.md)**.

---

## Testing

`npm test` covers:

- v1 deck composition and distinct `teen_id` deal  
- Night 1 — no deaths  
- Day vote tie — no execution  
- Coven parity win  
- Coven kill majority + herbalist protect  

Server unit tests cover queue fill, registry interface, dev session auth, and join `displayName` validation. Add multi-client WS integration tests post-v1.