# Character seat facings — Pixel Lab brief

**Audience:** Sky / pixel art (teens + role night skins)  
**Room:** Attic Sanctum binding rug — **8** cushions on the outer star ring, all sprites **face inward** toward ouija / pentacle hub.

**Read first:** [`../level-design.md`](../level-design.md) · [`../camera-perspective.md`](../camera-perspective.md) · [`../roles.md`](../roles.md) · [`../character-design.md`](../character-design.md) · [`references/room.md`](./references/room.md) (coordinates) · reference photo [`../../assets/reference/attic-sanctum-play.jpg`](../../assets/reference/attic-sanctum-play.jpg)

---

## 1. Character list (T01–T12)

Cosmetic pilgrims only — **facing comes from `seatIndex`**, not `teen_id` (see §4).

| ID | Name | Archetype |
| --- | --- | --- |
| T01 | Marcus | Varsity jock |
| T02 | Courtney | Cheerleader |
| T03 | Brian | AV club / tech nerd |
| T04 | Keisha | Track star |
| T05 | Priya | Honor society |
| T06 | Brett | Surfer dude |
| T07 | Marissa | Emo goth |
| T08 | Miguel | Skater |
| T09 | Aisha | Drama club |
| T10 | David | Auto-shop greaser |
| T11 | Stephanie | Student council preppy |
| T12 | Derek | Metalhead rebel |

Full look / silhouette notes: [`../roles.md`](../roles.md) · [`references/teens.md`](./references/teens.md).

---

## 2. Role list (v1 ship + full roster)

### v1 deck (8 players — art priority)

| `role_id` | Display title | Night skin (owner) | Seat facing rule |
| --- | --- | --- | --- |
| `wayfarer` | Wayfarer | **None** — day teen on self; others see silhouette | Same `seatIndex` facing as teen |
| `herbalist` | Sister of Salves | Transform | **Same seat angle** as teen in that seat |
| `seer` | Seer | Transform | Same |
| `witch` | Witch | Transform (×2 in deck) | Same |

**4 Wayfarer** slots are cosmetic-only duplicates (distinct **teens**, same idle pose family).

**Important:** At night, only the **local player** swaps to `role_*`; everyone else stays **teen silhouette** at the **same seat facing**. Role costumes are **not** a second set of angles — paint each night skin in the **identical ¾ seated pose** as `seatNN` for that cushion.

### Full `role_id` roster (future / non-v1 deck)

| `role_id` | Display title |
| --- | --- |
| `wayfarer` | Wayfarer |
| `doubter` | Doubter |
| `herbalist` | Sister of Salves |
| `bulwark` | Bulwark |
| `nymph` | Nymph |
| `two_witness` | Two-by-Two Witness |
| `constable` | Constable |
| `seer` | Seer |
| `witchfinder` | Witch-Finder |
| `elder` | Elder |
| `binder` | Stockade Binder |
| `confessor` | Confessor |
| `witch` | Witch |
| `hex_thief` | Hex Snatcher |
| `matriarch` | Coven Mother |
| `black_scribe` | Black Ledger Scribe |
| `false_witness` | False Witness |
| `mad_prophet` | Mad Prophet |
| `mourning_witch` | Mourning Witch |
| `mesmerist` | Circle Mesmerist |
| `pretender` | False Convert |
| `lone_heretic` | Lone Heretic |
| `rival` | Rival Cultist |

v1 night skins to ship first: `wayfarer` (n/a), `herbalist`, `seer`, `witch`. Full 23 transforms: [`references/roles.md`](./references/roles.md).

---

## 3. Seat arrangement (8 seats)

**Center target:** rug hub / ouija board at **`(cx, cy) = (10.0, 8.0)`** tiles (**160, 128** px @1×), `CIRCLE_RADIUS = 4.0` tiles (~64 px). See [`references/room.md`](./references/room.md).

**Numbering:** **Counter-clockwise** when viewed from above; **slot 1 = south-east** (camera-near). Matches [`../camera-perspective.md`](../camera-perspective.md) and future `slots.json`.

**Cushion placement** uses angle from **+X east**, **counter-clockwise** (math CCW, screen y-down):

`θ_pos(slot) = −45° + (slot − 1) × 45°`  
`x = cx + R × cos(θ_pos)`, `y = cy − R × sin(θ_pos)` (tiles).

### Top-down diagram (tiles, north = up-screen)

```mermaid
flowchart TB
  subgraph circle["Rug center (10, 8) · R=4"]
    C(("◉ ouija / hub"))
  end
  S4["Seat 4 · N"]
  S5["Seat 5 · NW"]
  S6["Seat 6 · W"]
  S7["Seat 7 · SW"]
  S8["Seat 8 · S"]
  S1["Seat 1 · SE"]
  S2["Seat 2 · E"]
  S3["Seat 3 · NE"]
  S4 --- C
  S5 --- C
  S6 --- C
  S7 --- C
  S8 --- C
  S1 --- C
  S2 --- C
  S3 --- C
```

ASCII (same geometry as `room.md`):

```text
                 seat 4 (N)
          seat 5             seat 3
     seat 6         ◉ hub         seat 2
          seat 7             seat 1
                 seat 8 (S)
        ← W                    E →
              SOUTH (camera-near)
```

| `seatIndex` | Clock on circle | Cushion compass | θ_pos (° from E, CCW) |
| ---: | ---: | --- | ---: |
| 1 | ~5:30 | **SE** | −45 |
| 2 | 3:00 | **E** | 0 |
| 3 | ~1:30 | **NE** | 45 |
| 4 | 12:00 | **N** | 90 |
| 5 | ~10:30 | **NW** | 135 |
| 6 | 9:00 | **W** | 180 |
| 7 | ~7:30 | **SW** | 225 |
| 8 | 6:00 | **S** | 270 |

*(Clock labels are intuitive “wall clock” from above; θ_pos is the implementation bearing on the circle.)*

### Pillow map on play background (`attic-sanctum-play.jpg`)

Eight colored cushions on the rug ring match **`seatIndex`** counter-clockwise from **north (12 o’clock)** on the art. All sprites face the **ouija / spirit board** at the rug hub.

| `seatIndex` | Cushion compass | Pillow color on reference art (clockwise from 12 o’clock) | `facing_8dir` (toward hub) | Sprite file column | Example teen in layout PNG |
| ---: | --- | --- | --- | --- | --- |
| 4 | **N** | **Dark blue** (12 o’clock) | S | `seat_N.png` | T04 Keisha |
| 3 | **NE** | **Green** | SW | `seat_NE.png` | T03 Brian |
| 2 | **E** | **Yellow** | W | `seat_E.png` | T02 Courtney |
| 1 | **SE** | **Magenta / pink** | NW | `seat_SE.png` | T01 Marcus |
| 8 | **S** | **Purple** (6 o’clock) | N | `seat_S.png` | T08 Miguel |
| 7 | **SW** | **Cyan / teal** | NE | `seat_SW.png` | T07 Marissa |
| 6 | **W** | **Orange** | E | `seat_W.png` | T06 Brett |
| 5 | **NW** | **Red** | SE | `seat_NW.png` | T05 Priya |

**Visual QA:** [`../../assets/reference/seating-example-8p.png`](../../assets/reference/seating-example-8p.png) — regenerate with `python3 assets/pipeline/render_seating_example.py`.

At runtime the server assigns **`seatIndex` + `teen_id`**; the client loads `{teenId}_seat{NN}_day.png` for the facing that matches that cushion.

---

## 4. Sitting angle list (authoritative for Pixel Lab)

### Angle convention (use everywhere)

| Field | Rule |
| --- | --- |
| **`facing_deg`** | **0° = North** (up-screen, toward back wall / moon window). **Clockwise positive.** Sprite **nose / chest** points this bearing toward the hub. |
| **`facing_8dir`** | Compass octave toward center: `N`, `NE`, `E`, `SE`, `S`, `SW`, `W`, `NW`. |
| **`θ_pos`** | Cushion on rim — §3 (from east, CCW). |
| Oblique camera | Bodies are **¾ front** toward hub, not true top-down rotation — `facing_deg` is the **logical** bearing; art still obeys [`../camera-perspective.md`](../camera-perspective.md) (~50–55° tilt). |

**Formula** (seat tile position → look at center):

```text
facing_deg = atan2( cx − x_seat, y_seat − cy ) × 180/π   // normalize to [0, 360)
```

*(Equivalent to `atan2(cy − y, cx − x)` with y-axis flipped for compass.)*

### Master table

| `seatIndex` | Cushion | `facing_8dir` | `facing_deg` | `θ_pos` | Feet (tiles) | Feet (px @1×) | Pixel Lab export stem |
| ---: | --- | --- | ---: | ---: | ---: | ---: | --- |
| 1 | SE | **NW** | **315** | −45 | (12.83, 10.83) | (205, 173) | `*_seat01_*` |
| 2 | E | **W** | **270** | 0 | (14.00, 8.00) | (224, 128) | `*_seat02_*` |
| 3 | NE | **SW** | **225** | 45 | (12.83, 5.17) | (205, 83) | `*_seat03_*` |
| 4 | N | **S** | **180** | 90 | (10.00, 4.00) | (160, 64) | `*_seat04_*` |
| 5 | NW | **SE** | **135** | 135 | (7.17, 5.17) | (115, 83) | `*_seat05_*` |
| 6 | W | **E** | **90** | 180 | (6.00, 8.00) | (96, 128) | `*_seat06_*` |
| 7 | SW | **NE** | **45** | 225 | (7.17, 10.83) | (115, 173) | `*_seat07_*` |
| 8 | S | **N** | **0** | 270 | (10.00, 12.00) | (160, 192) | `*_seat08_*` |

`facing_16dir` is unnecessary for v1 — seats sit on **45°** spokes; 8-way labels match exactly.

### File naming (Pixel Lab)

**Pattern:** `{id}_seat{NN}_{variant}.png` — `NN` = `01`…`08`, zero-padded.

| Variant | Example | When loaded |
| --- | --- | --- |
| Day teen | `t01_seat01_day.png` | `phase: day` |
| Silhouette | `t01_seat01_silhouette.png` | `phase: night`, other players |
| Role (owner) | `seer_seat03_night.png` | `phase: night`, self only |

Optional descriptive alias (same angle, for sheets): `teen_marcus_facing_NW_idle` ↔ **seat 1** only.

**Runtime:** Server assigns `seatIndex` + `teen_id`; client resolves  
`assets/teens/{teenId}_seat{NN}_day.png` and matching silhouette / role skin.

Shared constants: `CIRCLE_SLOTS` in `@witch-hunt/shared` ([`packages/shared/src/constants.ts`](../../packages/shared/src/constants.ts)).

### Mirror / flip (not recommended for v1 ship)

| Approach | Count | Notes |
| --- | ---: | --- |
| **Recommended** | **8** unique seated poses | Oblique 50–55° breaks left/right symmetry; N vs S read different depth. |
| 4 bases + flip | 4 + mirror | Only viable for **flat top-down**; **do not** flip to derive seat 4 from seat 8 on this camera. |
| Lazy pairs | 2–4 | Insufficient — silhouettes must stay distinct per [`../character-design.md`](../character-design.md). |

If prototyping only: horizontal flip maps **W ↔ E** (`seat2` ↔ `seat6`) and **NW↔NE** pairs **(`seat5`↔`seat3`, `seat1`↔`seat7`)** in pure top-down — verify on rug before ship.

---

## 5. Art pipeline note

| Topic | Rule |
| --- | --- |
| **Unique facings** | **8** — one seated ¾ pose per `seatIndex` (all 12 teens + role skins reuse angles by seat). |
| **Canvas** | **32×32** export (hats may use **32×40** if feet anchor fixed) — [`../character-design.md`](../character-design.md). |
| **Feet anchor** | Bottom-center **`[16, 30]`** in frame; align to feet px in table — drives **Y-sort** unchanged. |
| **Idle** | Single `idle` per seat (+ optional 2-frame bob); no walk cycle v1. |
| **Silhouette** | Same pose / anchor as day; fill `#0d0d12`, rim `#2a2a35`. |
| **Production order** | Paint **`seat01`–`seat08` facing keys** once → skin T01–T12 → v1 roles (`herbalist`, `seer`, `witch`). |

**Workload guardrail:** Teens do **not** need 12×8 unique drawings if layers are shared — minimum deliverable is **8 facing masters** + per-teen palette/hair/accessory overlays. If Pixel Lab exports flat composites, expect **12 teens × 8 seats × 2 (day + silhouette)** before role skins.

---

## 6. Cross-links

| Doc | Link |
| --- | --- |
| Circle math & `slots.json` | [`references/room.md`](./references/room.md#eight-slot-circle-layout) |
| Camera / slot diagram | [`../camera-perspective.md`](../camera-perspective.md) |
| Teen pixels | [`../character-design.md`](../character-design.md) |
| v1 deck visuals | [`references/roles-8p-deck.md`](./references/roles-8p-deck.md) |
| Code constants | [`packages/shared/src/constants.ts`](../../packages/shared/src/constants.ts) (`CIRCLE_SLOTS`, sprite keys) |

---

## Copy-paste summary (seat → facing)

| Seat | Cushion | Face toward hub |
| ---: | --- | --- |
| 1 | SE | NW (315°) |
| 2 | E | W (270°) |
| 3 | NE | SW (225°) |
| 4 | N | S (180°) |
| 5 | NW | SE (135°) |
| 6 | W | E (90°) |
| 7 | SW | NE (45°) |
| 8 | S | N (0°) |