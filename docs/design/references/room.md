# Attic Sanctum — Room Reference (v1)

Design-only bible for the single playable space **Attic Sanctum**. Locks architecture, day/night/dawn art direction, oblique pixel notes, **8-player** circle coordinates, and AI prompt seeds.

**Master reference (spatial truth):** [`../../../assets/reference/witch-lair-room.jpg`](../../../assets/reference/witch-lair-room.jpg)

**Implementation companions:** [`../../level-design.md`](../../level-design.md) · [`../../camera-perspective.md`](../../camera-perspective.md)

**v1 player count:** **Fixed 8** on the binding rug (not 12). Lobby fills exactly eight pilgrim seats before deal.

---

## Is one reference JPG enough?

| Need | Covered by JPG alone? |
| --- | --- |
| Oblique angle (~50–55°), north = window wall | **Yes** |
| Furniture placement, rug centroid, prop silhouettes | **Yes** |
| Day base paint + night emissive *locations* | **Yes** (shader stack, not second painting) |
| 8-slot circle fit on rug | **Yes** (trace outer star ring) |
| Pixel-perfect prop export @ gameplay scale | **Optional** — cropped prop sheet per landmark |
| Orthographic top-down collision pass | **Optional** — validates radius vs cauldron/bookshelf |
| Empty shell (walls/floor only) | **Optional** — faster palette iteration |

Ship **one** layered master (`attic_sanctum_day.png` + emissive splits). Day/night/dawn are **phase profiles**, not separate full-room illustrations.

---

## Room architecture by landmark

Projection: **oblique top-down** (fake-isometric). Verticals parallel; floor reads deeper toward the north wall. See [`../../camera-perspective.md`](../../camera-perspective.md).

```text
NORTH  ┌────────────────────────────────────────────┐
       │ [skull arch]   ☽ WINDOW + moonbeam         │
       │              [grimoire altar desk]          │
       │ [sun disc]     shelf    │  bookshelf+chairs│
WEST   │ [map hearth] ─── RUG / STAR PENTACLE ─── [cauldron+fire] │ EAST
       │ [crystal desk row]              bedroll  │
SOUTH  └────────────────────────────────────────────┘
              (camera-near; most open floor)
```

### North band — narrative “master” wall

| Landmark | Position | Volumes / materials | Gameplay / flavor |
| --- | --- | --- | --- |
| **Great window** | North center, arched lattice | Cool exterior plane; thick wood frame; light shaft volume to rug | Cantor banner anchor; **moonbeam** key at night |
| **Grimoire altar** | Under window, full width desk | Blue drape, open book, vial cluster, small purple crystal | **Coven Mother**, **Black Ledger Scribe** station flavor |
| **Sun disc** | North wall, left of window | Brass/orange radial ornament (day reads as sun; night reads dormant) | Decorative; dawn warm accent |
| **Wall shelf** | North-right | Plant pot, purple vase on narrow ledge | Clutter depth only |
| **High chairs** | NE, two tall backs | Dark wood, face room | Break north wall line; avoid blocking slots 3–4 |

### Northeast — knowledge corner

| Landmark | Position | Volumes / materials | Gameplay / flavor |
| --- | --- | --- | --- |
| **Main bookshelf** | NE corner, angled into room | Tall oak, mixed spine colors, slight overhang | **False Witness** flavor; Y-sort split if teens ever walk behind |

### East — ritual heat

| Landmark | Position | Volumes / materials | Gameplay / flavor |
| --- | --- | --- | --- |
| **Cauldron** | Mid-east on stone pad | Black iron lip (foreground layer), green brew surface | **Witch** / Coven kill confirm VFX (`cauldron_e`) |
| **Hearth fire** | Under/side of cauldron | Orange embers, low flame | Warm fill; stronger emissive at night |
| **Skull staff** | Leans on cauldron | Bone skull topper, gnarled wood | Silhouette read; no interact |

### South-east — rest nook

| Landmark | Position | Volumes / materials | Gameplay / flavor |
| --- | --- | --- | --- |
| **Bedroll / small rug** | SE floor | Blue cloth, low pile | Slot 1–2 clearance; keep feet zone empty |
| **Side table** | Beside bedroll | Bowl, scroll, candle | Minor clutter |

### West — hearth and scrying

| Landmark | Position | Volumes / materials | Gameplay / flavor |
| --- | --- | --- | --- |
| **Map hearth** | West wall, mid | Recessed niche, pinned scroll/map, orange glow | **Constable** / **Mourning Witch** hearth flavor |
| **Crystal station** | SW | Low cabinets; **crystal ball** on pedestal (hero prop) | **Seer** night UI (`crystal_sw`) |
| **Aux desk** | SW | Red book, small plant on cabinet top | Potion-adjacent read with Salves |

### Northwest — bound dead

| Landmark | Position | Volumes / materials | Gameplay / flavor |
| --- | --- | --- | --- |
| **Skull alcove** | NW arched recess | Large antler/skull crown, red-bound shelves | **Stockade Binder** flavor (`altar_n` family) |

### Floor — binding circle

| Landmark | Position | Volumes / materials | Gameplay / flavor |
| --- | --- | --- | --- |
| **Plank floor** | Full room | Vertical grain, dark walnut | Crack decal SW → center: **Hex Snatcher** flavor |
| **Binding rug** | Center | Tattered burgundy round; **blue compass star**; moon/sun medallion at hub | Vote VFX, **8 slots** on outer star ring, moonbeam target |

### Shell

| Element | Notes |
| --- | --- |
| Walls | Lavender-purple stone/plaster between heavy square columns |
| Columns | Corner + mid-wall piers; same purple family, darker grout |
| Ceiling | Not drawn (vignette implies attic slope off-screen) |

---

## Day version — art direction

Same geometry as reference. Mood: **lived-in sanctuary, afternoon spell-work** — mysteries present but readable; teens in full color.

### Palette (hex ranges — art targets, not brand marks)

| Role | Hex range | Use |
| --- | --- | --- |
| Wall stone | `#5C4A6E` – `#7D6B8F` | Primary enclosure |
| Column / trim | `#4A3D5C` – `#5E4F72` | Structural read |
| Floor wood | `#3A2818` – `#5C4030` | Planks + crack shadow |
| Rug field | `#6B1A3A` – `#8B2548` | Burgundy/magenta body |
| Rug star / compass | `#6EC8E8` – `#A8E0F0` | Day: matte cloth dye, low glow |
| Cloth accents (desk, bedroll) | `#2E5A8A` – `#4A7AB0` | Cool contrast on warm floor |
| Cauldron iron | `#1A1A22` – `#2D2D38` | Brew `#3DAA55` – `#5CC47A` subtle (not neon) |
| Crystal ball | `#48B8E8` – `#7AD4FF` | Soft inner gradient |
| Hearth ember | `#C85A20` – `#F0A030` | Small blooms only |
| Candle / bottle glints | `#E8C878` – `#FFE8B0` | Specular accents |

### Lighting (day)

| Channel | Target |
| --- | --- |
| Ambient | Warm-neutral; **full saturation** on characters |
| Key | Soft **cool daylight** through window (weak vs night moonbeam) |
| Fill | Bounce from floor/rug; slight purple in shadow |
| Candles | Steady 1–2 px warm bloom; no pulse |
| Window exterior | Pale sky or faint moon **outside** only (story: stormy afternoon) |

### Mood board references (tone only)

| Medium | What to borrow |
| --- | --- |
| *Stardew Valley* interiors | Oblique readability, cozy clutter |
| *Eastward* / *Hyper Light Drifter* villages | Limited palette, strong silhouettes |
| *Grim Fandango* sets | Stylized depth without true perspective |
| Fantasy illustration | Witch attics with **one** strong light source — avoid photoreal |

No copyrighted frame grabs in repo; use these as verbal direction for artists and prompts.

---

## Night version — same geometry, different light

Do **not** repaint the room. Night = **global grade + emissive overlays + moonbeam sprite**.

### Shader / grade shifts

| Channel | Target |
| --- | --- |
| Ambient | **−35% to −45%** luminance; slight desaturate (−10–15%) |
| Global tint | Cool purple multiply `#3A2D55` @ 15–25% |
| Window | Exterior deep blue `#1A2840` – `#2A3D5C`; lattice brighter rim |
| Characters | Other players **silhouette**; owner sees role transform only ([`../../rules.md`](../../rules.md)) |
| Vignette | Radial edge darken **~15%** |

### Emissive heroes (looping, 8–12 fps stepped)

| Source | Color | Behavior |
| --- | --- | --- |
| **Moonbeam** | Cyan `#4FC3F7` – `#81D4FA` | Additive shaft window → rug hub; strongest on medallion |
| **Cauldron brew** | Toxic green `#39B54A` – `#6FE07A` | Meniscus highlight + occasional bubble pop |
| **Crystal ball** | Electric blue `#29B6F6` – `#80D8FF` | Inner swirl 20–30% pulse |
| **Rug star** | Same cyan family | Slow breathe **20–40%** opacity on compass lines |
| **Hearth / fire** | Orange `#FF6F00` – `#FFAB40` | Low-frequency flicker |
| **Candles** | Warm `#FFB74D` | Slightly stronger than day |

### Moonbeam (implementation notes)

- Single mesh/sprite: trapezoid or ray bundle, **soft edges** (no hard laser).
- Sort: above rug decal, below character feet on beam center (or split layer).
- Optional: dust motes in shaft at night only (sparse particles).

---

## Dawn transition — VFX notes

Server sends `phase: dawn` + `dawn_events[]` (death slot, protection, no-kill). Client runs **1.0–2.0 s** sequence ([`../../level-design.md`](../../level-design.md)).

| Time | Visual |
| --- | --- |
| **0.0 s** | Hold final **night** LUT |
| **0.2–0.4 s** | If execution/kill: **white–gold flash** on affected slot + brief rug pulse |
| **0.4–1.0 s** | Moonbeam **desaturate** → warm peach; window exterior lerp blue → rose `#E8A0A8` – `#F5D0A8` |
| **0.6–1.4 s** | Global LUT lerp night → day; emissive cauldron/crystal **dim to day levels** (not off instantly) |
| **1.0–2.0 s** | Ambient crosses **50% day**; silhouettes **snap or 3-frame dissolve** to teen color |
| **End** | Cantor log overlay; `phase: day` |

**Avoid:** long fades that hide readability; **do** keep one obvious flash for deaths on mobile.

---

## Prop-by-prop pixel art (@ oblique angle)

Export @ **2×**; logical room **320×224** interior ([`../../level-design.md`](../../level-design.md)). Outline: **1 px darkest purple** `#2A2038` on gameplay props.

| Prop | Height (px @1×) | Oblique / pixel notes |
| --- | ---: | --- |
| Great window | 48–56 | Show **front face** of lattice + thin sill top plane (2–3 px); exterior in separate plane for day/night swap |
| Grimoire desk | 28–32 tall surface | Drape = 2-step folds; book = white page wedge + red ribbon |
| Bookshelf NE | 56–64 | **Stair-step** right face; 3–4 saturated spine pixels per row |
| Cauldron | 32–40 iron | **Split layer:** base back / brew surface / lip front; brew = 3 green tones + 1 highlight pixel |
| Skull staff | 40–48 | Curve = single-pixel diagonal chain |
| Map hearth | 24–32 niche | Arch repeat from skull alcove vocabulary |
| Crystal ball | 16–20 sphere | 4-tone sphere template; pedestal 8 px wide at base |
| Skull alcove | 48–56 arch | Skull = 3-value bone; shelves recede with **one** depth column |
| Rug | ~96–104 outer Ø | Hub medallion **8 px** readable; star points align with **slot bearings** |
| Floor crack | decal | Jagged 1 px line; widen to 2 px only in shadow |
| Chairs NE | 40–48 | Same wood ramps as bookshelf |
| Bedroll | 12–16 pile | 2 blue values; no character overlap |

**Angle rule:** Each prop shows **top plane (1–4 px)** + **front face** + optional **side face** (east/west props only). No vanishing-point convergence.

---

## Eight-slot circle layout

**Grid:** `TILE = 16 px`, room **20×14** tiles, origin top-left of interior.

| Constant | Value |
| --- | ---: |
| Rug / circle center `(cx, cy)` | **(10.0, 8.0)** tiles — hub medallion |
| `CIRCLE_RADIUS` | **4.0 tiles** (64 px @1×) — feet on star ring; tune ±0.25 after trace |
| `SLOT_COUNT` | **8** fixed |
| Numbering | **Counter-clockwise** from above; **slot 1 = south-east** (camera-near) |
| Facing | Each sprite looks toward `(cx, cy)` |
| `sortY` | `feetY` in pixels; tie-break **lower slot index** |

### Slot diagram (8)

```text
              slot 6    slot 5
         slot 7              slot 4
              ╲   RUG   ╱
         slot 8      slot 3
              slot 1    slot 2
```

### Coordinates (feet anchor, tile space)

Angles from **east**, **counter-clockwise** (y-down screen):  
`θ(slot) = -45° + (slot − 1) × 45°`  
`x = cx + R × cos(θ)`, `y = cy − R × sin(θ)` (tile units).

| Slot | θ (°) | x (tiles) | y (tiles) | x (px @1×) | y (px @1×) | Compass |
| ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | −45 | 12.83 | 10.83 | 205 | 173 | SE |
| 2 | 0 | 14.00 | 8.00 | 224 | 128 | E |
| 3 | 45 | 12.83 | 5.17 | 205 | 83 | NE |
| 4 | 90 | 10.00 | 4.00 | 160 | 64 | N |
| 5 | 135 | 7.17 | 5.17 | 115 | 83 | NW |
| 6 | 180 | 6.00 | 8.00 | 96 | 128 | W |
| 7 | 225 | 7.17 | 10.83 | 115 | 173 | SW |
| 8 | 270 | 10.00 | 12.00 | 160 | 192 | S |

**facing_deg** (sprite toward center): `θ_f = atan2(cy − y, cx − x)` in degrees.

### Example `slots.json` fragment (8 entries)

```json
{
  "center": { "x": 160, "y": 128 },
  "radius_px": 64,
  "slots": [
    { "id": 1, "x": 205, "y": 173, "feetY": 173 },
    { "id": 2, "x": 224, "y": 128, "feetY": 128 },
    { "id": 3, "x": 205, "y": 83, "feetY": 83 },
    { "id": 4, "x": 160, "y": 64, "feetY": 64 },
    { "id": 5, "x": 115, "y": 83, "feetY": 83 },
    { "id": 6, "x": 96, "y": 128, "feetY": 128 },
    { "id": 7, "x": 115, "y": 173, "feetY": 173 },
    { "id": 8, "x": 160, "y": 192, "feetY": 192 }
  ]
}
```

Hide unused slots: **N/A in v1** — always eight occupied or lobby not starting.

---

## AI art generation — prompt seeds (text only)

Use as **starting prompts**; iterate with locked oblique angle and reference JPG attached in your tool of choice. No trademarked names in shipped assets.

### Sanctum — day base (`attic_sanctum_day`)

```text
oblique top-down pixel art witch attic interior, 16-bit RPG room, camera tilted 50 degrees,
purple stone walls wooden pillars, dark plank floor with crack, large torn burgundy circular rug
with cyan compass star and moon sun medallion center, north arched window soft daylight,
grimoire desk blue cloth potion bottles, northeast wooden bookshelf, east black cauldron green liquid,
southwest crystal ball on cabinet glowing soft blue, northwest arched skull bookshelf,
warm cozy palette lavender and walnut, no characters, no text, game background tile
```

### Sanctum — night lighting pass (`phase_night overlays`)

```text
same room layout unchanged, night interior pixel art, dim purple ambient,
strong cyan moonbeam from north window to rug center, cauldron green emissive glow,
crystal ball bright blue magical light, fireplace orange embers, rug star symbols faint pulse,
high contrast silhouettes friendly, no characters, no text, layer for game multiply blend
```

### Sanctum — dawn keyframe (marketing / VFX ref)

```text
witch attic interior oblique pixel art, dawn transition moment,
window light shifting from blue moon to peach sunrise, mixed cyan and gold light on rug,
magical clutter subdued, hopeful mood, no characters, no text
```

### Single-prop seeds (optional supplements)

```text
pixel art cauldron oblique view, black iron lip, green bubbling potion, 32px tall game prop, transparent background
```

```text
pixel art crystal ball on wooden stand oblique, blue inner glow, 24px tall, transparent background
```

---

## Related deliverables

| Asset | Spec |
| --- | --- |
| `attic_sanctum_day.png` | Full room @2× |
| `rug_pentacle_emissive.png` | Additive night pulse |
| `fx_moonbeam.png` | Shaft for night/dawn lerp |
| `slots.json` | **8** positions (table above) |
| `phase_profiles.json` | Day / night / dawn numbers |

See [`../../level-design.md`](../../level-design.md) for layer stack and interactable IDs.