#!/usr/bin/env python3
"""Generate witch sprite sheet + demo GIF for Witch Hunt (role_id `witch` only)."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "generated"
ARTIFACTS = Path("/opt/cursor/artifacts")

# Character-design palette
OL = (0x1A, 0x1A, 0x2E)  # outline
ROBE = (0x1A, 0x15, 0x28)
ROBE_H = (0x2D, 0x25, 0x40)  # fold / highlight
ROBE_S = (0x12, 0x0E, 0x1E)  # hem / deep fold shadow
HOOD_MID = (0x22, 0x1C, 0x32)
HOOD_D = (0x16, 0x12, 0x22)  # hood interior rim (depth before void)
CUFF = (0x3D, 0x9A, 0x5C)
CUFF_H = (0x55, 0xB8, 0x72)  # cuff highlight pixel
VOID = (0x0D, 0x0D, 0x12)  # hood interior
HAND = (0xC4, 0xA8, 0x90)
HAND_S = (0x9A, 0x82, 0x6E)
SHOE = (0x12, 0x10, 0x1A)
SASH = (0x28, 0x32, 0x2A)  # dark greenish belt
BREW_DOT = (0x2E, 0x7A, 0x48)  # tiny cauldron-brew bead at belt
SKIN_SIL = (0x0D, 0x0D, 0x12)  # teen silhouette
RIM_SIL = (0x2A, 0x2A, 0x35)
FLASH_W = (0xE8, 0xE0, 0xFF)
FLASH_P = (0x7B, 0x52, 0xB8)
GLOW_G = (0x4A, 0xC4, 0x78)
CROWN = (0x8A, 0x6A, 0x3A)
VEIL_L = (0xD4, 0xC4, 0xB0)
VEIL_D = (0xA8, 0x98, 0x88)
TRANSPARENT = (0, 0, 0, 0)

W, H = 32, 32


def blank_rgba() -> Image.Image:
    return Image.new("RGBA", (W, H), TRANSPARENT)


def px(img: Image.Image, x: int, y: int, color) -> None:
    if 0 <= x < W and 0 <= y < H:
        img.putpixel((x, y), color + (255,) if len(color) == 3 else color)


def rect_fill(img: Image.Image, x0: int, y0: int, x1: int, y1: int, color) -> None:
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px(img, x, y, color)


def outline_rect(img: Image.Image, x0: int, y0: int, x1: int, y1: int) -> None:
    for x in range(x0, x1 + 1):
        px(img, x, y0, OL)
        px(img, x, y1, OL)
    for y in range(y0, y1 + 1):
        px(img, x0, y, OL)
        px(img, x1, y, OL)


def draw_feet(img: Image.Image, cx: int = 16) -> None:
    for dx, x in ((-3, cx - 3), (1, cx + 1)):
        rect_fill(img, x, 28, x + 2, 29, SHOE)
        px(img, x, 28, OL)
        px(img, x + 2, 28, OL)
        px(img, x, 30, OL)
        px(img, x + 2, 30, OL)


def _hood_peak_front(img: Image.Image) -> None:
    """Strong pointed hood — readable at thumbnail."""
    px(img, 15, 1, HOOD_MID)
    px(img, 16, 1, HOOD_MID)
    px(img, 14, 1, OL)
    px(img, 17, 1, OL)
    for x in range(13, 19):
        px(img, x, 2, HOOD_MID)
    px(img, 15, 2, ROBE_H)
    px(img, 16, 2, ROBE_H)
    for x in range(12, 20):
        px(img, x, 3, HOOD_MID)
    px(img, 11, 4, OL)
    px(img, 20, 4, OL)
    for x in range(12, 20):
        px(img, x, 4, OL)


def _hood_face_void_front(img: Image.Image) -> None:
    """Deep hood shadow — rim + void bowl, not a flat rectangle."""
    for y in range(4, 14):
        px(img, 10, y, OL)
        px(img, 21, y, OL)
    for x in range(11, 21):
        px(img, x, 13, OL)
    # Hood shell (y 4–5 crown)
    for x in range(11, 21):
        px(img, x, 4, HOOD_MID)
        px(img, x, 5, HOOD_D if x in (11, 20) else HOOD_MID)
    # Side drapes into void
    for y in range(6, 12):
        px(img, 11, y, HOOD_D)
        px(img, 12, y, HOOD_MID)
        px(img, 19, y, ROBE_H)
        px(img, 20, y, HOOD_D)
    for y in range(6, 11):
        for x in range(13, 19):
            px(img, x, y, VOID)
    # Chin shadow under void
    for x in range(12, 20):
        px(img, x, 11, VOID if 14 <= x <= 17 else HOOD_D)
    for x in range(11, 21):
        px(img, x, 12, ROBE_S if x in (11, 20) else ROBE)


def _robe_front(img: Image.Image) -> None:
    """Wide drape, fold columns, hem shadow, cauldron-adjacent belt bead."""
    for y in range(13, 28):
        px(img, 9, y, OL)
        px(img, 22, y, OL)
    for x in range(10, 22):
        px(img, x, 13, OL)
        px(img, x, 27, OL)
    for y in range(14, 26):
        for x in range(10, 22):
            tone = ROBE
            if x >= 17:
                tone = ROBE_H
            elif x <= 12:
                tone = ROBE_S if y > 20 else ROBE
            if x in (14, 18) and 16 <= y <= 24:
                tone = ROBE_S
            px(img, x, y, tone)
    # Belt / sash (single readable row)
    for x in range(11, 21):
        px(img, x, 21, SASH)
    px(img, 16, 21, BREW_DOT)
    px(img, 16, 21, OL)
    # Hem shadow band
    for x in range(10, 22):
        px(img, x, 26, ROBE_S)
    for x in range(10, 22):
        px(img, x, 25, ROBE if x == 16 else ROBE_S)


def _hands_steepled(img: Image.Image) -> None:
    """Prayer steeple — clear triangle at chest."""
    px(img, 16, 14, HAND_S)
    px(img, 15, 15, HAND)
    px(img, 16, 15, HAND)
    px(img, 17, 15, HAND)
    px(img, 14, 16, HAND)
    px(img, 15, 16, HAND_S)
    px(img, 16, 16, HAND)
    px(img, 17, 16, HAND)
    px(img, 18, 16, HAND)
    px(img, 14, 17, HAND_S)
    px(img, 15, 17, HAND)
    px(img, 16, 17, HAND)
    px(img, 17, 17, HAND)
    px(img, 18, 17, HAND_S)
    px(img, 15, 18, HAND_S)
    px(img, 16, 18, HAND_S)
    px(img, 17, 18, HAND_S)
    for p in ((16, 14), (14, 16), (18, 16), (15, 19), (17, 19)):
        px(img, p[0], p[1], OL)


def _cuff_left_wrist(img: Image.Image, x0: int, y0: int) -> None:
    """Green cuff on character's left wrist (screen-right arm by default)."""
    rect_fill(img, x0, y0, x0 + 2, y0 + 1, CUFF)
    px(img, x0 + 1, y0, CUFF_H)
    for p in (
        (x0 - 1, y0),
        (x0 - 1, y0 + 1),
        (x0 + 3, y0),
        (x0 + 3, y0 + 1),
        (x0, y0 - 1),
        (x0 + 2, y0 - 1),
        (x0, y0 + 2),
        (x0 + 2, y0 + 2),
    ):
        px(img, p[0], p[1], OL)


def draw_witch_front(pose: str = "idle") -> Image.Image:
    """Front / ¾-front Witch (`witch`) — hood void, green cuff on character's left wrist."""
    img = blank_rgba()
    _hood_peak_front(img)
    _hood_face_void_front(img)
    _robe_front(img)

    # Sleeves before hands (under steeple)
    for y in range(15, 23):
        px(img, 9, y, ROBE)
        px(img, 10, y, ROBE_H if y < 20 else ROBE_S)
    for y in range(17, 22):
        px(img, 21, y, ROBE_H)
        px(img, 22, y, ROBE)

    if pose == "idle":
        _hands_steepled(img)
    elif pose == "kill":
        px(img, 12, 18, HAND)
        px(img, 13, 17, HAND)
        px(img, 14, 16, HAND)
        px(img, 15, 17, HAND_S)
        px(img, 16, 19, HAND)
        px(img, 17, 20, HAND_S)
        for p in ((12, 19), (17, 21), (14, 15)):
            px(img, p[0], p[1], OL)

    _cuff_left_wrist(img, 19, 18)

    draw_feet(img)
    return img


def draw_witch_side() -> Image.Image:
    """¾ view — same hood bump + cuff on forward arm as idle front."""
    img = blank_rgba()
    # Hood peak (projects right — character facing right)
    px(img, 19, 1, HOOD_MID)
    px(img, 20, 1, HOOD_MID)
    px(img, 18, 1, OL)
    px(img, 21, 1, OL)
    for x in range(17, 22):
        px(img, x, 2, HOOD_MID)
    px(img, 19, 2, ROBE_H)
    for x in range(16, 22):
        px(img, x, 3, HOOD_MID)
    px(img, 15, 4, OL)
    px(img, 22, 4, OL)

    for y in range(4, 14):
        px(img, 14, y, OL)
        px(img, 22, y, OL)
    for x in range(15, 22):
        px(img, x, 4, HOOD_MID)
        px(img, x, 13, OL)
    for y in range(5, 11):
        for x in range(16, 21):
            if x < 18 or (x == 18 and y < 9):
                px(img, x, y, VOID)
            else:
                px(img, x, y, HOOD_D)
    for y in range(5, 12):
        px(img, 15, y, HOOD_MID)
        px(img, 16, y, HOOD_D if y < 9 else ROBE_S)
        px(img, 21, y, ROBE_H)
    for x in range(15, 22):
        px(img, x, 12, ROBE_S)

    for y in range(13, 28):
        px(img, 11, y, OL)
        px(img, 21, y, OL)
    for x in range(12, 21):
        px(img, x, 13, OL)
        px(img, x, 27, OL)
    for y in range(14, 26):
        for x in range(12, 21):
            tone = ROBE_H if x >= 18 else ROBE
            if x == 14 and y > 18:
                tone = ROBE_S
            px(img, x, y, tone)
    for x in range(12, 20):
        px(img, x, 21, SASH)
    px(img, 17, 21, BREW_DOT)
    for x in range(12, 21):
        px(img, x, 26, ROBE_S)

    # Back arm hidden in fold
    for y in range(16, 22):
        px(img, 11, y, ROBE)
        px(img, 12, y, ROBE_S)

    # Forward hand — partial steeple / reach
    px(img, 19, 15, HAND_S)
    px(img, 20, 16, HAND)
    px(img, 21, 17, HAND)
    px(img, 21, 18, HAND_S)
    px(img, 20, 19, HAND)
    px(img, 19, 18, OL)
    px(img, 21, 19, OL)

    _cuff_left_wrist(img, 20, 19)

    rect_fill(img, 13, 28, 15, 29, SHOE)
    rect_fill(img, 17, 28, 19, 29, SHOE)
    for x in (13, 15, 17, 19):
        px(img, x, 28, OL)
        px(img, x, 30, OL)

    return img


def draw_role_silhouette(witch_shape: bool = True) -> Image.Image:
    """Owner-night Witch as single-fill + rim (readable hood bump)."""
    base = draw_witch_front()
    img = blank_rgba()
    for y in range(H):
        for x in range(W):
            if base.getpixel((x, y))[3] > 0:
                # rim if adjacent to transparent
                rim = False
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if nx < 0 or ny < 0 or nx >= W or ny >= H:
                        rim = True
                        break
                    if base.getpixel((nx, ny))[3] == 0:
                        rim = True
                        break
                px(img, x, y, RIM_SIL if rim else SKIN_SIL)
    return img


def draw_teen_silhouette() -> Image.Image:
    """Generic pilgrim teen blob for transform GIF start."""
    img = blank_rgba()
    # Chibi teen — round head, cloak bump
    for y in range(6, 27):
        for x in range(10, 22):
            dx, dy = abs(x - 16), abs(y - 12)
            if dx <= 5 and dy <= 6:
                edge = dx == 5 or dy == 6 or (y == 6 and abs(x - 16) <= 5)
                px(img, x, y, RIM_SIL if edge else SKIN_SIL)
    # legs
    rect_fill(img, 12, 22, 14, 27, SKIN_SIL)
    rect_fill(img, 18, 22, 20, 27, SKIN_SIL)
    px(img, 11, 22, RIM_SIL)
    px(img, 15, 22, RIM_SIL)
    px(img, 17, 22, RIM_SIL)
    px(img, 21, 22, RIM_SIL)
    draw_feet(img)
    return img


def draw_transform_frame(n: int) -> Image.Image:
    if n == 1:
        img = draw_teen_silhouette()
        for x in range(13, 19):
            px(img, x, 11, FLASH_P)
            px(img, x, 12, FLASH_W)
        return img
    if n == 2:
        img = blank_rgba()
        for y in range(8, 24):
            for x in range(8, 24):
                if ((x + y + n) % 3) == 0:
                    px(img, x, y, FLASH_W if (x - 16) ** 2 + (y - 16) ** 2 < 40 else FLASH_P)
        # emerging hood (matches v2 peak + void)
        px(img, 15, 6, HOOD_MID)
        px(img, 16, 6, HOOD_MID)
        for x in range(13, 19):
            px(img, x, 7, HOOD_MID)
            px(img, x, 8, HOOD_D)
        for x in range(14, 18):
            px(img, x, 9, VOID)
        for y in range(10, 14):
            px(img, 13, y, ROBE)
            px(img, 18, y, ROBE_H)
        return img
    # frame 3: mostly formed Witch, eyes still void
    img = draw_witch_front()
    overlay = blank_rgba()
    for y in range(10, 18):
        for x in range(12, 20):
            if (x + y) % 4 < 2:
                px(overlay, x, y, FLASH_P + (128,) if len(FLASH_P) == 3 else FLASH_P)
    return Image.alpha_composite(img, overlay.convert("RGBA") if overlay.mode != "RGBA" else overlay)


def draw_matriarch() -> Image.Image:
    """Coven Mother — crown + veil on Witch base palette."""
    img = draw_witch_front()
    # Veil over right side of hood (screen left of face)
    for y in range(7, 14):
        for x in range(11, 16):
            if (x + y) % 2 == 0:
                px(img, x, y, VEIL_L)
            else:
                px(img, x, y, VEIL_D)
    # Crown on hood peak
    for x in range(13, 19):
        px(img, x, 1, CROWN)
        px(img, x, 0, OL)
    px(img, 12, 1, OL)
    px(img, 19, 1, OL)
    px(img, 15, 0, CROWN)
    px(img, 16, 0, CROWN)
    return img


def scale_nearest(img: Image.Image, factor: int) -> Image.Image:
    if factor == 1:
        return img
    return img.resize((img.width * factor, img.height * factor), Image.NEAREST)


def compose_sheet(cells: list[tuple[str, Image.Image]], cell_px: int = 32, scale: int = 2) -> Image.Image:
    label_h = 14
    margin = 4
    cw = cell_px * scale
    ch = cell_px * scale + label_h
    sheet = Image.new("RGBA", (len(cells) * (cw + margin) + margin, ch + margin), (0x24, 0x22, 0x2E, 255))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 8)
    except OSError:
        font = ImageFont.load_default()

    for i, (label, sprite) in enumerate(cells):
        ox = margin + i * (cw + margin)
        scaled = scale_nearest(sprite, scale)
        sheet.paste(scaled, (ox, margin + label_h), scaled)
        draw.text((ox + 2, margin), label, fill=(0xC8, 0xC0, 0xD8), font=font)
    return sheet


def add_glow_layer(base: Image.Image, pulse: float) -> Image.Image:
    """Subtle green cuff + hood pulse for idle animation."""
    out = base.copy()
    alpha = int(80 + 60 * pulse)
    glow = blank_rgba()
    for y in range(17, 21):
        for x in range(18, 23):
            if base.getpixel((x, y))[3] > 0:
                px(glow, x, y, GLOW_G + (alpha,))
    for y in range(2, 6):
        for x in range(13, 19):
            if base.getpixel((x, y))[3] > 0 and pulse > 0.5:
                px(glow, x, y, FLASH_P + (int(40 * pulse),))
    return Image.alpha_composite(out, glow)


def build_gif(frames: list[Image.Image], duration_ms: int, path: Path) -> None:
    # Flatten to RGB for GIF
    rgb_frames = []
    for fr in frames:
        bg = Image.new("RGB", fr.size, (0x24, 0x22, 0x2E))
        bg.paste(fr, mask=fr.split()[3])
        rgb_frames.append(bg)
    rgb_frames[0].save(
        path,
        save_all=True,
        append_images=rgb_frames[1:],
        duration=duration_ms,
        loop=0,
        disposal=2,
        optimize=True,
    )


def bob_shift(img: Image.Image, dy: int) -> Image.Image:
    out = blank_rgba()
    out.paste(img, (0, dy), img)
    return out


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    ARTIFACTS.mkdir(parents=True, exist_ok=True)

    cells = [
        ("idle front", draw_witch_front("idle")),
        ("¾ side", draw_witch_side()),
        ("silhouette", draw_role_silhouette()),
        ("xfm 1", draw_transform_frame(1)),
        ("xfm 2", draw_transform_frame(2)),
        ("xfm 3", draw_transform_frame(3)),
        ("witch", draw_witch_front("idle")),
    ]

    sheet = compose_sheet(cells, scale=2)
    sheet_path = OUT / "witch-sprite-sheet.png"
    sheet.save(sheet_path)

    # GIF: witch idle vertical bob only (no transform / VFX)
    gif_frames: list[Image.Image] = []
    witch_idle = draw_witch_front("idle")
    for i in range(8):
        dy = -1 if i % 2 == 0 else 0
        gif_frames.append(scale_nearest(bob_shift(witch_idle, dy), 2))

    gif_path = OUT / "witch-demo.gif"
    build_gif(gif_frames, duration_ms=200, path=gif_path)

    sheet.save(ARTIFACTS / "witch-sprite-sheet.png")
    build_gif(gif_frames, duration_ms=200, path=ARTIFACTS / "witch-demo.gif")

    readme = """# Generated witch assets (owner night form)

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
"""
    (OUT / "README.md").write_text(readme, encoding="utf-8")
    print(f"Wrote {sheet_path}")
    print(f"Wrote {gif_path}")


if __name__ == "__main__":
    main()