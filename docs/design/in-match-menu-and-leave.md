# In-match menu (cog) — Resume & Leave

**Status:** Server v1 — disconnect = leave; client cog (Resume / Leave) on `#shell-match`  
**Audience:** Sky / eng — replaces shell **Back** as the primary “exit match” pattern once in play.

### v1 reconnect policy

**No reconnect.** If a player’s WebSocket drops (tab close, network loss, device sleep), they are **gone** — same as **Leave**. The seat vacates (lobby) or leaves play (`alive: false`, win rechecked). A new session must join as a new player if the lobby is still open.

---

## Placement & UX

- **Settings** (`btn-settings.png`) in the **phase banner** top-right — not overlaying the chat rail (replaces the old floating cog).
- Opens a small sheet/modal with two actions:
  - **Resume** — closes the menu only. **Does not pause** timers, night steps, or votes; the match keeps running.
  - **Leave** — opens a **confirm** dialog (“Leave this match?”) → **Stay** or **Leave match** (same as disconnect).

Lobby browser / intro settings (display name) stay separate.

**Product (Sky):** Cog is visible whenever the player is **in game** (joined lobby through match end): top-right on `#shell-match`, including waiting for 8/8.

**Leave line (public Cantor):** `[display name] [role display name] has left the game.` — not silent. Sprite vanishes from the circle (`teenId` cleared server-side).

---

## Leave — authoritative rules (Sky)

When a seated player **Leaves**:

1. Their seat is **removed from active play** (no more votes, night actions, or chat as that seat). Treat like a **forfeit / walked out** unless reconnect policy says otherwise.
2. **Faction math** uses remaining **active** players (alive + still seated). Win checks run immediately after leave.

| Who left | Effect on game |
| --- | --- |
| **Witch** (`role_id` `witch`) | Coven loses one active witch (e.g. 2 → 1). Game continues. |
| **Both witches** left or eliminated | **Pilgrims win** (no Coven left). Same as `coven === 0` today. |
| **Pilgrim** (any non-Coven role in deck) | Match continues **without** that player’s role in play—one fewer pilgrim for votes, parity, and night targets. |
| **Coven kills all pilgrims** | **Coven win** (elimination end state; align with [rules.md](../rules.md) parity vs last-pilgrim — see §Engine). |

**Not in scope for Leave:** re-dealing roles, replacing the player with a bot, or pausing the table for others.

---

## Engine mapping (today vs needed)

**Today (`packages/shared/src/win.ts`):**

- Pilgrim win: `coven === 0` (all Coven eliminated).
- Coven win: `coven >= pilgrim` (**parity** among **alive** seats with roles).

**Needed for Leave:**

- `leaveMatch(playerId)` (or `seat.status = 'departed'`) that:
  - Clears `playerId` / marks seat inactive,
  - Excludes departed seats from `countActiveByFaction` (same as dead for win math unless rules say otherwise),
  - Re-runs `checkWin()` and broadcasts snapshot + Cantor line if game ends.
- **Witch count:** leaving witch decrements coven like a night kill without revealing role to others unless design wants a public “X left the circle” line.
- **Pilgrim leave:** decrement pilgrim pool; no automatic pilgrim win.

**Clarify with design:** Coven win on “all pilgrims dead” vs parity only — engine currently uses parity; Sky also described **all pilgrims eliminated** as coven win (consistent if `pilgrim === 0` ⇒ coven win; add that branch if not redundant with parity).

---

## Wire protocol

- **Disconnect:** `handleDisconnect` on WS `close` → `MatchEngine.playerDeparted`.
- **Explicit leave (cog):** `{ type: "leave_match" }` → same path.
- Cantor: `{name} {ROLE_DISPLAY[role]} has left the game.` then win check if applicable.

---

## Related

- [rules.md](../rules.md) — win conditions  
- [automated-cantor.md](../automated-cantor.md) — phase flow  
- [docs/wire-qa-debug-report.md](../wire-qa-debug-report.md) — shell Back leave (temporary); cog should become canonical in-match exit