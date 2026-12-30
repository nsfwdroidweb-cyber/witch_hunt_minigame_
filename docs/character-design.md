# Witch Hunt — Core Character Design

Pilgrim **teens** (day) and **role forms** (night, owner-only) share one **chibi pixel** language. Reference boards:

| Board | File |
| --- | --- |
| Teen / pilgrim body types | [`../assets/reference/pixel-teens-sample.jpg`](../assets/reference/pixel-teens-sample.jpg) |
| Role / class silhouettes | [`../assets/reference/pixel-roles-sample.jpg`](../assets/reference/pixel-roles-sample.jpg) |

**Gameplay roster:** [`roles.md`](./roles.md) · **Silhouette rules:** [`rules.md`](./rules.md) · **Circle placement:** [`level-design.md`](./level-design.md) · **Seat facings (Pixel Lab):** [`design/character-seat-angles.md`](./design/character-seat-angles.md)

---

## Design pillars

| Pillar | Rule |
| --- | --- |
| **Read at scale** | Readable on mobile Facebook/Reddit iframe; no 1px facial detail |
| **Silhouette first** | Each teen distinguishable when **blacked out** at night |
| **Modular** | Same base body; swap hair, hat, tunic palette |
| **Pilgrim cast** | **80s teen archetypes** in travel clothes / cloaks—simple shapes, decade cues (letterman, bow, lanyard), not high fantasy armor (role forms excepted) |
| **Role fantasy** | Night transform can be more “costume” (Seer robes, knight helm) per role sheet |

---

## Canvas & proportions (from reference art)

| Spec | Target |
| --- | --- |
| **Source cell** | **16×16** to **20×24** px core figure (before outline) |
| **Exported frame** | **32×32** px per character (padding for hats/hair) |
| **Display on sanctum** | **~24–32 px tall** on room (@2× art scaled into level) |
| **Head : body** | ~**50%** height — chibi / big head |
| **Outline** | **1 px** near-black (`#1a1a2e` or pure black), closed shapes |
| **Eyes** | Two vertical **1×2** px blocks; **2 px** gap; no mouth required |
| **Facing** | **¾ front toward rug hub** — per `seatIndex` bearing ([`design/character-seat-angles.md`](./design/character-seat-angles.md)); not a free 8-way walk |
| **Feet** | Separate **1–2 px** shoes; feet = sort anchor |

```text
     ┌──────┐
     │ hair │  ← tallest hats may occupy +4 px above cell
     ├──────┤
     │ eyes │
     ├──────┤
     │torso │
     ├──┬───┤
     │legs│   │
     └────┘
```

---

## Palette rules

| Use | Guidance |
| --- | --- |
| **Skin** | 2 tones max + outline; **4+ distinct skin-tone bands** across T01–T12 (see [`roles.md`](./roles.md) teen table) |
| **Clothing** | 2–3 tones per garment |
| **Total per teen** | **~6–10 colors** + outline |
| **Night silhouette** | Single fill `#0d0d12` + **1px** `#2a2a35` rim; **no** role hue leaked |
| **Role form** | May use saturated accents (purple Seer, green Coven) — **never** on other clients |

Avoid pure white large fields (compresses on mobile); off-white tunics OK.

---

## Teen layer system (12 — 80s archetypes)

**Roster:** Twelve named **80s high-school tropes** (jock, cheerleader, nerd, …)—see [`roles.md`](./roles.md) and [`design/references/teens.md`](./design/references/teens.md). **v1** deals **8 distinct** `teen_id`s per match from this pool; silhouettes must stay unique when any eight sit on the circle.

Build each `T01–T12` as layers in Aseprite:

```text
teen_base
├── body_legs (skin + shoes)
├── torso (tunic / coat)
├── head_skin
├── hair (or hat replaces hair)
└── accessory (scarf, satchel strap, glasses) ← critical for silhouette
```

**Reference teen sheet mapping (4-up sample):**

| Sample position | Suggested roster direction |
| --- | --- |
| Red shirt / blue pants | Generic **Wayfarer** palette swap |
| Purple striped hat | Strong **hat silhouette** (e.g. **Miguel** beanie) |
| Blue hair / yellow bottoms | High-contrast hair read (e.g. **Aisha** drama braid) |
| Wide hat + green tunic | **Preppy / rebel** (**Stephanie** strap / **Derek** tabard) |

Every teen must pass the **silhouette test**: export `teen_id_night.png` and confirm identifiable at 32×32.

---

## Role forms (23 night skins)

Derived from **6-up class sample** — use as **costume vocabulary**, not final lore names:

| Reference archetype | Witch Hunt roles |
| --- | --- |
| Blond hero / red shirt | Wayfarer (unchanged at night = no transform) |
| Grey helm + cape | **Constable**, **Bulwark** |
| Purple witch hat + robes | **Seer**, Coven adepts |
| Masked black outfit | **Witch** (`witch`), **Hex Snatcher**, **False Witness** |
| Green tunic + buckle | **Witch-Finder**, forest pilgrim teens |
| Elf / gown + jewel | **Nymph**, **Elder** (softened) |

**Transform rule:** At night, only the **local player** swaps from `teen_*` → `role_*` sprite; others stay `teen_*_silhouette`.

| Category | Count | Night art |
| --- | ---: | --- |
| No transform | 2 | Wayfarer, Doubter |
| Pilgrim powers | 10 | Seer, Elder, Nymph, … |
| Coven | 8 | Witch (`witch`), Coven Mother, … |
| Oddballs | 3 | False Convert, etc. |
| **Total role skins** | **23** | See [`roles.md`](./roles.md) totals |

Role sprites may be **taller** (+4–8 px) than teens but must fit **32×32** frame or **32×40** with consistent feet anchor at bottom center.

---

## Animation (v1 minimal)

| State | Frames | Notes |
| --- | ---: | --- |
| `idle_day` | 1 | Bob optional 2-frame every 2s |
| `idle_night_silhouette` | 1 | No bob (readability) |
| `transform_in` | 3–4 | Owner only; 0.4s |
| `idle_role` | 1–2 | Glow pulse on Seer/Nymph |
| `ghost` | 1 | 50% opacity, desaturated |

No walk cycle v1 (slot-based circle).

---

## Sprite sheet layout

**Teens sheet:** `teens_32.png` — 12 columns × 2 rows (day + silhouette) or separate files per `teen_id`.

**Roles sheet:** `roles_32.png` — grouped by faction for artist sanity; **loaded per-client** by `role_id` (do not bundle all roles to all clients if avoiding datamine—use owner-only fetch).

```text
[ teen_01_day ][ teen_01_night ][ teen_02_day ] ...
```

Metadata JSON:

```json
{
  "teen_id": "T05",
  "frame": 32,
  "feet_px": [16, 30],
  "silhouette_key": "T05_night"
}
```

---

## Production checklist

- [ ] 12 teens with unique silhouette keys
- [ ] 23 role transforms (owner client)
- [ ] Outline consistent 1px across all
- [ ] Test on sanctum rug: day + night + dawn
- [ ] Color-blind: distinguish teens by **shape** not hue alone
- [ ] Align feet to [`level-design.md`](./level-design.md) circle slots
- [ ] Eight seat facings + Pixel Lab names per [`design/character-seat-angles.md`](./design/character-seat-angles.md)

---

## What we are not doing (character)

- 64×64 HD pivot sprites
- 8-direction walk in v1
- Showing other players’ role costumes online
- Realistic proportions or painterly shading