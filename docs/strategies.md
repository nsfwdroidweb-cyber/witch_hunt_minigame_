# Witch Hunt — Strategies

Social deduction in Witch Hunt rewards **logic**, **performance**, and **team coordination** under incomplete information. Mechanics match Mafia/Werewolf; this document translates classic faction strategy into the Witch Hunt theme.

---

## Information basics

| What you know | Pilgrims | Coven |
| --- | --- | --- |
| Your own role | Yes | Yes |
| Teammates | No (unless Mason-like roles added) | Yes, after night 1 meet |
| Night kill target before dawn | No | Yes (when voting) |
| Truth of claims | Only after kills / Oracle (if revealed) | You know Coven truth |

**Fundamental lemma:** A living player’s claim is **cheap**. A revealed card is **evidence**. Play accordingly.

---

## Pilgrim strategy

### Day 1 without deaths (first night no kill)

- Watch **voting blocs** and **reluctance to accuse**.
- Coven often **matches Pilgrim energy**—too agreeable, or pushing a weak mislynch.
- The **Seer** usually **stays quiet** early; a Day 1 “perfect Seer” list is often a Coven bluff.

### Voting and ties

- Under **Vendetta ties**, a divided Pilgrim host wastes a day—Coven gains tempo. Pick a compromise suspect or split nominations intentionally to force Coven to take sides.
- Under **majority lynch**, hesitation lets wolves hide in the abstainers. Track who never commits.

### Reading behavior (soft tells)

Research and tables vary; treat tells as **hints**, not proof:

- Long-term **stress** from lying can show as over-explaining or shifting stories (Moore/Wired observation on sustained deception).
- **Over-synchronization** with one player may indicate Coven—or deep Pilgrim trust.
- **Parking votes** on easy targets (“lynch the quiet one”) is a classic wolf tactic.

> Experienced groups: note-taking is devastating to Coven. Many hosts ban pens for balance.

### Power roles

| Role | Strategy |
| --- | --- |
| **Seer** | Build a secret **trust chain** (1–2 players) before hard claiming. Full reveal when death is worth trading (e.g. two confirmed Coven if you will die next night). Beware **False Witness** smear. |
| **Sister of Salves / Bulwark** | Self-protect rules vary; if allowed, self-heal only when you are a known headache. Protect revealed power or consensus “clear” players. |
| **Stockade Binder** | Binding removes vote and night power—strong but announces at dawn. Good on high sus, not on whims. |
| **Elder** | Use double vote on pivotal days; stay hidden until it swings execution. |
| **Constable** | Night kills help Pilgrims but risk mis-shot; coordinate only if meta allows whispering (usually it does not). |

### When to claim

- **Claim Seer** when you can **get a mislynch or secure parity** before the next night kill—not when you only have one red herring reading.
- **Counter-claim wars** (two Seers): Pilgrims must eliminate one; usually vote the claimant with weaker story or worse vote record.

---

## Coven strategy

### Night kills

| Target priority | Reason |
| --- | --- |
| Claimed Oracle / Judge | Removes verification |
| Confirmed healers on clear targets | Opens kills later |
| Loud coordinators | Pilgrims lose direction |
| Avoid | Obvious no-info kills on lovers/siblings if those roles exist |

**Spread suspicion:** Kill players who accused Coven members—frames accusers as “obvious revenge.”

### Day play

- **Anchor narratives:** “If I were Coven, would I X?” is effective because X is often meaningless.
- **Bus** (vote fellow Coven) rarely on Day 1; save for when a teammate is doomed and you need Pilgrim credit.
- **Fake power:** Oracle claims with **one true minus-one false** reading can sound credible across two days.
- **Coven Mother** silence on a loud Pilgrim voter before a critical vote.

### Numbers awareness

Track **living count**. Coven wins at parity—sometimes **stop killing** (if rules allow no majority kill) is wrong; usually you still kill to reach parity faster. Know the exact threshold:

$$\text{Coven win when: } |Coven| \geq |Pilgrims|$$

Example: 3 Pilgrims, 2 Coven → one day mislynch + one night kill → 2 vs 2 → Coven wins.

### Coordination without speaking (live)

- Agree in night 1 on **daytime signals** (risky if Pilgrims watch).
- Prefer **consistent kill pattern** over chaotic kills that look “random.”

---

## Role-specific traps

| Situation | Pilgrim trap | Coven exploit |
| --- | --- | --- |
| False Witness in deck | Trust single Seer reads | Smear the player Seer will check |
| False Convert | Think extra Coven in count | Fake parity math |
| Circle Mesmerist | Split votes look like apathy | Force hammer on mislynch |
| Mourning Witch | “She didn’t kill me so I’m clear” | Avoid Wayfarers, kill power roles |
| Mystery mode | No flips | Bluff past endgame; Pilgrims must track logic only |

---

## Advanced concepts

### Probability (table sizing)

Classic models suggest Coven count scales with $\sqrt{N}$ for balanced win rates in simplified theory; live games often favor Pilgrims slightly because discussion exposes inconsistencies. Adjust Coven count (2 vs 3 in 15+) if Pilgrims win too often.

### Modified coordination (theory)

When day votes are random in simulations, Coven can sometimes improve odds by **coordinating day votes** against a designated Pilgrim if a Coven member would be eliminated—real tables are not random; still, **vote as a bloc** when safe.

### Metagame (repeat players)

Davidoff noted repeat groups reward **reputation** over one-game deceit. Long-running Witch Hunt nights: being believed when Pilgrim matters more than one Coven win.

---

## Automated Cantor (online)

- Trust **phase timers**—plan claims before vote window closes.
- **Ghosts** are chat-muted by server; don’t expect last-word mechanics unless added in a patch.
- Wins trigger immediately at parity or last Coven death—no manual host call.

---

## Strategy by game length

| Stage | Pilgrim focus | Coven focus |
| --- | --- | --- |
| Early | Observe; avoid panic mislynch | Blend; light accusations |
| Mid | Press claims; protect Oracle info pipeline | Remove specialists; sow doubt |
| Late | Count roles; force claim resolutions | Reach parity; may openly coordinate |

---

## Summary

- **Pilgrims** win by **structured elimination** of Coven, not by winning every argument.
- **Coven** wins by **parity**, not by perfect stealth—one good day is enough.
- **Power roles** win by **information tempo**: when to hide, when to reveal, whom to save.
- **Roleplay** is a weapon: in-character lies feel true; stay in genre and keep the table fun.

See [rules.md](./rules.md) for mechanics and [gameplay.md](./gameplay.md) for roles and night order.