# Witch Hunt — Secret Role Design References

Art-direction bible for all **23 secret roles** ([`../../roles.md`](../../roles.md)). Pilgrim **teen avatars** (T01–T12) are cosmetic only—this doc covers **role_id** night forms and card fantasy.

**Related:** [`../../character-design.md`](../../character-design.md) (32×32 pixel rules) · [`../../level-design.md`](../../level-design.md) (sanctum stations & interactables) · [`roles-8p-deck.md`](./roles-8p-deck.md) (v1 default **8-player** lineup depth)

**v1 lobby:** Fixed **8 players** per match. Default deck: **4 Wayfarer** + **Sister of Salves** + **Seer** + **2 Witch** (see [`../../roles.md#default-deck-v1--8-players-only`](../../roles.md#default-deck-v1--8-players-only)). Shorthand: [`roles-8p-deck.md`](./roles-8p-deck.md).

---

## How to read each entry

| Field | Purpose |
| --- | --- |
| **Visual archetype** | Day-card / lobby flavor (pilgrim teen base + implied fantasy) |
| **Design references** | Mood boards—not assets to trace; combine for original pixel read |
| **Night transform** | Owner-only sprite; must fit [`character-design.md`](../../character-design.md) frame rules |
| **Station** | Sanctum anchor when role wakes ([`level-design.md`](../../level-design.md) interactables) |
| **8-player deck** | `in-v1-deck-8p` or `not-in-v1-deck-8p` |
| **Mood keywords** | Prompt tags for concept/gen-AI passes |

---

## Pilgrims — baseline (no night wake)

### Wayfarer

| | |
| --- | --- |
| **`role_id`** | `wayfarer` |
| **Display title** | Wayfarer |
| **8-player deck** | **in-v1-deck-8p** (×4 copies) |

**Visual archetype:** Generic road-weary pilgrim youth—neutral cloak, satchel, dust on boots. The “default seat” on the binding rug; no secret costume because there is no secret power.

**Design references:** Canterbury Tales roadside host (youthful cast); *Oregon Trail* party screens; Ghibli countryside travelers (*Spirited Away* train passengers, stripped of whimsy); medieval manuscript marginalia pilgrims with staffs and scallop shells; Pinterest “LARP peasant teen” but simplified to geometric shapes.

**Night transform:** **None.** Owner keeps **day teen sprite**; others see **teen silhouette** only (`#0d0d12` fill, 1px `#2a2a35` rim per character-design). No role hue on self.

**32px notes:** Identical to assigned `teen_id`; ensure accessory (scarf, headband, glasses) reads in silhouette test. Feet anchor `[16, 30]`.

**Station:** None (no night wake).

**Mood keywords:** `dusty road`, `neutral cloak`, `circle filler`, `innocent`, `host member`, `no glow`

---

### Doubter

| | |
| --- | --- |
| **`role_id`** | `doubter` |
| **Display title** | Doubter |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Same pilgrim shell as Wayfarer, but storytelling reads skeptical—hood slightly forward, arms crossed or clutching a **zine** they pretend not to believe.

**Design references:** Gothic romance doubters (*Jane Eyre* young Jane, not copying likeness); witch-trial witness nervousness (Salem museum diorama mood); *Night in the Woods* small-town skeptic energy; tarot **Nine of Swords** anxiety without horror gore; folk art “doubting Thomas” tableaux (symbolic, not religious paste-up).

**Night transform:** **None** (mechanically same as Wayfarer). Optional **owner-only** 1-frame micro-tint on eyes (darker gray) if design needs card differentiation—default: no transform.

**32px notes:** Distinguish from Wayfarer via **teen_id** accessory (e.g. T01 **Marcus** hoodie/letterman hood bump), not a second role sheet.

**Station:** None.

**Mood keywords:** `skeptic`, `hunched hood`, `ironic pilgrim`, `same as villager`, `quiet doubt`

---

## Pilgrims — specialists

### Sister of Salves

| | |
| --- | --- |
| **`role_id`** | `herbalist` |
| **Display title** | Sister of Salves |
| **8-player deck** | **in-v1-deck-8p** (×1) |

**Visual archetype:** Gentle healer-pilgrim—apron or sister’s wrap over travel clothes, small vials at belt, hands that look like they’ve been grinding herbs on the road.

**Design references:** Monastery infirmary sisters in historical drama (muted); *Darkest Dungeon* Vestal silhouette **simplified** (no realism); alchemy woodcuts (vials, mortars); Studio Ghibli healer side characters; New England folk medicine / “yarb doctor” folklore; game refs: *Stardew Valley* Leah’s herbal vibe without modern flannel.

**Night transform:** **Owner-only.** Soft **teal-green** apron glow; both hands cupped over **3 stacked salve vials** (SW palette: glass `#6ec4b8`, liquid `#3d9a8a`). Hair tuck under linen coif (+2px height). Stay chibi—no full nun habit.

**32px notes:** Vials = **2×3 px** blocks max; hands readable as blobs; **+4 px** coif optional within 32×32. Accent colors saturated; never leak to other clients.

**Station:** **Potion desk** (SW corner—pair with `crystal_sw` desk cluster in level-design).

**Mood keywords:** `herbalist`, `glass vials`, `protective`, `soft green glow`, `infirmary pilgrim`, `hands cupped`

---

### Bulwark

| | |
| --- | --- |
| **`role_id`** | `bulwark` |
| **Display title** | Bulwark |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Broad-shouldered pilgrim who stepped between danger and the host—travel mantle worn like a shield, stance wider than other teens.

**Design references:** Grey knights / men-at-arms in pixel RPGs (Helm + cape sample in character-design); *Dark Souls* starting knights **chibi**; crusade-period pilgrim with buckler (historical); bodyguard tropes in *Yojimbo*-inspired minimal silhouettes; tower shield in folk festival costumes.

**Night transform:** **Wide stance** (+2px leg spread); mantle held across torso like **portable shield** (dark gray `#4a4a5a`, rim highlight); optional short **nasal guard** helm peek, not full plate.

**32px notes:** Silhouette must read **wider** than teens at thumbnail; feet stay bottom-center; cape = single convex shape, 1px outline.

**Station:** **Rug edge** (between circle and furniture—visual “guard the line”).

**Mood keywords:** `bodyguard`, `wide mantle`, `shield stance`, `sacrificial`, `gray cape`, `rug guardian`

---

### Nymph

| | |
| --- | --- |
| **`role_id`** | `nymph` |
| **Display title** | Nymph |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Pilgrim teen with uncanny grace—binding glamour hidden under road clothes; night reveals fey jewelry and soft entangling light (Vixen analog).

**Design references:** Pre-Raphaelite forest maidens **abstracted** to pixels; *Pan’s Labyrinth* fairy general mood (not creature copy); *Hades* nymph palette discipline; folklore **will-o’-wisp** binding; JRPG green/support enchantress (single accent color).

**Night transform:** Soft **pink-lavender** outer glow (1px halo, pulse in idle_role); **leaf circlet** or dew jewel at brow; trailing ribbon FX from one hand (2px spline, max 4px long).

**32px notes:** Glow outside outline is OK for owner VFX layer only; base sprite ≤10 colors; distinguish from Coven green.

**Station:** **Rug edge** (seduction targets circle members).

**Mood keywords:** `enchantress`, `soft glamour`, `pink glow`, `fey ribbon`, `vixen`, `bind`

---

### Two-by-Two Witness

| | |
| --- | --- |
| **`role_id`** | `two_witness` |
| **Display title** | Two-by-Two Witness |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Gossip turned sacred—pilgrim with thread-spool fetish, eyes darting between two names on a mental ledger.

**Design references:** Medieval **pairing** motifs (Noah’s pairs as **symbol** only); *Big Brother*/evidence board mood without modern UI; *Ace Attorney* “present evidence” energy as **hand pose**; Salem “two afflicted girls” historical framing (respectful, non-gore); twine and prayer knots in folk craft.

**Night transform:** Arms extended; **two thread lines** (1px `#c9a227`) from hands toward off-screen UI targets; scout satchel with **twin needles** cross icon on chest (2×2 px).

**32px notes:** Thread lines may be **UI overlay** rather than baked sprite; body faces camera ¾.

**Station:** **Any** / default **`crystal_sw`** for witness UI nudge ([`level-design.md`](../../level-design.md)).

**Mood keywords:** `twin threads`, `compare two`, `gossip sacred`, `gold twine`, `pointing`, `pair witness`

---

### Constable

| | |
| --- | --- |
| **`role_id`** | `constable` |
| **Display title** | Constable |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Witch-hunter pilgrim—sash of office, relic sidearm (spark, not gun realism), boots that have chased rumors on the road.

**Design references:** *The Witch* (2015) patriarch tension **without** copying faces; Salem town marshal folklore; pixel RPG sheriff; *Bloodborne* hunter hat silhouette **reduced**; colonial constable woodcuts; green tunic + buckle lineage per character-design sample.

**Night transform:** **Witch-hunter sash** (`#6b8e4e` diagonal band); **hood drawn** (face in shadow, eyes still 1×2 blocks); **relic sidearm** at hip = short bar with **yellow spark** pixel (1px).

**32px notes:** Hat/sash must not obscure silhouette test; spark animates 2-frame optional.

**Station:** **Hearth** (west wall—authority warmth vs cauldron east).

**Mood keywords:** `sheriff pilgrim`, `hunter sash`, `drawn hood`, `relic spark`, `hearth law`, `night kill legal`

---

## Pilgrims — leaders (one per game at higher counts)

### Seer

| | |
| --- | --- |
| **`role_id`** | `seer` |
| **Display title** | Seer |
| **8-player deck** | **in-v1-deck-8p** (×1; sole leader in 8p) |

**Visual archetype:** The circle’s ordained truth-seeker—when night falls, pilgrim teen gives way to violet robes and a knowing, uncomfortable stare.

**Design references:** Classic pixel wizards/witches (purple hat sample); *Alice Madness Returns* oracle mood **without** gothic realism; tarot High Priestess **symbol set**; retro Mafia “Detective” card gravitas; crystal scrying in Victorian spiritualism photos (describe: sphere, dim room); game: *Slay the Spire* Divinity path purple discipline.

**Night transform:** **White/lavender eyes** (swap eye pixels to `#e8e0ff`); **deep purple robe** (`#5b3a8c` / `#7b52b8`); small **crystal** prop at chest or held (3×3 px diamond). Optional pointed hat **+4px** within 32×32 frame.

**32px notes:** Tallest allowed pilgrim power sprite; **crystal ball UI** anchors at SW `crystal_sw` ([`level-design.md`](../../level-design.md)). 1–2 frame glow pulse on crystal.

**Station:** **Crystal ball** (`crystal_sw`).

**Mood keywords:** `purple seer`, `white eyes`, `crystal`, `investigate or kill`, `leader`, `moonlit truth`

---

### Witch-Finder

| | |
| --- | --- |
| **`role_id`** | `witchfinder` |
| **Display title** | Witch-Finder |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Lantern-and-ledger hunter; leads from the north altar, not the crystal corner—more persecutor than mystic.

**Design references:** Matthew Hopkins folklore **as mood** (wide hat, not portrait); *The Crucible* stage lighting; *Bloodborne* church hunter; pixel lantern icons; folk horror *Midsommar* daylight dread inverted to attic night; historical pilgrimage badges twisted into insignia.

**Night transform:** **Hand lantern** (2×4 px, warm `#ffb347` core); **hood fully drawn**; long coat tail **+2px**; face nearly void except eyes.

**32px notes:** Lantern emissive on separate FX layer; green accent on buckle optional (finder vs seer purple).

**Station:** **North altar** (`altar_n`).

**Mood keywords:** `lantern`, `drawn hood`, `witch hunter`, `north altar`, `persecutor pilgrim`, `amber light`

---

### Elder

| | |
| --- | --- |
| **`role_id`** | `elder` |
| **Display title** | Elder |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Chosen weighted vote—older teen or worn face via palette (darker under-eye), scales of judgment shimmering on hands.

**Design references:** Lady Justice **without** full statue; medieval alderman; *Game of Thrones* small council vibe **pixel**; tarot Justice card geometry; town elder in Japanese period dramas; gleaming balance scales as 2D icon.

**Night transform:** Both hands forward; **balance scales** icon floating between palms (3×5 px simplified); subtle **gold shimmer** on cuffs (2-frame).

**32px notes:** Scales = high-contrast silhouette; no extra height—authority via prop.

**Station:** **Rug center** (vote gravity metaphor).

**Mood keywords:** `scales`, `double vote`, `gold shimmer`, `rug center`, `judge teen`, `gravitas`

---

### Stockade Binder

| | |
| --- | --- |
| **`role_id`** | `binder` |
| **Display title** | Stockade Binder |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Jailer of the circle—iron discipline, rune-cuffs ready for the one who fails investigation.

**Design references:** Colonial stockade / pillory **symbols**; *Darkest Dungeon* bounty hunter chains simplified; dungeon master keys in pixel RPGs; NW skull arch in sanctum ([`level-design.md`](../../level-design.md)); folk iron witch bottles.

**Night transform:** **Iron cuff** in left hand (`#3d3d48` + `#6a6a7a` highlight); **rune** on cuff = 2×2 crossed lines; stiff posture.

**32px notes:** Cuff must read at 24px on-screen display scale.

**Station:** **Skull arch** (NW).

**Mood keywords:** `jailer`, `iron cuffs`, `rune`, `skull arch`, `bound`, `investigate lock`

---

### Confessor

| | |
| --- | --- |
| **`role_id`** | `confessor` |
| **Display title** | Confessor |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Mercy with teeth—investigates or kills, but the target always sees your **teen face** in the vision (meta: golden aura, kind eyes).

**Design references:** Confessional booth lattice **pattern** on cloak; *Se7en* confession tone **without** grimdark; golden hour halo in religious painting **abstract**; priest-traveler in historical dramas; soft JRPG bishop palette.

**Night transform:** **Soft gold aura** (outer 1px `#c9a227` at 50% opacity layer); open hands; teen facial features **remain visible** (rare among role forms).

**32px notes:** Aura is FX layer; sprite face unchanged from teen eyes/hair for narrative rule.

**Station:** **Moonbeam** (`moonbeam` generic wake shaft).

**Mood keywords:** `gold aura`, `confession`, `revealed teen face`, `moonbeam`, `mercy and blade`, `soft light`

---

## Coven — shared ritual kill

### Witch

| | |
| --- | --- |
| **`role_id`** | `witch` (display **Witch**) |
| **Display title** | Witch |
| **8-player deck** | **in-v1-deck-8p** (×2) |

**Visual archetype:** By day, another pilgrim on the rug; by night (owner view), hooded apprentice of the attic’s true faith—green cuff marks the covenant.

**Design references:** Masked black outfit sample (character-design); cult initiate horror ( *Hereditary* backyard crowd **simplified** ); retro Mafia mafioso dark suit as **shape** not costume copy; witch trial “afflicted” leaning into coven; pixel ninja hood; green poison cuff trope in RPG venom classes.

**Night transform:** **Deep hood** (face void); **black-violet robe** (`#1a1528` / `#2d2540`); **green cuff band** on visible wrist (`#3d9a5c`, 2px tall band); hands steepled or one claw-forward for kill UI.

**32px notes:** Hood bump = key silhouette; **never** show partner’s Witch (`witch`) sprite on other living players—kill UI uses **silhouettes + name panel** ([`../../roles.md`](../../roles.md)).

**Station:** **Cauldron** (`cauldron_e`).

**Mood keywords:** `hooded witch`, `green cuff`, `coven witch`, `cauldron`, `coven kill`, `masked pilgrim`

---

### Hex Snatcher

| | |
| --- | --- |
| **`role_id`** | `hex_thief` |
| **Display title** | Hex Snatcher |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Thief of blessings—fingers that reach into cracks and steal another’s night action.

**Design references:** Shadow hand from floor crack (sanctum decal); *Hollow Knight* void tendrils **minimal**; trickster folklore; arcade game “skill steal” VFX; dark glove thief silhouettes; witch bottle theft folktales.

**Night transform:** One arm elongated; **shadow extrusion** from fingers (3–5 px `#0d0d12` smear); half-mask covering lower face.

**32px notes:** Shadow can be separate 8px-wide overlay; keep readable vs Hex confusion with **Snatcher** = one hand only.

**Station:** **Floor crack** (SW → center path in level-design).

**Mood keywords:** `block ability`, `shadow fingers`, `floor crack`, `thief`, `half mask`, `steal hex`

---

### Coven Mother

| | |
| --- | --- |
| **`role_id`** | `matriarch` |
| **Display title** | Coven Mother |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Godmother of the hidden circle—crown and veil; silence handed down like sentence at dawn.

**Design references:** Fairy-tale evil queen **geometry only**; *Stardew* witch hut matron; colonial “family head” portraits; tarot Empress dark mirror; macbeth witches **one** merged figure; grimoire desk north aesthetic.

**Night transform:** **Small crown** (3px tall, `#8a6a3a`); **lace veil** half-face (`#d4c4b0` 2-tone); regal posture (+2px height in frame).

**32px notes:** Crown must survive 32×32 export; veil = dotted texture 1px skip pattern.

**Station:** **Grimoire** (north desk by window).

**Mood keywords:** `coven mother`, `crown and veil`, `silence dawn`, `grimoire`, `matriarch`, `godmother`

---

### Black Ledger Scribe

| | |
| --- | --- |
| **`role_id`** | `black_scribe` |
| **Display title** | Black Ledger Scribe |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Attorney of the damned—floating script records sins the investigators were not meant to see.

**Design references:** Floating runic text in *Dr. Strange* **as motion**, static pixels for sheet; medieval law clerk; *Salem* court record mood; accountant demon memes **restrained**; dark purple ink in calligraphy demos.

**Night transform:** **Floating script** orbit (3–4 **1×2** glyph pixels as UI FX); hunched clerk hood; ink-stained fingers (`#2a1a3a`).

**32px notes:** Glyphs = separate particle sheet, not 10 colors on body.

**Station:** **Altar** (`altar_n`).

**Mood keywords:** `black ledger`, `floating script`, `private investigate`, `lawyer witch`, `ink fingers`, `altar`

---

### False Witness

| | |
| --- | --- |
| **`role_id`** | `false_witness` |
| **Display title** | False Witness |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Snitch in pilgrim skin—smudged mask at night, planting false **Witch** card reads in investigators’ visions.

**Design references:** Smear campaign / tabloid woodcuts; *Ace Attorney* false testimony vibe; masked black outfit sample; greasepaint job interview gone wrong; Salem false accusation narratives (respectful).

**Night transform:** **Smudged mask** (off-center `#4a4a4a` oval); one eye larger; **smear streak** across cheek (2px).

**32px notes:** Asymmetric face = silhouette key; bookshelves station for “whisper corner.”

**Station:** **Bookshelf** (north-east seating wall).

**Mood keywords:** `false witness`, `smudged mask`, `frame job`, `fake witch card`, `bookshelf whisper`, `snitch`

---

### Mad Prophet

| | |
| --- | --- |
| **`role_id`** | `mad_prophet` |
| **Display title** | Mad Prophet |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Independent killer—jagged aura, prophecy as excuse; not trusted by either faction UI fantasy.

**Design references:** *Pathologic* haruspex **tone**; pixel Berserker jagged outline; Van Gogh starry night **jagged** border **abstract**; folklore mad hermit on moors; psycho killer trope **stylized** (no gore).

**Night transform:** **Jagged aura** (8-point starburst outline, 1px, animates 2-frame); wild hair spikes (+3px); mismatched eyes.

**32px notes:** Jagged outline on FX layer only to keep fill count low.

**Station:** **Cauldron** (feeds independent kill VFX same pipe as coven).

**Mood keywords:** `mad prophet`, `jagged aura`, `solo kill`, `wild hair`, `unstable`, `cauldron fringe`

---

### Mourning Witch

| | |
| --- | --- |
| **`role_id`** | `mourning_witch` |
| **Display title** | Mourning Witch |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Femme fatale widow—veil and thorns; kills anyone who isn’t “just a Wayfarer.”

**Design references:** Victorian mourning dress **pixel**; *Crimson Peak* silhouette; black widow folklore; thorn crown **not** Christ replica—folk witch garland; film noir femme fatale shadow.

**Night transform:** **Black veil** cascade; **thorn vines** on one shoulder (2px green-black `#1a2a1a` spikes); pale hands.

**32px notes:** Veil = darken lower face; thorns as 3 single-pixel spikes max.

**Station:** **Hearth** (warm mask for cold intent).

**Mood keywords:** `mourning veil`, `thorns`, `widow witch`, `hearth`, `restrict kill`, `noir`

---

### Circle Mesmerist

| | |
| --- | --- |
| **`role_id`** | `mesmerist` |
| **Display title** | Circle Mesmerist |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Controls daylight vote from the rug—spiral eyes, pendulum logic.

**Design references:** Hypnotist stage posters (1890s **pattern**); spiral eyes in cartoon witch tropes; *Pokemon* Hypno **silhouette discipline**; mesmeric fluid in spiritualism art; rug pentacle synergy ([`level-design.md`](../../level-design.md)).

**Night transform:** **Spiral eyes** (2×2 px swirl pattern per eye, high contrast); hands swinging imaginary pendulum (one pixel chain).

**32px notes:** Spirals must remain distinct from Seer white eyes (pattern vs solid).

**Station:** **Rug** (pentacle centroid).

**Mood keywords:** `mesmerist`, `spiral eyes`, `control vote`, `rug pentacle`, `hypnosis`, `pendulum`

---

## Oddballs (optional factions)

### False Convert

| | |
| --- | --- |
| **`role_id`** | `pretender` |
| **Display title** | False Convert |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Pilgrim trap—day reads innocent; owner gets **fake** Coven wake UI while still pilgrim faction.

**Design references:** Double agent spy posters; *Among Us* emergency tone **without** meme copy; pilgrim + subtle wrong detail (upside-down pin); wolf-in-sheep’s-clothing woodcut **symbol**.

**Night transform:** **Fake Witch overlay** UI skin (green cuff **ghosted** 50%) on still-teen body; optional split palette left pilgrim / right dark.

**32px notes:** Sprite may stay teen; transform = UI chrome primarily per anti-datamine goals.

**Station:** None (inherits fake cauldron UI).

**Mood keywords:** `false convert`, `fake coven UI`, `pilgrim trap`, `double agent`, `ghost cuff`

---

### Lone Heretic

| | |
| --- | --- |
| **`role_id`** | `lone_heretic` |
| **Display title** | Lone Heretic |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Neutral pilgrim with personal omen—neither host nor coven; parity win alone on the rug.

**Design references:** Hermit tarot; cult of one roadside shrines; *Fallout* lone traveler; witch marked by **third** symbol (neither cross nor pentacle); gray morality protagonists.

**Night transform:** **Solo sigil** on chest (3×3 px broken circle); cloak **half-and-half** dither (pilgrim tan / void purple).

**32px notes:** Dither = 1px checker max 4 rows; readable neutral.

**Station:** **Rug edge** (between factions metaphorically).

**Mood keywords:** `neutral`, `lone heretic`, `broken sigil`, `parity win`, `third path`, `hermit`

---

### Rival Cultist

| | |
| --- | --- |
| **`role_id`** | `rival` |
| **Display title** | Rival Cultist |
| **8-player deck** | **not-in-v1-deck-8p** |

**Visual archetype:** Second hidden circle—similar hood to Witch (`witch`) but **crimson** accent and competing insignia; eliminates other evils then fights for parity.

**Design references:** Rival gang colors in pixel beat-em-ups; two cults folklore; *Hellsing* opposing orders **simplified**; red vs green faction coding in RTS games; schismatic chapel imagery.

**Night transform:** Hooded like Witch (`witch`) but **crimson cuff** (`#9a3d3d`) and **split chevron** badge on chest (2×3 px).

**32px notes:** Must silhouette-differ from Witch (`witch`) at thumbnail (crimson band + chevron).

**Station:** **Cauldron** (alternate VFX palette crimson steam).

**Mood keywords:** `rival cult`, `crimson cuff`, `second evil`, `schism`, `competing hood`, `crimson steam`

---

## Roster index (23 secret roles)

| `role_id` | Display title | 8p deck |
| --- | --- | --- |
| `wayfarer` | Wayfarer | in |
| `doubter` | Doubter | out |
| `herbalist` | Sister of Salves | in |
| `bulwark` | Bulwark | out |
| `nymph` | Nymph | out |
| `two_witness` | Two-by-Two Witness | out |
| `constable` | Constable | out |
| `seer` | Seer | in |
| `witchfinder` | Witch-Finder | out |
| `elder` | Elder | out |
| `binder` | Stockade Binder | out |
| `confessor` | Confessor | out |
| `witch` | Witch | in |
| `hex_thief` | Hex Snatcher | out |
| `matriarch` | Coven Mother | out |
| `black_scribe` | Black Ledger Scribe | out |
| `false_witness` | False Witness | out |
| `mad_prophet` | Mad Prophet | out |
| `mourning_witch` | Mourning Witch | out |
| `mesmerist` | Circle Mesmerist | out |
| `pretender` | False Convert | out |
| `lone_heretic` | Lone Heretic | out |
| `rival` | Rival Cultist | out |

**Production:** 23 owner night skins + 12 teen silhouettes — checklist in [`../../character-design.md#production-checklist`](../../character-design.md#production-checklist).

**8-player deep dive:** [`roles-8p-deck.md`](./roles-8p-deck.md).