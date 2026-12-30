# Witch Hunt — 8-Player Deck (Visual Deep Dive)

**v1 fixed lobby:** **8 seats**, no Cantor in count. Default composition from [`../../roles.md#default-deck-v1--8-players-only`](../../roles.md#default-deck-v1--8-players-only):

| Seats | Role | `role_id` | Faction |
| ---: | --- | --- | --- |
| 4 | Wayfarer | `wayfarer` | Pilgrim |
| 1 | Sister of Salves | `herbalist` | Pilgrim |
| 1 | Seer | `seer` | Pilgrim |
| 2 | Witch | `witch` | Coven |

**Four unique secret role types** at 8 players (Wayfarer is duplicated four times as deck filler). Full 23-role index: [`roles.md`](./roles.md).

**Pixel bible:** [`../../character-design.md`](../../character-design.md) · **Room anchors:** [`../../level-design.md`](../../level-design.md) · **Mechanics:** [`../../rules.md`](../../rules.md)

---

## 8-player circle layout (readability)

With **8** of **12** slots visible, hide slots 9–12 in `slots.json`. Even spacing on the pentacle rug; **6 Pilgrims** vs **2 Coven** at start.

```text
        [7]
    [6]       [8]
  [5]    RUG    [1]
    [4]       [2]
        [3]

Suggested emphasis (art QA):
  - Seer + Sister often opposite arc (easier UI pointer sweeps)
  - Witches never share same teen silhouette keys if possible
```

**Semi-open lobby copy** (matches rules): “This circle includes a **Seer** and **Sister of Salves**.” Do **not** hint Witch count in v1.

**Night wake order** (subset): Sister of Salves → Coven kill → Seer — see full order in [`../../roles.md#night-wake-order`](../../roles.md#night-wake-order).

---

## 1. Wayfarer (×4) — deck filler

| | |
| --- | --- |
| **`role_id`** | `wayfarer` |
| **Display title** | Wayfarer |
| **Copies at 8p** | 4 |

### Visual archetype

The sanctum reads as a **host of travelers**, not four clones. Each Wayfarer seat should map to a **distinct `teen_id`** (T01–T12 pool) so day conversation and night silhouettes stay scannable on mobile.

### Design references

Road fellowship in pixel RPG inns; *Oregon Trail* party portraits; pilgrims in bayeux-tapestry **flattened** shapes; teen chibi board [`../../character-design.md#teen-layer-system-12-pilgrims`](../../character-design.md#teen-layer-system-12-pilgrims).

### Day look (all four seats)

| Layer | Direction |
| --- | --- |
| Torso | 2–3 tone tunics; **avoid** repeating same hex on adjacent circle slots |
| Silhouette keys | Hat bump, scarf tail, headband notch, round glasses void—**shape** not hue |
| Skin | At least two tones across the four assignments |
| Accessories | One “hero” accessory per teen per character-design |

### Night transform (owner)

**No transform.** Owner sees own teen in full color briefly before phase locks to role rules; during night, self is still teen body (no power). Others see **only** `teen_id_night` silhouette.

### 32px production notes

- Export four **silhouette regression tests** in one row—must tell apart at 24px display height on rug ([`../../level-design.md#qa-checklist`](../../level-design.md#qa-checklist)).
- Wayfarer is the **palette anchor** for “normal pilgrim”; keep saturated accents off Wayfarers so **Seer purple** and **witch green cuff** pop by contrast when they transform.

### Station

None.

### 8p art brief (card + lobby)

Card: road dust, closed satchel, neutral quote — “You walk with the host and trust the light.” Illustration = **one** teen ¾ front, no magical props.

### Mood keywords

`four distinct silhouettes`, `road dust`, `neutral pilgrim`, `no night skin`, `circle quorum`, `filler not clone`

---

## 2. Sister of Salves (×1)

| | |
| --- | --- |
| **`role_id`** | `herbalist` |
| **Display title** | Sister of Salves |
| **Copies at 8p** | 1 |

### Visual archetype

The **only protective specialist** in the 8p deck—the host’s medic on a dangerous night. Reads “support” before “leader”; younger than Seer, softer than Bulwark (not in deck).

### Design references

Infirmary sister + traveling herbalist; alchemy woodcut bottles; *Darkest Dungeon* support class **silhouette only**; SW potion desk cluster in [`witch-lair-room.jpg`](../../../assets/reference/witch-lair-room.jpg) mood.

### Day look

Teen base + **hint** of healer: thin apron strip, corked vial charm on strap (1–2 px on day sprite OK), hands often drawn empty (salves appear at night).

### Night transform (owner-only)

| Element | Spec |
| --- | --- |
| Palette | Apron `#5a7a6a`; vial glass `#6ec4b8`; liquid `#3d9a8a`; skin unchanged |
| Pose | Cupped hands at chest height, 3 vials |
| Head | Linen coif (+2–4 px); optional single forehead curl |
| FX | Soft pulse on vials @ 2s (idle_role) |

### 32px production notes

- Hands + vials = **one** closed shape in silhouette test (avoid fingers).
- Wake UI: camera micro-nudge toward **SW potion desk** / `crystal_sw` neighbor ([`../../level-design.md#interactables-server-linked-anchors`](../../level-design.md#interactables-server-linked-anchors)).
- Phase lighting: night emissive on desk props **green-cyan**; Sister glow should feel **warmer teal** so she reads against environment.

### Station

**Potion desk** (SW). Pair interactable glow with owner icon above hands.

### 8p art brief

Card border: subtle herb vine **corner filigree** (2px). Icon: three vials triangle. Counterplay fantasy: “someone protected the doomed seat”—no names on art.

### Mood keywords

`single healer 8p`, `teal salve`, `SW desk`, `protect one`, `coif`, `support pilgrim`

---

## 3. Seer (×1) — sole leader at 8p

| | |
| --- | --- |
| **`role_id`** | `seer` |
| **Display title** | Seer |
| **Copies at 8p** | 1 |

### Visual archetype

The **only pilgrim leader** in the 8p deck—investigate **or** kill defines high-stakes nights. Visual language must match lobby semi-open reveal and Cantor leader wake slot.

### Design references

Purple witch / wizard sample in [`../../character-design.md#role-forms-23-night-skins`](../../character-design.md#role-forms-23-night-skins); crystal scrying spiritualism photos; retro Mafia detective gravity; tarot High Priestess **motif** (moon, pillar) as UI frame not sprite paste.

### Day look

Slightly “chosen” teen: optional **single** amethyst pin on cloak (day only, 2×2 px) — remove or dim on night transform to avoid datamine tells on others’ screens (owner-only swap).

### Night transform (owner-only)

| Element | Spec |
| --- | --- |
| Robe | `#5b3a8c` base, `#7b52b8` fold |
| Eyes | Solid `#e8e0ff` 1×2 blocks (no pupils) |
| Hat | Optional +4px purple brim; trim `#9b7ad0` |
| Prop | Chest crystal 3×3 or held orb; sync with **crystal ball** UI |

### 32px production notes

- Tallest pilgrim power in 8p set; may use **32×40** export if feet anchor `[16, 30]` preserved ([`../../character-design.md#canvas--proportions-from-reference-art`](../../character-design.md#canvas--proportions-from-reference-art)).
- **Transform_in** 3–4 frames: teen hood back → robe flare → eyes brighten.
- Investigate vs kill: same sprite; UI mode swap at `crystal_sw` (no second skin v1).

### Station

**Crystal ball** (`crystal_sw`). Strongest **emissive** on SW desk during Seer wake; cauldron emissive muted that moment.

### 8p art brief

Card: dominant purple, crystal facet icon, dual line “See truth **or** strike.” Marketing still: Seer centered, four Wayfarer silhouettes behind, **no** witch faces shown.

### Mood keywords

`only leader 8p`, `purple robe`, `white eyes`, `crystal SW`, `investigate or kill`, `semi-open reveal`

---

## 4. Witch (×2)

| | |
| --- | --- |
| **`role_id`** | `witch` |
| **Display title** | Witch |
| **Copies at 8p** | 2 |

### Visual archetype

Two wolves among six sheep—**identical role skin**, **different teen days** mandatory. Coven kill UI shows **living silhouettes on the circle** + **name list** for conspirators ([`../../roles.md`](../../roles.md)); never render partner’s witch sprite on your client.

### Design references

Masked black outfit sample; cult initiate rows in folk horror **lighting** only; Facebook Mafia family night vote; green venom / poison band tropes; east cauldron prop as ritual focus.

### Day look

Two teens that **contradict** each other in silhouette (e.g. wide hat + narrow scarf) to sow daytime paranoia. No green cuff visible by day.

### Night transform (owner-only)

| Element | Spec |
| --- | --- |
| Body | `#1a1528` robe, `#2d2540` fold |
| Hood | Full void face; bump peak 3–4 px |
| Cuff | `#3d9a5c` band on **left** wrist (consistent side for art pipeline) |
| Hands | Steepled default; kill-select frame spreads one hand |

### 32px production notes

- **One** witch role sheet reused for both seats; differentiation = `teen_id` only.
- Coven kill confirm: VFX at `cauldron_e` — green steam burst; silhouettes on rug **do not** change to witch forms.
- If both witches alive, UI name panel lists two **display names**; art for banner uses text only, no dual portrait.

### Station

**Cauldron** (`cauldron_e`). Both share station; wake simultaneous for kill vote.

### 8p art brief

Card: hooded figure **from behind** toward cauldron (no face). Card back for Coven faction not used in 8p pilgrim hands—still ship asset for future modes. Green cuff is **smallest** readable brand mark for Coven in 8p (no Mother, no Hex Snatcher).

### Mood keywords

`two witches`, `same skin two teens`, `green cuff left`, `cauldron east`, `silhouette kill UI`, `hidden among six pilgrims`

---

## 8p color story (day vs night)

| Role | Day dominant | Owner night accent | Environment anchor |
| --- | --- | --- | --- |
| Wayfarer (×4) | Earth tunics, varied | — | Rug warm wood |
| Sister of Salves | Teal-gray apron hint | Teal vial glow | SW desk emissive |
| Seer | Neutral teen + tiny pin | Purple + white eyes | Crystal emissive |
| Witch (×2) | Neutral teens | Green cuff + void hood | Cauldron emissive |

Global night: **−35–45%** ambient, purple grade, moonbeam on rug — [`../../level-design.md#phase-night`](../../level-design.md#phase-night). Owner role accents sit **above** grade, never on other players.

---

## Shipping priority (8p-first production)

1. **12 teens** + silhouette pass (Wayfarer seats depend on this).
2. **4 role skins:** `herbalist`, `seer`, `witch` (+ no skin for `wayfarer`).
3. Sanctum interactables emissive: `crystal_sw`, `cauldron_e`, potion desk, rug pentacle pulse.
4. Owner `transform_in` for Seer → Witch → Sister (order by dramatic read in tutorial).

Defer non-8p roles per [`roles.md`](./roles.md) until lobby expands past 8.

---

## Cross-links

| Doc | Link |
| --- | --- |
| Full role references (23) | [`roles.md`](./roles.md) |
| Mechanics & decks | [`../../roles.md`](../../roles.md) |
| Sprite specs | [`../../character-design.md`](../../character-design.md) |
| Stations & phases | [`../../level-design.md`](../../level-design.md) |