# Witch Hunt — Gameplay

This guide covers **how to run a session**: setup, phases, night sequence, roles, and **roleplaying** in a witch-hunt setting. Mechanics match **Mafia / Werewolf** and the **Mafia: Vendetta** ability model unless your table chooses the classic minimal ruleset.

## Premise and roleplay

**Setting:** The **Attic Sanctum**—one witch-lair room with a moonlit window, grimoire desk, cauldron hearth, and a **binding rug** where the group sits. A dozen **pixel teens** huddle in a circle playing Witch Hunt like a slumber-party board game—until night falls and the room starts answering.

- **Day:** Pilgrim teens in full color argue and vote on the circle ([camera-perspective.md](./camera-perspective.md)).
- **Night:** Each player may **transform into their secret role** on their own screen only; everyone else stays a **blacked-out silhouette** ([rules.md](./rules.md) — online night rules).

There is **no town overworld** in v1—only this room.

**Roleplay expectation:** Play your **pilgrim teen** by day (road slang, scripture jokes, fear). Secret **roles** are the horror under the game. The **automated Cantor** posts dawn/night lines and runs timers ([automated-cantor.md](./automated-cantor.md)). Lies are in-genre; harassment is not.

| Mafia idiom | Pilgrim / Coven title |
| --- | --- |
| Civilian / Villager | **Wayfarer** (Pilgrim) |
| Mafia / Thug | **Witch** (Coven; `role_id` `witch`) |
| Mobster | Coven adept (Hex Snatcher, Coven Mother, …) |
| Detective / Seer | **Seer** |
| Godfather | **Coven Mother** |
| Nurse | **Sister of Salves** |
| Sheriff | **Constable** |
| Vixen | **Nymph** |

Full roster and `role_id` map: [roles.md](./roles.md). Characters can claim any title; elimination reveals the card.

### Room landmarks → game beats

| Landmark | Narrative use |
| --- | --- |
| Central rug / pentacle | Vote circle; night silhouettes |
| North window + moonbeam | Phase light; Cantor lines |
| SW crystal desk | Oracle / scry prompts |
| East cauldron | Coven kill VFX (green boil) |
| Floor crack | Hex Thief / omen flavor |

---

## Runtime (server-hosted social game)

- **Platform embed** (Facebook / Reddit) → web client ([platform.md](./platform.md)).
- **Server:** role deal, automated Cantor state machine, chat, votes, night resolution.
- **Client:** sanctum scene, teen sprites, phase UI, Cantor copy.

Details: [automated-cantor.md](./automated-cantor.md).

---

## Setup checklist

1. **Lobby:** **8** players join and ready up (8/8)—**no** teen or role pick in v1.
2. **Server** shows semi-open hints for the fixed **8-player** deck ([roles.md](./roles.md#default-deck-v1--8-players-only)).
3. **Deal:** Server shuffles and assigns each seat a secret **`role_id`** and a random distinct **`teen_id`** (T01–T12); clients get private role payloads and public teen sprites on the circle ([rules.md](./rules.md#avatars-vs-secret-roles-v1-deal)).
4. **Day 1** (automated): Introduction and discussion only — **no vote, no eliminations**.
5. **Night 1:** Coven may **kill** (majority vote).
6. **Day 2+:** Circle **vote** (burn the top suspect; tie → no burn) → living **Village Hag** player chooses **cast-out** (exile beyond the threshold until dawn — immune to coven kill and specialty night actions that night) or **pass**.
7. **Dawn → Day vote → Night** loop until win.

### v1 deck (8 players only)

| Role | Count |
| --- | --- |
| Wayfarer | 4 |
| Sister of Salves | 1 |
| Seer | 1 |
| Witch | 2 |

**Automated flow:** Day 1 intro → Night (ordered actions + Coven kill from Night 1 onward) → Dawn log → Day chat + Hag cast-out vote → next Night. Full role roster for future modes: [roles.md](./roles.md) · art direction: [design/references/roles.md](./design/references/roles.md).

---

## Night sequence

Resolve roles in order. Skip roles not in the deck. After all wakes, night ends.

**Witch Hunt order** (aligned to Mafia: Vendetta night card):

| Order | Role (display title) | `role_id` / analog |
| ---: | --- | --- |
| 1 | **Nymph** | `nymph` / Vixen |
| 2 | Hex Snatcher | `hex_thief` |
| 3 | False Witness | `false_witness` |
| 4 | Sister of Salves | `herbalist` |
| 5 | Bulwark | `bulwark` |
| 6 | Black Ledger Scribe | `black_scribe` |
| 7 | **Coven — choose victim** | witches + adepts |
| 8 | Rival Cult kill | `rival` (optional) |
| 9 | Leader wake | `seer`, `witchfinder`, `elder`, `binder`, `confessor` |
| 10 | Mad Prophet | `mad_prophet` |
| 11 | Mourning Witch | `mourning_witch` |
| 12 | Two-by-Two Witness | `two_witness` |
| 13 | Coven Mother | `matriarch` |
| 14 | Circle Mesmerist | `mesmerist` |

**Coven block:** After prior steps, server opens **Coven kill** UI for all living Coven. **First night:** ally list only; **no victim**. Later nights: majority vote on silhouettes; timer expiry = no vote counted toward majority.

**Automated step pattern:** For each role in queue → Cantor banner → private action window on owner client → server records pass/target → resolve at end of night. At dawn, never leak Seer results to other players.

---

## Role reference

All **display titles**, abilities, and `role_id` values live in [roles.md](./roles.md). Summary:

- **Pilgrims:** **Wayfarers** (vote only) plus specialists (**Sister of Salves**, **Bulwark**, **Nymph**, **Two-by-Two Witness**, **Constable**) and one **leader** (**Seer**, **Witch-Finder**, **Elder**, **Stockade Binder**, or **Confessor**).
- **Coven:** **Witches** (`witch`, shared kill) plus adepts (**Hex Snatcher**, **Coven Mother**, **Black Ledger Scribe**, **False Witness**, **Mad Prophet**, **Mourning Witch**, **Circle Mesmerist**).

---

## Day phase — circle council

1. **Dawn recap** in Cantor log.
2. **Discussion timer:** living players chat (ghosts read-only).
3. **Vote timer:** tap/click one living player to execute ([automated-cantor.md](./automated-cantor.md)).
4. **Execution** or **tie (no kill)**; role reveal; win check; auto-advance to night.

Optional later: nomination phase before vote (Vendetta-style).

### Day restrictions

- **Silenced** (Coven Mother): may speak, cannot raise hand to vote.
- **Bound** (Stockade Binder): may speak; cannot vote or use night powers.

---

## Digital implementation notes

Map cleanly to code:

| Phase | State |
| --- | --- |
| Lobby | 8/8 ready → Deal shuffles roles + distinct teens |
| Night | Ordered action queue; Coven chat channel or shared target picker |
| Dawn | Emit public `deaths[]`, `announcements[]` |
| Day | Chat + `nominations[]` + `votes{}` |
| Win check | After every elimination |

Preserve **hidden information**: only **server** adjudicates; clients see Seer results on **owner only**.

---

## Quick session timeline

| Time | Beat |
| --- | --- |
| 0–5 min | Setup, role explain |
| 5 min | Night 1 — Coven introductions |
| 10–20 min | Day 1 — often low info; practice accusations |
| Ongoing | ~5 min night + 10–15 min day per round |
| 30–90 min | Typical total runtime |

For win conditions and ability law, see [rules.md](./rules.md). For how to win as Pilgrim or Coven, see [strategies.md](./strategies.md).