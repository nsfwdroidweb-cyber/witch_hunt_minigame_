# Witch Hunt — Map Camera & Perspective

This document locks the **camera angle and floor-plan grammar** for the playable space, using the witch-lair reference art as the single source of truth.

**Reference:** [`../assets/reference/witch-lair-room.jpg`](../assets/reference/witch-lair-room.jpg)

---

## Perspective type

| Property | Target value | Notes |
| --- | --- | --- |
| **Projection** | **Oblique top-down** (fake-isometric) | Not true 3D perspective; parallel verticals, no vanishing-point walls |
| **Tilt** | **~50–55°** from horizontal (camera pitched down) | Matches “see floor + front faces of furniture” |
| **Rotation (yaw)** | **0°** — room aligned to screen | Top of image = north wall; bottom = south / camera-near edge |
| **Comparable games** | *Stardew Valley* interiors, *Hyper Light Drifter* towns, classic 16-bit JRPG houses | Readable circle for character placement |

### What the player should read from the angle

- **Floor boards** run roughly **top → bottom** (deeper = toward north wall).
- **North wall** (window, altar desk, skull alcove) shows **front faces** plus a sliver of top.
- **East wall** (bookshelf, chairs) and **west** (hearth) show **side depth** — east-facing and west-facing props respectively.
- **Vertical height** is artistic, not simulated: characters are **billboards / sprites** sorted on **Y** (see layering).

```text
        NORTH (back wall — window & altar)
              ┌─────────────────────────┐
              │    ☽ window / moon     │
              │  [altar]    [books]     │
     WEST ◄   │                         │   ► EAST
   (hearth)    │    ◉ SUMMONING RUG      │  (cauldron)
              │       (play circle)      │
              │  [crystal]    [bedroll]  │
              └─────────────────────────┘
        SOUTH (near edge — slightly more floor visible)
              ═══ camera looks this way ═══
```

---

## Framing & safe zones

| Zone | Purpose | Art / UI |
| --- | --- | --- |
| **Center 40%** | **Summon circle** — teen huddle, vote VFX, night silhouette ring | Keep furniture sparse; rug pentacle is focal point |
| **North band** | Narrative “master” space (grimoire, moonbeam) | **Cantor** phase banner / automated log anchor |
| **Corners** | **Role flavor props** (crystal ball SW, cauldron E, bookshelf NE) | Night UI can highlight *your* station when your role wakes |
| **Outer 8% margin** | Letterboxing safe area | HUD: chat, role card, timer |

**Moonbeam:** Single **cyan shaft** from window onto rug center — use as shared **night-state** light (dims globally, beam intensifies at night).

---

## Tile grid (implementation)

Use a logical grid for collision, pathing, and **Y-sort** anchors — art can overshoot cell bounds.

| Setting | Recommendation |
| --- | --- |
| Cell size | **16×16** or **32×32** px at base resolution |
| Room footprint | **~20×14** cells (adjust after first pass on reference trace) |
| Circle radius | **4 cells** from rug center (**v1: 8 slots**); see [`level-design.md`](./level-design.md) |
| Rug center | Grid cell approximately **(10, 8)** in a 20×14 room (tune to traced art) |

### Character slot layout (day & night)

Place **N** teens on a **circle** centered on the pentacle, facing **inward** (sprites flip toward rug center).

```text
              slot 8    slot 1
           slot 7            slot 2
              slot 6  RUG  slot 3
                 slot 5  slot 4
```
*(8 seats, counter-clockwise from SE near camera.)*

- **Slot 1** starts at **south-east** (near camera); numbering **counter-clockwise** when viewed from above.
- **Cantor** (NPC only, not a player) may use north **altar desk** for flavor sprite; phases are server-driven.

---

## Layer order (back → front)

1. **Background walls** (purple stone, wood trim)
2. **Floor + rug decal** (crack in planks is floor layer only)
3. **Tall north props** — window frame, altar, bookshelf (split if characters walk “behind” legs)
4. **Mid props** — chairs, chest, side tables, cauldron base
5. **Characters** — single layer, **Y-sort by feet position** (`sortKey = feetY`)
6. **Foreground overlays** — cauldron glow, candle blooms, **night vignette**
7. **UI**

**Rule:** Two teens on the same circle point share similar `feetY`; use **slot index** as tie-breaker so draw order is stable.

---

## Scale bible (pixel art)

Tune once on reference resolution; keep ratios.

| Element | Target height (px @ 320×180 logical upscale) |
| --- | ---: |
| Teen sprite (standing) | **24–32** px tall (see [character-design.md](./character-design.md)) |
| Role form (night transform) | **28–36** px (same feet anchor) |
| Rug outer diameter | **~96–112** px |
| Door / archway | **40–48** px tall opening |
| Bookshelf | **56–64** px |

Characters’ **feet** sit on the **circle chord**, not the rug texture center — avoids floating on pentacle glow.

---

## Lighting states

| Phase | Global | Key lights |
| --- | --- | --- |
| **Day** | Warm ambient; candles steady | Window moon soft; discuss in full color |
| **Night** | **−40% ambient**, desaturate slightly | Moonbeam on rug; cauldron + crystal emissive |
| **Dawn** | Snap ramp to day over 1–2 s | Flash on deaths / execution |

---

## Camera motion (optional polish)

| Motion | Use |
| --- | --- |
| **Fixed** (recommended v1) | Camera locked; readability for chat + circle |
| **Subtle zoom** | Night: 5% zoom toward rug center; Day: reset |
| **No orbit** | Oblique angle must not drift — breaks tile alignment |

---

## Export checklist for art pipeline

- [ ] Room base export at **1×** with consistent oblique angle vs reference JPG
- [ ] Separate **rug pentacle** layer (for pulse shader at night)
- [ ] **8 walk slots** marked in Tiled / Aseprite (`slots.json` in [`design/references/room.md`](./design/references/room.md))
- [ ] Prop hotspots: crystal (SW), hearth (W), cauldron (E), grimoire (N)
- [ ] Teen **silhouette sheet** (blacked-out night form) matching each teen palette shape
- [ ] Role transform sheets **client-only** (see [rules.md](./rules.md) — night visibility)

---

## Related docs

- Setting & circle play: [gameplay.md](./gameplay.md)
- Night silhouette / transform rules: [rules.md](./rules.md) § Online presentation
- Role list & teen roster: [roles.md](./roles.md)