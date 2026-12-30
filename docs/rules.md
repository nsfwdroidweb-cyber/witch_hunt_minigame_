# Witch Hunt — Rules

Witch Hunt is a social deduction party game with the same rules and mechanics as **Mafia** (also known as **Werewolf**). One informed minority—the **Coven**—hides among the **Pilgrims** (innocent players). The Pilgrims try to expose and eliminate the Coven; the Coven tries to survive until they control the numbers.

**Our setting (product):** There is no village overworld. Play happens in a single room—a **witch’s attic sanctum** where a circle of **pixel pilgrim teens** shelters on the binding rug and plays Witch Hunt together. Day is argument in the circle; night is when the game turns real for those who have secret roles.

This document defines authoritative rules for the **online** client (including night visuals). The **Cantor is automated** (no human host, lobby = players only)—see [automated-cantor.md](./automated-cantor.md). Map camera: [camera-perspective.md](./camera-perspective.md). Roles: [roles.md](./roles.md).

## Design lineage

| Source | What we adopt |
| --- | --- |
| **Mafia** (Dmitry Davidoff, 1986) | Hidden teams, night kills, day votes, bluffing |
| **Werewolf** (Andrew Plotkin, 1997) | Night-first flow, Seer, two wolves in the classic template |
| **Mafia: Vendetta** (FFG) | Night → Dawn → Day, first night Coven meet-only, role abilities, tie votes |

Witch Hunt replaces crime-family flavor with a **witch-hunt setting** and **roleplayed character personas**; the rules below are unchanged unless a table agrees to a listed variant.

## Players and Cantor

| Requirement | Detail |
| --- | --- |
| **Players (v1)** | **8** per lobby — all seated on the circle with secret roles |
| **Cantor** | **Automated** — server runs phases, timers, night order, vote tally, win checks ([automated-cantor.md](./automated-cantor.md)) |

There is **no +1 host seat**. Narration and enforcement live on the **game server** (Facebook / Reddit embed + hosting — [platform.md](./platform.md)), like **Facebook Mafia**.

## Teams and win conditions

### Pilgrims (innocents)

**Win:** All Coven players are eliminated.

*(Mechanically identical to “Town” / “Village” in Mafia; product copy uses **Pilgrim** and role titles from [roles.md](./roles.md).)*

### Coven (informed minority)

**Win:** At any time, the number of **active Coven** players is **greater than or equal to** the number of **active Pilgrims**. The Coven may then reveal themselves; the Pilgrims cannot outvote them.

> **Classic Werewolf shorthand:** Two Coven and two Pilgrims remaining is a Coven win.

### Optional third factions

Witch Hunt can use the same third-team modes as Mafia: Vendetta (documented in [gameplay.md](./gameplay.md)): **Heretic** (Loner), **Rival Circle** (Yakuza analog). Only use these with experienced groups and 10–12+ players.

## Avatars vs secret roles (v1 deal)

| Field | Who assigns | Secrecy | Notes |
| --- | --- | --- | --- |
| **`teen_id`** (T01–T12) | **Server** at **Deal** | Public on the circle | Cosmetic sprite / display flavor only |
| **`role_id`** | **Server** at **Deal** | **Private** until elimination | Gameplay abilities, faction, night UI |

- **Lobby:** No teen or role pick in v1—join, ready, then **Deal** runs when **8/8** ready ([automated-cantor.md](./automated-cantor.md)).
- **Per match:** Server shuffles the fixed 8-player role deck and draws **8 distinct** teens from T01–T12 (no duplicate avatars when eight players sit). Assignments are **seat-unique**; players do not choose roles.
- **Independence:** Teen and role are **not** paired by design—server random only; anti-cheat rejects client claims of either field.
- **Reconnect:** Same seat keeps the same **`teen_id`** and **`role_id`** for that match.
- **Eliminated:** Ghost state keeps that player’s **teen sprite greyed** ([Online — day presentation](#online--day-presentation)); role reveal follows standard rules below.
- **Future (out of scope v1):** Optional lobby **teen picker** before ready.

## Secrecy and reveals

1. Each player receives a **secret role** at setup. Roles stay hidden until that player is **eliminated** (standard mode).
2. **Living players** may **claim** any role or alignment in speech; they must **not** show their role card or privately prove it.
3. **Eliminated players** reveal their role card to the table, then become **silent ghosts**: no speech, signals, or voting for the rest of the game.
4. During **day**, UI shows **player/teen names**. During **night**, the server opens **private action windows** per role (Cantor copy: “The Seer stirs,” etc.) without revealing who has which role to others.

### Mystery mode (optional)

When a player dies, they do **not** reveal their role. At night, the server still runs timing for every role **in the deck** (dead seats skip prompts). Roles are revealed only when the game ends. Harder for Pilgrims; optional mode.

## Core definitions

| Term | Meaning |
| --- | --- |
| **Active** | Alive and still in the game |
| **Eliminated** | Killed by Coven night ritual or Pilgrim day vote |
| **Asleep** | Eyes closed; default at night |
| **Awake** | Your private **night action window** is open |
| **Ability** | A night action granted by a role card (not the Coven’s shared kill) |

### Ability rules (Vendetta-style mechanics, UI-driven)

- Abilities are submitted via **night action UI** (target picker + **Pass**); server validates.
- A player **cannot target themselves** unless the role says otherwise.
- Eliminated players cannot use or be targeted by abilities.
- Players **may decline** an ability for the night (**Pass**).
- **Coven night kill** is not an individual “ability”: a blocked Coven member still joins the Coven kill vote UI.

## Round structure

Every round has three steps, repeated until a team wins:

```mermaid
flowchart LR
  Night[Night]
  Dawn[Dawn]
  Day[Day]
  Night --> Dawn --> Day --> Night
```

### 1. Night

The **automated Cantor** runs the **night sequence** ([gameplay.md](./gameplay.md)): for each role in the deck, eligible players get a timed private action. Visuals: [night presentation](#online-night--role-transforms-private-views).

Coven members jointly choose **one** Pilgrim to eliminate (kill UI; majority among Coven). Other roles may investigate, protect, block, or kill per card.

**First night only:** Coven sees **ally names** in UI. **No kill.**

### 2. Dawn

Cantor posts a **public log**:

- Who died to the **Coven ritual** (unless protected).
- Anyone else who died from other night effects.
- Public effects (e.g. **silenced** for the coming day, **bound** player named).

Each victim reveals their role (unless Mystery mode) and becomes a **ghost**.

Server checks win conditions.

### 3. Day

Living players **chat**, then **vote in UI** (Facebook Mafia–style). Everyone appears as full-color **teen** avatars ([roles.md](./roles.md)).

**Default day rules (v1):**

- **Discussion timer**, then **vote timer**.
- Each living player casts **one vote**; top vote-getter is executed.
- **Tie for highest:** no execution that day.
- Server checks win, then starts **Night**.

Optional **nomination** step (Vendetta-style) can be added later; v1 uses free chat + single simultaneous vote.

## Coven night kill

- All active Coven use **kill vote UI** on **one** victim.
- **Majority** among Coven required; if none, **no kill** that night (Vendetta).
- If the victim is **protected** (Healer, Ward, etc.), announce at dawn that the ritual failed—do not name the protected player as dead.
- Killers’ identities are **not** revealed to the victim.

## Open vs closed setups

| Setup | What players know before play |
| --- | --- |
| **Open** | Exact count of each power role in the deck |
| **Closed** | Only total player count |
| **Semi-open** | Partial hints (e.g. “there is an Oracle”) |

Witch Hunt’s default: **semi-open** in lobby UI (“This circle includes a **Seer** and **Sister of Salves**.”).

## Odd vs even player counts

With an **automated Cantor**, even lobbies are fine: **tie votes = no execution** that day ([automated-cantor.md](./automated-cantor.md)). Odd counts still reduce day ties slightly.

## Online — day presentation

| Element | Rule |
| --- | --- |
| **Scene** | All living players’ **teen sprites** on the summon circle ([camera-perspective.md](./camera-perspective.md)) |
| **Identity** | Display names are teen names / player handles — **not** secret roles |
| **Eliminated** | Ghost state (greyed, off-circle or faint); no chat/vote |
| **Claims** | Text/voice only; avatars do not change on false claims |

---

## Online — night & role transforms (private views)

At night the room **dims** (moonbeam on the rug, cauldron/crystal emissive). Gameplay matches Mafia “eyes closed / role wake” logic, but visuals are **per-client**:

### What each player sees

| Viewer state | Other living teens | Your own teen |
| --- | --- | --- |
| **You are not awake this night step** | **Silhouette / blacked-out** teen (same pose, no role art, no readable shirt runes) | Your teen also silhouette **except** during your wake window |
| **Your role is awake** (ability or Coven meet) | Others remain **silhouette only** | **Transform** into your **role form** (Seer, Witch, Coven Mother, etc.) for the action UI |
| **You are eliminated** | N/A | Spectator; no transforms |

**Critical secrecy rule:** You **never** see another living player’s role transformation—only their **silhouette**. If they are awake on the server, you still see a blacked-out teen (optional: subtle “awake” shimmer on *all* silhouettes so timing isn’t leaked by art).

### What the server sends

| Data | Sent to whom |
| --- | --- |
| `role_id`, `night_skin`, ability targets | **Owner client only** |
| Other players’ `night_phase` (awake/asleep) | **Do not broadcast** if it would leak roles; prefer phase timer only |
| Coven roster | **Coven members only** via private panel (names), **not** by showing witch sprites on teammates |
| Kill / protect / investigate results | Per role rules, **owner client** (+ public dawn log where applicable) |

### Coven at night

- **Match chat:** While `phase === "night"`, **living pilgrims cannot send or receive** table chat. **Only players with role Witch** may send in the private coven channel; **all other living Coven** (the “+1” adept) **may read but not send**. Graveyard chat unchanged for the dead.
- **First night:** Coven members get a **private list** of co-conspirators; **no kill**. On screen, each Coven player sees **only themselves** transform during the meet; others stay silhouettes.
- **Later nights:** Shared kill target chosen via UI (silhouettes on circle). Majority rules unchanged ([Coven night kill](#coven-night-kill)).

### Cantor (client presentation only)

- Banner text / optional desk sprite; **no player seat**.
- Server drives all transitions; clients do not adjudicate rules.

### Dawn transition

1. End night actions on server.  
2. All clients: **snap teens back** to full-color day sprites (no role form visible).  
3. Apply elimination reveals per [Secrecy and reveals](#secrecy-and-reveals).

Silhouettes mean **you can’t tell who is acting**—all night intent goes to the server ([platform.md](./platform.md)).

## What Witch Hunt does *not* change

- Win math (Pilgrims eliminate all Coven; Coven reaches parity).
- Alternation of night and day after setup.
- Freedom of speech for the living; silence for the dead.
- The core tension: **claims are cheap; corpses tell the truth** (in standard reveal mode).

For teen avatars, role roster, and decks, see [roles.md](./roles.md). For night order and session flow, see [gameplay.md](./gameplay.md). For Facebook/Reddit hosting, see [platform.md](./platform.md). For map angle, see [camera-perspective.md](./camera-perspective.md). For tactics, see [strategies.md](./strategies.md).