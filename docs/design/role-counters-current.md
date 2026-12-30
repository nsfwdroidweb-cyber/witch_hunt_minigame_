# Role counters — current build (Dec 2025)

Living matrix for the **20-role roster** (+ Village Hag). Removed from code: `pretender`, `hex_thief`, `black_scribe`, `mesmerist`. Default deck: **v3** (`buildV3RoleDeck`).

**Legend:** **S** = shipped in engine/UI · **NI** = not implemented (design only) · **—** = no interaction

---

## Win & elimination channels

| Channel | Faction filter | When | Status |
| --- | --- | --- | --- |
| Day circle vote | Any living (not cast-out immune) | Weighted majority burn; tie → no burn | **S** |
| Coven kill | Non-coven targets (majority among witches + adepts who vote) | End of night | **S** |
| Mad Prophet wild stroke | Any except self; not cast-out immune | End of night; salve blocks if same seat | **S** |
| Minister accusation | `coven` faction | Once/match night; burn at dawn | **S** |
| Witch Hunter shot | `role_id === witch` only | Vote day 2+; wrong → hunter dies | **S** |
| Village Hag cast-out | Any (once/match after vote) | Immune until dawn; removed dawn if still out | **S** |
| Minister / Hunter vs immune | — | Blocked; private note (Minister) | **S** |
| Herbalist salve | Coven + prophet on **same seat index** | Blocks that kill; wasted-salve cantor if no strike aimed there | **S** |

---

## Vote control (silence vs bind)

| Role | Faction | Night action | Day effect | Night effect (bound only) | Status |
| --- | --- | --- | --- | --- | --- |
| **Coven Mother** | Coven | Silence target or pass | Named at dawn; **no circle vote** that vote day; chat OK | — | **S** |
| **Stockade Binder** | Pilgrim | Iron cuffs: investigate + bind if target is **coven faction** | Named at dawn if bound; **no circle vote** | **No night actions** until next dawn | **S** |
| **False Witness** | Coven (+1 masquerade) | Listen coven chat; no kill vote | Blends in day vote (coven faction) | — | **S** |

---

## Pilgrim roles

| `role_id` | Display | Primary power | Vs coven kill | Vs day burn | Counters them (high level) | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `wayfarer` | Wayfarer | Vote | Dies | Dies | — | **S** |
| `doubter` | Doubter | Vote (flavor) | Same as Wayfarer | Same | — | **S** |
| `village_hag` | Village Hag | Cast-out after vote (1×) | Immune window | — | Mis-cast wastes charge | **S** |
| `herbalist` | Sister of Salves | Salve 1×/match | Blocks one strike on salved seat | — | — | **S** |
| `bulwark` | Bulwark | Bodyguard (design) | — | — | — | **NI** |
| `nymph` | Nymph | Seduce (design) | — | — | — | **NI** |
| `two_witness` | Two-by-Two Witness | Pair faction nod | — | — | — | **NI** |
| `constable` | Minister | Night accusation 1× | — | Burns coven at dawn if right | Wrong guess wastes charge | **S** |
| `seer` | Seer | Investigate 1×/match | — | — | Coven garble on scan | **S** |
| `witchfinder` | Witch Hunter | Day shot vs `witch` | — | — | Adepts survive shot | **S** |
| `elder` | Elder | Vote weight 2 | — | — | Silenced/bound drop weight to 0 | **S** |
| `binder` | Stockade Binder | Cuffs + bind coven | Bound witch skips kill vote | — | Wrong cuff = hint only | **S** |
| `confessor` | Confessor | Investigate + face reveal | — | — | Coven garble on scan | **S** |

---

## Coven roles

| `role_id` | Display | Primary power | In coven kill vote? | Solo kill? | Status |
| --- | --- | --- | --- | --- | --- |
| `witch` | Witch | Shared kill vote | **Yes** | — | **S** |
| `matriarch` | Coven Mother | Silence next vote day | **Yes** | — | **S** |
| `false_witness` | False Witness | Masquerade +1 | **No** | — | **S** |
| `mad_prophet` | Mad Prophet | Wild stroke | **No** | **Yes** (any living, salve-aware) | **S** |
| `mourning_witch` | Mourning Witch | Filtered kill (design) | **Yes** (design) | Design: non-Wayfarer | **NI** |

---

## Neutral (roster only)

| `role_id` | Display | Status |
| --- | --- | --- |
| `lone_heretic` | Lone Heretic | **NI** |
| `rival` | Rival Cultist | **NI** |

---

## Investigator hint rule (Seer / Confessor / Binder)

| Target faction | What the pilgrim investigator sees |
| --- | --- |
| **Pilgrim** | Readable 3-cycle hint for target `role_id` (see [hints-table.md](./hints-table.md)) |
| **Coven or neutral** | **Generic garble** (3 lines) — not the role’s readable cycle |
| `herbalist` / `witch` / `nymph` | Special role gibberish if ever read via `nextSeerHint` (legacy path) |

**Note:** `false_witness` readable lines in the hints file are for reference/flavor; a **Seer scan on a living False Witness shows generic coven garble**, not those three lines.

---

## Default v3 deck composition

| Slot | Content |
| --- | --- |
| Fixed | 2× Witch, Minister, Village Hag |
| +1 coven | Mad Prophet, Coven Mother, Mourning Witch, **or** False Witness |
| Good specialty | 1× (or 2× if False Witness dealt) from pilgrim specialty pool |
| Fillers | 2× Wayfarer / Doubter (or 1× if False Witness layout) |

**v2 experiment:** 2 witch, Hag, False Witness, 2 specialties, 2 pilgrims — no Minister.