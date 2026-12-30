# Witch Hunt Minigame (Reddit Devvit)

This repository builds **Witch Hunt Minigame** for Reddit: a **single-player**, **inline** graveyard duel (run, jump, cast fireballs, dodge the Minister’s beams). There is **no multiplayer**, **no lobby**, **no chat**, **no payments**, and **no user-generated content**.

## What ships to Reddit

| Piece | Description |
| --- | --- |
| **Client** | Static Graveyard Run page (`packages/client/public/witch-play/`) → `dist/client/graveyard/` |
| **Server** | Post creation only (mod menu + install trigger). No `/api/match/*`, no `/api/global/chat`. |
| **Devvit app** | `packages/devvit-app` — `devvit.json` app id **`witch-hunt-online`** |

Player-facing listing text: `packages/devvit-app/REDDIT_PUBLISH_README.md` and `packages/devvit-app/assets/reddit/LISTING.txt`.

## Controls

- **Keyboard:** A/D move, W or Space jump, E cast, **Sound on / Sound off** (all music + SFX).
- **Touch:** on-screen buttons when playing (mobile).

## Build and upload (developers)

Node **22+**. Windows step-by-step: [`packages/devvit-app/FRESH_START_WINDOWS.md`](packages/devvit-app/FRESH_START_WINDOWS.md).

```bash
npm install
npm run build:devvit          # monorepo root
cd packages/devvit-app
npm run login
npm run deploy                # requires [minigame-upload] OK
npm run launch                # upload + publish for review
```

## Monorepo layout (this checkout)

| Path | Role for **this** Devvit release |
| --- | --- |
| `packages/client/public/witch-play/` | **Minigame source** (ships) |
| `packages/devvit-app/` | **Reddit bundle** (ships) |
| `packages/shared`, `packages/server`, `packages/client/src` | Shared engine / web client for a **separate** full-game product — **not** included in the Reddit minigame upload |

Older design docs under `docs/` describe the full 8-player social-deduction game. They are **not** part of the minigame Devvit submission.

## Privacy and terms

- https://witchhuntonline.duckdns.org/privacy/
- https://witchhuntonline.duckdns.org/terms/