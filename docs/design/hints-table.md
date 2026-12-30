# Investigation hints — full table (current roster)

Source of truth: `packages/shared/src/seer-hints.ts`. API: `nextInvestigationHint(investigatorRoleId, targetRoleId, rotation)` for **Seer**, **Confessor**, and **Stockade Binder** (on cuff investigate).

Hints rotate **per target `role_id`**: line 1 → 2 → 3 → 1 on repeated consults for the same role bucket (not per seat).

---

## When investigators see what

| Investigator | Target faction | Result |
| --- | --- | --- |
| Seer, Confessor, Binder | **Pilgrim** | Readable cycle below for that `role_id` (if defined) |
| Seer, Confessor, Binder | **Coven or neutral** | **Generic garble** (3 lines) — not the role’s readable cycle |
| Seer, Confessor, Binder | Pilgrim `herbalist` / `witch` / `nymph` | **Role-specific gibberish** (even if faction were pilgrim for witch/nymph they garble via legacy `nextSeerHint` path) |
| (legacy `nextSeerHint` only) | Any garbled role id | Same gibberish as above |

**Gameplay note:** Scanning a **False Witness** (coven faction) shows **generic garble**, not the masquerade-flavor lines in the table below. Those three lines apply when the target is treated as a **pilgrim**-faction read (e.g. design discussion, or if masquerade ever changes faction for hints).

**Fallback** (no cycle defined): `The vision dissolves before a name forms.` — applies to **`village_hag`** today.

### Generic garble (coven / neutral targets)

| # | Text |
| --- | --- |
| 1 | ░▒▓█▓▒░ the vision refuses a name ░▒▓ |
| 2 | ⌇⌇⌇ static where truth should be ⌇⌇⌇ |
| 3 | ∿∿∿ wrong-side omen ∿∿∿ |

---

## Gibberish roles (`SEER_GARBLED_ROLE_IDS`)

| role_id | display | hint 1 | hint 2 | hint 3 |
| --- | --- | --- | --- | --- |
| `herbalist` | Sister of Salves | ░▒▓█▓▒░ … vials hum sideways … ░▒▓ | ⌇⌇ the salves spell nothing you can read ⌇⌇ | ¤¤¤ sister-of-??? ¤¤¤ |
| `witch` | Witch | ✦✧✦ cauldron static ✦✧✦ not even the moon knows ✦✧✦ | ⟨⟨⟨ forbidden syllables ⟨⟨⟨ | ▓▒░ … green fire eats the name … ░▒▓ |
| `nymph` | Nymph | ~*~ glamour tangled ~*~ | ☽…☾ the circle laughs in perfume ☾…☽ | ∿∿∿ siren scrape ∿∿∿ |

---

## Readable cycles (`ROLE_HINT_CYCLES`)

| role_id | display | faction | hint 1 | hint 2 | hint 3 | viability notes |
| --- | --- | --- | --- | --- | --- | --- |
| `wayfarer` | Wayfarer | pilgrim | Dust on their boots — a pilgrim road, nothing sharper. | They watch the fire like everyone else. | No omen clings to them; ordinary conscience. | Clearly “vanilla pilgrim”; good baseline. |
| `doubter` | Doubter | pilgrim | They flinch when the Cantor speaks — still, only road dust. | A skeptic's glare, not a hex. | They swear this is only a story. Believe the swear, not the storm. | Distinct from Wayfarer via Cantor/skeptic; still low threat. |
| `constable` | Minister | pilgrim | Iron prayer on their breath — law, not craft. | The Minister hunts; the night does not name them witch. | A badge's weight; justice walks with them. | Names Minister power; strong ID for investigable pilgrim. |
| `seer` | Seer | pilgrim | Eyes that have already looked elsewhere. | Crystal-breath; another mirror in the circle. | Vision washes over them — reader, not read. | Self-referential; fine if multiple seers impossible in deck. |
| `bulwark` | Bulwark | pilgrim | Broad shoulders; ward-stones in their stance. | They stand as if the room leaned on them. | Shield-heart — protector, not predator. | NI role; hints OK for future bodyguard. |
| `two_witness` | Two-by-Two Witness | pilgrim | Two threads in their fingers; they compare whispers. | Gossip-saint; truth by pairs. | They point twice before they trust once. | NI; pair mechanic telegraphed. |
| `witchfinder` | Witch Hunter | pilgrim | A Witch Hunter's stare — hunter, not hunted. | Relic iron; one shot in the dark. | Their vote will ride alone when the second sun rises. | Clear hunter ID; “second sun” = vote day 2+. |
| `elder` | Elder | pilgrim | Scales in their sleeves; judgment counts double. | Gray patience; the vote bends toward them. | An old road knows which way guilt runs. | Double vote telegraphed without math. |
| `binder` | Stockade Binder | pilgrim | Manacles click in their shadow. | Stockade ink on their cuffs. | They measure chains, not cauldrons. | Good pilgrim ID; contrasts coven craft. |
| `confessor` | Confessor | pilgrim | Gold-quiet aura; truth asked, not taken. | They lean close — and show their own face. | Confession door ajar; secrets trade both ways. | Mirrors mutual reveal mechanic. |
| `matriarch` | Coven Mother | coven | A veil speaks before they do — silence rides their blessing. | Regal patience with thorns beneath; your voice would kneel. | The ring stills when their glance lands — mother of quiet. | **Usually garbled in play** (coven target). Lines fit **silence** fantasy if ever readable. |
| `false_witness` | False Witness | coven | Coven-shaped dreams that aren't quite yours. | A pilgrim mask with wax at the edges. | They almost smell like the cauldron. | **Usually garbled in play.** Good masquerade flavor for docs / future rules. |
| `mad_prophet` | Mad Prophet | coven | Prophecy with teeth — not the choir you expect. | Jagged halo; slaughter without consensus. | They answer to a different thunder; the knife moves alone. | **Usually garbled.** Strong solo-kill telegraph. |
| `mourning_witch` | Mourning Witch | coven | Grief like barbed wire; they spare only the simplest heart. | Veil and thorn — mercy for road dust, none for brocade. | Hearth-smoke mourns through them; wrath with a filter. | **Usually garbled.** Fits filtered-kill design. |
| `lone_heretic` | Lone Heretic | neutral | A third creed stitched in private — neither pew nor inner ring. | They hunger for the cliff edge: half the town ash, half spared. | Lonely heresy; victory in the wreckage between banners. | **Garbled** (neutral). NI win condition hinted. |
| `rival` | Rival Cultist | neutral | Another altar's ash on their cuffs — hunger beside hunger. | Second sigil; a cult that does not share your candle. | They plot a rival extinguishing; the dark may strike twice. | **Garbled** (neutral). Second-kill fantasy. |

---

## Roles with no dedicated cycle

| role_id | display | faction | What players see on pilgrim-faction read |
| --- | --- | --- | --- |
| `village_hag` | Village Hag | pilgrim | Fallback only: *The vision dissolves before a name forms.* |

Consider adding a 3-line cycle if Hag should be distinguishable from unknown roles.

---

## Removed roles (not in build — hints deleted from code)

`pretender`, `hex_thief`, `black_scribe`, `mesmerist` — no rows in `seer-hints.ts`.