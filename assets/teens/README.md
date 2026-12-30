# Teen roster sprites (Pixel Lab)

Sliced from Sky’s **12 × 8** seated roster sheet. Facing is keyed by **`seatIndex`** on the rug (see [`docs/design/character-seat-angles.md`](../../docs/design/character-seat-angles.md)), not by `teen_id`.

## Source

| File | Description |
| --- | --- |
| [`source/teen-roster-sheet-v2-no-pillows.jpg`](./source/teen-roster-sheet-v2-no-pillows.jpg) | Master sheet (JPG, 864×1152, seated on floor — no pillows) |
| [`source/teen-roster-sheet.jpg`](./source/teen-roster-sheet.jpg) | Legacy sheet (768×1024) |
| [`grid-detect.json`](./grid-detect.json) | Last auto-detected column/row bounds (px) |

Re-slice after sheet updates:

```bash
python3 assets/pipeline/slice_teen_sheet.py \
  assets/teens/source/teen-roster-sheet-v2-no-pillows.jpg \
  --remove-bg
```

Options: `--margin N`, `-o assets/teens`, `--no-previews`, `--grid-json bounds.json`, `--print-grid`.

## Naming

### Per-teen folders (`{tNN}_{slug}/`)

| File | Meaning |
| --- | --- |
| `seat_N.png` … `seat_NW.png` | **Cushion compass** — matches the sheet column header (where they sit on the rim). PNG, RGBA, grey removed. |
| `t01_seat01.png` … `t01_seat08.png` | **Game seat alias** — same pixels as the column mapped to `seatIndex` (see below). |

### Flat runtime paths (client / `teenSpriteKey`)

| Pattern | Example |
| --- | --- |
| `{teenId}_seat{NN}_day.png` | `t01_seat01_day.png` — day circle sprite |
| `{teenId}_portrait.png` | `t01_portrait.png` — **circle portrait slot** (top-left); falls back to day sprite until file exists |

`NN` = zero-padded `seatIndex` `01`–`08`.

### Sheet column → game seat

| `seatIndex` | Cushion | Sheet column file |
| ---: | --- | --- |
| 1 | SE | `seat_SE.png` |
| 2 | E | `seat_E.png` |
| 3 | NE | `seat_NE.png` |
| 4 | N | `seat_N.png` |
| 5 | NW | `seat_NW.png` |
| 6 | W | `seat_W.png` |
| 7 | SW | `seat_SW.png` |
| 8 | S | `seat_S.png` |

## Previews

[`previews/`](./previews/) — one contact sheet per teen (8 columns, labels `N`…`NW`).

## Pipeline

| Script | Role |
| --- | --- |
| [`assets/pipeline/slice_teen_sheet.py`](../pipeline/slice_teen_sheet.py) | Grid detect + crop 96 cells; optional `--remove-bg` |
| [`assets/pipeline/remove_background.py`](../pipeline/remove_background.py) | Grey grid → RGBA (also usable standalone) |

Requires **Pillow** (`pip install pillow`).