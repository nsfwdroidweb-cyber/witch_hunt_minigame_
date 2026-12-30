# Witch Hunt — Production readiness inventory

Gap analysis for shipping **v1** (fixed **8-player**, server-authoritative, automated Cantor, Facebook Instant Games / Reddit Devvit). Art/sprites remain external (**Pixel Lab**).

**Canonical ship docs:** [architecture.md](./architecture.md) · [lobbies-and-matchmaking.md](./lobbies-and-matchmaking.md) · [server-operations.md](./server-operations.md) · [packaging-and-build.md](./packaging-and-build.md) · [deployment.md](./deployment.md) · [release-engineering.md](./release-engineering.md)

---

## Inventory table

| Area | What we have (repo today) | Missing for production ship | Owner doc |
| --- | --- | --- | --- |
| **Match engine & protocol** | `@witch-hunt/shared`: 8p deck, `MatchEngine`, JSON protocol, Vitest unit tests | Idempotency keys on client actions; formal action log schema for disputes | [server-operations.md](./server-operations.md) |
| **Realtime server** | `@witch-hunt/server`: lobbies, open queue, `POST /api/auth/session`, HMAC `playerToken` + session token, `InMemoryRoomRegistry` / `RedisRoomRegistry` (when `REDIS_URL`), sticky `wsUrl`, `/ws`, `/health` | Graceful shutdown; full FB/Reddit token verify | [architecture.md](./architecture.md), [server-operations.md](./server-operations.md) |
| **Dev lobby** | Client create/join via REST; optional legacy `MATCH_ID` + `?embed=dev` | Queue fill; invite codes; lobby TTL sweeper | [lobbies-and-matchmaking.md](./lobbies-and-matchmaking.md) |
| **Client** | Vite dev shell, stub circles, WS to server | Production static bundle; embed entry; platform identity → `join.playerToken` | [packaging-and-build.md](./packaging-and-build.md) |
| **Platform auth** | HMAC `JoinClaims` + `SessionClaims`; `POST /api/auth/session` (dev path); embed `createPlatformSession()` | Production FB SignedPlayerInfo + Reddit OAuth verify (stubs return 501 today) | [deployment.md](./deployment.md), `packages/embed-*` |
| **Facebook path** | Design reference [social-games-platform.md](./design/references/social-games-platform.md) | Instant Games upload pipeline; domain allowlist; `FBInstant` adapter package | [deployment.md](./deployment.md) |
| **Reddit path** | Same design reference | Devvit app vs external web + OAuth decision; blocks/post UX spec | [deployment.md](./deployment.md) |
| **CI/CD** | GitHub Actions workflow **CI** (`.github/workflows/ci.yml`): `npm ci`, build shared, test, build server+client | Deploy hooks; artifact publish | [release-engineering.md](./release-engineering.md) |
| **Packaging** | Workspace build order documented in [implementation.md](./implementation.md) | Versioned release artifacts; Docker image optional; CDN vs API host split | [packaging-and-build.md](./packaging-and-build.md) |
| **Env / secrets** | `PORT`, `MATCH_ID`, `VITE_WS_URL` | App secrets (FB app secret, JWT signing), staging/prod matrix, secret store | [packaging-and-build.md](./packaging-and-build.md), [deployment.md](./deployment.md) |
| **Observability** | Console logs on server boot | Structured logs, match metrics, health/readiness, alerting on WS error rate | [server-operations.md](./server-operations.md) |
| **Scaling** | Documented conceptually in [platform.md](./platform.md) | Room registry, horizontal workers, connection limits, regional single-region v1 | [architecture.md](./architecture.md) |
| **Anti-cheat / rate limits** | Server validates intents in engine; anti-leak in `buildPublic` / `buildPrivate` | Per-IP/player rate limits; replay protection; moderation hooks for chat UGC | [server-operations.md](./server-operations.md) |
| **Reconnect / AFK** | Spec in [automated-cantor.md](./automated-cantor.md); engine keeps seat by `playerId` | Explicit disconnect grace timer; abandoned lobby TTL sweeper | [lobbies-and-matchmaking.md](./lobbies-and-matchmaking.md) |
| **Feature flags** | — | Incomplete mechanics gated for staged rollout | [release-engineering.md](./release-engineering.md) |
| **Sprites / UI** | Stub client; asset path contracts in [implementation.md](./implementation.md) | Pixel Lab delivery + loader in client | [implementation.md](./implementation.md) |

---

## Severity summary

| Priority | Gap | Why it blocks ship |
| --- | --- | --- |
| **P0** | Platform token validation + game session | Without it, lobbies are spoofable |
| **P0** | Matchmaking beyond `dev-lobby` | Cannot run real concurrent matches |
| **P0** | FB Instant / Reddit embed + CORS/WSS allowlists | Players cannot reach game from platforms |
| **P1** | CI build + deploy runbooks | Repeatable staging/prod promotion |
| **P1** | Multi-instance sticky sessions | Scale past one Node process |
| **P2** | Redis / Postgres | Nice for crash recovery and accounts; in-memory OK for early staging |
| **P2** | Full observability stack | Required before large traffic |

---

## Related design authority

| Topic | Doc |
| --- | --- |
| Phase machine & Cantor | [automated-cantor.md](./automated-cantor.md) |
| Rules & win conditions | [rules.md](./rules.md) |
| Platform product shape | [platform.md](./platform.md) |
| Local dev & protocol | [implementation.md](./implementation.md) |