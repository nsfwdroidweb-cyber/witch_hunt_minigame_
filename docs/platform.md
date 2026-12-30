# Witch Hunt — Platform & Server Hosting

Witch Hunt is a **social-platform game** (Facebook / Reddit and similar embeds)—not an in-person tabletop product. One **server-authoritative** backend runs matches, roles, and the automated Cantor; clients are thin (canvas/WebGL or web UI inside the platform shell).

**Related:** [automated-cantor.md](./automated-cantor.md) · [rules.md](./rules.md) · [social-games-platform reference](./design/references/social-games-platform.md) · [UI style guide](./design/references/ui-style-guide.md)

---

## Product shape

| Layer | Responsibility |
| --- | --- |
| **Platform** (Facebook, Reddit, …) | Identity, friends/communities, discovery, install/embed, notifications |
| **Game client** | Sanctum room render, teen avatars, chat, vote/night UI, Cantor copy |
| **Game server** | Matchmaking, roles, phase state machine, anti-cheat, persistence |

Comparable reference: **Facebook Mafia** — players in a lobby, automated narrator, timed nights/days, no human host.

---

## Distribution surfaces

### Facebook

- **Embed:** Web client (HTML5) in **Facebook Games** / Instant-style iframe or App Link flow (exact product slot depends on Meta program at ship time).
- **Identity:** Platform user ID → server account mapping (signed requests / Limited Login / Graph as required by Meta policy).
- **Social graph:** Invite friends to **lobby**; optional “open seat” posts to feed (product decision).
- **Sessions:** Short-lived access token validated **server-side** on every API call.

### Reddit

- **Embed:** Web client inside **Reddit Devvit** mini-game or external link with Reddit OAuth (choose one stack for v1).
- **Identity:** Reddit user ID → server account.
- **Social:** Subreddit challenges, thread-based “join code” lobbies, mod-hosted recurring threads (community ops, not in-game human Cantor).

### Shared client

- One **TypeScript/Web** (or similar) client build with **platform adapters** (auth, payments if any, share sheet).
- **Deep link / join code:** `witchhunt.app/join/{matchId}` works across surfaces where policy allows.

---

## Server hosting (authoritative)

### Core services

```text
API Gateway  →  Auth (platform tokens)
              →  Match Service (lobbies, phases, votes, night actions)
              →  Realtime (WebSocket / SSE) for phase pushes + chat
              →  Optional: Postgres (accounts, stats), Redis (match hot state)
```

### Match state

- All logic in [automated-cantor.md](./automated-cantor.md): **Lobby → Deal → Night/Day loop → Win**.
- **Deal (authoritative):** Server shuffles and assigns fixed **8p** `role_id` deck and **8 distinct** `teen_id` values (T01–T12 pool); no lobby cosmetic or role pick in v1. Teen ↔ role assignments are uncorrelated and not client-seedable.
- **No client-trusted** roles, votes, or night targets.
- **Reconnect:** Same `playerId` + `matchId` restores seat, **teen**, and **role** for that match; open action window re-sent if applicable.

### Scaling

| Concern | Approach |
| --- | --- |
| Concurrent matches | Horizontal workers; match ID sharded or sticky sessions |
| Chat / realtime | Room channel per `matchId` |
| Idle matches | AFK policy from automated-cantor; sweep abandoned lobbies |

### Deployment

Canonical runbooks: **[deployment.md](./deployment.md)** (environments, FB/Reddit paths, checklist) · **[architecture.md](./architecture.md)** · **[packaging-and-build.md](./packaging-and-build.md)**.

- Server runs on managed hosting (container or functions + long-lived websocket tier).
- **Single region** acceptable for v1; add regions if latency matters for global Facebook traffic.

---

## Security & compliance

- Validate **platform-signed** identity on join; never accept bare username strings as proof.
- **Rate-limit** votes and night actions; log full action trail per match for disputes (no human GM).
- **UGC / display names (v1):** Server-side `validateDisplayName()` in `@witch-hunt/shared` — length 2–20, ASCII-ish charset, small slur/harassment blocklist with leetspeak normalization (`packages/shared/src/moderation/display-name.ts`). Rejects lobby join and pre-lobby universal chat without a valid name. **Future:** platform filter APIs, ML toxicity models, human moderation queue, player reporting.
- **UGC (chat text):** Day chat moderated per platform rules (filter API + report button) — not fully implemented in v1 scaffold.
- **Min age / data:** Follow Meta and Reddit developer policies for user data retention and deletion.

---

## What we are *not* building

- Human-hosted tabletop mode.
- Offline pass-and-play with physical cards.
- Clients that simulate the Cantor locally without server phase sync.

---

## Code scaffolding (engineering)

Monorepo layout, local `npm run dev`, WebSocket protocol, and Pixel Lab sprite paths: **[implementation.md](./implementation.md)**.

Lobbies, matchmaking, and `dev-lobby` vs production: **[lobbies-and-matchmaking.md](./lobbies-and-matchmaking.md)**.

Embed adapters should mount the **same** `packages/client` build and pass platform identity into the `join` message (`playerToken` validated server-side — see `packages/shared/src/protocol.ts`). Stubs: `packages/embed-facebook`, `packages/embed-reddit`.

Production gap table: **[production-readiness-inventory.md](./production-readiness-inventory.md)**.

---

## Implementation checklist (v1)

- [ ] Platform OAuth + server session
- [ ] Create/join lobby (**fixed 8** players — FB Mafia–style), ready gate (8/8); **Deal** shuffles roles + random distinct teens per [automated-cantor.md § Deal](./automated-cantor.md#deal)
- [ ] WebSocket phase sync + chat
- [ ] Night action UI + Coven kill vote + dawn log
- [ ] Day discussion timer + vote timer + tie handling
- [ ] Win screens + rematch / return to lobby
- [ ] Facebook embed + Reddit embed adapters