#!/usr/bin/env python3
"""Match client canvas layout (1024×576) with STAGE_SEAT_ANCHORS + bottom-foot anchor."""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BG = ROOT / "assets/ui/kit/intro-room-bg.jpg"
TEENS = ROOT / "assets/teens"
OUT = Path("/opt/cursor/artifacts/seating-fixed-client-1024x576.png")

ANCHORS = {
    1: (0.631, 0.7857),
    2: (0.6778, 0.6587),
    3: (0.6388, 0.5132),
    4: (0.5339, 0.4802),
    5: (0.4327, 0.5265),
    6: (0.3891, 0.6693),
    7: (0.4334, 0.8003),
    8: (0.5361, 0.8492),
}
DEMO = ["T01", "T02", "T03", "T04", "T05", "T06", "T07", "T08"]


def main() -> None:
    w, h = 1024, 576
    bg = Image.open(BG).convert("RGBA").resize((w, h), Image.Resampling.LANCZOS)
    layer = bg.copy()
    sprite_h = round(h * 0.132)

    for engine in range(8):
        display = engine + 1
        teen = DEMO[engine]
        nx, ny = ANCHORS[display]
        ax, ay = w * nx, h * ny
        path = TEENS / f"{teen.lower()}_seat{display:02d}_day.png"
        if not path.exists():
            continue
        spr = Image.open(path).convert("RGBA")
        ratio = sprite_h / spr.height
        sw, sh = int(spr.width * ratio), sprite_h
        spr = spr.resize((sw, sh), Image.Resampling.NEAREST)
        layer.paste(spr, (int(ax - sw / 2), int(ay - sh)), spr)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    layer.convert("RGB").save(OUT, quality=92)
    repo = ROOT / "assets/reference/seating-example-8p.png"
    layer.convert("RGB").save(repo, quality=92)
    print(f"Wrote {OUT}")
    print(f"Wrote {repo}")


if __name__ == "__main__":
    main()