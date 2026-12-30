# Role mechanics reference (v1)

Authoritative behavior table. **Minister** = `constable`. **Witch Hunter** = `witchfinder`. Citizens = **Wayfarer** / **Doubter** (same rules).

**8-player deal:** 2 Witch, 1 Minister, 2 random specialties, 3 citizen slots (wayfarer + doubter shuffle).

**Rollout tracker:** [mechanics-rollout.md](./mechanics-rollout.md)

| `role_id` | Display | Faction | What they do | Implementation |
| --- | --- | --- | --- | --- |
| `wayfarer` | Wayfarer | Pilgrim | Day vote only | Shipped |
| `doubter` | Doubter | Pilgrim | Same as Wayfarer (flavor) | Shipped in citizen slots |
| `constable` | Minister | Pilgrim | Night **accuse** one player; if witch → burn; else private wrong-guess note | Shipped |
| `herbalist` | Sister of Salves | Pilgrim | Night protect one (or skip) | Shipped |
| `seer` | Seer | Pilgrim | Night inspect → **hint** (3-cycle per role; gibberish for herbalist/witch/nymph) | Shipped |
| `witchfinder` | Witch Hunter | Pilgrim | **Round 2+** separate shot; right kills witch, wrong hunter dies | Shipped |
| `elder` | Elder | Pilgrim | Day vote weight **2** (progress bar uses weighted totals) | Shipped |
| `confessor` | Confessor | Pilgrim | Optional inspect → hint; target sees confessor face | Shipped |
| `witch` | Witch | Coven | Coven kill vote → one kill/night | Shipped |
| *(pool others)* | … | Pilgrim/Coven | See [roles.md](../roles.md) | Planned |

**Hints:** `packages/shared/src/seer-hints.ts` — Seer and Confessor share `nextSeerHint()` ([hints-table.md](./hints-table.md)).

**Graveyard:** eliminated players see **"You died! You're in the graveyard."** and dead-only chat.

**Deck v2 (shipped):** `WITCH_HUNT_DECK_VERSION=v2` — 2 good specialty, 2 pilgrim, 2 blind pilgrim-side specialty, 2 witch; see [mechanics-rollout.md](./mechanics-rollout.md).