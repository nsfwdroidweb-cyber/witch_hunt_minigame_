# Simulation & soak testing

## Prerequisites

```bash
npm run build -w @witch-hunt/shared
npm run build -w @witch-hunt/server
PORT=8787 npm run start -w @witch-hunt/server   # or: npm run dev -w @witch-hunt/server
```

`sim:ws-bots` and `sim:soak` expect that server on **`:8787`** (override with env if your `PORT` differs). `sim:bots` does not need HTTP.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run sim:bots` | In-process engine full game (no HTTP) |
| `npm run sim:ws-bots` | One 8-bot WS match against live server |
| `npm run sim:soak` | **10** consecutive matches (env `SOAK_ITERATIONS`), new lobby each time; iteration 3 = mid-game `bot-3` leave; iteration 1 = chat moderation probe |

Reports default to `/opt/cursor/artifacts/ws-bot-game-report.json` and `multi-match-soak-report.json`.

Soak **pass** means the match reached `ended` with no fatal server errors (benign bot races like `vote_locked` / `wrong_step` are ignored). See `game-flow-soak-findings.md` on the agent artifact path for a full 10-run report.

## Manual UI path

1. `npm run dev` (client `:5173`, `?dev=1` optional).
2. Intro **Play** → name (2–20 chars) → lobby browser → join → play → game over → auto-return to lobby browser (~6s).

## Name & chat limits

- **Display name:** 2–20 characters (`DISPLAY_NAME_MAX`), charset + blocklist (`validateDisplayName`).
- **In-match / universal chat:** 500 chars max, same blocklist (`validateChatText`).