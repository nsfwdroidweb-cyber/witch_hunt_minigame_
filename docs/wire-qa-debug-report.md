# Wire QA debug pass (client shell)

## Fixed

1. **Vite 403 serving `index.html`** — `packages/client/vite.config.ts` now includes the client package root in `server.fs.allow` (alongside `assets`), so the dev server can read `index.html` and client sources outside `assets/`.

2. **`hidden` ignored on kit buttons / chat stack** — `.kit-btn` and `.chat-stack` set `display: flex`, which overrode the HTML `[hidden]` attribute. Added a global `[hidden] { display: none !important; }` so `#lobby-create-btn` stays hidden without `?dev=1` and `#shell-chat-stack` hides in-match.

3. **Dev Create + Play joined wrong lobby** — `refreshLobbyList()` always reset `selectedLobbyId` and auto-selected the first row. It now accepts an optional preferred lobby id (used after Create) and selects that row when present.

4. **Shell Back in match view** — `shellBackBtn` click handler now handles `currentShell === "match"`: confirm leave, close WS, clear lobby session/query params, return to lobby browser via `leaveMatchToLobbyBrowser()`.

5. **Vote rail overflow** — `.match-rail` is a flex column with `min-height: 0`; `.vote-rail` and `.vote-seat-list` scroll inside the rail so Confirm/Abstain stay reachable without overlapping the viewport.

## Verified

- `npm test` (repo root)
- Vite dev on port **5178**: `npm run dev -w @witch-hunt/client -- --port 5178` → HTTP 200 for `/`

## Remaining / follow-ups

- Match shell still has no dedicated in-layout Back control by design; leave is only via shell chat Back when that stack is visible (should not appear in-match after `[hidden]` fix).
- Dev **Create** remains `?dev=1` only; production players use listed lobbies only.
- No automated Playwright/visual regression for lobby/chat z-index or vote rail yet.

## Artifact suggestions

- Screenshot matrix: intro / name / lobby (Play+Cancel unobstructed) / day vote (actions visible, list scrolled).
- Short screen recording: dev Create → Play joins created lobby; match-phase vote on a narrow viewport.
- CI smoke: curl `http://127.0.0.1:5178/` after starting Vite with the same `fs.allow` config.