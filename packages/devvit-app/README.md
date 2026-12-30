# Witch Hunt Minigame — Reddit Devvit (`witch-hunt-online`)

Single-player **Graveyard Run** custom post: static HTML/JS client, minimal server (create post only).

**Not shipped in this app:** lobby, seats, realtime match, match chat, global chat, Redis gameplay, or external chat bridges.

## Prerequisites

- Node **22+**
- `devvit login`
- Moderated playtest subreddit (&lt;200 members), e.g. **r/PlayWitchHuntOnline**

## Commands

```bash
# From monorepo root
npm install
npm run build:devvit

# From this package
npm run login
npx devvit whoami
npm run playtest:dry     # build only
npm run deploy           # build + minigame assert + devvit upload
npm run dev -- r/YourSub # playtest
npm run launch           # deploy + devvit publish
```

Upload is blocked unless `scripts/assert-minigame-upload.mjs` passes (Graveyard client only).

## Layout

| Path | Role |
| --- | --- |
| `devvit.json` | App **`witch-hunt-online`**, entrypoints `splash.html` / `game.html` |
| `../client/public/witch-play/` | Minigame source (copied to `dist/client/graveyard/` on build) |
| `src/server/index.ts` | **Menu + install trigger only** |
| `REDDIT_PUBLISH_README.md` | Text for Reddit developer portal |
| `assets/reddit/` | Listing images and `LISTING.txt` |
| `FRESH_START_WINDOWS.md` | Full Windows clone → upload flow |

## Server routes (shipped)

| Route | Purpose |
| --- | --- |
| `POST /internal/menu/post-create` | Mod: create minigame post |
| `POST /internal/triggers/on-app-install` | Optional install post |

No public `/api/*` gameplay or chat routes are mounted.

## Unshipped source (archive)

Files under `src/server/routes/api.ts`, `src/server/core/match-*`, `src/server/core/web-global-chat.ts`, and React `src/client/*` remain for monorepo history but are **not imported** by `src/server/index.ts` and are **not** in the uploaded client after the graveyard copy step. See [`NOT_SHIPPED.md`](./NOT_SHIPPED.md).

## Docs

- [FRESH_START_WINDOWS.md](./FRESH_START_WINDOWS.md)
- [../../docs/deployment.md#reddit-devvit-path](../../docs/deployment.md#reddit-devvit-path)