# Witch Hunt — Roles & Teen Roster

Mechanics match Mafia / Werewolf. **Flavor:** a dozen **1980s high-schoolers** are sheltering in a **witch’s attic sanctum**—still in letter jackets, cheer bows, and Walkmans, but draped in pilgrim cloaks for the game. They huddle on the binding rug for Witch Hunt until night proves some of them were never just passing through.

**Factions:** **Pilgrims** vs **Coven**. Copy and UI use **Pilgrim**, never “Town” or “Seeker.”

**Setting:** [camera-perspective.md](./camera-perspective.md) · **Rules:** [rules.md](./rules.md) · **Art direction:** [design/references/roles.md](./design/references/roles.md) · **v1 deck art:** [design/references/roles-8p-deck.md](./design/references/roles-8p-deck.md)

---

## Factions

| Faction | Who they are | Win condition |
| --- | --- | --- |
| **Pilgrims** | Travelers of the host—innocent of the hidden craft | Eliminate every **Coven** player |
| **Coven** | Witches wearing pilgrim shapes | Coven alive ≥ Pilgrims alive |
| **Lone Heretic** *(optional)* | Neutral pilgrim with their own omen | Special parity — [gameplay.md](./gameplay.md) |
| **Rival Cult** *(optional)* | Second hidden circle | Eliminate other evils, then parity |

The **room** is shared; the **truth** is who transforms when the lights die.

---

## Playable teens (avatars)

Cosmetic **pilgrim youth**—cloaks, satchels, road dust—flavored as **1980s high-school archetypes** stuck in a witch’s attic (letter jackets, cheer bows, and lanyards under travel cloaks; tropes are **personality + decade fashion**, not ethnic costume). Same sprite by day; base for night silhouette. **`teen_id` is not a secret role**—gameplay authority is **`role_id`** only.

**Assignment (v1):** On match **Deal**, the server randomly assigns **one distinct `teen_id` per seat** from **T01–T12** (eight unique teens when **8** players—no duplicate avatars on the circle). Players **do not** pick a teen in lobby; cosmetic changes each new match. **Role deal** is a separate server shuffle from the [8-player deck](#default-deck-v1--8-players-only)—**no correlation** between teen and role. **Reconnect** keeps the same teen for that seat/match. **Ghosts** keep their teen sprite **greyed**. *Future:* optional lobby teen picker (out of scope v1).

| ID | Name | Archetype | Look (art) | Silhouette note |
| --- | --- | --- | --- | --- |
| T01 | **Marcus** | Varsity jock | Black · medium-dark skin; gray pilgrim cloak over **letterman + hoodie dome** | Hood bump |
| T02 | **Courtney** | Cheerleader | White · light skin; **cheer vest** under cloak, sharp popped **collar wings** | Sharp collar |
| T03 | **Brian** | AV club / tech nerd | East Asian American · light-medium skin; cream cloak + **AV lanyard** vertical tail | Tall narrow |
| T04 | **Keisha** | Track star | Black · medium skin; **sweatband** notch, chunky **sneaker** blocks | Headband notch |
| T05 | **Priya** | Honor society | South Asian American · medium skin; **round glasses**, pen-stained cuffs | Round frames (void) |
| T06 | **Brett** | Surfer dude | White · light (sun-kissed) skin; **bleached spike** crown, festival **pin tabard** | Spiky short hair |
| T07 | **Marissa** | Emo goth | Latina · medium skin; **dark layered hoodie** under cloak, **side-swept hair** + **stripe sleeve** cuffs | Side hair drape |
| T08 | **Miguel** | Skater | Latino · medium skin; **beanie**, deck loop on pack, wide stance | Short wide stance |
| T09 | **Aisha** | Drama club | Black · medium skin; **side braid** + scrunchie, friendship **pin tokens** | Asymmetrical hair |
| T10 | **David** | Auto-shop greaser | Italian American · medium skin; **fingerless gloves**, akimbo idle | Hands on hips |
| T11 | **Stephanie** | Student council preppy | White · light skin; **Trapper Keeper** diagonal strap, neat polo read | Strap line |
| T12 | **Derek** | Metalhead rebel | White · light-medium skin; ironic chest **band button** (strip at night) | Central emblem (hidden at night) |

**Lobby (v1):** **Fixed 8** seats on circle—no smaller/larger tables at ship; teen sprites appear after **Deal**, not chosen in lobby.

---

## Pilgrim titles (by role)

Mechanical names (`role_id`) stay stable for code; **display title** is what cards and UI show.

### Pilgrims — no night wake

| `role_id` | Display title | Card line | Night visual |
| --- | --- | --- | --- |
| `wayfarer` | **Wayfarer** | “You walk with the host and trust the light.” | No transform |
| `doubter` | **Doubter** | “You swore this was only a story.” | Same as Wayfarer |

*Fill decks with Wayfarers.*

| `village_hag` | **Village Hag** | “Only you may cast a soul beyond the threshold until dawn.” | No transform (day ability) |

**v1 deck:** exactly one **Village Hag** is always dealt. The circle **day vote** burns one suspect (majority; tie → no burn); the Hag **alone** chooses cast-out (or passes) in a follow-up window after vote day.

### Pilgrims — specialists

| `role_id` | Display title | Ability | Transform (you only) | Station |
| --- | --- | --- | --- | --- |
| `herbalist` | **Sister of Salves** | Protect one from one kill | Hands over **salve vials** (SW desk) | Potion desk |
| `bulwark` | **Bulwark** | Protect one; you die instead | Wide stance, mantle shield | Rug edge |
| `nymph` | **Nymph** | Seduce one: cannot act or be killed | Soft glow, binding glamour FX (Vixen) | Rug edge |
| `two_witness` | **Two-by-Two Witness** | Point at two; nod if same faction | Twin thread-lines from hands | Any |
| `constable` | **Minister** | Kill one at night | Witch-hunter sash, relic sidearm (spark) | Hearth |

### Pilgrims — leaders (*one per game*)

| `role_id` | Display title | Ability | Transform (you only) | Station |
| --- | --- | --- | --- | --- |
| `seer` | **Seer** | Investigate **or** kill one | White eyes, **crystal** UI | Crystal ball |
| `witchfinder` | **Witch-Finder** | Investigate **or** kill one | Lantern + drawn hood | North altar |
| `elder` | **Elder** | Investigate; day vote counts **2** | Scales shimmer on hands | Rug center |
| `binder` | **Stockade Binder** | Investigate; if Coven, bound (no vote/night act) | Iron cuffs rune | Skull arch |
| `confessor` | **Confessor** | Investigate or kill; target learns your teen face | Soft gold aura | Moonbeam |

### Coven — shared ritual kill

| `role_id` | Display title | Ability | Transform (you only) | Station |
| --- | --- | --- | --- | --- |
| `witch` | **Witch** | Join Coven kill vote | Hooded **Witch** night skin, green cuff | Cauldron |
| `matriarch` | **Coven Mother** | Silence one player next vote day; then join Coven kill vote | Crown + veil | Grimoire |
| `false_witness` | **False Witness** | Coven +1 masquerade: hear coven chat; no kill vote; blend on day vote | Pilgrim mask | Rug |
| `mad_prophet` | **Mad Prophet** | Independent solo kill each night (outside coven majority) | Jagged aura | Cauldron |

**Coven kill UI:** Living **silhouettes** on the circle; co-conspirators listed by **name panel** only—not witch sprites on teammates.

---

## Role roster totals (in-game)

| Bucket | Count | Roles |
| --- | ---: | --- |
| Pilgrim — baseline | 2 | Wayfarer, Doubter |
| Pilgrim — specialists / leaders | 8 | Sister of Salves, Seer, Minister, Witch Hunter, Elder, Stockade Binder, Confessor, Village Hag |
| Coven | 4 | Witch, Coven Mother, False Witness, Mad Prophet |
| **Secret roles total** | **14** | `ROLE_DISPLAY` in `packages/shared/src/constants.ts` |
| Teen avatars (cosmetic) | 12 | T01–T12 — not secret roles |
| Host (non-card) | 1 | Cantor |

**Per active game (v1 default — 8 players):** 2 **Witch** + 1 **Minister** + **2 random specialties** (from pool) + 3 **Wayfarer** = **8 seats**. See [design/role-mechanics-v1.md](./design/role-mechanics-v1.md).

**Night skins to ship (full roster):** 23 role transforms + 12 teen silhouettes (+ Cantor optional).

**Leader rule:** Exactly **one** card from the five Pilgrim leaders is in the deck each game; the other four leader titles are unused that session.

---

## Legacy name map (docs ↔ code)

| Old / mechanical | Pilgrim or Coven title |
| --- | --- |
| Guest / Villager | **Wayfarer** |
| Oracle | **Seer** |
| Vega / Healer | **Sister of Salves** |
| Ward / Bodyguard | **Bulwark** |
| Siren / Vixen | **Nymph** (`nymph`) |
| Gossip / Journalist | **Two-by-Two Witness** |
| Marshal / Sheriff | **Minister** (`constable`) |
| Judge | **Elder** |
| Jailer | **Stockade Binder** |
| Initiate / Thug | **Witch** (`witch`) |
| Godfather | **Coven Mother** |
| Lawyer | **Black Ledger Scribe** |
| Snitch | **False Witness** |
| Femme Fatale | **Mourning Witch** |
| Psycho | **Mad Prophet** |

---

## Default deck (v1 — 8 players only)

Matchmaking and deal logic use **one** table at ship. Larger tables are out of scope for v1.

| Players | Pilgrim line | Coven line |
| ---: | --- | --- |
| **8** | 3 Wayfarer + **Minister** + **2 specialties** (random) | 2 **Witch** |

Semi-open lobby copy example: “The **Minister** rides with you. Two other callings are hidden in the fog.”

Eliminated players use **match graveyard chat** (dead-only, same lobby) — see [design/role-mechanics-v1.md](./design/role-mechanics-v1.md#graveyard-eliminated-players).

---

## Night wake order

**Nymph** → **Hex Snatcher** → **False Witness** → **Sister of Salves** → **Bulwark** → **Black Ledger Scribe** → **Coven kill** → leader wake (**Seer** / **Witch-Finder** / **Elder** / **Stockade Binder** / **Confessor**) → **Mad Prophet** → **Mourning Witch** → **Two-by-Two Witness** → **Coven Mother** → **Circle Mesmerist**.

---

## Cantor (automated — not a player)

The Cantor is **server automation** + UI voice (Facebook Mafia–style). **Not** in player count. Optional desk sprite at north altar.

Details: [automated-cantor.md](./automated-cantor.md).

### Flavor lines (Cantor copy pools)

| Phase | Line |
| --- | --- |
| Day | “The host is seated. Speak your conscience—but mind what the dark took last night.” |
| Night | “Bow your heads. The sanctum keeps its secrets.” |
| Dawn | “The moon shows who is missing from the circle.” |

---

## Implementation IDs

```text
faction:     pilgrim | coven | neutral
role_id:     wayfarer | seer | nymph | herbalist | witch | matriarch | ...
display_key: UI string — "Seer", "Nymph", "Witch", …
teen_id:     T01..T12
night_skin:  role_id + variant — owner client only
silhouette:  teen_id + "_night"
```

Server rules: [rules.md](./rules.md).