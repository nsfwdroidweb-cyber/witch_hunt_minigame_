# Witch Hunt — UI style guide (medieval pixel kit)

Maps the in-repo **medieval RPG pixel UI kits** and **Sky Pixel Lab v1 exports** to Witch Hunt screens.

| Asset | Path | Contents |
| --- | --- | --- |
| **Sky UI kit (v1)** | [`assets/ui/kit/`](../../../assets/ui/kit/) | Intro room BG, title plaque, menu buttons, chat toggle, portrait frames — see [`README.md`](../../../assets/ui/kit/README.md) |
| **Medieval UI sheet** | [`ui-medieval-kit.png`](../../../assets/reference/ui-medieval-kit.png) | HUD frame, portrait slot, health/mana-style bars, menu plank, scroll, hearts, small tile grid, corner brackets, lanterns |
| **Buttons & panels** | [`ui-buttons-kit.png`](../../../assets/reference/ui-buttons-kit.png) | Labeled buttons, icon set, progress bars, modals, typography reference |

**Art rules:** 1× pixel scaling on mobile (no blurry upscale); UI sits **above** the sanctum scene ([camera-perspective.md](../../camera-perspective.md)). Palette: warm browns, parchment tan, ember orange accents — match attic candlelight. Ship Sky PNGs with `image-rendering: pixelated` (`.pixel-art` in client CSS).

### Portrait frame — day vs night (HUD top-left)

Per [rules.md](../../rules.md) § Online — day & night:

| Phase | `portrait-frame-circle` interior |
| --- | --- |
| Lobby / day / dawn | Full-color **teen** sprite (`teen_id`) |
| Night (idle) | Silhouette / darkened teen |
| Night (your wake) | **Role art** — owner client only |
| Eliminated | Greyed teen |

Never show another player’s role transform in the portrait; circle silhouettes handle secrecy for others.

---

## Global tokens

| Token | Kit source | Witch Hunt use |
| --- | --- | --- |
| `ui-frame-dark` | Modal outer border | Vote modal, night picker, settings |
| `ui-panel-tan` | Modal header / tab strip | Section titles: “Vote”, “Your ritual” |
| `ui-btn-primary` | `PLAY`, `YES`, `NEXT` | Forward actions, confirm vote |
| `ui-btn-secondary` | `BACK`, `CANCEL`, `NO` | Dismiss, cancel target |
| `ui-btn-danger` | Reddish small tiles | Accuse / vote confirm highlight |
| `ui-progress` | Horizontal segmented bar | Phase timers (discussion, vote, night window) |
| `ui-portrait-frame` | Square brown frame | Teen avatar in HUD and lists |
| `ui-corner-bracket` | L-shaped highlights | Selected vote target / night target |
| `font-pixel` | Kit alphabet strip | All UI copy (Cantor lines use same face at +1 size) |

---

## Screen: Lobby (pre-match)

**Goal:** Fill **8 seats**, ready up, invite friends.

| UI element | Kit mapping | Behavior |
| --- | --- | --- |
| Title / mode | Main menu `TITLE` styling (buttons kit, bottom mock) | “Witch Hunt” + “8 pilgrims” subtitle |
| Seat grid (8) | 4×2 **small square tiles** (medieval kit) | Each tile: `ui-portrait-frame` + teen sprite + ready checkmark icon (buttons kit ✓) |
| Ready button | `PLAY` large or medium | Toggles local ready; disabled if not joined |
| Invite | Icon + `INFO`/`HELP` secondary | FB: Invite; Reddit: copy code |
| Leave | `EXIT` | Abandon seat |
| Ambient | Hanging lanterns / torch (medieval kit) | Static decor behind slot grid |

```
┌──────────────────────────────────────┐
│  [lantern]   WITCH HUNT   [lantern]  │
│        Eight seats · Attic circle     │
│  ┌──┐ ┌──┐ ┌──┐ ┌──┐                 │
│  │T1│ │T2│ │T3│ │T4│  ← portrait frame│
│  └──┘ └──┘ └──┘ └──┘                 │
│  ┌──┐ ┌──┐ ┌──┐ ┌──┐                 │
│  │T5│ │T6│ │T7│ │T8│                 │
│  └──┘ └──┘ └──┘ └──┘                 │
│  hint: Seer + Sister of Salves       │
│     [ EXIT ]  [ INVITE ]  [ READY ]   │
└──────────────────────────────────────┘
```

---

## Screen: In-match HUD (day / dawn / night shell)

**Goal:** Persistent chrome over sanctum; phase + timer + self status.

| UI element | Kit mapping | Behavior |
| --- | --- | --- |
| Player HUD (self) | Top-left **portrait + dual bars** (medieval kit) | Portrait = chosen teen; **red bar** = optional “silenced/bound” status (deplete segments); **blue bar** repurposed as **phase timer** |
| Phase banner | Red hanging banner or menu plank strip | Cantor one-liner: “Speak your conscience.” |
| Timer | `ui-progress` (buttons kit) | Countdown for discussion / vote / night |
| Open log | **Scroll** icon (medieval kit) | Opens Cantor log panel |
| Open vote | `ui-btn-primary` when phase = vote | Only living players |
| Hearts row | Heart sprites (medieval kit) | Optional: show **lives** as “circle standing” (8 → 1) for casual mode; ranked v1 can hide |

Night: dim overlay on scene; HUD timer stays. Others rendered as silhouettes in-world, not in HUD list.

---

## Panel: Cantor log

**Goal:** Authoritative public record (dawn deaths, executions, ties).

| UI element | Kit mapping | Behavior |
| --- | --- | --- |
| Container | Modal **large** template (buttons kit, empty body) | Parchment interior; dark text area |
| Header tab | `GENERAL` tab styling | Label: “Cantor” |
| Lines | `font-pixel` | Server-pushed strings; newest at bottom |
| Close | `BACK` or `X` icon | Does not pause phase |

Use **scroll** affordance on HUD to open; keep log readable during day chat.

---

## Modal: Day vote

**Goal:** Pick one living player to cast out; lock on submit ([automated-cantor.md](../../automated-cantor.md)).

| UI element | Kit mapping | Behavior |
| --- | --- | --- |
| Window | Pop-up with title bar | Title: “Cast your vote” |
| Candidate list | 8 **portrait frames** in grid; use **corner brackets** on focus | Tap to select living player |
| SKIP | `NO` or neutral tile | Abstain if rules allow (v1: optional skip — document in rules) |
| Confirm | `YES` primary | Locks vote; send intent to server |
| Cancel selection | `CANCEL` | Before confirm only |

Do **not** show live tally until phase ends (use hidden server state).

---

## Modal: Night action

**Goal:** Private target picker per role step.

| UI element | Kit mapping | Behavior |
| --- | --- | --- |
| Window | Modal medium | Title from server: e.g. “Sister of Salves — choose one to ward” |
| Targets | Small **tile grid** + brackets on selection | Legal seats only |
| Pass | `SKIP` or `BACK` labeled “Pass” | Server records PASS |
| Confirm | `NEXT` | Submit before timer expiry |
| Coven ally strip | Portrait frames (names under) | Coven-only step before kill vote |

Role reveal (Deal phase) reuses same modal frame with full **role card** artwork in body and single `NEXT`.

---

## Screen: Role reveal (deal)

| UI element | Kit mapping |
| --- | --- |
| Frame | Full-screen modal large |
| Role name | `TITLE` typography scale |
| Ability text | Body text in `font-pixel` |
| Faction badge | Shield icon (buttons kit) recolored Pilgrim/Coven |
| Continue | `NEXT` |

---

## Screen: Win / rematch

| UI element | Kit mapping |
| --- | --- |
| Outcome | Banner + Cantor line |
| Actions | `PLAY` (rematch queue), `EXIT` (lobby) |

---

## Icon cheat sheet (buttons kit)

| Icon | Witch Hunt |
| --- | --- |
| Speech bubble (`btn-chat.png`) | Toggle compact chat stack (panel above, button below) |
| Lock | Bound / silenced state on HUD |
| Sword | Night action pending (self only) |
| Shield | Protected hint (flavor, not exact target) |
| Home | Leave match to platform |

---

## Accessibility & safe areas

- Minimum tap target **44×44 px** logical (scale pixel art hitboxes, not artwork).
- Keep vote/night modals **centered**; respect FB/Reddit top safe area.
- Color-blind: do not rely on red/green alone for faction; use icons + text labels.

---

## FB Mafia open shell (layout cross-cut)

Witch Hunt v2 chrome should feel like **classic FB Canvas social games**: **full-bleed room**, **title center-top**, **Play / Settings / Quit center-bottom**, **lobby browser** (`#shell-lobby`) with title-plaque rows, and in-match **transparent right-rail** stacks (Cantor → chat → vote) over the sanctum — not the opaque left dev HUD.

**Chat column (intro / lobby / match):** One **toggle** (`btn-chat.png`) anchors **bottom-right** of the chat column. The **log panel** (`panel-rail--compact`) stacks **directly above** the button — same shell overlay, not a modal or second full-bleed room. Intro and lobby share `#shell-chat-stack` (fixed right); in-match `.chat-stack--in-rail` sits in the right rail under Cantor, same stack order (panel above button).

**Chat channels:** before lobby join, **Global** universal chat; after seat + `playerToken`, **Lobby** chat on the match WebSocket. Channel label on the title-plaque chat header.

**Lobby v1:** Players **select** from `GET /api/lobbies` only — no **Create lobby** in the shipped HUD. Engineers use `?dev=1` for a dev Create button, `POST /api/lobbies`, or matchmaking queue fill.

**Open-shell background:** Single `#shell-open-backdrop` / `.intro-room-bg` image layer for intro + lobby (not duplicated per shell).

Full wireframes, gap list vs `packages/client`, and labeled reference screenshots: **[facebook-mafia-ui.md](./facebook-mafia-ui.md)** · [`assets/reference/ui/SOURCES.md`](../../../assets/reference/ui/SOURCES.md).

Pixel kit tables below still apply; v2 swaps **modal-heavy vote** for **rail-docked vote list** where noted in the facebook-mafia doc.

---

## Related docs

- [facebook-mafia-ui.md](./facebook-mafia-ui.md) — open shell & right-rail HUD (FB Mafia lineage)
- [social-games-platform.md](./social-games-platform.md) — lobby/vote flow
- [automated-cantor.md](../../automated-cantor.md) — phase copy
- [character-design.md](../../character-design.md) — teen sprites inside portrait frames