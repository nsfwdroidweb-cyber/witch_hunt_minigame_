# Witch Hunt — Server operations

Operational model for **authoritative match workers**: one **`MatchRoom`** per active match, WebSocket fan-out, engine timers, and production hardening hooks.

**Code anchors:** `packages/server/src/index.ts`, `packages/server/src/match-room.ts`, `packages/shared/src/match/engine.ts`

**See also:** [architecture.md](./architecture.md) · [lobbies-and-matchmaking.md](./lobbies-and-matchmaking.md) · [automated-cantor.md](./automated-cantor.md)

---

## Process model

```text
Node process
├── HTTP server
│   ├── GET /health          → liveness
│   └── (future) REST lobby/auth
├── WebSocketServer path /ws
└── Map<matchId, MatchRoom>
      ├── MatchEngine (authoritative state)
      ├── connections Map<playerId, WebSocket>
      └── setInterval 1s → onTimerTick()
```

| Principle | Detail |
| --- | --- |
| **One room per match** | All 8 players share one `MatchEngine` instance |
| **Single writer** | Only the room thread mutates engine state (Node event loop) |
| **Broadcast pattern** | Each tick/message: public snapshot + per-player private envelope |

---

## Horizontal scale

```mermaid
flowchart LR
  LB[Load balancer<br/>L7 TLS + WSS]
  LB --> W1[Worker 1<br/>rooms A,B]
  LB --> W2[Worker 2<br/>room C]
  REG[(Room registry<br/>matchId → workerId)]
  W1 --> REG
  W2 --> REG
```

| Mechanism | Purpose |
| --- | --- |
| **Sticky routing** | `matchId` hash → worker; client always reconnects to owning worker |
| **Room registry** | Redis key `room:{matchId}` → `{ workerId, createdAt }` |
| **Ownership claim** | First worker to create room registers; others redirect or proxy (v1: redirect via 302 on HTTP join) |
| **No cross-worker WS** | v1 does not shard one match across nodes |

**Dev:** single process, in-memory `Map` only.

---

## Graceful shutdown

1. Signal **SIGTERM** → stop accepting new WS and HTTP lobby creates.
2. Mark instance **draining** in service discovery.
3. For each `MatchRoom`: broadcast optional Cantor maintenance line; allow matches to **end** or cap **T_drain** (e.g. 15 min).
4. Close intervals (`MatchRoom.dispose()`), persist audit log if configured.
5. Exit 0.

**Hard kill:** in-memory matches lost unless Redis snapshotting added later.

---

## Clocks & timers

| Timer | Source | Behavior today |
| --- | --- | --- |
| Night step deadline | `phaseEndsAtMs` on engine | `onTimerTick` advances night step |
| Day discussion → vote | Same | Opens vote when discussion ends |
| Day vote resolve | Same | `resolveDayVote()` |
| Lobby countdown | Future | Matchmaker-owned |

**Rules:**

- Use **server wall clock** for `endsAtMs` sent to clients (`phase_tick`).
- Clients display countdown locally; **server deadline wins** on conflict.
- Avoid `setTimeout` per player; one interval per room is sufficient at 8p scale.

---

## Idempotency of client actions

| Message | Idempotency expectation |
| --- | --- |
| `join` | Idempotent for same `playerId` in lobby phase (re-seat same index) |
| `ready` | Idempotent `true` |
| `night_action` | Reject duplicate for same `stepId` + seat (return error or no-op) |
| `day_vote` | v1: **locked on first submit** — duplicates ignored |
| `chat` | Append-only; optional rate limit |

**Implementation gap:** engine should record `lastAcceptedActionId` or dedupe by `(seat, stepId)`; clients may retry on flaky mobile networks.

Suggested client field (future protocol revision): `clientActionId: uuid` on mutating messages.

---

## Rate limits & abuse

| Vector | Mitigation |
| --- | --- |
| WS message flood | Per-connection token bucket (e.g. 30 msg/s) |
| Join spam | Per-IP limit on lobby create/join |
| Chat | Per-seat message rate + max length |
| Vote/night spam | Ignore after accepted; log anomalies |

Anti-cheat hooks from [platform.md](./platform.md):

- Validate **faction**, **living**, **phase**, **stepId** on every intent (engine returns error codes).
- **Never trust** client-supplied `role_id` or targets outside `legalTargets`.
- Persist **action trail** per match for disputes (`matchId`, seat, type, payload hash, server time).

---

## Public vs private enforcement

Operational invariant: a misconfigured broadcast must not leak roles.

- Audit: unit tests on `toPublicSeats()` + integration test that two connected clients receive different `private_state` with correct secrecy.
- Production: optional debug flag to log payload shapes, never contents of private fields.

---

## Health & readiness

| Endpoint | Use |
| --- | --- |
| `GET /health` | Liveness — process up |
| `GET /ready` (future) | Readiness — connected to registry, not draining |

Metrics to add:

- `active_rooms`, `active_connections`
- `ws_connect_total`, `ws_errors_total`
- `phase_transition` histogram
- `match_duration` histogram

Structured JSON logs: `matchId`, `playerId` (hashed), `phase`, `event`.

---

## Memory & lifecycle

| Object | Lifetime |
| --- | --- |
| `MatchRoom` | Created on first join to `matchId`; destroy on match `ended` + grace |
| WebSocket | Removed on `close`; seat may remain for reconnect policy |
| `tickInterval` | Cleared in `dispose()` |

Run periodic GC for abandoned lobbies ([lobbies-and-matchmaking.md](./lobbies-and-matchmaking.md#abandoned-lobby-ttl)).

---

## Integration with Cantor engine

Night auto-advance and coven vote majority logic live in `MatchRoom.tryAutoAdvanceNightStep()` — operational changes to timing or AFK should keep engine as single source of phase truth; room layer only calls public engine methods (`advanceNightStep`, `resolveDayVote`, etc.).

Reference: [automated-cantor.md § Server authority](./automated-cantor.md#server-authority).