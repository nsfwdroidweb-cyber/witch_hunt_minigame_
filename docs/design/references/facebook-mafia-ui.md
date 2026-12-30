# Facebook Mafia lineage — open shell & in-match HUD (v2 target)

Design reference for **Sky**: move Witch Hunt from the cramped **dev HUD** to an **open, room-forward** shell like classic **Facebook Canvas** social games and **early Among Us** overlays.

**Reference images (repo):** [`assets/reference/ui/`](../../../assets/reference/ui/) · [`SOURCES.md`](../../../assets/reference/ui/SOURCES.md)

**Related:** [ui-style-guide.md](./ui-style-guide.md) (pixel kit mapping) · [social-games-platform.md](./social-games-platform.md) · [room.md](./room.md)

---

## 1. Research summary

### 1.1 What “Facebook Mafia” means here

| Line | What it was | UI relevance |
| --- | --- | --- |
| **Facebook Mafia** (party game, ~2007) | Real-time social deduction in FB canvas (`apps.facebook.com/themafia/`); 10–16 seats; Mafia/Citizen roles ([player archive](https://spies4.proboards.com/thread/683/facebook-mafia)) | **Intent match** for Witch Hunt (automated phases, vote, chat). **No usable public screenshots** located; layout inferred from genre + FB canvas norms. |
| **Mob Wars / Mafia Wars** (Zynga / Playdom lineage) | Async **crime strategy** inside FB iframe — stats, jobs, invites ([SideQuesting 2009](https://www.sidequesting.com/2009/04/review-mafia-wars-on-iphone-facebook/), [Mob Wars UI portfolio](https://www.mbharrison1.com/mobwars.html)) | **Analog** for **full-bleed canvas** + bottom/top chrome; not vote/chat UX. |
| **Early Among Us** (2018–2021 meeting UI) | Gameplay visible under **frosted/semi-transparent** discussion + vote + chat ([reddit relic](https://www.reddit.com/r/AmongUs/comments/lg23rr/), [wiki chat](https://among-us.fandom.com/wiki/Chat)) | **Analog** for **right-rail stacked panels** over sanctum scene. |

Label anything from Mob/Mafia Wars as **analog (canvas chrome)**; Among Us as **analog (overlay typography)**; Witch Hunt dev captures as **baseline (current gap)**.

### 1.2 Target UX principles (Sky)

1. **Intro / lobby browser:** **Room is the hero** — single `#shell-open-backdrop` / `intro-room-bg` (= [`attic-sanctum-play.jpg`](../../../assets/reference/attic-sanctum-play.jpg)) full-bleed sanctum; **title plaque center-top** on intro; **Play / Settings / Quit** **center-bottom**. **Play** → `#shell-name` (if needed) → `#shell-lobby`: top-left **lobby rows**; bottom-right **Play** + **Cancel** (intro). **Chat column** (fixed bottom-right): log → **Chat** → **Back** (`#shell-back-btn`: lobby → name → intro confirm leave; hidden in-match). Data: `GET /api/lobbies` only in v1 (no player Create — dev `?dev=1` or REST).
2. **In-match:** **Left/center** = WebGL/canvas sanctum + teen sprites. **Right rail** = transparent stack: **Cantor log → day chat → vote list** (vote panel promoted during vote phase, not a blocking modal).
3. **Typography:** Text-forward overlays — **1px dark stroke / soft shadow** on pixel or bitmap font; panel fill **~15–35% opacity** dark brown/black; crisp borders optional (medieval kit corners).
4. **FB Instant Games:** Respect top safe area; keep tap targets ≥ 44px ([ui-style-guide.md](./ui-style-guide.md)).

---

## 2. Intro flow — open shell wireframe

Player sees the **room first**; chrome is minimal until they tap Play or receive an invite deep link.

```text
┌────────────────────────────────────────────────────────────┐
│  ░░░░░░░░░░░░  FULL-BLEED SANCTUM / ATTIC  ░░░░░░░░░░░░░░  │
│                                                              │
│              ┌─────────────────────────┐                     │
│              │     WITCH HUNT          │  ← title plaque     │
│              │  Eight pilgrims · Attic │     (center-top)   │
│              └─────────────────────────┘                     │
│                                                              │
│         [ lanterns / candles — kit decor, non-interactive ]    │
│                                                              │
│                                                              │
│         ┌────────┐  ┌────────────┐  ┌────────┐             │
│         │  PLAY  │  │  SETTINGS  │  │  QUIT  │  ← center    │
│         └────────┘  └────────────┘  └────────┘    bottom   │
│                                                              │
│  (FB: optional friend avatars along bottom via Zero Perm)   │
└────────────────────────────────────────────────────────────┘
```

```mermaid
flowchart TD
  A[Cold start / deep link] --> B{lobbyId + token?}
  B -->|no| C[Open shell: room + Play]
  B -->|yes| D[Skip to seat fill overlay]
  C --> E[Play → FB invite / quick match / join code modal]
  E --> F[Lobby: 8 seats on room perimeter]
  F --> G[All ready → Deal → in-match layout]
  D --> F
```

**Analog:** Mafia Wars loaded **game art edge-to-edge** inside the FB iframe with a **horizontal action strip** ([`ref-mafia-wars-fb-canvas-analog-mw31.jpg`](../../../assets/reference/ui/ref-mafia-wars-fb-canvas-analog-mw31.jpg)). Witch Hunt swaps crime jobs for **Play / Settings / Quit**.

---

## 3. In-match layout — sanctum + right rail

```text
┌──────────────────────────────────────────────────────────────────┐
│ phase strip (thin): "SPEAK YOUR CONSCIENCE" · timer ████░░ 0:42   │
├───────────────────────────────┬──────────────────────────────────┤
│                               │ ┌ Cantor ──────────────── ▼ ┐   │
│                               │ │ Dawn: no one fell...     │   │
│   SANCTUM CANVAS              │ └──────────────────────────┘   │
│   teens in circle             │ ┌ Chat ────────────────── ▼ ┐   │
│   (sprites / silhouettes)     │ │ T04: I saw T07 near...   │   │
│                               │ └──────────────────────────┘   │
│                               │ ┌ Vote ────────────────── ▼ ┐   │
│                               │ │ ( ) T01 Marcus           │   │
│                               │ │ (•) T04 Keisha  ← focus   │   │
│                               │ │ [ Confirm ] [ Abstain ]   │   │
│                               │ └──────────────────────────┘   │
│  self HUD (kit portrait)      │                                  │
│  bottom-left optional         │  panels: rgba(10,8,14,0.25)      │
└───────────────────────────────┴──────────────────────────────────┘
```

**Among Us analog:** semi-transparent meeting UI over live map ([`ref-amongus-voting-overlay-analog.png`](../../../assets/reference/ui/ref-amongus-voting-overlay-analog.png)). Prefer **persistent right rail** over full-screen dimming (contrast: newer opaque vote BG — [community pushback](https://www.reddit.com/r/AmongUs/comments/o20lps/)).

### 3.1 Imposter-like typography notes

| Element | Treatment |
| --- | --- |
| Panel body text | High-contrast fill `#e8e0d4`; **text-shadow:** `0 1px 0 #1a1210, 1px 0 0 #1a1210` (or 8-direction 1px stroke for pixel font) |
| Cantor lines | Slightly larger `font-pixel`; amber accent on phase verbs |
| Timers | Tabular nums; accent color; avoid relying on red/green alone |
| Panel chrome | **No opaque `.panel` blocks** over scene; use kit **corner brackets** + faint border |

Pixel kit tokens: [ui-style-guide.md](./ui-style-guide.md).

---

## 4. Current client map → gaps

Source of truth today: [`packages/client/index.html`](../../../packages/client/index.html), [`packages/client/src/style.css`](../../../packages/client/src/style.css), [`packages/client/src/main.ts`](../../../packages/client/src/main.ts).

| v2 target region | Current implementation | Gap |
| --- | --- | --- |
| Full-bleed room intro | `#shell-intro` + `intro-room-bg.jpg` kit BG ([`assets/ui/kit/`](../../../assets/ui/kit/)) | Polish: 1080p BG, lantern decor |
| Play / Settings / Quit | Kit buttons → **Play** → `#shell-lobby`; Settings/Quit stubs | Production invite / quick match modals |
| Lobby browser | `#shell-lobby` + `wireframe-lobby-select.png` | Ranked list / refresh timer |
| Title center-top | `title-plaque.png` + **WITCH HUNT** on intro | Subtitle line (“Eight pilgrims”) |
| Phase banner | `.phase-banner--overlay` on `#shell-match` | Top safe area / FB Instant Games inset |
| Cantor log | `.match-rail` stack slot 1 | Collapsible header chrome from kit |
| Day chat | `.chat-stack` — compact panel + `btn-chat.png` **under** panel; label **Global** vs **Lobby** | **dedicated chat window PNG** from Sky (optional) |
| Vote UI | `#vote-rail` in right rail during vote subphase | Portrait grid + kit confirm bar styling |
| Vote results | `#vote-tally` in rail | Fold into Cantor or vote footer |
| Night actions | `#night-actions` in left HUD | **Contextual modal** or bottom sheet over canvas (owner-only); HUD stays minimal |
| Visual style | `system-ui`, opaque `--surface-raised` panels | Transparent rails + **pixel kit** sprites ([ui-medieval-kit](../../../assets/reference/ui-medieval-kit.png)) |
| Mobile | HUD stacks **under** main | Right rail → **bottom sheet tabs** or swipe drawer; room stays visible |

**Baseline screenshot:** [`ref-witch-hunt-dev-client-lobby-baseline.png`](../../../assets/reference/ui/ref-witch-hunt-dev-client-lobby-baseline.png).

---

## 5. Sky v1 kit inventory (in repo)

Canonical paths: [`assets/ui/kit/`](../../../assets/ui/kit/) · [`README.md`](../../../assets/ui/kit/README.md).

| Export | File | Client mount |
| --- | --- | --- |
| Room BG | `intro-room-bg.jpg` (copy of `assets/reference/attic-sanctum-play.jpg`) | `#shell-open-backdrop` + `canvas#room` stage |
| Back (pre-match) | `#shell-back-btn` (compact text) | Chat column under `btn-chat.png`; lobby → name → intro leave confirm |
| Title plaque | `title-plaque.png` | `.intro-title-plaque` + `.intro-title-text` |
| Play / Settings / Quit | `btn-play.png`, `btn-settings.png`, `btn-quit.png` | `.intro-menu` kit buttons |
| Chat toggle | `btn-chat.png` | `#shell-chat-toggle` / `#match-chat-toggle` (stacked under panel) |
| Lobby row chrome | `title-plaque.png` (stretched) | `.lobby-row` in `#shell-lobby` |
| Wireframe | `wireframe-lobby-select.png` | Lobby browser layout QA |
| Portrait frame | `portrait-frame-circle.png` (rect: `portrait-frame.png`) | `.intro-portrait` top-left; day/night rules in kit README + [rules.md](../../rules.md) |
| Wireframe | `wireframe-play-shell.png` | Docs / QA only |

**Gap for Sky:** semi-transparent **chat log panel** graphic (right rail interior). Client composes `panel-rail` CSS until export lands.

## 6. Composable UI pieces (remaining Pixel Lab exports)

| Component | Kit source | Mount / behavior |
| --- | --- | --- |
| **Title plaque** | Delivered `title-plaque.png` | Intro shell: center-top |
| **Button row** | Delivered play/settings/quit PNGs | Intro shell: vertical stack on rug |
| **Phase ticker** | Menu plank strip + `ui-progress` | Top overlay: Cantor line + countdown |
| **Self HUD chip** | `ui-portrait-frame` + dual bars | Bottom-left over canvas; silenced/bound on red bar |
| **Log strip** | Scroll modal template, collapsed header | Right rail slot 1; subscribes to `cantor_line` |
| **Chat strip** | Speech bubble icon + parchment interior | Right rail slot 2; `chat` intent (day phases) |
| **Vote list** | Portrait grid + `ui-corner-bracket` focus | Right rail slot 3; visible when `phase === vote` |
| **Vote confirm bar** | `YES` / `NO` | Footer of vote strip; replaces `#vote-submit-btn` styling |
| **Settings sheet** | Modal medium | Audio, censor, leave match — from Settings on intro or in-match menu |
| **Seat ring markers** | Small tiles on sanctum coords | Lobby: 8 seats on circle ([room.md](./room.md)) |

---

## 7. Implementation pointers

Lightweight engineering note added in [implementation.md § Target shell layout (v2 UI)](../../implementation.md#target-shell-layout-v2-ui).

HTML shell comment: [`packages/client/index.html`](../../../packages/client/index.html) (`<!-- v2 UI target: ... -->`).

---

## 8. Reference gallery (in-repo)

| File | Use |
| --- | --- |
| [`ref-mob-wars-fb-canvas-analog-screen2.png`](../../../assets/reference/ui/ref-mob-wars-fb-canvas-analog-screen2.png) | Canvas-forward layout density |
| [`ref-mafia-wars-fb-canvas-analog-mw31.jpg`](../../../assets/reference/ui/ref-mafia-wars-fb-canvas-analog-mw31.jpg) | FB iframe + horizontal HUD strip |
| [`ref-amongus-voting-overlay-analog.png`](../../../assets/reference/ui/ref-amongus-voting-overlay-analog.png) | Vote + chat over gameplay |
| [`ref-witch-hunt-dev-client-lobby-baseline.png`](../../../assets/reference/ui/ref-witch-hunt-dev-client-lobby-baseline.png) | Current dev UI gap |