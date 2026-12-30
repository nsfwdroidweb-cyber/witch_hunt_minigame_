# Witch Hunt — Level Design Architecture

Single playable space: the **Attic Sanctum**. No overworld, no room transitions in v1. This doc defines how that level is built, lit for **day / night / dawn**, and sized for a **fixed 8** circle players in v1.

**Room reference bible:** [`design/references/room.md`](./design/references/room.md)

**Reference room (canonical play):** [`../assets/reference/attic-sanctum-play.jpg`](../assets/reference/attic-sanctum-play.jpg) — open shell + match canvas (`intro-room-bg.jpg`). Archived earlier layout: [`witch-lair-room.jpg`](../assets/reference/witch-lair-room.jpg).  
**Camera math:** [`camera-perspective.md`](./camera-perspective.md)  
**Characters on the circle:** [`character-design.md`](./character-design.md)

---

## Is one room reference enough?

**Yes for v1.** The attic sanctum play JPG is sufficient to:

- Lock **oblique angle** (~50–55°), north = window wall, south = camera-near edge.
- Trace **footprint**, rug center, and **8 slot** circle.
- Author **day base** art and **night/dawn** as layered tints + emissive overlays (not separate drawings).

**Optional later (not blocking):**

| Extra reference | Why |
| --- | --- |
| Orthographic top-down sketch | Validates circle radius vs furniture collision |
| One cropped prop sheet | Pixel-perfect cauldron / crystal ball at gameplay scale |
| Empty room (no furniture) | Faster iteration on wall/floor palette |

You do **not** need multiple full room paintings for day and night—use one master layer stack and phase shaders.

---

## Player count (v1 locked)

**Witch Hunt v1** ships **exactly 8** pilgrim seats on the binding rug—no flexible 6–12 lobby. Deck: **4 Wayfarer + Sister of Salves + Seer + 2 Witch** ([`roles.md`](./roles.md)). Matchmaking always targets **8** ([`platform.md`](./platform.md)).

Rationale: Facebook Mafia–style tables often played **8–10**; a fixed **8** keeps mobile UI, silhouettes, and deal math simple for first ship. Lobby is **only players** (no Cantor seat).

Future versions may add larger circles; art and `slots.json` should not assume more than **8** anchors in v1.

See also [social-games-platform.md](./design/references/social-games-platform.md) · [ui-style-guide.md](./design/references/ui-style-guide.md).

---

## Level structure (data model)

```text
Level "attic_sanctum_v1"
├── metadata (bounds, grid, slot count 8)
├── layers[]          // render order, z-policy
├── interactables[]   // crystal, cauldron, altar (night UI anchors)
├── circle_slots[8]   // position, facing, sortY
└── phase_profile     // day | night | dawn color grading
```

Everything is **static** except: character sprites, VFX, UI, and phase lighting.

---

## Spatial layout (from reference)

```text
NORTH  ┌──────────────────────────────────┐
       │  skull alcove    MOON WINDOW     │
       │  (NW)            grimoire desk   │
       │                  bookshelf chairs│
WEST   │  hearth ────── RUG / PENTACLE ────── cauldron │  EAST
       │  crystal desks                      bedroll   │
SOUTH  └──────────────────────────────────┘
              (most floor visible here)
```

| Anchor | Grid (see below) | Gameplay use |
| --- | --- | --- |
| Rug centroid | ~(10, 8) on 20×14 | Vote VFX, moonbeam target |
| Moon window | north center | Cantor banner, night key light |
| SW crystal | corner | **Seer** night UI hint |
| East cauldron | mid-east wall | Coven kill VFX |
| NW skull arch | north-west | **Stockade Binder** flavor |
| Floor crack | SW → center | **Hex Snatcher** flavor |

---

## Tile grid & coordinates

| Constant | Value | Notes |
| --- | ---: | --- |
| `TILE` | **16 px** | Base tile; art may export @2× |
| `ROOM_W` × `ROOM_H` | **20 × 14** tiles | 320×224 px @1× interior |
| `CIRCLE_RADIUS` | **4.0 tiles** (~64 px) | Fits 8 chibi pilgrims on rug star ring |
| `SLOT_COUNT` | **8** | Fixed v1; all seats filled at deal |

**Circle slots:** even angles on circumference; `feetY` drives draw sort ([`camera-perspective.md`](./camera-perspective.md)).

**Safe zone:** keep inner 40% of viewport for characters; HUD in outer 8% margins (chat, timer, Cantor log).

---

## Layer stack (render architecture)

| Order | Layer ID | Content | Day | Night |
| ---: | --- | --- | --- | --- |
| 0 | `bg_walls` | Purple stone, wood trim | ✓ | ✓ (darker) |
| 1 | `floor` | Planks + crack decal | ✓ | ✓ |
| 2 | `rug` | Pentacle; emissive pass | subtle | **pulse** |
| 3 | `props_back` | Window, bookshelf back, arch | ✓ | ✓ |
| 4 | `characters` | Pilgrim teens / silhouettes | color | silhouettes |
| 5 | `props_front` | Cauldron lip, candle blooms | ✓ | emissive |
| 6 | `fx` | Moonbeam shaft, murder flash | low | **strong** |
| 7 | `post` | Vignette, color grade | day LUT | night LUT |
| 8 | `ui` | Chat, vote, Cantor | ✓ | ✓ |

**Y-sort:** characters between `props_back` and `props_front`; split tall props if pilgrims walk “behind” them (v1: no walking—slots only).

---

## Day / night / dawn (one room, three profiles)

Do **not** ship three separate backgrounds. Ship **one** master art set + `phase_profile` on the client (or server tells `phase` enum).

### `phase: day`

| Channel | Target |
| --- | --- |
| Ambient | Warm, full saturation |
| Window | Soft blue moon **outside** only |
| Candles | Small warm bloom |
| Rug | Visible; pentacle glow **off** or 10% |
| Characters | Full-color teen sprites |

### `phase: night`

| Channel | Target |
| --- | --- |
| Ambient | **−35% to −45%** brightness, slight desaturate |
| Global | Cool purple tint |
| Moonbeam | **Cyan shaft** rug center (sprite or mesh) |
| Cauldron / crystal | Green/cyan **emissive** loop |
| Rug pentacle | Slow pulse 20–40% |
| Characters | Others **silhouette**; self role transform ([`rules.md`](./rules.md)) |
| Vignette | Edge darken 15% |

### `phase: dawn` (transition, 1–2 s)

| Step | Effect |
| --- | --- |
| 0 | Hold final night grade |
| 0.3s | Flash on death slot (if any) |
| 1.0s | Lerp to `day` profile |
| End | Show Cantor log overlay |

Server emits `phase` + `dawn_events[]`; client animates LUT and FX.

---

## Interactables (server-linked anchors)

Not clickable world RPG—anchors for **where UI points**.

| `interactable_id` | Role hooks |
| --- | --- |
| `crystal_sw` | Seer, Two-by-Two Witness |
| `cauldron_e` | Coven kill confirm VFX |
| `altar_n` | Cantor / Witch-Finder |
| `moonbeam` | Generic night wake |

Client maps `role_id` → optional camera nudge or icon above anchor (owner only at night).

---

## Asset deliverables (v1)

| Asset | Spec |
| --- | --- |
| `attic_sanctum_day.png` | Full room @2×, transparent holes for window |
| `attic_layers/*.png` | Split if needed for Y-sort |
| `rug_pentacle_emissive.png` | Additive night pulse |
| `fx_moonbeam.png` | Rotated shaft |
| `lut_day.png` / `lut_night.png` | Optional 16×16 color grade |
| `slots.json` | 8 positions in room space ([`design/references/room.md`](./design/references/room.md)) |
| `phase_profiles.json` | Numbers for shaders |

---

## Relation to `camera-perspective.md`

- **camera-perspective.md** — lens angle, slot diagram, scale bible (update character height to match [`character-design.md`](./character-design.md): **~24–32 px** on-screen @2× art).
- **level-design.md** (this file) — scene graph, phases, FB-style player sizing, pipelines.

---

## QA checklist

- [ ] 8 silhouettes fit on rug without overlapping props
- [ ] Chat UI does not cover south-side slots
- [ ] Night silhouettes readable against rug (outline 1px)
- [ ] Dawn flash visible on both day and night starting states
- [ ] Phase sync matches server `match.phase` (no client-only night)