#!/usr/bin/env python3
"""Composite attic-sanctum-play.jpg with 8 teens on pillow anchors (design reference)."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
BG = ROOT / "assets/reference/attic-sanctum-play.jpg"
TEENS_DIR = ROOT / "assets/teens"
OUT_REPO = ROOT / "assets/reference/seating-example-8p.png"
OUT_ARTIFACT = Path("/opt/cursor/artifacts/seating-example-8p.png")

# Visible cushion colors on Sky's play background (clockwise from 12 o'clock / N rim).
# Maps game seatIndex → pillow label on art.
PILLOW_BY_SEAT: dict[int, str] = {
    4: "Dark blue (12 o'clock)",
    3: "Green",
    2: "Yellow",
    1: "Magenta / pink",
    8: "Purple (6 o'clock)",
    7: "Cyan / teal",
    6: "Orange",
    5: "Red",
}

# Demo roster: one teen per seat (deal uses 8 of 12).
DEMO_TEENS: dict[int, tuple[str, str]] = {
    1: ("T01", "Marcus"),
    2: ("T02", "Courtney"),
    3: ("T03", "Brian"),
    4: ("T04", "Keisha"),
    5: ("T05", "Priya"),
    6: ("T06", "Brett"),
    7: ("T07", "Marissa"),
    8: ("T08", "Miguel"),
}

SEAT_TO_COLUMN = {
    1: "SE",
    2: "E",
    3: "NE",
    4: "N",
    5: "NW",
    6: "W",
    7: "SW",
    8: "S",
}

FACING_DEG = {1: 315, 2: 270, 3: 225, 4: 180, 5: 135, 6: 90, 7: 45, 8: 0}


# Keep in sync with STAGE_SEAT_ANCHORS in packages/shared/src/constants.ts
SEAT_ANCHOR_NORM: dict[int, tuple[float, float]] = {
    1: (0.631, 0.7857),
    2: (0.6778, 0.6587),
    3: (0.6388, 0.5132),
    4: (0.5339, 0.4802),
    5: (0.4327, 0.5265),
    6: (0.3891, 0.6693),
    7: (0.4334, 0.8003),
    8: (0.5361, 0.8492),
}


def seat_anchor_px(w: int, h: int, seat_index: int) -> tuple[float, float]:
    nx, ny = SEAT_ANCHOR_NORM[seat_index]
    return w * nx, h * ny


def teen_sprite_path(teen_id: str, seat_index: int) -> Path:
    flat = TEENS_DIR / f"{teen_id.lower()}_seat{seat_index:02d}_day.png"
    if flat.exists():
        return flat
    slug_dirs = list(TEENS_DIR.glob(f"{teen_id.lower()}_*"))
    col = SEAT_TO_COLUMN[seat_index]
    if slug_dirs:
        p = slug_dirs[0] / f"seat_{col}.png"
        if p.exists():
            return p
    return flat


def main() -> None:
    bg = Image.open(BG).convert("RGBA")
    w, h = bg.size
    layer = bg.copy()
    draw = ImageDraw.Draw(layer)

    # Hub marker (ouija / spirit board)
    hx, hy = w * 0.500, h * 0.565
    draw.ellipse((hx - 6, hy - 6, hx + 6, hy + 6), fill=(100, 220, 255, 200), outline=(20, 40, 60))

    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 14)
        font_sm = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 11)
    except OSError:
        font = ImageFont.load_default()
        font_sm = font

    sprite_h = int(h * 0.11)

    for seat in range(1, 9):
        ax, ay = seat_anchor_px(w, h, seat)
        teen_id, name = DEMO_TEENS[seat]
        path = teen_sprite_path(teen_id, seat)
        if path.exists():
            spr = Image.open(path).convert("RGBA")
            ratio = sprite_h / spr.height
            sw, sh = int(spr.width * ratio), sprite_h
            spr = spr.resize((sw, sh), Image.Resampling.NEAREST)
            # Feet near cushion center
            layer.paste(spr, (int(ax - sw / 2), int(ay - sh * 0.92)), spr)
        else:
            draw.ellipse((ax - 20, ay - 20, ax + 20, ay + 20), fill=(200, 80, 120, 180))

        label = f"Seat {seat} · {SEAT_TO_COLUMN[seat]} · {teen_id} {name}"
        pillow = PILLOW_BY_SEAT[seat]
        tx, ty = int(ax), int(ay - sprite_h - 8)
        for i, line in enumerate((label, pillow)):
            f = font if i == 0 else font_sm
            draw.text((tx, ty + i * 14), line, fill=(255, 255, 255), font=f, anchor="ms",
                      stroke_width=2, stroke_fill=(20, 10, 30))

    title = "Witch Hunt — 8-seat pillow layout (faces ouija hub)"
    draw.text((w // 2, 12), title, fill=(245, 235, 220), font=font, anchor="mt",
              stroke_width=2, stroke_fill=(15, 10, 25))

    OUT_REPO.parent.mkdir(parents=True, exist_ok=True)
    OUT_ARTIFACT.parent.mkdir(parents=True, exist_ok=True)
    layer.convert("RGB").save(OUT_REPO, quality=92)
    layer.convert("RGB").save(OUT_ARTIFACT, quality=92)
    print(f"Wrote {OUT_REPO}")
    print(f"Wrote {OUT_ARTIFACT}")


if __name__ == "__main__":
    main()