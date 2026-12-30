# Ability button schedule (pre-implementation)

**Status:** Design table — **no unified in-match ability button yet**  
**Audience:** Sky / eng  
**Branch context:** `cursor/witch-hunt-docs-4676`  
**Related:** [mechanics-rollout.md](./mechanics-rollout.md) · [day-night-vote-cycle.md](./day-night-vote-cycle.md) · [role-player-briefings.md](./role-player-briefings.md) · `packages/shared/src/match/engine.ts`

Sky asked for one schedule **before** implementing in-match **ability buttons** beside the vote UI. This doc is the source of truth for **when** a control appears, **what** it does, and **what** we should log.

---

## Terminology (use consistently in UI + specs)

| Term | Meaning |
| --- | --- |
| **Day 1 (intro day)** | `phase === "day"`, `introDayActive === true`, `day.subphase === "discussion"`. Roles known privately. **No** circle vote, **no** Hag cast, **no** Witch Hunter shot. |
| **Night *n*** | `phase === "night"`, `nightNumber` increments each `beginNight()` (first night after intro = **Night 1**). |
| **Vote day** | `phase === "day"`, not intro. Engine tracks **`voteDayNumber`** (first real vote day = **2** after intro + first dawn). |
| **Circle vote** | `day.subphase === "vote"` — Facebook-style pile-on burn vote (`submitDayVote`). Weighted majority eliminates the top suspect; tie → no burn (`resolveDayVote` → `eliminateSeat`). |
| **`hag_cast` subphase** | `day.subphase === "hag_cast"` — opens **after** circle vote closes if living **Village Hag** has a connected player (`beginHagCastPhase`). |
| **Ability button** | Planned primary chrome control **next to the vote rail** (day and night). Opens target picker / pass for the **one** action the server currently allows for that seat. **Not** a second day-vote control. |
| **Coven kill vote** | Witches use the **same face-grid pattern** as day vote during `coven_kill` night step. **Not** a separate “ability” chip per Sky — the kill vote **is** the witch ability. |

### Decks (8 players)

| Deck | Env / builder | Fixed seats | Random specialty |
| --- | --- | --- | --- |
| **v3** | **default** `buildV3RoleDeck()` | 2× `witch`, 1× `constable` (Minister), 1× `village_hag`, 2× pilgrim (`wayfarer` / `doubter`, no ability) | 1× `V2_GOOD_SPECIALTY_POOL` + 1× `V3_BAD_SPECIALTY_POOL` (coven adept) |
| **v1** | `WITCH_HUNT_DECK_VERSION=v1` (legacy) | Same fixed layout as v3 | 2× from `V1_SPECIALTY_ROLE_POOL` (wider pool incl. nymph, etc.) |
| **v2** | `WITCH_HUNT_DECK_VERSION=v2` (False Witness experiment) | 2× `witch`, 1× `village_hag`, 1× `false_witness`, 2× pilgrim | 2× from `V2_GOOD_SPECIALTY_POOL` — **no Minister** |

**Excluded from this table:** `wayfarer`, `doubter` — vote only, no player-triggered ability.

**Witches:** documented below for kill-vote UX; **no** dedicated ability button beyond coven kill UI.

---

## Primary schedule (v1/v2 deck + full documented roster)

One row per `role_id` with a **player-triggered** ability. Column **Ability button (intended)** describes the **target** UX beside vote chrome. Column **Notes** contrasts **`engine.ts` today** vs design.

| Display title | `role_id` | Phase | Calendar gate | When ability button visible (intended) | What UI action does | Chat / Cantor log line (proposed) | One-shot vs repeatable | Notes (engine today vs intended) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Village Hag | `village_hag` | day | Vote day 2+; after circle vote | `day.subphase === "hag_cast"`; Hag alive; not `castOutImmune`; has not exhausted Hag ability for match | **Cast beyond threshold:** pick one living seat (or **Pass**). Target gains `castOutImmune` until dawn; exiled at dawn if still “beyond.” | **Owner journal (on open):** “Cast-out — Send one soul beyond the threshold until dawn, or pass.” **On confirm (owner):** “Village Hag — Cast-out: You marked {Name}.” **Cantor (public, on resolve):** existing lines in [automated-cantor.md](../automated-cantor.md) (“casts … beyond the threshold” / “declares no exile”). | **One-shot per match** after first successful cast-out (Sky); **Pass** does not consume | **Today:** `hagCastConsumed` after first cast; skip `hag_cast` when consumed. UI: `#hag-cast-rail` in chat stack, not unified ability button. **Intended:** fold into ability button beside vote rail. |
| Minister | `constable` | night | Night 1+ (when in deck) | `phase === "night"` during Minister `role_wake` step; owner alive; legal targets exist | **Accuse:** must pick one living non-self pilgrim (no Pass in engine). Wrong → private note at dawn; right → witch **burns at dawn** (deferred kill). Blocked if target `castOutImmune`. | **Owner journal (on press):** “Minister — Accuse: You accuse {Name}. If they are Coven, they burn at dawn; if not, only you will know.” **Cantor (dawn, wrong):** (none public). **Cantor (dawn, right):** “The Minister's accusation finds {Name} guilty. The witch burns at the stake.” **Cantor (shielded):** private note only. | **Once per match** while alive | **Today:** unified night window + `submitNightAction` for `constable`, no Pass; burn in `endNight()`. Vote-adjacent Accuse button during night. **v1 deck only** — absent in v2. |
| Sister of Salves | `herbalist` | night | Night 1+ | Owner’s `herbalist` night step; alive; not seduced/bound (when those exist) | **Protect** one other living seat, or **Skip heal** (Pass). | **Owner journal:** “Sister of Salves — Salve: You shield {Name} from one kill tonight.” / “You withheld your vials tonight.” **Cantor (public, if save triggers):** “Something wicked walked the circle, but one fate was turned aside.” | **Once per match** (pass does not consume) | **Today:** `herbalistSalveUsed` on target; `night-steps.ts` + `resolveNight` protect-before-kill. Client: Pass + Heal grid. |
| Seer | `seer` | night | Night 1+ | Owner’s `seer` night step | **Inspect** one other living seat, or **Pass**. Hint via `nextSeerHint()` (garbled for herbalist/witch/nymph). | **Owner journal:** “Seer — Scry: You search {Name}'s soul. Hint: {hint}.” **Cantor:** none public. | **Once per match** (Pass only skips tonight) | **Today:** unified night window; inspect only — **no** night kill in engine. Client shows hint after dawn resolve. |
| Bulwark | `bulwark` | night | Night 1+ (v1 specialty pool only; v2 pool) | Owner’s `bulwark` night step (not in `V1_IMPLEMENTED_ROLE_WAKES` yet) | **Shield** one other seat; if they would die from a kill, Bulwark dies instead (per card). Pass if rules allow. | **Owner journal:** “Bulwark — Stand fast: You guard {Name} tonight.” **Cantor (if intercept):** “{BulwarkName} took the blow meant for another.” (proposed) | Repeatable each night | **Today:** Not in night queue / `submitNightAction`. **Intended:** add wake + resolution before kills. |
| Nymph | `nymph` | night | Night 1+ (v1 specialty pool only) | Owner’s `nymph` night step (first in `NIGHT_ORDER_TEMPLATE`) | **Seduce** one player; target cannot act or be killed until dawn. | **Owner journal:** “Nymph — Glamour: {Name} is bound in charm until dawn.” **Cantor:** no public name (proposed). | Repeatable each night | **Today:** Not implemented. **Intended:** early in night order; blocks target’s night actions and kill eligibility. |
| Two-by-Two Witness | `two_witness` | night | Night 1+ (v1 pool; not v2 pool) | Owner’s `two_witness` night step | Select **two** seats; private UI shows if same faction (nod). | **Owner journal:** “Two-by-Two Witness — Compare: You paired {A} and {B}. {Same/Oppose faction}.” **Cantor:** none. | Repeatable each night | **Today:** Not implemented. **Intended:** dual-target picker on ability button (two taps or dual-select). |
| Witch Hunter | `witchfinder` | day | Vote day 2+ | `day.subphase === "vote"` concurrent with circle vote; `voteDayNumber >= 2`; `!witchHunterVoteUsed`; owner alive; target not `castOutImmune` | **Lone shot:** pick one living seat **separate** from circle vote. Witch → target dies immediately; wrong → hunter dies. | **Owner journal (on open):** “Witch Hunter — Lone shot: Accuse one witch. Miss and you fall.” **On confirm:** “Witch Hunter — Lone shot: You accused {Name}.” **Cantor:** existing kill lines on resolve. | **One-shot per match** | **Today:** `submitWitchHunterVote`; `witch-hunter-rail` beside vote stack; gated on `voteDayNumber >= 2`. Journal reminder uses `round >= 2` in `roleJournalLinesOnDayVoteOpen` — align copy with `voteDayNumber`. **Intended:** fold into ability button beside vote rail. |
| Elder | `elder` | day | Vote day 2+ | **No separate ability button** — acts via standard circle vote control while eligible | Day vote counts **2** toward tally / progress bar (`dayVoteWeight`). | **Owner journal (vote open):** existing Elder reminder. **On vote lock:** “Elder — Vote: Your voice counts twice toward the burn tally.” (proposed) | Passive every vote day | **Today:** Weight shipped in `day.ts`; no night inspect though card text mentions investigate. **Intended:** clarify UI shows “×2” on vote tile, not ability chip. |
| Stockade Binder | `binder` | night | Night 1+ (v1 pool; v2 pool) | Owner’s `binder` leader-wake step | **Investigate** one seat; if Coven, **bind** (no vote / night act until freed). | **Owner journal:** “Stockade Binder — Iron cuffs: {Name} {is/is not} held by the hidden craft.” **Cantor (dawn, if bound):** “{Name} stands bound at the stockade.” (proposed) | Repeatable each night | **Today:** Not implemented. |
| Confessor | `confessor` | night | Night 1+ (v1 + v2 pools) | Owner’s `confessor` night step | **Question** one seat (Pass allowed) → hint to confessor; target gets hint + confessor **teen face**. | **Owner journal:** existing lines in engine on resolve. **On button press (proposed):** “Confessor — Soft question: You lean toward {Name}.” | Repeatable each night | **Today:** Shipped wake + `pendingConfessorReveals`. |
| Witch | `witch` | night | Night 1+ (`coven_kill` step) | During `coven_kill` step only; witch alive. **Use coven kill vote UI**, not ability button. | **Coven kill vote:** tap one non-coven living silhouette; majority picks victim; vote locks per witch. | **Owner journal (step open):** Coven kill reminder from `roleJournalLinesOnCovenKillStep`. **On vote lock:** “Coven kill — You marked {Name}.” (proposed) **Cantor:** dawn death / failed ritual lines. | Each night with living coven | **Today:** `coven_kill` in night steps; no `coven_meet`-only Night 1 (tests expect kill Night 1). **Rules/docs** still describe first night meet-only / no kill — see Open questions. Only `role_id === "witch"` votes kill (other coven adepts not in 8p deck). |
| Coven Mother | `matriarch` | night | Night 1+ (roster) | Owner’s `matriarch` step | **Silence** one player for **next day** (named at dawn). | **Owner journal:** “Coven Mother — Silence: {Name} will not raise a hand tomorrow.” **Cantor (dawn):** “{Name} has been silenced.” (proposed) | Repeatable each night | **Today:** Not implemented. Target may still speak per [gameplay.md](../gameplay.md) — only vote blocked. |
| False Witness | `false_witness` | night | Night 1+ (v2/v3 +1 slot) | Listen on coven chat panel; no coven kill vote | **Masquerade:** Coven +1; hear witches' chat; cannot vote kill; day burn-vote to blend. | **Owner journal:** deal + “listen on coven chat” on kill step. **Cantor:** none. | Each night while alive | **Today:** Shipped (replaces former False Convert / `pretender`). |
| Mad Prophet | `mad_prophet` | night | Night 1+ (roster) | Wild stroke panel (not coven kill vote) | **Independent kill** one living player (witch or pilgrim); pass allowed; herbalist salve blocks if same target. | **Owner journal:** night-begin wild-stroke reminder; **Cantor (dawn):** standard death line if kill lands. | Repeatable each night | **Today:** Implemented (`mad_prophet` night action; excluded from coven kill tally). |
| Mourning Witch | `mourning_witch` | night | Night 1+ (roster) | Owner’s `mourning_witch` step | Kill one player who is **not** a mere Wayfarer (role filter). | **Owner journal:** “Mourning Witch — Veiled kill: You marked {Name}.” **Cantor:** dawn death if applicable. | Repeatable each night | **Today:** Not implemented. **Note:** may also participate in shared coven kill when `witch` — clarify stacking in Open questions. |

**Row count (primary table):** 20 roles.

---

## Future — neutral / optional (not in v1/v2 8p deck)

| Display title | `role_id` | Phase | Calendar gate | When ability button visible (intended) | What UI action does | Chat / Cantor log line (proposed) | One-shot vs repeatable | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Lone Heretic | `lone_heretic` | TBD | Optional 10–12p modes | Per neutral design | Neutral **parity** win ability (undefined in engine). | TBD | TBD | **Today:** `ROLE_FACTION` neutral only; no mechanics. |
| Rival Cultist | `rival` | night | Optional modes | `rival` wake before/after coven kill per `NIGHT_ORDER_TEMPLATE` | **Second faction kill** independent of Coven. | **Owner:** “Rival Cult — Mark {Name}.” **Cantor:** dawn death. | Repeatable | **Today:** Night order slot exists; no implementation. |

---

## Cross-cutting UI rules (Sky)

1. **Placement:** Ability control sits **beside the vote area** in the in-match chat stack (`#match-chat-stack`), visible when the server says the seat may act — including **night** (Minister, Salves, Seer, etc.).
2. **Witches:** Keep **coven kill vote** as the witch ability — same grid metaphor as vote day; **do not** add a redundant “ability” chip.
3. **Day vote vs abilities:** Circle vote, Witch Hunter shot, and Hag cast-out remain **three distinct server actions**; ability button is an entry point, not a replacement for `submitDayVote`.
4. **Press → chat:** On ability confirm (or on opening the sheet — pick one in implementation), append **owner-only** journal line: `{Display ability name} — {short description}: …` using copy in the table above. Public Cantor lines stay **outcome-based** at phase resolve unless Sky wants live leaks.
5. **`castOutImmune`:** Targets beyond Hag threshold cannot be Minister-accused, Witch-Hunter-shot, day-voted, coven-killed, or most night-targeted (`legalTargetsForRole` / hag legal set).

---

## Engine gaps (summary for implementers)

| Gap | Severity | Detail |
| --- | --- | --- |
| Unified **ability button** chrome | UX | **Shipped (v1):** `#ability-btn` above portrait grid in `#vote-rail`; arm → portrait targets ability; direct portrait = circle vote. Night hints stay in `#night-actions`. Legacy hag/witch-hunter rails removed. |
| **Village Hag one-shot** | Rules | **Shipped:** `hagCastConsumed` after first non-pass cast; `hag_cast` skipped when consumed. Pass does not consume. |
| **Night 1 coven kill** | Rules drift | [rules.md](../rules.md) / [automated-cantor.md](../automated-cantor.md): first night meet, **no kill**. `buildNightStepsForDeck` always emits `coven_kill`; `resolveNight(..., true)` always allows kill; no `coven_meet` step. |
| **Unimplemented wakes** | Mechanics | `V1_IMPLEMENTED_ROLE_WAKES` = herbalist, seer, constable, confessor only. Pool roles (bulwark, elder night inspect, nymph, two_witness, binder) and all coven adepts except witch kill are doc-only. |
| **Seer kill mode** | Card text | Roster claims investigate **or** kill; engine inspect-only. |
| **Elder night inspect** | Card text | Roster lists investigate + double vote; engine only double vote. |
| **Witch Hunter journal gate** | Copy | `roleJournalLinesOnDayVoteOpen` uses `round >= 2`; eligibility uses `voteDayNumber >= 2`. |
| **Day vote burn** | Engine | `tallyDayVotes` picks top suspect; `resolveDayVote` calls `eliminateSeat` with Cantor *“The circle votes to burn …”* Tie → *“no one burns today.”* Hag cast-out is still separate after vote closes. |
| **Ability-use chat on press** | UX | Journal lines today mostly on deal / phase open / resolve — not on ability button press. |
| **v2 Minister absent** | Deck | `buildV2RoleDeck` has no `constable`; Minister rows only apply to v1 unless deck changes. |
| **Non-`witch` coven in 8p** | Scope | 8p decks only deal `witch` for coven kill votes; adepts are future expansions. |
| **Pretender fake UI** | v2 | Dealt but no client wake. |

---

## Open questions

1. **Hag one-shot (resolved):** **One successful cast-out per match**; **Pass** does not consume the charge. Immunity lasts **one night** only (dawn exile). Engine: `hagCastConsumed`.
2. **Night 1 coven:** Ship **meet-only** (ally list, no `coven_kill` resolution) per rules, or keep current **kill allowed Night 1** (per `engine.test.ts`)?
3. **Seer / Witch-Finder (`witchfinder`) / Confessor kill branches:** Card text on Seer and Confessor mentions kill paths; only Witch Hunter has a day kill today. Implement night kills or trim card copy?
4. **Minister ability chip at night:** Should the vote-adjacent button appear **only** during Minister step, or stay visible all night with disabled state outside step?
5. **Mourning Witch + `witch`:** If both exist in a future deck, does Mourning Witch use a separate ability button **and** coven kill vote?
6. **Mesmerist vs silenced / bound:** Interaction order with Matriarch silence and Binder bind on the **same** vote day.
7. **Public ability log:** Any abilities (e.g. Hag cast) should echo in **public** match chat vs Cantor-only — current design keeps Hag public at resolve only.
8. **Ability button during `hag_cast`:** Hag has no circle vote; is the ability button the **only** primary action in that subphase (plus pass)?
9. **Elder:** Night investigate in [roles.md](../roles.md) — implement as night ability button or drop from card?
10. **Deck v2 without Minister:** Should a future v2 build reintroduce Minister as fixed seat or stay Hag + pretender only?