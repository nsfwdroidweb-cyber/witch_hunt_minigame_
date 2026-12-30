#!/usr/bin/env python3
"""Remove neutral grey checker/grid background → RGBA PNG."""

from __future__ import annotations

import argparse
from collections import deque
from pathlib import Path

from PIL import Image


def sample_background_rgb(img: Image.Image, margin: int = 4) -> tuple[int, int, int]:
    w, h = img.size
    pts = [
        (margin, margin),
        (w - 1 - margin, margin),
        (margin, h - 1 - margin),
        (w - 1 - margin, h - 1 - margin),
    ]
    rs, gs, bs = [], [], []
    px = img.load()
    for x, y in pts:
        r, g, b = px[x, y][:3]
        rs.append(r)
        gs.append(g)
        bs.append(b)
    return round(sum(rs) / 4), round(sum(gs) / 4), round(sum(bs) / 4)


def color_dist(c1: tuple[int, int, int], c2: tuple[int, int, int]) -> int:
    return abs(c1[0] - c2[0]) + abs(c1[1] - c2[1]) + abs(c1[2] - c2[2])


def remove_background(
    img: Image.Image,
    *,
    bg_rgb: tuple[int, int, int] | None = None,
    tolerance: int = 28,
    grid_tolerance: int = 55,
    lum_thresh: float | None = None,
    flood: bool = True,
    trim_grid: bool = True,
) -> Image.Image:
    """Return RGBA with background (and light grid lines) made transparent."""
    if img.mode != "RGB":
        rgb = img.convert("RGB")
    else:
        rgb = img.copy()

    bg = bg_rgb or sample_background_rgb(rgb)
    if lum_thresh is None:
        lum_thresh = (bg[0] + bg[1] + bg[2]) / 3.0 - 18.0

    w, h = rgb.size
    px_in = rgb.load()
    alpha = Image.new("L", (w, h), 0)
    apx = alpha.load()

    for y in range(h):
        for x in range(w):
            r, g, b = px_in[x, y]
            lum = (r + g + b) / 3.0
            if color_dist((r, g, b), bg) <= tolerance:
                continue
            if lum >= lum_thresh and max(r, g, b) - min(r, g, b) < 18:
                continue
            if trim_grid and lum_thresh - 35 <= lum < lum_thresh and max(r, g, b) - min(r, g, b) < 25:
                continue
            apx[x, y] = 255

    if flood:
        q: deque[tuple[int, int]] = deque()
        for x in range(w):
            q.append((x, 0))
            q.append((x, h - 1))
        for y in range(h):
            q.append((0, y))
            q.append((w - 1, y))

        seen = set()
        while q:
            x, y = q.popleft()
            if (x, y) in seen or x < 0 or y < 0 or x >= w or y >= h:
                continue
            seen.add((x, y))
            if apx[x, y] == 0:
                continue
            r, g, b = px_in[x, y]
            lum = (r + g + b) / 3.0
            if color_dist((r, g, b), bg) <= grid_tolerance or (
                lum >= lum_thresh - 10 and max(r, g, b) - min(r, g, b) < 22
            ):
                apx[x, y] = 0
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if (nx, ny) not in seen:
                        q.append((nx, ny))

    out = rgb.convert("RGBA")
    out.putalpha(alpha)
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description="Remove sheet grey background → RGBA PNG")
    parser.add_argument("input", type=Path)
    parser.add_argument("-o", "--output", type=Path, help="Output PNG (default: input with .png)")
    parser.add_argument("--tolerance", type=int, default=28)
    parser.add_argument("--grid-tolerance", type=int, default=55)
    parser.add_argument("--no-flood", action="store_true")
    parser.add_argument(
        "--bg",
        type=int,
        nargs=3,
        metavar=("R", "G", "B"),
        help="Background RGB (default: corner sample)",
    )
    args = parser.parse_args()

    img = Image.open(args.input)
    bg = tuple(args.bg) if args.bg else None
    out = remove_background(
        img,
        bg_rgb=bg,
        tolerance=args.tolerance,
        grid_tolerance=args.grid_tolerance,
        flood=not args.no_flood,
    )
    dest = args.output or args.input.with_suffix(".png")
    dest.parent.mkdir(parents=True, exist_ok=True)
    out.save(dest, optimize=True)
    print(dest)


if __name__ == "__main__":
    main()