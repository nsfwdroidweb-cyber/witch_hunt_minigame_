# Witch Hunt — Teen Design References (T01–T12)

Cosmetic **1980s high-school teen** avatars in pilgrim cloaks for the attic circle. Same sprite by day; exported `teen_id_night` silhouette for all other clients after lights-out. **Archetypes** = personality + decade fashion (letterman, lanyard, scrunchie)—not ethnic costume.

**Runtime (v1):** The authoritative server assigns **`teen_id` at Deal**—draw **8 distinct** IDs from T01–T12 per **fixed 8-player** match (no lobby picker). Cosmetic only; independent of secret **`role_id`**. Eliminated players keep their teen art **greyed** in ghost state.

**Specs:** [`character-design.md`](../../character-design.md) · **Roster IDs:** [`roles.md`](../../roles.md) · **Circle slots:** [`level-design.md`](../../level-design.md)

**Reference boards:**

| Board | Path |
| --- | --- |
| Teen body / modular swaps | [`../../../assets/reference/pixel-teens-sample.jpg`](../../../assets/reference/pixel-teens-sample.jpg) |
| Class costume vocabulary (night roles only) | [`../../../assets/reference/pixel-roles-sample.jpg`](../../../assets/reference/pixel-roles-sample.jpg) |

```text
pixel-teens-sample (4-up)     → hat volume, hair contrast, pilgrim brim
pixel-roles-sample (6-up)     → DO NOT copy armor/hats to day teens;
                                 borrow *shape language* only (spike hair,
                                 wide brim, horizontal mask line)
```

**80s mood refs (art tone, not likeness):** *The Breakfast Club*, *Fast Times*, *Heathers*, *Say Anything*, *Better Off Dead*, *Teen Wolf*, *Karate Kid* school halls—neon yearbook energy inside a gothic attic.

---

## Shared production notes

| Rule | Application |
| --- | --- |
| Frame | **32×32** export; **16×20** core figure; feet anchor **(16, 30)** |
| Outline | **1 px** `#1a1a2e` |
| Night export | Fill `#0d0d12`, rim `#2a2a35`; **no** emblem/glasses/hue |
| Layers | `body_legs` → `torso` → `head_skin` → `hair` (or hat) → `accessory` |

**Silhouette test:** View at **24 px** display height (in-game scale). If two teens read the same in black fill, change **head mass** or **one horizontal accessory**—not only tunic color.

---

## Eight-player circle (shape budget)

**v1 ships fixed 8 seats.** Any random draw of **8** from the **12** teens must keep these silhouette keys distinct:

| Priority shape | Teen(s) | Must read as |
| --- | --- | --- |
| **Hood dome** | T01 Marcus | Rounded peak (letterman hood), no brim |
| **Sharp collar wings** | T02 Courtney | Shoulder-level V-notch (cheer vest) |
| **Vertical drape** | T03 Brian | Single tall column (+ lanyard tail) |
| **Forehead notch** | T04 Keisha | Sweatband gap + sneaker blocks |
| **Round void (glasses)** | T05 Priya | Eye-level circles (empty at night) |
| **Top spikes** | T06 Brett | Jagged surfer bleach crown |
| **Long side drape** | T07 Marissa | One-sided hair/hood fall past shoulder (emo fringe) |
| **Low cap + pack bump** | T08 Miguel | Short wide stance, rear deck loop |

Pool extras **T09–T12** add **asym braid**, **hips-akimbo**, **diagonal strap**, **(hidden) chest oval**—must still pass silhouette test if all four appear in larger future lobbies.

**Anti-pairing checklist (art QA):** Do not ship if any pair passes silhouette test only by **hue** (Marcus hood vs Miguel beanie both “round top” → beanie needs **flat brim** + low stance; Marissa drape vs Courtney collar both “shoulder mass” → collar is **angular V**, drape is **one-sided vertical fall**; Marissa vs T09 braid both “asym hair” → Marissa = **long side fringe/hood**; Aisha = **compact braid bulge**).

---

## T01 — Marcus

| | |
| --- | --- |
| **Archetype** | Varsity jock — captain energy, quotes stats when nervous. |
| **80s mood** | *Teen Wolf* sideline locker room; Friday-night lights optimism. |
| **Pilgrim look** | Charcoal **gray cloak** over **letterman** and **hoodie**—hood up for the “pilgrim” joke, not hiding the face. |

### Design references

| Lens | Notes |
| --- | --- |
| Costume history | **Letterman jacket** + travel cloak mashup; pilgrim gray = neutral away-game layer. |
| Pixel precedents | Earthbound-style **teen** body; cloak mass like **hood dome** shrunk to 3 px apex (sample 4-up neutral teen). |
| Silhouette hook | **Hood bump** — single rounded apex center-top; no brim line. |

### Layer breakdown

| Layer | Content |
| --- | --- |
| **Hair / hat** | Short fade under hood; 2–3 px fringe if hood-down lobby variant (same night bump) |
| **Torso** | Gray cloak `#6b7078` + letterman sleeves peeking `#8b3030` / `#4a4e55` |
| **Legs** | Track pants tapered, white sneakers simplified to blocks |
| **Accessory** | **Varsity letter patch** on cloak (day, 2 px); merge or omit at night |

### Day palette (hex)

| Swatch | Hex |
| --- | --- |
| Skin | `#6b4a38` / `#8d6449` |
| Cloak light / dark | `#7a808a` / `#52575f` |
| Letterman | `#9a3535` / `#6e2020` |
| Shoes | `#e8e8e0` / `#a0a0a0` |
| Hair | `#1a1410` |

### Silhouette test

- **Must read at night:** Smooth **arch** over head—only teen with **closed hood dome** and no horizontal brim.
- **Fail if:** Silhouette matches T08 (beanie)—cap must be **flatter** and wider.

### 8-player differentiation

- vs **T07 Marissa:** Marcus = **narrow** column under arch; Marissa = **side drape** offset to one flank.
- vs **T03 Brian:** Brian = **tall narrow** + **lanyard tail**; Marcus = compact **rounded top only**.

---

## T02 — Courtney

| | |
| --- | --- |
| **Archetype** | Cheerleader — pep even when the attic is terrifying. |
| **80s mood** | *Bring It On* prototype decade—megawatt smile, ruthless rhythm. |
| **Pilgrim look** | Travel **cloak** open on **cheer vest**; **popped collar** points like pilgrimage “wings.” |

### Design references

| Lens | Notes |
| --- | --- |
| Costume history | **Cheer uniform vest** under neutral cloak—school colors muted for pilgrim palette. |
| Pixel precedents | FF Tactics **Chemist** angular lapel → **collar V**; sample top-right stripe energy on **vest trim**, not hat. |
| Silhouette hook | **Sharp collar** — outward **V** at shoulders, 2 px each side. |

### Layer breakdown

| Layer | Content |
| --- | --- |
| **Hair / hat** | Feathered blond pony high; collar is the read (no hat) |
| **Torso** | Red-white vest `#c94048` / `#e8e0d8` under brown cloak |
| **Legs** | Pleated skirt hint under cloak hem (1 px pleat bumps) |
| **Accessory** | **Megaphone charm** on belt (1 px, day) |

### Day palette (hex)

| Swatch | Hex |
| --- | --- |
| Skin | `#f0d5c4` / `#e8c4a8` |
| Vest / collar | `#b83038` / `#f0ece4` |
| Cloak | `#7a5a42` / `#5a4030` |
| Skirt | `#2a3068` |
| Hair | `#d4b878` |

### Silhouette test

- **Must read:** **Winged shoulders** at mid-torso—distinct from side drape (T07) and spike hair (T06).

### 8-player differentiation

- vs **T07 Marissa:** Courtney = **angular** shoulder points; Marissa = **one-sided vertical drape**.
- vs **T06 Brett:** Collar at **shoulder line**; spikes at **hair line** (higher).

---

## T03 — Brian

| | |
| --- | --- |
| **Archetype** | AV club / tech nerd — cables in pocket, trusts gear over gossip. |
| **80s mood** | *Revenge of the Nerds* AV cart; *WarGames* earnest setup kid. |
| **Pilgrim look** | Cream **pilgrim wrap** + **security lanyard** hanging center-front (badge as “holy relic”). |

### Design references

| Lens | Notes |
| --- | --- |
| Costume history | Lay **stole** shape borrowed for **lanyard ID**—vertical road-trip nerd chic. |
| Pixel precedents | RPG narrow drape, +2 px **lanyard tail** below hem (sample hero proportions). |
| Silhouette hook | **Tall narrow** — total height uses +2 px tail below knees. |

### Layer breakdown

| Layer | Content |
| --- | --- |
| **Hair / hat** | Neat black bowl-cut fringe |
| **Torso** | Cream cloak `#e8e0d0` / `#cfc6b5` over graphic tee muted |
| **Legs** | Khakis to ankle; **sneakers** |
| **Accessory** | **Lanyard** `#cc3333` / clip `#888` — **critical** vertical stroke |

### Day palette (hex)

| Swatch | Hex |
| --- | --- |
| Skin | `#e8c9a8` / `#d4a880` |
| Robe / cloak | `#ebe3d4` / `#d5cbb8` |
| Lanyard | `#a03030` / `#701818` |
| Pants | `#6a6a62` |
| Hair | `#1a1818` |

### Silhouette test

- **Must read:** **Tallest straight rectangle** + **center tail** (1–2 px wide) below knees.

### 8-player differentiation

- vs **T01 Marcus:** Brian **taller/narrower**, no hood dome.
- vs **T11 Stephanie:** Brian = **vertical center tail**; Stephanie = **diagonal strap**.

---

## T04 — Keisha

| | |
| --- | --- |
| **Archetype** | Track star — first to pace the rug, last to sit. |
| **80s mood** | *Chariots of Fire* hallway sprint; warm-up chalk on hands. |
| **Pilgrim look** | **Sweatband** under cloak hood; **chunky running shoes** (thick sole pixels). |

### Design references

| Lens | Notes |
| --- | --- |
| Costume history | **Athletic headband** + **trainer bulk**—80s nylon warm-up under pilgrim layer. |
| Pixel precedents | **Headband notch** instead of hair spike; boot block ×1.5 height vs default teen. |
| Silhouette hook | **Headband notch** — shallow **M** or gap at forehead on outline. |

### Layer breakdown

| Layer | Content |
| --- | --- |
| **Hair / hat** | Natural curls contained; **sweatband** 1 px `#e04060` |
| **Torso** | Windbreaker vest under travel cloak |
| **Legs** | **Chunky sneakers** `#3a2f28` (define silhouette at feet) |
| **Accessory** | **Water bottle** hip bump (right), 2 px |

### Day palette (hex)

| Swatch | Hex |
| --- | --- |
| Skin | `#6b4a38` / `#8d6449` |
| Vest / cloak | `#3060a0` / `#5a4038` |
| Headband | `#d04058` |
| Shoes | `#352a22` |
| Hair | `#2a1810` |

### Silhouette test

- **Must read:** Only teen with **forehead notch** + **heavy sneaker blocks** (wider feet).

### 8-player differentiation

- vs **T05 Priya:** Notch is **top outline**; glasses are **mid-face voids**.
- vs **T08 Miguel:** Keisha **tall** + **big feet**; Miguel **short wide** + cap brim.

---

## T05 — Priya

| | |
| --- | --- |
| **Archetype** | Honor society — color-coded notes, trusts syllabi over séances. |
| **80s mood** | *Dead Poets Society* grind; overstuffed **Trapper** cousin with calculator. |
| **Pilgrim look** | **Spectacles**; **pen-stained cuffs** on rolled sleeves under blue pilgrim tunic. |

### Design references

| Lens | Notes |
| --- | --- |
| Costume history | 80s **honors student** — glasses as study signifier, not punchline. |
| Pixel precedents | Undertale-style **twin circle** glasses as night voids. |
| Silhouette hook | **Round frames (void)** — eye-row negatives in night mask. |

### Layer breakdown

| Layer | Content |
| --- | --- |
| **Hair / hat** | Long dark braid over shoulder (compact—not T09 asym mass) |
| **Torso** | Dusty blue tunic; **ink** `#2a3a5a` at cuffs |
| **Legs** | Dark leggings |
| **Accessory** | **Glasses** `#4a4a4a` rim; **pen** behind ear optional |

### Day palette (hex)

| Swatch | Hex |
| --- | --- |
| Skin | `#c8825a` / `#a66a40` |
| Tunic | `#5a7a9a` / `#466280` |
| Ink / glasses | `#1e2840` / `#3d3d3d` |
| Leggings | `#4a4048` |
| Hair | `#1a1418` |

### Silhouette test

- **Must read:** **Two eye-level circles**—unique mid-face negative space.

### 8-player differentiation

- vs **T04 Keisha:** Sweatband vs **eye holes**.
- vs hooded/hatted teens:** Only **facial accessory** silhouette in core eight.

---

## T06 — Brett

| | |
| --- | --- |
| **Archetype** | Surfer dude — “bodacious,” treats the sanctum like another beach parking lot. |
| **80s mood** | *Fast Times* / *North Shore* sun-bleached; VHS surf comp tapes. |
| **Pilgrim look** | **Tabard** with **festival / surf pin** cluster; **bleached spiky** hair. |

### Design references

| Lens | Notes |
| --- | --- |
| Costume history | **Enamel pins** on pilgrim tabard = 80s tee + concert culture. |
| Pixel precedents | Roles sample **C1** **jagged hair crown**—shorter, beach-blond. |
| Silhouette hook | **Spiky short hair** — 3–5 px **jagged crown**. |

### Layer breakdown

| Layer | Content |
| --- | --- |
| **Hair / hat** | **Spiky** sun-bleached `#e8d8a0` / `#c8a860` |
| **Torso** | White tabard over teal undertunic; **pins** 1 px (day) |
| **Legs** | Short shorts / breeches (youthful) |
| **Accessory** | Pin cluster (night = **hair only**) |

### Day palette (hex)

| Swatch | Hex |
| --- | --- |
| Skin | `#e8b896` / `#d4a080` |
| Hair | `#f0e0a8` / `#c0a050` |
| Tabard / tunic | `#f0ece4` / `#3a8a88` |
| Pins (day) | `#40a0c0` / `#e8a030` |
| Shorts | `#4a6868` |

### Silhouette test

- **Must read:** **Jagged top silhouette**—no hat, no hood.

### 8-player differentiation

- vs **T09 Aisha:** Brett = **symmetric spikes**; Aisha = **one-sided braid mass**.
- vs **T02 Courtney:** Spikes **above** ears; collar **at** shoulders.

---

## T07 — Marissa

| | |
| --- | --- |
| **Archetype** | Emo goth girl — journal poetry, eyeliner energy, refuses the pep talk. |
| **80s mood** | *Heathers* dark corner; mall-goth mixtapes, black lace over concert tees. |
| **Pilgrim look** | **Dark layered hoodie** under travel cloak; **side-swept fringe** + **stripe sleeve** cuffs at wrist. |

### Design references

| Lens | Notes |
| --- | --- |
| Costume history | **80s emo / goth street**—hoodie stacks, not costume-of-culture; pilgrim cloak as reluctant outer layer. |
| Pixel precedents | Sample teen **hair volume** one side; roles **C2** cape drape **length** only—no helm, no shoulder trapezoid. |
| Silhouette hook | **Side hair drape** — fringe or hood edge falls **2–4 px** past shoulder on **one side** (readable at 32 px). |

### Layer breakdown

| Layer | Content |
| --- | --- |
| **Hair / hat** | Black **side-swept** bangs covering one eye (day); long strand/hood fringe = night drape |
| **Torso** | Charcoal hoodie `#2a2830` / `#1e1c24` under brown-black cloak `#4a3a42` / `#322830` |
| **Legs** | Black jeans, chunky boots |
| **Accessory** | **Stripe sleeve** cuffs (2 px alternating `#e8e8e8` / `#1a1a1a`, day); **choker** dot optional (omit night) |

### Day palette (hex)

| Swatch | Hex |
| --- | --- |
| Skin | `#c68659` / `#a86a45` |
| Cloak | `#5a4048` / `#3a2830` |
| Hoodie / layers | `#2e2c34` / `#18161c` |
| Stripe cuffs (day) | `#e0e0e0` / `#141414` |
| Hair | `#1a181c` |

### Silhouette test

- **Must read:** **Asymmetric downward drape** on one shoulder flank—not hood **dome** (T01), not **wide trapezoid** shoulders.
- **Fail if:** Reads as T09 braid bulge—Marissa drape is **longer, lower**, hair/hood **sheet** not coil.

### 8-player differentiation

- vs **T02 Courtney:** Marissa = **vertical side fall**; Courtney = **angular collar V**.
- vs **T08 Miguel:** Marissa **tall narrow** + drape; Miguel **low-wide stance** + brim.
- vs **T09 Aisha:** Marissa **fringe/hood sheet**; Aisha **braid mass** mid-side.

---

## T08 — Miguel

| | |
| --- | --- |
| **Archetype** | Skater — quiet grin, board-scraped knuckles. |
| **80s mood** | *Gleaming the Cube* parking-lot culture; Thrasher sticker energy. |
| **Pilgrim look** | **Beanie**; **deck loop** on backpack (rear silhouette bump). |

### Design references

| Lens | Notes |
| --- | --- |
| Costume history | **Watch cap** + deck strap—road-trip skater pilgrim. |
| Pixel precedents | Sample beanie teen → **solid cap + brim hint**; **short wide** chibi stance. |
| Silhouette hook | **Short wide stance** + **flat cap brim** + **pack loop** rear bump. |

### Layer breakdown

| Layer | Content |
| --- | --- |
| **Hair / hat** | **Beanie** `#6b5a4a`; minimal side hair |
| **Torso** | Green thrift flannel under cloak |
| **Legs** | **Wide stance** (feet +1 px apart) |
| **Accessory** | **Deck loop** on pack—curved **D** on back-right |

### Day palette (hex)

| Swatch | Hex |
| --- | --- |
| Skin | `#c68659` / `#a86a45` |
| Cap | `#7a6a58` / `#544838` |
| Flannel | `#3d7a4a` / `#2d5a38` |
| Pack | `#6a5038` |
| Shoes | `#2a2420` |

### Silhouette test

- **Must read:** **Low center of mass**—wide feet, **horizontal brim**, optional **rear hook**.

### 8-player differentiation

- vs **T01 Marcus:** Beanie = **brim line** + **low**; hood = **central dome**.
- vs **T04 Keisha:** Miguel **shorter/wider**; Keisha **sneaker emphasis**.

---

## T09 — Aisha

| | |
| --- | --- |
| **Archetype** | Drama club — quotes musicals under breath, commits to the bit. |
| **80s mood** | *Fame* hallway; audition monologue energy in a sacred attic. |
| **Pilgrim look** | **Side braid** with **scrunchie** and **friendship pin** beads (day). |

### Design references

| Lens | Notes |
| --- | --- |
| Costume history | **80s braid + scrunchie** + drama **pin buttons**—folk flair, not costume-of-culture. |
| Pixel precedents | Sample blue-hair teen → **one long side braid** + **asymmetry** logic from roles **C6**. |
| Silhouette hook | **Asymmetrical hair** — mass **left OR right** (+2 px bulge). |

### Layer breakdown

| Layer | Content |
| --- | --- |
| **Hair / hat** | **Side braid**, scrunchie bump; token beads (day) |
| **Torso** | Lavender-gray drama club hoodie under cloak |
| **Legs** | Leg warmers + soft boots |
| **Accessory** | **Playbill** rolled in hand (1 px, day) |

### Day palette (hex)

| Swatch | Hex |
| --- | --- |
| Skin | `#8d6449` / `#6b4a38` |
| Hair | `#2a2028` / braid highlight `#4a3848` |
| Hoodie | `#9a8aaa` / `#7a6a88` |
| Scrunchie (day) | `#e06088` |
| Boots | `#4a4048` |

### Silhouette test

- **Must read:** Only teen with **lopsided head/hair mass** (not spike crown, not hood center).

### 8-player differentiation

- vs **T06 Brett:** Braid **one side**; spikes **symmetric top**.
- vs **T12 Derek:** Aisha = **hair asymmetry**; Derek = **center chest** (hidden at night).

---

## T10 — David

| | |
| --- | --- |
| **Archetype** | Auto-shop greaser — grease on cuffs, defends the weak with sarcasm. |
| **80s mood** | *Grease 2* / *La Bamba* garage; leather fingerless cool. |
| **Pilgrim look** | **Fingerless gloves**; habitual **hands on hips** idle (shop-floor pose). |

### Design references

| Lens | Notes |
| --- | --- |
| Costume history | **Work gloves** + **white tee** under open cloak—80s mechanic chic. |
| Pixel precedents | Battle RPG **akimbo** idle—**elbows out** 1 px each side. |
| Silhouette hook | **Hands on hips** — **triangular void** at waist + **elbow points**. |

### Layer breakdown

| Layer | Content |
| --- | --- |
| **Hair / hat** | Pompadour-lite dark waves |
| **Torso** | White tee `#e8e8e0`, open brown cloak |
| **Legs** | Cuffed jeans |
| **Accessory** | **Gloves** `#3a3a40`; pose in torso/arm layer |

### Day palette (hex)

| Swatch | Hex |
| --- | --- |
| Skin | `#d4a574` / `#b88860` |
| Tee / cloak | `#ece8e0` / `#6a5040` |
| Gloves | `#353540` |
| Jeans | `#4a4e55` |
| Hair | `#2e2420` |

### Silhouette test

- **Must read:** **Hourglass cut-in at waist** from akimbo—unique negative space.

### 8-player differentiation

- vs **T07 Marissa:** David **narrow waist**, elbows out; Marissa **single-side drape** (no waist cut-in).
- Pool extra—still ship for **9–12** seat future.

---

## T11 — Stephanie

| | |
| --- | --- |
| **Archetype** | Student council preppy — clipboard energy, remembers everyone’s name. |
| **80s mood** | *Election* hallway smile; pastel **polo** under pilgrim layer. |
| **Pilgrim look** | **Trapper Keeper** / messenger **diagonal strap** across chest. |

### Design references

| Lens | Notes |
| --- | --- |
| Costume history | **Cross-body strap** + neat kit—80s organizer kid. |
| Pixel precedents | Messenger **diagonal** 1 px strap; sample green tunic family for polo. |
| Silhouette hook | **Strap line** — **single diagonal** shoulder to opposite hip. |

### Layer breakdown

| Layer | Content |
| --- | --- |
| **Hair / hat** | Feathered **bangs**, center part (symmetric) |
| **Torso** | Teal polo `#4e9a92` under cream cloak |
| **Legs** | Khaki skirt / shorts, loafers |
| **Accessory** | **Binder** on hip + **strap** |

### Day palette (hex)

| Swatch | Hex |
| --- | --- |
| Skin | `#f0d5c4` / `#e8c4a8` |
| Polo | `#4a9088` / `#357068` |
| Strap / binder | `#5a4030` / `#3a2818` |
| Loafers | `#433327` |
| Hair | `#8a6048` |

### Silhouette test

- **Must read:** **One diagonal** across torso (only linear cross-body element).

### 8-player differentiation

- vs **T03 Brian:** Stephanie = **diagonal**; Brian = **vertical center tail**.
- vs **T12 Derek:** Strap **crosses**; Derek emblem **hidden at night**.

---

## T12 — Derek

| | |
| --- | --- |
| **Archetype** | Metalhead rebel — ironic pilgrim; “research” tabloid tucked at belt. |
| **80s mood** | *Heavy Metal Parking Lot* adjacent; denim battle jacket buttons. |
| **Pilgrim look** | **Band button** oval on tabard (day)—**stripped at night**. |

### Design references

| Lens | Notes |
| --- | --- |
| Costume history | **Battle jacket** pins under respectable cloak—tease, not Coven reveal. |
| Pixel precedents | **Small oval** sternum (day); **fringe** + **scalloped hem** for night parity. |
| Silhouette hook | **Central emblem** (day); night = **fringe block** + plain tunic. |

### Layer breakdown

| Layer | Content |
| --- | --- |
| **Hair / hat** | Long dark bangs, straight fringe |
| **Torso** | Charcoal tabard over muted tee; **button** on accessory layer (omit night) |
| **Legs** | Standard denim |
| **Accessory** | **Zine** at belt (1 px bump, day) |

### Day palette (hex)

| Swatch | Hex |
| --- | --- |
| Skin | `#e8c9a8` / `#d4a880` |
| Tabard | `#484850` / `#2e2e36` |
| Button (day) | `#6a2020` |
| Tee | `#3a6868` |
| Hair | `#1e1e28` |

### Silhouette test

- **Day:** Chest **oval** (do not rely on for night).
- **Night:** **Fringe block** + **scalloped tunic bottom**—must not match T05 circles or T03 tail.

### 8-player differentiation

- vs **T11 Stephanie:** No diagonal strap; Derek **shorter fringe** vs Stephanie **symmetric part**.
- **Design intent:** Night parity—no **purple Coven** leak in button color; emblem stripped in export.

---

## Roster matrix (quick QA)

| ID | Night key shape | Hair / hat | Accessory (day) | Skin tone band |
| --- | --- | --- | --- | --- |
| T01 | Hood dome | Hood / fade | Letter patch | Medium-dark |
| T02 | Collar V | Pony | Megaphone charm | Light |
| T03 | Vertical tail | Bowl cut | Lanyard | Light–medium |
| T04 | Forehead notch | Curls + band | Water bottle | Medium-dark |
| T05 | Eye voids | Braid | Glasses | Medium |
| T06 | Spike crown | Bleach spikes | Surf pins | Light |
| T07 | Side drape | Side-swept fringe | Stripe cuffs | Medium |
| T08 | Cap + wide feet | Beanie | Deck loop | Medium |
| T09 | Asym braid | Side braid | Playbill | Medium-dark |
| T10 | Akimbo waist | Pompadour | Gloves | Medium |
| T11 | Diagonal strap | Feathered part | Trapper binder | Light |
| T12 | Fringe / hem* | Bangs | Band button† | Light–medium |

\*Night: no emblem. †Day-only detail.

---

## Reference sample → teen mapping

| `pixel-teens-sample` position | Primary teen direction | Secondary |
| --- | --- | --- |
| Top-left, red shirt / teal pants | **T04 Keisha** (body proportions) | Wayfarer palette swap base |
| Top-right, striped beanie / purple | **T02 Courtney** (collar energy) | Beanie palette → **T08 Miguel** |
| Bottom-left, blue hair / yellow shorts | **T09 Aisha** (hair volume) | Hair recolor for other ids |
| Bottom-right, wide hat / green tunic | **T11 Stephanie** / **T12 Derek** | Stephanie = strap; Derek = no hat, button |

| `pixel-roles-sample` archetype | Borrow for teens (day) | **Do not** use on teens |
| --- | --- | --- |
| C1 spiky blond | **T06 Brett** hair shape | Red hero vest literal |
| C2 helm + cape | **T07 Marissa** cloak **drape length** on one side only | Helm, shoulder width |
| C3 witch hat | — | Hat / robes |
| C4 ninja mask | — | Mask (reserved Witch / `witch` night) |
| C5 green tunic + buckle | **T08 Miguel** flannel palette | Cowlick → **T04** if needed |
| C6 elf gown | **T09 Aisha** asymmetry logic | Ears, gown |

---

## Deliverables per teen

```text
art/teens/T##_day.png
art/teens/T##_night.png
```

Metadata per [`character-design.md`](../../character-design.md) (`teen_id`, `feet_px`, `silhouette_key`).

**Checklist:** 12/12 pass silhouette at 24 px · 4+ skin tone bands · no night emblem/leak · feet on circle anchor.