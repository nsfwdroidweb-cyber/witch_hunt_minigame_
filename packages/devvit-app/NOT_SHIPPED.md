# Not shipped in Witch Hunt Minigame (Devvit upload)

The Reddit submission is **Graveyard Run only**. The following exist in the repository for monorepo continuity but are **not** part of the upload:

- `src/server/routes/api.ts` and match/lobby/chat core under `src/server/core/` (except `post.ts` used by menu/triggers)
- `src/client/` React match UI, chat panels, and transport (Vite may compile stubs; `copy-graveyard-minigame.mjs` replaces `splash.html` / `game.html` and removes `default.js` / `game.js` from `dist/client`)
- `permissions` in `devvit.json` — no Redis or realtime for this app version

Re-enabling multiplayer or chat would require a separate app review (UGC / live chat).