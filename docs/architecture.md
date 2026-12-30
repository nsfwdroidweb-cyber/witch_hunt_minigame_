# Witch Hunt — System architecture

Structural blueprint for **v1**: **8-player** matches, **server-authoritative** automated Cantor, thin **HTML5 client** embedded in **Facebook Instant Games** and **Reddit**, authoritative logic in `@witch-hunt/shared` + `@witch-hunt/server`.

**See also:** [production-readiness-inventory.md](./production-readiness-inventory.md) · [lobbies-and-matchmaking.md](./lobbies-and-matchmaking.md) · [server-operations.md](./server-operations.md) · [platform.md](./platform.md)

---

## High-level diagram

```mermaid
flowchart TB
  subgraph platforms["Platform surfaces"]
    FB["Facebook Instant Games<br/>FBInstant iframe"]
    RD["Reddit Devvit / OAuth web"]
  end

  subgraph edge["Edge / static"]
    CDN["CDN or platform bundle host<br/>packages/client/dist"]
  end

  subgraph api["Game backend (your domain)"]
    GW["API gateway / TLS termination<br/>CORS + WSS upgrade"]
    HTTP["REST: auth, lobby, health"]
    WS["WebSocket /ws<br/>room channels"]
    MM["Matchmaker service<br/>queue + lobby registry"]
    WRK["Match workers<br/>one MatchRoom per active match"]
  end

  subgraph data["Optional persistence (v1+ staging)"]
    REDIS["Redis<br/>room routing, hot state"]
    PG["Postgres<br/>accounts, stats, audit log"]
  end

  FB --> CDN
  RD --> CDN
  CDN -->|"HTTPS static assets"| FB
  CDN -->|"HTTPS static assets"| RD

  FB -->|"WSS + HTTPS API"| GW
  RD -->|"WSS + HTTPS API"| GW
  GW --> HTTP
  GW --> WS
  HTTP --> MM
  WS --> WRK
  MM --> WRK
  MM -.-> REDIS
  WRK -.-> REDIS
  HTTP -.-> PG
```

**v1 scaffold today:** `CDN` ≈ Vite dev server; `GW` + `WS` + single `WRK` = one `packages/server` process; `MM` = implicit `dev-lobby` only; no Redis/Postgres.

---

## Package mapping

| Monorepo package | Runtime role | Ships to |
| --- | --- | --- |
| `@witch-hunt/shared` | Types, deck constants, `MatchEngine`, wire protocol | Bundled into server; tree-shaken into client |
| `@witch-hunt/server` | HTTP `/health`, WebSocket `/ws`, `MatchRoom` per `matchId` | Node container / VM |
| `@witch-hunt/client` | Canvas/UI shell, phase HUD, intents → server | Static files on CDN or inside platform upload |
| `@witch-hunt/embed-facebook` (stub) | FBInstant bootstrap, signed player → `playerToken` | FB Instant Games package (future) |
| `@witch-hunt/embed-reddit` (stub) | Devvit/OAuth shell → same client mount | Reddit app package (future) |

Build order and artifacts: [packaging-and-build.md](./packaging-and-build.md).

---

## Request paths

### Static client load

1. User opens game from FB feed, Messenger, or Reddit post/block.
2. Platform loads **same** client bundle (`index.html` + JS/CSS).
3. Platform adapter resolves identity and optional `matchId` / invite payload.
4. Client opens **WSS** to game server (URL from env at build time, e.g. `VITE_WS_URL`).

### Join flow (target production)

```mermaid
sequenceDiagram
  participant C as Client
  participant A as Auth API
  participant M as Matchmaker
  participant R as MatchRoom worker

  C->>A: POST /session { platformToken, platform }
  A-->>C: { gameSessionJwt, accountId }
  C->>M: POST /lobbies/join { lobbyId | queue }
  M-->>C: { matchId, wsUrl }
  C->>R: WSS /ws?matchId=&playerId=
  C->>R: join { matchId, playerToken, displayName }
  R-->>C: state_snapshot + private_state
```

**Today:** steps collapse to WSS connect + `join` with display name; `playerToken` is not validated.

### In-match realtime

- **One WebSocket** per player per match (v1).
- Server **broadcasts** `state_snapshot` (public seats, phase, lobby counts).
- Server sends **`private_state`** only on that connection (role, teens self, night UI).
- **Cantor** events: `cantor_line`, `phase_tick` (see [implementation.md](./implementation.md#wire-protocol-summary)).

---

## Cantor authority boundary

```mermaid
flowchart LR
  subgraph client["Client (untrusted)"]
    UI[Render + input]
    INTENT[intents: ready, night_action, day_vote, chat]
  end

  subgraph server["Server (authoritative)"]
    ROOM[MatchRoom]
    ENG[MatchEngine]
    ROOM --> ENG
  end

  UI --> INTENT
  INTENT -->|JSON over WS| ROOM
  ROOM -->|public + private envelopes| UI
```

All phase transitions, role assignment at **Deal**, night resolution order, vote tally, and win detection run in `MatchEngine` ([automated-cantor.md](./automated-cantor.md)). Clients must not infer hidden state from timing leaks beyond what policy allows.

---

## Public vs private channels

| Data | Channel | Enforced in |
| --- | --- | --- |
| Seat list, `teen_id`, alive, display names | `state_snapshot` broadcast | `MatchRoom.buildPublic`, `toPublicSeats()` |
| `role_id`, legal targets, Seer result, Coven allies | `private_state` unicast | `MatchRoom.buildPrivate` |
| Cantor log lines | Broadcast (mechanical outcomes only) | Engine `cantorLog` |

---

## Scaling model (production target)

| Concern | v1 approach |
| --- | --- |
| **Unit of scale** | One active `MatchRoom` ≈ one match (≤8 WS connections) |
| **Sticky sessions** | Route `matchId` to the worker that owns the room (hash or registry in Redis) |
| **Matchmaker** | Separate lightweight service or API routes on same app; creates `matchId`, assigns worker |
| **Cold start** | Acceptable for v1; pre-warm workers optional |
| **Regions** | Single region OK for v1; document latency for global FB traffic |

Details: [server-operations.md](./server-operations.md).

---

## Security edges

- **TLS** everywhere for API and WSS.
- **Platform identity** verified before minting `gameSessionJwt` ([platform.md](./platform.md)).
- **CORS**: allow only platform origins + your staging domains.
- **WSS**: allowlist client origins at load balancer if needed.
- **Chat UGC**: platform moderation APIs + report path (product).

---

## What to implement next (structural)

1. Split **matchmaker HTTP** from **room worker** (can stay monolith initially with clear modules).
2. **Room registry** for multi-process routing.
3. **Auth middleware** on HTTP + validate `playerToken` on `join`.
4. **Embed packages** wiring platform SDKs without forking game UI.

Embedding runbooks: [deployment.md](./deployment.md).