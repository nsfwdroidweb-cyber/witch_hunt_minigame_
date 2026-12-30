# Mechanics rollout (phased)

Sky’s design notes broken into shippable slices. **Current code branch:** `cursor/witch-hunt-docs-4676`.

## Phase A — copy & table stakes *(this slice)*

| Item | Spec | Status |
| --- | --- | --- |
| Graveyard rail | **"You died! You're in the graveyard."** + graveyard-only chat | Shipped |
| Doubter | Same mechanics as Wayfarer; can appear in citizen slots | Shipped in deal |
| Witch Hunter rename | Display **Witch Hunter** (`witchfinder` id) | Shipped |
| Seer hints | Inspect → hint string; 3 per role, cycle; gibberish for herbalist/witch/nymph | Shipped |
| Minister | Night **accusation** (not kill power): wrong → private note; right → witch burned | Shipped |
| Elder | Day vote weight **2** (vote progress uses weighted totals) | Shipped |
| Witch Hunter shot | **Round 2+ vote day only**, separate from 8/8 pile-on; right → witch dies; wrong → hunter dies | Shipped |

## Phase B — investigators & neutral deck

| Item | Spec | Status |
| --- | --- | --- |
| Confessor | Optional inspect → hint table; **target sees confessor’s teen face** | Shipped |
| Deck v3 (default) | 2 witch, Minister, Village Hag, 1 good + 1 coven specialty, 2 pilgrim | Shipped (`buildV3RoleDeck`, default env) |
| Deck v2 | Pretender experiment — no Minister | Shipped (`WITCH_HUNT_DECK_VERSION=v2`) |
| Role chat briefings | Description + voting notes in private match journal | Shipped (`role-briefing.ts`) |

**Docs / UI alignment:** match journal strings → [role-player-briefings.md](./role-player-briefings.md); inspect hints → [hints-table.md](./hints-table.md); post-match lobby browser → [lobbies-and-matchmaking.md](../lobbies-and-matchmaking.md#join-and-seat-rules) (`#shell-lobby`, ~6s after `phase === ended`).

## Phase D — ability button UX *(design first)*

| Item | Spec | Status |
| --- | --- | --- |
| Ability button schedule | Per-role table: when button shows, action, chat copy, one-shot vs repeat; witches = coven kill vote only | [ability-button-schedule.md](./ability-button-schedule.md) |
| Unified ability chrome | Ability button above portrait grid; arm + portrait vs vote tap; `ability_arm` → journal | Shipped (v1 roles in `ability-ui.ts`) |
| Village Hag one-shot | One cast-out per match; pass does not consume | Shipped (`hagCastConsumed`) |

### Deck v2 (target composition)

| Slot | Count | Notes |
| --- | ---: | --- |
| Coven | 2 | Always witch (expand to other coven roles later) |
| Good specialty | 2 | e.g. herbalist, seer, elder, bulwark |
| Pilgrim filler | 2 | wayfarer and/or **doubter** |
| Pilgrim-side “blind” specialty | 2 | pretender-style; cannot see witches; not coven |

Full role behaviors: [role-mechanics-v1.md](./role-mechanics-v1.md).

## Phase C — remaining roles

Bulwark, Nymph, Binder, Two-by-Two Witness, expanded coven roster — one role per PR with night/day UI + tests.

## Calendar note

**Day 1** = intro discussion (roles known privately). **Night 1** = meet, no kill. **Day 2+ vote** = Witch Hunter’s one shot + Elder double-weight votes against normal **8 weighted votes** cap logic.