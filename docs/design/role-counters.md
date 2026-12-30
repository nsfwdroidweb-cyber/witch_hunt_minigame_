# Role counter table (draft for Sky)

> **Current roster (Dec 2025):** use **[role-counters-current.md](./role-counters-current.md)** for the updated 20-role matrix, silence/bind, and investigation garble rules. This file is the older exhaustive draft and still mentions removed roles.

Inventory of **who counters what** across the full `ROLE_DISPLAY` roster (`packages/shared/src/constants.ts`). Tiers describe **design intent + current engine behavior** where shipped — not balance recommendations.

**Sources:** [roles.md](../roles.md), [gameplay.md](../gameplay.md), [automated-cantor.md](../automated-cantor.md), [role-mechanics-v1.md](./role-mechanics-v1.md), `packages/shared/src/match/engine.ts`, `night.ts`, `day.ts`.

**Engine note (for this table):** **Day circle vote** — weighted majority on vote day **burns** one suspect (tie → no burn). Other living eliminations: **Coven kill**, **Minister** accusation, **Witch Hunter** shot, **cast-out** (Hag exile → dawn removal), disconnect/leave. Roster-only night kills are marked **Not implemented**.

## Tier legend

| Tier | Meaning |
| --- | --- |
| **Strong** | Reliable, high-impact answer to that threat |
| **Partial** | Helps sometimes, narrow window, or indirect |
| **Weak** | Minor or easily worked around |
| **None** | No meaningful interaction |
| **Self-risk** | Role hurts itself or allies if misplayed |
| **Not implemented** | Documented roster behavior; no engine resolution yet |

## Threat / action axes (columns in per-role tables)

| Axis | Shipped behavior (summary) |
| --- | --- |
| **Coven kill** | Majority ritual; blocked by salve, cast-out immunity, or failed majority/tie |
| **Minister accusation** | Once/match night accuse; **coven faction** burns at dawn; wrong → private note |
| **Witch Hunter shot** | Vote day 2+; kills only if target is `witch`; wrong → hunter dies |
| **Hag cast-out** | Once/match after vote; target **immune** to coven kill + targeted pilgrim night picks until dawn, then **removed**; cannot vote while exiled |
| **Seer inspect** | Once/match hint (`nextSeerHint`); garbled for herbalist / witch / nymph |
| **Confessor inspect** | Per-night optional hint + **confessor teen face** to target |
| **Day circle vote** | Weighted majority (Elder ×2) burns one suspect; tie → no burn; Hag cast-out is a separate step after |
| **Parity (Coven win)** | Coven ≥ living Pilgrims |
| **Roster night tools** | Hex block, Nymph, Bulwark, Binder, … — design from [roles.md](../roles.md) |

---

## Shipped in engine today

Roles with behavior in `engine.ts` / `night.ts` / `day.ts` (see [role-mechanics-v1.md](./role-mechanics-v1.md)).

### Summary — Pilgrims (shipped)

| `role_id` | Display | Coven kill | Minister | Witch Hunter | Hag exile | Seer / Confessor intel | Day vote | Parity (helps Pilgrims) | Who counters them (high level) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `wayfarer` | Wayfarer | None | None | None | None | None | Partial (1 vote) | Partial (extra pilgrim body) | Coven kill; parity; mislynch pressure |
| `doubter` | Doubter | None | None | None | None | None | Partial | Partial | Same as Wayfarer |
| `herbalist` | Sister of Salves | **Strong** (1× shield) | None | None | Partial (can shield someone not exiled) | Partial (garbled if inspected) | None | None | Wrong-night shield **Self-risk**; Coven kills elsewhere |
| `seer` | Seer | None | None | None | None | **Strong** (1× hint) | None | None | Hex block *NI*; False Witness *NI*; death before inspect |
| `confessor` | Confessor | None | None | None | None | **Strong** (repeat hints + face leak) | None | None | Hex block *NI*; False Witness *NI*; **Self-risk** (face revealed) |
| `constable` | Minister | Partial (indirect if burn lands) | — | None | Partial (cannot accuse immune) | Partial (investigated like any role) | Partial (1 vote) | Partial (removes coven) | Wrong accuse wastes 1×; immune target **None**; non-coven adept survives accusation |
| `witchfinder` | Witch Hunter | None | None | — | Partial (cannot shot immune) | Partial (hintable) | Partial (1 vote) | Partial | Wrong shot **Self-risk**; only `witch` dies, not other coven |
| `elder` | Elder | None | None | None | None | Partial | **Strong** (2 weight) | Partial | Silenced *NI*; bound *NI*; night death |
| `village_hag` | Village Hag | **Strong** (night immunity window) | **Strong** (blocks accuse) | **Strong** (blocks shot) | — | None | None | Partial | 1× only; mis-cast **Self-risk**; dawn removal of exiled |

### Summary — Coven (shipped)

| `role_id` | Display | Threatens (coven kill) | vs Salve | vs Hag exile | vs Minister | vs Witch Hunter | vs Seer/Confessor | Day vote | Parity | Who counters them |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `witch` | Witch | **Strong** (shared kill vote) | Partial (kill other) | Weak (pick another) | **Weak** (faction caught) | **Strong** (only role ID killed) | Partial (garbled seer) | Partial (1 coven vote) | **Strong** | Salve; Hag; Minister; Hunter if ID’d |

---

### `wayfarer` — Wayfarer (Pilgrim) · Shipped

**Counters / softens**

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Coven kill | None | None |
| Minister accusation | None | None |
| Witch Hunter shot | None | None |
| Hag cast-out | None (cannot cast) | None |
| Seer / Confessor | None | None |
| Day circle vote | One standard vote toward tally | Partial |
| Parity | One extra pilgrim toward blocking parity | Partial |

**Who counters them**

| Source | Effect | Tier |
| --- | --- | --- |
| Coven kill | Standard victim | Strong |
| Hag cast-out / dawn removal | If named | Strong |
| Minister / Hunter | If wrongly focal | Partial |
| Mis-coordination | Vote spreads suspicion | Self-risk |

---

### `doubter` — Doubter (Pilgrim) · Shipped

Same mechanical counter profile as **Wayfarer** (citizen slot flavor only).

| Threat / action | Effect | Tier |
| --- | --- | --- |
| All axes | Identical to `wayfarer` | *(see above)* |

| Source | Effect | Tier |
| --- | --- | --- |
| All | Identical to `wayfarer` | *(see above)* |

---

### `herbalist` — Sister of Salves (Pilgrim) · Shipped

**Counters / softens**

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Coven kill | Negates one ritual kill on chosen living pilgrim (not self) | **Strong** *(once/match; pass does not consume)* |
| Minister accusation | No interaction | None |
| Witch Hunter shot | No interaction | None |
| Hag cast-out | Can still protect a different target than exiled | Partial |
| Seer / Confessor | Appears as **garbled** hint if inspected | Partial *(softens intel against Sister)* |
| Day circle vote | One vote | Weak |
| Parity | Body + one swing save | Partial |

**Who counters them**

| Source | Effect | Tier |
| --- | --- | --- |
| Coven kill on unprotected pilgrim | Bypasses salve | Strong |
| Early / wrong-night salve | Charge spent, no save | Self-risk |
| Hex Snatcher | Blocks night ability | Not implemented |
| Death before use | Ability lost | Strong |

---

### `seer` — Seer (Pilgrim) · Shipped

**Counters / softens**

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Coven kill | None directly | None |
| Minister accusation | None | None |
| Witch Hunter shot | None | None |
| Hag cast-out | None | None |
| Seer / Confessor | **Counters hidden roles** via one hint inspect | **Strong** *(once/match)* |
| Day circle vote | One vote; can steer from private info | Partial |
| Parity | Indirect via finding coven | Partial |

**Who counters them**

| Source | Effect | Tier |
| --- | --- | --- |
| Night kill before inspect | Loses power | Strong |
| Hex Snatcher | Blocks inspect | Not implemented |
| False Witness | Fake witch card to investigators | Not implemented |
| Coven garbled hint | Witch/nymph/herbalist mislead | Partial |
| Confessor face leak | N/A | None |

---

### `confessor` — Confessor (Pilgrim) · Shipped

**Counters / softens**

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Coven kill | None | None |
| Minister accusation | None | None |
| Witch Hunter shot | None | None |
| Hag cast-out | None | None |
| Seer / Confessor | **Repeatable** hint inspect; target learns confessor **teen face** | **Strong** *(per night in engine)* |
| Day circle vote | One vote | Partial |
| Parity | Intel accelerates coven eliminations | Partial |

**Who counters them**

| Source | Effect | Tier |
| --- | --- | --- |
| Hex Snatcher | Blocks inspect | Not implemented |
| False Witness | Corrupts investigatee profile | Not implemented |
| Night kill | Stops further confessing | Strong |
| Teen face reveal on target | Coven can ID confessor seat | Self-risk |

---

### `constable` — Minister (Pilgrim) · Shipped

**Counters / softens**

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Coven kill | None directly | None |
| Minister accusation | **Burns any `coven` faction** at dawn (not only `witch`) | **Strong** *(once/match; must submit)* |
| Witch Hunter shot | None | None |
| Hag cast-out | Accusation fails vs immune; private note to Minister | Partial |
| Seer / Confessor | Investigated like any seat | None |
| Day circle vote | One vote + night accuse separate | Partial |
| Parity | Removes one coven member if correct | **Strong** |

**Who counters them**

| Source | Effect | Tier |
| --- | --- | --- |
| Wrong accusation | Charge wasted; pilgrim coven adept still alive | Self-risk |
| Non-`witch` coven roles | Still burn (faction check) | None *(counter to coven, not Minister)* |
| Cast-out immune target | No burn; note only | Partial |
| Hex Snatcher | Would block wake | Not implemented |
| Coven kill Minister | Prevents accusation | Strong |

---

### `witchfinder` — Witch Hunter (Pilgrim) · Shipped

**Counters / softens**

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Coven kill | None | None |
| Minister accusation | None | None |
| Witch Hunter shot | Kills target **only if** `role_id === "witch"` | **Strong** vs base witch; **None** vs other coven |
| Hag cast-out | Cannot target immune | Partial |
| Seer / Confessor | Uses hint table like any role | None |
| Day circle vote | One pile-on vote **plus** separate shot UI | Partial |
| Parity | Removes one witch if correct | Partial |

**Who counters them**

| Source | Effect | Tier |
| --- | --- | --- |
| Wrong shot | Hunter eliminated | **Self-risk** |
| Coven adepts (`hex_thief`, etc.) | Shot does not kill | Strong *(counters Hunter)* |
| Vote day 1 | Shot locked | Partial |
| Cast-out immune | Illegal target | Partial |

---

### `elder` — Elder (Pilgrim) · Shipped

**Counters / softens**

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Coven kill | None | None |
| Minister accusation | None | None |
| Witch Hunter shot | None | None |
| Hag cast-out | None | None |
| Seer / Confessor | None | None |
| Day circle vote | **Double weight** on execution tally & progress | **Strong** |
| Parity | Faster correct exile / pressure | Partial |

**Who counters them**

| Source | Effect | Tier |
| --- | --- | --- |
| Coven Mother silence | Cannot vote | Not implemented |
| Stockade Binder bind | Cannot vote / night act | Not implemented |
| Night kill | Removes double vote | Strong |
| Tie rules | Still possible at 8p weighted | Partial |

---

### `village_hag` — Village Hag (Pilgrim) · Shipped

**Counters / softens**

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Coven kill | **Immune** while cast-out (ritual fails) | **Strong** *(on chosen target, one night)* |
| Minister accusation | Immune target not burnable | **Strong** |
| Witch Hunter shot | Immune illegal | **Strong** |
| Hag cast-out | Hag cannot self-cast; **one** non-pass cast/match | — |
| Seer / Confessor | Cast-out seats not legal targets | Partial |
| Day circle vote | Hag votes; pile-on does not eliminate alone | Partial |
| Parity | Saves one body one night; exiled **dies at dawn** | Partial |

**Who counters them**

| Source | Effect | Tier |
| --- | --- | --- |
| Mis-cast on pilgrim | Exile wasted; dawn removes ally | **Self-risk** |
| Pass / delay | No immunity that night | Self-risk |
| One-shot | After cast, no further exiles | Strong *(limits Hag)* |
| Kill Hag | Loses cast-out | Strong |

---

### `witch` — Witch (Coven) · Shipped

**Threatens / counters pilgrims**

| Threat / action (pilgrim-side) | Witch role effect | Tier |
| --- | --- | --- |
| Pilgrim lives (Coven kill) | Majority vote removes one non-coven pilgrim/night | **Strong** |
| Sister of Salves | Kill another target or wait out charge | Partial |
| Hag cast-out | Pick non-immune target | Weak |
| Minister accusation | Any **coven faction** member burns | **Weak** |
| Witch Hunter | **Only `witch` ID** dies to shot | **Strong** *(hunter counter)* |
| Seer inspect | Garbled hint | Partial |
| Confessor inspect | Full hint cycle + face | Weak |
| Day circle vote | One coven ballot on tally | Partial |
| Parity | Each living witch pushes win | **Strong** |

**Who counters them**

| Source | Effect | Tier |
| --- | --- | --- |
| Herbalist salve | Blocks one kill | Strong |
| Minister | Faction burn | Strong |
| Witch Hunter | ID-dependent kill | Strong |
| Village Hag | Night immunity on key pilgrim | Partial |
| Majority fail / tie | No kill night | Partial |

---

## Roster only (not implemented in engine)

Abilities per [roles.md](../roles.md) / [gameplay.md](../gameplay.md). Tiers reflect **documented design only** — engine returns no resolution (`Not implemented`).

### Pilgrim specialists (roster)

| `role_id` | Display | Primary counters / softens (design) | vs Coven kill | vs Investigations | vs Day vote | Who counters them (design) |
| --- | --- | --- | --- | --- | --- | --- |
| `bulwark` | Bulwark | Body-block one kill (dies instead) | **Strong** *(intended)* | None | None | Coven targets Bulwark; Hex Snatcher *NI* |
| `nymph` | Nymph | Target cannot act or be killed until dawn | **Strong** on one seat | Blocks target’s night act | None | Kill others; wait; Hex order *NI* |
| `two_witness` | Two-by-Two Witness | Faction nod on pair | None | **Strong** (pair faction) | None | False roles; wrong pair *Self-risk* |

### Pilgrim leaders (roster; one per game in full rules)

| `role_id` | Display | Primary counters / softens (design) | vs Coven kill | vs Investigations | vs Day vote | Who counters them (design) |
| --- | --- | --- | --- | --- | --- | --- |
| `binder` | Stockade Binder | Investigate; bind coven → no vote/night | None | **Strong** + debuff | **Strong** (bound no vote) | Kill before bind; False Witness *NI* |
| *(docs)* Seer kill option | — | [roles.md](../roles.md) lists investigate **or** kill | Partial | — | — | **Not implemented** (engine: inspect only) |
| *(docs)* Witch-Finder kill option | — | [roles.md](../roles.md) lists investigate **or** kill | Partial | — | — | **Not implemented** (engine: day shot only) |
| *(docs)* Confessor kill option | — | [roles.md](../roles.md) lists investigate or kill | Partial | — | — | **Not implemented** |

*Shipped leader IDs `seer`, `witchfinder`, `elder`, `binder`, `confessor` — see **Shipped** section for implemented subsets; `binder` row above is full design only.*

### Coven adepts (roster)

| `role_id` | Display | Primary threats / counters (design) | vs Protections | vs Investigations | vs Day vote | Who counters them (design) |
| --- | --- | --- | --- | --- | --- | --- |
| `hex_thief` | Hex Snatcher | Block one night ability | Enables kill past blocked protect *NI* | **Strong** vs intel roles | None | Wake order (after Nymph); death |
| `matriarch` | Coven Mother | Silence one pilgrim next day | None | None | **Strong** (no vote) | Kill; bound *NI* |
| `black_scribe` | Black Ledger Scribe | Private investigate | None | **Strong** (coven intel) | None | Kill; False Witness mirror *NI* |
| `false_witness` | False Witness | Smear → fake witch to investigators | None | **Strong** vs Seer/Confessor/Binder | None | Kill; investigate scribe |
| `mad_prophet` | Mad Prophet | Independent kill | Bypasses coven tally | None | None | Protect roles; kill prophet |
| `mourning_witch` | Mourning Witch | Kill non-Wayfarer only | Partial filter | None | Partial (shared coven vote) | Wayfarer shield; Minister faction |
| `mesmerist` | Circle Mesmerist | Control one day vote | None | None | **Strong** | Kill; Hag social override partial |

### Oddballs (roster)

| `role_id` | Display | Role in counter map | Tier notes |
| --- | --- | --- | --- |
| `pretender` | False Convert | Coven +1 slot (v3 deck roll) | Hear coven chat; no allies list; no kill vote; 2× good specialty when dealt |
| `lone_heretic` | Lone Heretic | Neutral parity win | **Not implemented** |
| `rival` | Rival Cultist | Second kill faction | **Not implemented** |

---

## Per-role detail — roster only

### `bulwark` — Bulwark (Pilgrim) · Not implemented

| Threat / action | Counters or softens | Tier |
| --- | --- | --- |
| Coven kill | Redirect kill to self | Not implemented *(design: Strong)* |
| Minister / Hunter / Hag | No special interaction | Not implemented |
| Seer / Confessor | Hintable | Not implemented |
| Day vote | One vote | Not implemented |

| Source | Effect | Tier |
| --- | --- | --- |
| Coven kills protected anyway | Wastes Bulwark | Not implemented |
| Double kill / prophet | Bulwark dies once | Not implemented |

### `nymph` — Nymph (Pilgrim) · Not implemented

| Threat / action | Counters or softens | Tier |
| --- | --- | --- |
| Coven kill | Target untargetable for kill | Not implemented *(design: Strong)* |
| Night abilities | Target cannot act | Not implemented |
| Minister / Hunter on seduced | Design unclear in engine | Not implemented |

| Source | Effect | Tier |
| --- | --- | --- |
| Kill another seat | Bypass | Not implemented |
| Hex Snatcher | Block Nymph | Not implemented |

### `two_witness` — Two-by-Two Witness (Pilgrim) · Not implemented

| Threat / action | Counters or softens | Tier |
| --- | --- | --- |
| Hidden factions | Confirms/denies same faction pair | Not implemented *(design: Strong intel)* |
| Coven kill / day | None direct | Not implemented |

| Source | Effect | Tier |
| --- | --- | --- |
| False Convert / pretender pair | False nod | Not implemented |
| Death | Loses power | Not implemented |

### `binder` — Stockade Binder (Pilgrim) · Not implemented

| Threat / action | Counters or softens | Tier |
| --- | --- | --- |
| Coven members | Bind → no vote, no night act | Not implemented *(design: Strong)* |
| Investigations | Investigate + punitive bind | Not implemented |

| Source | Effect | Tier |
| --- | --- | --- |
| False Witness | Wrong bind target | Not implemented |
| Kill Binder | Prevents bind | Not implemented |

### `hex_thief` — Hex Snatcher (Coven) · Not implemented

| Threat / action (pilgrim tools) | Effect | Tier |
| --- | --- | --- |
| Herbalist / Seer / Minister / … | Block one ability | Not implemented *(design: Strong)* |
| Coven kill | Enables kill if block hits protect | Not implemented |

| Source | Effect | Tier |
| --- | --- | --- |
| Wake order (after Nymph) | Priority vs early roles | Not implemented |
| Death | Stops blocks | Not implemented |

### `matriarch` — Coven Mother (Coven) · Not implemented

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Day vote | Silence pilgrim (speak, no vote) | Not implemented *(design: Strong)* |
| Elder / Hag | Counters double-vote / hag vote indirectly | Not implemented |

| Source | Effect | Tier |
| --- | --- | --- |
| Kill Matriarch | Silences stop | Not implemented |

### `black_scribe` — Black Ledger Scribe (Coven) · Not implemented

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Investigations | Private coven-side investigate | Not implemented *(design: Strong)* |
| Coven kill | Shares kill vote | Not implemented |

| Source | Effect | Tier |
| --- | --- | --- |
| Kill scribe | Loses intel | Not implemented |

### `false_witness` — False Witness (Coven) · Not implemented

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Seer / Confessor / Binder | Fake **Witch** card on smeared seat | Not implemented *(design: Strong)* |
| Coven kill | Shares kill vote | Not implemented |

| Source | Effect | Tier |
| --- | --- | --- |
| Kill Witness | Smears stop | Not implemented |
| Multiple investigators | Repeated smear targets | Not implemented |

### `mad_prophet` — Mad Prophet (Coven) · Shipped (solo kill)

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Pilgrim lives | Extra kill outside coven tally | **Shipped** *(Strong)* |
| Herbalist salve | Blocks coven kill and mad prophet strike on the salved seat; dawn cantor if salve was not on any kill target | **Shipped** |
| Cast-out immune | Cannot target (same as other kills) | **Shipped** |

| Source | Effect | Tier |
| --- | --- | --- |
| Kill prophet | Removes extra kill | **Shipped** |

### `mourning_witch` — Mourning Witch (Coven) · Not implemented

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Wayfarer / Doubter | Cannot kill (filter) | Not implemented *(design: Strong vs citizens)* |
| Specialists | Valid kill pool | Not implemented |

| Source | Effect | Tier |
| --- | --- | --- |
| Hide behind Wayfarers | Social counter | Not implemented |
| Minister faction burn | Still vulnerable | Not implemented |

### `mesmerist` — Circle Mesmerist (Coven) · Not implemented

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Day vote | Steers one ballot | Not implemented *(design: Strong)* |
| Elder | Could override partial double | Not implemented |

| Source | Effect | Tier |
| --- | --- | --- |
| Kill Mesmerist | Control ends | Not implemented |

### `pretender` — False Convert (Coven +1) · Shipped (deck + chat listen)

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Coven kill | None | None *(shipped)* |
| Investigations | Appears coven in fake UI *(design)* | Not implemented |
| Day circle vote | Burns with circle (blend) | Partial *(shipped)* |
| Coven kill vote | None — listen only | None *(shipped)* |

| Source | Effect | Tier |
| --- | --- | --- |
| Minister night accuse | Coven faction burn | **Strong** |
| Witch Hunter | Only `witch` dies — pretender survives shot | Partial |
| Witches | See pretender in ally list optionally / chat opsec | Partial |

### `lone_heretic` — Lone Heretic (Neutral) · Not implemented

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Parity | Independent win condition | Not implemented |
| Coven / Pilgrim tools | Same as Wayfarer until scripted | Not implemented |

### `rival` — Rival Cultist (Neutral) · Not implemented

| Threat / action | Effect | Tier |
| --- | --- | --- |
| Pilgrim lives | Second kill faction | Not implemented |
| Coven | Competing evil | Not implemented |

---

## Cross-reference — who counters whom (shipped only)

Quick directed edges for implemented roles (inventory, not exhaustive of roster).

| Defensive / pilgrim role | Strong vs | Weak / none vs |
| --- | --- | --- |
| Sister of Salves | One Coven kill | Minister/Hunter; other kills |
| Minister | Any **coven faction** (1×) | Cast-out immune; wrong target |
| Witch Hunter | `witch` only (1×) | Other coven roles |
| Village Hag | Night immunity + blocks minister/hunter on target | Dawn removal; 1× |
| Seer | Hidden roles via hint (1×) | Garbled on witch/herbalist/nymph |
| Confessor | Repeat hints + face to target | Self-face leak |
| Elder | Weighted day circle vote | Night death |
| Wayfarer / Doubter | — | Everything offensive |

| Offensive / coven role | Strong vs | Weak / none vs |
| --- | --- | --- |
| Witch | Pilgrim lives; parity | Salve; Hag; Minister; Hunter |

---

*Draft for Sky — update when Phase C roles land in `night.ts` / `engine.ts` ([mechanics-rollout.md](./mechanics-rollout.md)).*