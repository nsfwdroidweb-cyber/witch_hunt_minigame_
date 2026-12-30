# Generated witch assets (owner night form)

**Witch** (`role_id` `witch`) — the default Coven skin players see on their own client at night.

**Design pass v2:** stronger hood peak, layered void face, robe folds / hem shadow, sash + brew bead at belt; ¾ view matched to idle.

## `witch-sprite-sheet.png`

Each cell is **32×32** art scaled **2×** (nearest-neighbor) inside a labeled row:

| Cell | Description |
| --- | --- |
| idle front | Hooded Witch, deep hood void, steepled hands, **green cuff** on character's left wrist |
| ¾ side | Profile-readable hood bump, forward arm with cuff |
| silhouette | Witch (`witch`) shape as `#0d0d12` fill + `#2a2a35` rim |
| xfm 1–3 | Optional owner `transform_in` frames (pilgrim flash → burst → robe lock-in); not used in the demo GIF |
| witch | Same as idle front (sheet anchor; `role_id` `witch`) |

Palette: robe `#1a1528` / `#2d2540`, cuff `#3d9a5c`, outline `#1a1a2e`.

## `witch-demo.gif`

Loop (~1.6s): **8-frame** Witch idle only — 1px vertical bob (`dy` alternates -1 and 0), scaled **2×** nearest-neighbor. No transform, particles, or glow pulses.

Source: `build_witch_assets.py` (Pillow). Re-run to regenerate.
