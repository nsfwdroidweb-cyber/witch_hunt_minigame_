# Day → Night → Vote day cycle (v1)

**Status:** Implementation in progress  
**Audience:** Sky / eng

## Round structure

1. **Intro day** (round 1 only): players know their roles (private envelope). **30s** timer — discussion subphase, **no vote**.
2. **Night**: witches choose kill target. **15s** per active night step (v1 tuning; coven kill is the player-visible beat).
3. **Vote day**: one vote per cycle after night. **45s** timer, or **ends immediately** when all eligible voters have locked in (`votesSubmitted >= votesEligible` → set timer to now).
4. Repeat **night → vote day** until a faction wins.

Pattern: intro day → night → day (vote) → night → day (vote) → …

## Voting UI

- Voting controls live in the **in-match chat stack** only (`#match-chat-stack`), not global shell chat.
- Vote rail appears **only** when `phase === "day"` and `day.subphase === "vote"`.
- Shell chat hidden while `#shell-match` is active.
- Title: **VOTE TO BURN THE WITCH!** — 4×2 grid of white tiles with teen face sprites; **one tap = one vote** (no confirm step).
- Progress: `{votesSubmitted}/8 Voted` beside the grid (counts up live).
- Chat log + compose stay above the vote block during the vote phase.

## Config targets

| Phase | Duration |
| --- | --- |
| Intro day (discussion) | 30_000 ms |
| Night step | 15_000 ms |
| Vote day | 45_000 ms |