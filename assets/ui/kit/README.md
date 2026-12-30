# Sky Pixel Lab — Witch Hunt v2 UI kit (v1 export)

Canonical paths for the **open shell** (intro / pre-lobby), in-match canvas stage, and shared chrome. **Primary play background:** [`../../reference/attic-sanctum-play.jpg`](../../reference/attic-sanctum-play.jpg) (8 cushions + spirit board); `intro-room-bg.jpg` is the kit copy served at `/ui-kit/intro-room-bg.jpg`. Legacy reference [`../../reference/witch-lair-room.jpg`](../../reference/witch-lair-room.jpg) remains archived; `intro-room-bg-ref.jpg` still symlinks it.

## Inventory

| File | Size (px) | Usage |
| --- | --- | --- |
| `intro-room-bg.jpg` | 1024×576 | Full-bleed open shell + match canvas (`#shell-open-backdrop` / `canvas#room`; attic sanctum play layout) |
| `witch-hunt-logo.png` | 184×50 | Intro title — **WITCH HUNT** baked on wooden board (8-bit) |
| `title-plaque.png` | 166×22 | Blank wooden bar — lobby list rows + chat header chrome |
| `favicon.ico` / `favicon-32.png` / `favicon-16.png` | 32 / 16 | Browser tab icon — **WH** on board |
| `name-entry-plaque.png` | — | Large center plaque for `#shell-name` — **Enter A Player Name:** + input |
| `btn-play.png` | 86×30 | Intro center stack — opens lobby flow |
| `btn-settings.png` | 86×30 | Intro — stub / future settings sheet |
| `btn-quit.png` | 86×30 | Intro — stub leave |
| `btn-chat.png` | 86×30 | Chat stack toggle — sits **under** the compact chat panel |
| `btn-coffee.png` | 86×30 | Title screen — Support (BMC) and Feedback button frame (`#intro-support`, above Chat) |
| `wireframe-lobby-select.png` | — | Lobby browser layout reference (`#shell-lobby`) |
| `portrait-frame-circle.png` | 64×64 | **Top-left self portrait** (wireframe default); day = teen sprite inside inset |
| `portrait-frame.png` | 128×176 | Rectangular variant for lists / vote rows (optional) |
| `wireframe-play-shell.png` | 1024×683 | Layout reference (not shipped in player build) |

Client dev server serves this folder at `/ui-kit/*` via [`packages/client/public/ui-kit`](../../../packages/client/public/ui-kit) symlink.

## 9-slice / scaling notes

- **Buttons:** Capsule shape with fixed end caps; prefer **uniform scale** (2× → 172×60 logical) rather than horizontal stretch so rivets stay round.
- **Title plaque:** Horizontal bar with decorative ends; center band is visually tileable — if wider titles are needed, stretch **only** the middle ~60% or use CSS `border-image-slice` on a future sliced export.
- **Portrait circle:** Fixed aspect; inset art should be ~70% of inner diameter with `object-fit: cover`.
- **Room BG:** JPEG scales with `object-fit: cover` on viewport; native res is reference — Sky may ship 1080p+ later.

## Portrait day / night (product rules)

From [`docs/rules.md`](../../../docs/rules.md) § Online — day & night:

| Phase | Top-left portrait (`portrait-frame-circle`) |
| --- | --- |
| **Day / dawn / lobby** | Full-color **teen** sprite (placeholder tint until `assets/teens/`) |
| **Night (not your wake)** | Silhouette / darkened teen (same frame) |
| **Night (your wake window)** | **Role art** for owner only (`role_id` / `night_skin`) |
| **Eliminated** | Greyed teen; frame unchanged |

Others never see your role transform in the portrait — only silhouettes on the circle.

## Chat log panel (gap)

Sky provided **`btn-chat.png`** only. The **right-rail chat log** is composited in client CSS:

- `rgba(10, 8, 14, 0.28)` panel fill, 1px `#4a3d55` border, optional medieval **corner brackets** from legacy [`ui-medieval-kit.png`](../../reference/ui-medieval-kit.png) when a dedicated chat window export exists.

See [facebook-mafia-ui.md](../../../docs/design/references/facebook-mafia-ui.md) § right rail.

## Usage map

```text
#shell-open-backdrop
└── .intro-room-bg → intro-room-bg.jpg (single cover layer for intro + lobby)

#shell-intro
├── .intro-title → witch-hunt-logo.png
├── .intro-menu → btn-play | btn-settings | btn-quit
└── .intro-portrait → portrait-frame-circle + sprite layer
#shell-name (same backdrop)
└── .name-entry-plaque → name-entry-plaque.png + prompt + Continue (btn-play)
#shell-lobby (lobby browser — no portrait)
├── .lobby-list → title-plaque.png rows + pixel fill text
└── .lobby-actions → Play | Cancel (Create hidden in v1; `?dev=1` only)

#shell-chat-stack (intro / name / lobby — fixed bottom-right column; hidden in-match)
├── .chat-panel — compact panel-rail; log above toggle
├── .chat-stack-toggle → btn-chat.png
└── #shell-back-btn — compact text Back (lobby → name → intro confirm leave)

#shell-match (in-match)
├── canvas#room (sanctum)
└── .right-rail → Cantor | .chat-stack (Lobby) | Vote
```

**Chat:** `GET /ws?channel=universal` before join; match `GET /ws?lobbyId=` after join — see [implementation.md](../../../docs/implementation.md).