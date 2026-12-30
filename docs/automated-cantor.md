# Witch Hunt — Automated Cantor

Witch Hunt is a **Facebook / Reddit-style** social game ([platform.md](./platform.md)): **no human host**. The **Cantor** is server-driven narration, timers, and UI prompts—not a player seat and not counted in the lobby.

---

## What the Cantor is

| Responsibility | Owner |
| --- | --- |
| Phase transitions (Night → Dawn → Day) | **Game server** |
| Night order & ability resolution | **Game server** |
| Vote tally & win detection | **Game server** |
| Flavor text & timers | **Client UI** (copy from server events) |
| **Lobby size** | **8 players** (v1 lock — no variable count) |

**Presentation:** Optional in-world sprite at the north desk ([camera-perspective.md](./camera-perspective.md)); players mainly see **banner text**, **phase timer**, and **Cantor lines** ([roles.md](./roles.md#cantor-automated--not-a-player)).

---

## Match lifecycle (state machine)

```mermaid
stateDiagram-v2
  [*] --> Lobby: players join
  Lobby --> Deal: min players + start
  Deal --> Night1: assign roles + teens
  Night1 --> Dawn: coven meet only
  Dawn --> Day: announce (no deaths)
  Day --> Night: timer or all vote
  Night --> Dawn: resolve actions
  Dawn --> Day: deaths + reveals
  Day --> Win: parity or coven dead
  Night --> Win: parity
  Win --> [*]
```

### Lobby

- Server waits for **8** joined players (live count on waiting screen). **v1:** no teen picker; **Deal** runs automatically when the eighth player joins.
- **Semi-open** role hint in UI (e.g. “This circle includes a **Seer** and **Sister of Salves**”) describes the fixed deck, not individual seats.
- **Start** when ready threshold met (all ready or countdown).

### Deal

- Server builds the fixed **8-player** deck ([roles.md](./roles.md#default-deck-v1--8-players-only)): 4 `wayfarer`, 1 `herbalist`, 1 `seer`, 2 `witch`.
- Server runs **three independent shuffles** at Deal (`dealRandomizedPlacement` in `packages/shared/src/match/deal.ts`):
  1. **Players → pillows** (`seatIndex` 0–7),
  2. **Roles → seats** (fixed 8p deck),
  3. **Teens → seats** (8 distinct IDs from T01–T12).
- Join order does not determine pillow, teen, or role; there is **no correlation** among the three (server RNG only).
- Each client receives **private** `role_id`, faction, night-action rules, and **own** `teen_id`; other seats show assigned teen sprites on the circle without revealing roles.
- Cantor line: *“Everyone is seated.”* (then night begins with the standard bow-your-heads line).

### Night (every night after deal)

1. **Global:** Room dims; silhouettes on circle ([rules.md](./rules.md#online-night--role-transforms-private-views)).
2. **Ordered steps:** For each role in the night queue **that exists in this deck**, server:
   - Sets **action window** for eligible living players (owner client only).
   - Accepts **target** or **pass** until deadline or submit.
   - Does **not** reveal who acted to other clients.
3. **Coven block:** After individual pre-kill roles, Coven members get **kill vote UI** (private ally list; silhouettes for targets). **Night 1 onward:** majority selects a victim (after Day 1 intro).
4. **Resolve:** Server applies blocks → protects → kills → investigates in a fixed **resolution pass** (document edge cases in implementation; order matches [gameplay.md](./gameplay.md#night-sequence)).
5. Transition to **Dawn** automatically.

### Dawn

- Cantor posts **public log**: deaths, failed ritual (protected), **silenced** name, **bound** name.
- Eliminated players: role reveal (unless Mystery mode) → ghost state.
- **Win check**; if none, open **Day**.

### Day

- **Chat** enabled for living players; ghosts read-only.
- **Day 1 (intro only):** Discussion timer — **no vote**, no eliminations.
- **Day 2+:** Discussion then **vote phase:** Each living player submits one vote (Facebook-style tap/click on avatar or name list). **Weighted majority** on a single suspect **burns** them (role reveal, ghost state); **tie for first → no burn**.
- **Hag cast (Day 2+):** If the **Village Hag** (`village_hag`) is alive, a follow-up window opens for that player only — choose one cast-out beyond the threshold until dawn, or pass.
- **Tie policy (default):** Vendetta rule—if top votes tie, **no burn**; Cantor announces *“The circle could not agree; no one burns today.”* (Hag **cast-out** is a separate step and uses different copy.)
- **Win check** → **Night**.

---

## Night action UI (per player)

When the server opens your window:

| You see | You do not see |
| --- | --- |
| Your role transform (if any) | Others’ role forms |
| Legal targets for your ability | Others’ targets |
| Coven ally **names** (Coven only) | Coven allies’ witch art |
| Countdown timer | Who else is currently in an action menu |

**Pass:** Always allowed when role rules allow declining an ability (UI **Skip** button).

**AFK / no submit:** Counts as **pass** for that step (configurable kick after repeated misses).

---

## Day vote UI

- One vote per living player; **change vote** allowed until phase ends (Facebook Mafia style) **or** locked on first submit—pick one for v1 and document in patch notes.
- **Recommended v1:** vote locked on submit (reduces sniping).
- Show live **tally** only after vote phase closes (prevents bandwagons) **or** show running tally—design toggle; default **hidden until close**.

---

## Cantor narration (automated copy)

Rotate lines from pools; include mechanical outcome:

| Event | Example Cantor line |
| --- | --- |
| Night start | “Bow your heads. The sanctum keeps its secrets.” |
| Dawn, no death | “The moon passes; all still breathe.” |
| Dawn, death(s) | “When light returned, **[Name]** was gone.” |
| Protection | “Something wicked walked the circle, but one fate was turned aside.” |
| Day start | “Speak your conscience.” |
| Cast out (Village Hag) | “The Village Hag casts **[Name]** beyond the threshold. Until dawn, no blade or hex may touch them.” |
| Hag exile at dawn | “The Village Hag's exile is fulfilled. **[Name]** does not return.” |
| No execution (tie) | “The circle could not agree.” |
| Pilgrim win | “The witches are rooted out. The road is clear.” |
| Coven win | “The hidden craft has the numbers. The sanctum belongs to them.” |

Voice-over optional; text log is authoritative.

---

## Server authority

- **Single source of truth:** match ID, phase, roster, role assignments, action log.
- **Anti-cheat:** Clients send **intent** (vote, target id); server validates faction, living state, step, and target legality.
- **Reconnect:** Player rejoins same **seat** with the same **`teen_id`** and **`role_id`** for that match; if night window open, restore private action UI.
- **Spectators:** Eliminated players receive ghost chat + revealed roles in log; no actions.

---

## Player count (no +1 for host)

| Players in match | Roles dealt |
| ---: | --- |
| **8** (v1 only) | 4 Wayfarer + Sister of Salves + Seer + 2 Witch ([roles.md](./roles.md#default-deck-v1--8-players-only)) |

**8 is even**; day vote ties are handled by [tie policy](#day-vote-ui) above.

Reference: [design/references/social-games-platform.md](./design/references/social-games-platform.md).