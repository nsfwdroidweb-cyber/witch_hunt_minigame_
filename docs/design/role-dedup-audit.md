# Role duplicate & overlap audit

**Purpose:** Find roles that duplicate mechanics or docs, and decide **keep vs remove from decks** (not necessarily delete `role_id` from the roster).

**Authority:** `packages/shared/src/constants.ts` (`RoleId`), `packages/shared/src/match/deal.ts` (pools), [roles.md](../roles.md).

**Headline:** There are **24** distinct `role_id`s in code. Several docs still say **23** because **Village Hag** was omitted from the art roster index. There are **no two roles sharing the same `role_id` or display title**—duplication is **mechanical overlap** and **deck rules not enforced**.

---

## Roster inventory (24 roles)

| Bucket | `role_id` | Display | In default v3 deal? |
| --- | --- | --- | --- |
| Citizen flavor | `wayfarer`, `doubter` | Wayfarer, Doubter | Pilgrim filler |
| Citizen power | `village_hag` | Village Hag | **Always** |
| Pilgrim protect | `herbalist`, `bulwark`, `nymph` | Sister of Salves, Bulwark, Nymph | Pool (v1 also has `nymph`) |
| Pilgrim info | `two_witness` | Two-by-Two Witness | Pool |
| Pilgrim law | `constable`, `witchfinder` | Minister, Witch Hunter | Minister fixed (v3); Hunter pool |
| Pilgrim leaders | `seer`, `elder`, `binder`, `confessor` | Seer, Elder, Stockade Binder, Confessor | Pool |
| Coven core | `witch` | Witch | **Always ×2** |
| Coven +1 | `pretender` | False Convert | v3/v2 roll |
| Coven adepts | `hex_thief`, `matriarch`, `black_scribe`, `false_witness`, `mad_prophet`, `mourning_witch`, `mesmerist` | … | v3 one adept |
| Neutral | `lone_heretic`, `rival` | Lone Heretic, Rival Cultist | Not in 8p decks |

---

## A. Intentional duplicates (keep both `role_id`s)

| Pair | Verdict | Notes |
| --- | --- | --- |
| **Wayfarer / Doubter** | **Keep both** | Same rules ([role-mechanics-v1.md](./role-mechanics-v1.md)); Doubter is flavor for citizen slots. **Optional:** deal only `wayfarer` in pilgrim filler to reduce player confusion—keep `doubter` for events/larger tables. |
| **Minister / `constable`** | **Keep `constable` id** | Display “Minister” only; not a second role. |
| **False Convert / `pretender`** | **Keep `pretender` id** | One role; naming in UI is False Convert. |
| **Legacy Psycho → Mad Prophet** | **No second role** | [roles.md](../roles.md#legacy-name-map) only. |

---

## B. Doc bugs (fix wording, not roles)

| Issue | Fix |
| --- | --- |
| **23 vs 24 roles** | Add `village_hag` to roster totals in [references/roles.md](./references/roles.md) and [roles.md](../roles.md) (**24** secret roles + optional neutrals wording). |
| **“One leader per game”** | Stated in [roles.md](../roles.md) but **not enforced** in `buildV1RoleDeck` / `V2_GOOD_SPECIALTY_POOL`—you can deal **Seer + Confessor** (or Seer + Elder) in one match. |
| **Leader “investigate or kill”** | [roles.md](../roles.md) tables; engine has **inspect-only** Seer/Confessor and **day shot-only** Witch Hunter—[role-counters.md](./role-counters.md) already notes gaps. |
| **Minister “kill at night”** in roles table | Engine: **accusation** (faction burn at dawn)—align copy with [ability-button-schedule.md](./ability-button-schedule.md). |

---

## C. Mechanical overlap clusters

### C1. Night investigation (too many in one 8p draw)

| `role_id` | What it does (target) | Status |
| --- | --- | --- |
| `seer` | Hint, once/match | Shipped |
| `confessor` | Hint + confessor face | Shipped |
| `black_scribe` | Hint (coven) | Shipped |
| `binder` | Investigate + bind | Not implemented |
| `two_witness` | Pair faction nod | Not implemented |

**Problem:** `V1_SPECIALTY_POOL` and `V2_GOOD_SPECIALTY_POOL` mix **leaders** (`seer`, `elder`, `binder`, `confessor`, `witchfinder`) with **non-leaders** (`herbalist`, `bulwark`, `two_witness`). Two random draws can stack **two leaders** or **Seer + Confessor** (near-duplicate UX).

| Recommendation | Action |
| --- | --- |
| **Keep** | `seer`, `confessor`, `black_scribe`, `two_witness` on roster |
| **Enforce** | Split pools: `V3_GOOD_SPECIALTY_POOL` (herbalist, bulwark, two_witness, witchfinder, elder) vs `PILGRIM_LEADER_POOL` (pick **at most 1** per deck: seer **or** confessor **or** binder—or document witchfinder as leader) |
| **Defer** | `binder` until bind is implemented; keep off 8p until then |
| **Remove from pools (not roster)** | Do not draw **seer + confessor** in the same match |

---

### C2. Extra kills (coven)

| `role_id` | Kill mode | Status |
| --- | --- | --- |
| `witch` ×2 | Shared coven majority | Shipped |
| `mad_prophet` | Solo kill any living | Shipped |
| `mourning_witch` | Solo kill non-Wayfarer filter | Not implemented |
| `rival` | Second faction kill | Not implemented |

**Problem:** `mourning_witch` and `mad_prophet` are both “**+1 kill outside consensus**” with different filters. In a small table, two extra-kill adepts swing parity hard.

| Recommendation | Action |
| --- | --- |
| **Keep** | `witch`, `mad_prophet` |
| **Keep on roster, remove from `V3_BAD_SPECIALTY_POOL`** | **`mourning_witch`** — reserve for 10+ or “heavy coven” tables; avoid pairing with `mad_prophet` in one deck |
| **Keep optional** | `rival` for alternate game mode only |

---

### C3. Protection / save

| `role_id` | Effect | Status |
| --- | --- | --- |
| `herbalist` | Salve one kill (coven + prophet on same seat) | Shipped |
| `bulwark` | Take kill for another | Not implemented |
| `nymph` | Seduce: no act / no kill until dawn | Not implemented |

**Problem:** Three “save one seat” patterns in specialty pools; only salve is shipped.

| Recommendation | Action |
| --- | --- |
| **Keep in 8p pool** | **`herbalist`** (primary) |
| **Keep roster, lower 8p weight** | **`bulwark`** — distinct (dies instead); add when implemented |
| **Remove from `V1_SPECIALTY_POOL`** | **`nymph`** — strong overlap with salve + hex order drama; classic role but crowded in 8p. **Keep** for v2/v3 pool if you want seduce in rotation, not alongside herbalist in the same deck |

---

### C4. Witch elimination (pilgrim)

| `role_id` | How it removes coven | Status |
| --- | --- | --- |
| `constable` | Night accuse → **any coven faction** burns at dawn | Shipped |
| `witchfinder` | Day shot → **`role_id === witch` only** | Shipped |

**Not duplicates**—Minister catches adepts; Hunter only the card Witch. **Keep both**; Minister fixed in v3, Hunter from pool.

---

### C5. Coven disruption (distinct if implemented)

`hex_thief`, `matriarch`, `false_witness`, `mesmerist` — different targets (block, silence, smear, vote steer). **Keep all** on roster; one adept per v3 deal is correct.

---

## D. Recommended removals (deck pools only)

Summary of what to **stop dealing** in default 8p (keep `role_id` in code and art bible):

| `role_id` | Remove from | Reason |
| --- | --- | --- |
| `mourning_witch` | `V3_BAD_SPECIALTY_POOL` | Overlaps `mad_prophet` extra kill |
| `nymph` | `V1_SPECIALTY_POOL` (optional: all 8p pools) | Overlaps protect layer until implemented |
| `binder` | Already not in v3 path | Unimplemented investigate+bind overlaps Seer |
| *(rule)* | Any pool combining 2+ of `seer`, `confessor`, `elder` as “leaders” | Violates documented one-leader rule |

**Do not remove:** `doubter` (flavor), `pretender`, `black_scribe`, `mad_prophet`, `village_hag`.

---

## E. Next engineering steps (if Sky agrees)

1. Split `V2_GOOD_SPECIALTY_POOL` into **specialist** vs **leader** pools; deal **0–1** leader + **0–1** specialist for the two random good slots (v1) or align v3 good specialty with leader mutex.
2. Remove `mourning_witch` (and optionally `nymph` from v1) from pool arrays in `deal.ts`.
3. Update [roles.md](../roles.md) roster count **24** and Minister/Seer ability lines to match engine.
4. Regenerate or annotate [references/roles.md](./references/roles.md) index with `village_hag` and “in v3 deck” column.

---

## F. Quick reference: keep vs drop from 8p

| Keep in 8p rotation | Drop from 8p pools (keep in roster) |
| --- | --- |
| witch×2, village_hag, constable (v3), wayfarer/doubter filler, herbalist, seer **xor** confessor **xor** elder (pick one leader rule), witchfinder, black_scribe, mad_prophet, pretender, other adepts one-at-a-time | mourning_witch, nymph (if tightening), binder until shipped, rival/lone_heretic until modes exist |