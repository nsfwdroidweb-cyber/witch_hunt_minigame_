# Witch Hunt

A witch-themed social deduction game for **Facebook / Reddit** (server-hosted, automated Cantor)—same core as **Mafia** / **Werewolf**, with pilgrim teens in a sanctum room. **No human host, no tabletop mode.**

**Art (v1):** Teen/role sprites come from **Pixel Lab** (external pipeline). This repo ships **gameplay scaffolding**—stub circle rendering, not generated pixel art.

## Quick start (developers)

```bash
npm install
npm run build -w @witch-hunt/shared
npm run dev          # match server :8787, Vite client :5173
npm test
```

Open 8 browser tabs with unique `?playerId=` / `?name=` query params, click **Ready**, and play through Night/Day. Details: [docs/implementation.md](docs/implementation.md).

### Bot simulation (server required)

Build shared + server, then run the match server on **`:8787`** before WebSocket soak scripts:

```bash
npm run build -w @witch-hunt/shared && npm run build -w @witch-hunt/server
PORT=8787 npm run start -w @witch-hunt/server   # or: npm run dev -w @witch-hunt/server
```

| Script | What it does |
| --- | --- |
| `npm run sim:bots` | Full in-process engine game (no HTTP) |
| `npm run sim:ws-bots` | One 8-bot match over WebSocket against the live server |
| `npm run sim:soak` | Multi-match soak (`SOAK_ITERATIONS`, default 10) |

Details, reports, and the manual UI return path: [docs/simulation-soak.md](docs/simulation-soak.md). After **game over**, the client auto-returns to the lobby browser (~6s); see [docs/lobbies-and-matchmaking.md](docs/lobbies-and-matchmaking.md).

| Package | Path |
| --- | --- |
| Shared types + match engine | `packages/shared` |
| WebSocket server | `packages/server` |
| Dev client shell | `packages/client` |
| FB adapter (stub) | `packages/embed-facebook` |
| Reddit adapter (stub) | `packages/embed-reddit` |

## Documentation

### Ship & operations

| Doc | Contents |
| --- | --- |
| [docs/production-readiness-inventory.md](docs/production-readiness-inventory.md) | **Gap analysis** — have vs missing for production |
| [docs/architecture.md](docs/architecture.md) | **System diagram**, package mapping, scale model |
| [docs/lobbies-and-matchmaking.md](docs/lobbies-and-matchmaking.md) | **8p lobby** states, queue, reconnect, TTL |
| [docs/server-operations.md](docs/server-operations.md) | **MatchRoom** ops, scale, timers, rate limits |
| [docs/packaging-and-build.md](docs/packaging-and-build.md) | **Build order**, artifacts, env vars, Docker sketch |
| [docs/deployment.md](docs/deployment.md) | **Ship checklist**, staging/prod, FB & Reddit paths |
| [docs/release-engineering.md](docs/release-engineering.md) | **Branches**, semver, CI gates, rollback |

### Game design & engineering

| Doc | Contents |
| --- | --- |
| [docs/rules.md](docs/rules.md) | Win conditions, secrecy, **online night transforms**, phases |
| [docs/automated-cantor.md](docs/automated-cantor.md) | Automated Cantor — timers, votes, state machine |
| [docs/platform.md](docs/platform.md) | **Facebook / Reddit embed**, server authority, hosting |
| [docs/implementation.md](docs/implementation.md) | **Monorepo**, run locally, protocol, Pixel Lab hooks |
| [docs/simulation-soak.md](docs/simulation-soak.md) | **`sim:bots` / `sim:ws-bots` / `sim:soak`**, chat/name limits |
| [docs/design/mechanics-rollout.md](docs/design/mechanics-rollout.md) | **Phased mechanics** (Sky slices A/B/C), deck v2 |
| [docs/design/role-player-briefings.md](docs/design/role-player-briefings.md) | **Match journal** copy per role (`role-briefing.ts`) |
| [docs/design/hints-table.md](docs/design/hints-table.md) | **Seer / Confessor** inspect hints (`seer-hints.ts`) |
| [docs/gameplay.md](docs/gameplay.md) | Sanctum setting, setup, night sequence |
| [docs/roles.md](docs/roles.md) | **Teen avatars** and full **role list** |
| [docs/level-design.md](docs/level-design.md) | **Sanctum level architecture**, day/night/dawn |
| [docs/character-design.md](docs/character-design.md) | **Pixel character** specs & sprite structure |
| [docs/design/character-seat-angles.md](docs/design/character-seat-angles.md) | **Seat → facing** brief for Pixel Lab (8 circle angles) |
| [docs/camera-perspective.md](docs/camera-perspective.md) | Map camera angle & circle layout |
| [docs/strategies.md](docs/strategies.md) | Pilgrim, Coven, and power-role tactics |
| [assets/reference/witch-lair-room.jpg](assets/reference/witch-lair-room.jpg) | Room art reference |

### Design references (art & platform)

| Doc | Contents |
| --- | --- |
| [docs/design/references/roles.md](docs/design/references/roles.md) | Per-role visual direction (full roster) |
| [docs/design/references/roles-8p-deck.md](docs/design/references/roles-8p-deck.md) | **v1 ship deck** art focus (4 role types) |
| [docs/design/references/teens.md](docs/design/references/teens.md) | T01–T12 pilgrim pixel direction |
| [docs/design/references/room.md](docs/design/references/room.md) | Sanctum day/night art bible |
| [docs/design/references/social-games-platform.md](docs/design/references/social-games-platform.md) | FB/Reddit, server, chat, multiplayer |
| [docs/design/references/ui-style-guide.md](docs/design/references/ui-style-guide.md) | Medieval pixel UI → screens |
| [assets/reference/ui-medieval-kit.png](assets/reference/ui-medieval-kit.png) | UI kit reference |
| [assets/reference/ui-buttons-kit.png](assets/reference/ui-buttons-kit.png) | Buttons / settings UI kit |

**v1 lobby:** fixed **8 players** (4 Wayfarer + Sister of Salves + Seer + 2 Witch); server **random** secret roles and **distinct** teen avatars (T01–T12) per match at Deal—no lobby pick.

## Sources (research)

Rules synthesis from the public-domain social deduction lineage (Davidoff’s Mafia, Plotkin’s Werewolf rules), plus structured role abilities from published party-game references (e.g. Mafia: Vendetta). Witch Hunt is a thematic reskin for implementation in this repository—not a commercial product.
