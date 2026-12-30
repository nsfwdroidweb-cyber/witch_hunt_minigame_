#!/usr/bin/env python3
"""Read white marker boxes on seating-pillow-anchor-guide.png → normalized foot anchors."""

from __future__ import annotations

import argparse
import json
from dataclasses import asdict, dataclass
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_GUIDE = ROOT / "assets/reference/seating-pillow-anchor-guide.png"
DEFAULT_OUT = ROOT / "assets/reference/stage-seat-anchors.json"
# Play background uses same 16:9 as the guide (1024×576 vs 1344×756).
STAGE_PX = (1024, 576)


@dataclass
class PillowMarker:
    display_seat: int
    cx: float
    cy: float
    foot_x: float
    foot_y: float
    box_px: tuple[int, int, int, int]


def _connected_white_boxes(im_rgb) -> list[dict]:
    import numpy as np

    h, w = im_rgb.shape[:2]
    white = (im_rgb[:, :, 0] > 235) & (im_rgb[:, :, 1] > 235) & (im_rgb[:, :, 2] > 235)
    visited = np.zeros_like(white, dtype=bool)
    comps: list[dict] = []
    for y0 in range(h):
        for x0 in range(w):
            if not white[y0, x0] or visited[y0, x0]:
                continue
            stack = [(y0, x0)]
            visited[y0, x0] = True
            pts: list[tuple[int, int]] = []
            while stack:
                y, x = stack.pop()
                pts.append((x, y))
                for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                    if 0 <= ny < h and 0 <= nx < w and white[ny, nx] and not visited[ny, nx]:
                        visited[ny, nx] = True
                        stack.append((ny, nx))
            xs = [p[0] for p in pts]
            ys = [p[1] for p in pts]
            area = len(pts)
            x0, x1 = min(xs), max(xs)
            y0, y1 = min(ys), max(ys)
            comps.append(
                {
                    "area": area,
                    "cx": sum(xs) / len(xs),
                    "cy": sum(ys) / len(ys),
                    "x0": x0,
                    "x1": x1,
                    "y0": y0,
                    "y1": y1,
                    "bw": x1 - x0 + 1,
                    "bh": y1 - y0 + 1,
                }
            )
    return [
        c
        for c in comps
        if 80 < c["area"] < 2500 and c["bh"] <= 50 and c["bw"] <= 70
    ]


def assign_seat(box: dict, w: int, h: int) -> int:
    nx, ny = box["cx"] / w, box["cy"] / h
    if ny < 0.52 and 0.48 < nx < 0.58:
        return 4
    if ny < 0.52 and nx >= 0.58:
        return 3
    if ny < 0.52 and nx <= 0.45:
        return 5
    if ny >= 0.80:
        return 8
    if ny >= 0.74 and nx >= 0.55:
        return 1
    if ny >= 0.74 and nx <= 0.45:
        return 7
    if nx >= 0.62:
        return 2
    if nx <= 0.42:
        return 6
    raise ValueError(f"could not assign seat for box at ({nx:.3f}, {ny:.3f})")


def extract(guide: Path) -> dict[int, PillowMarker]:
    import numpy as np

    im = Image.open(guide).convert("RGB")
    w, h = im.size
    boxes = _connected_white_boxes(np.array(im))
    if len(boxes) != 8:
        raise SystemExit(f"expected 8 white pillow markers, found {len(boxes)} in {guide}")
    by_seat: dict[int, PillowMarker] = {}
    for box in boxes:
        seat = assign_seat(box, w, h)
        if seat in by_seat:
            raise SystemExit(f"duplicate seat {seat}")
        foot_x = box["cx"] / w
        foot_y = (box["y1"] + 2) / h
        by_seat[seat] = PillowMarker(
            display_seat=seat,
            cx=round(box["cx"] / w, 4),
            cy=round(box["cy"] / h, 4),
            foot_x=round(foot_x, 4),
            foot_y=round(foot_y, 4),
            box_px=(box["x0"], box["y0"], box["x1"], box["y1"]),
        )
    return by_seat


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract STAGE_SEAT_ANCHORS from pillow guide PNG")
    parser.add_argument("guide", type=Path, nargs="?", default=DEFAULT_GUIDE)
    parser.add_argument("-o", "--output", type=Path, default=DEFAULT_OUT)
    args = parser.parse_args()

    markers = extract(args.guide)
    anchors = {str(s): {"x": markers[s].foot_x, "y": markers[s].foot_y} for s in range(1, 9)}
    payload = {
        "source": str(args.guide.relative_to(ROOT)) if args.guide.is_relative_to(ROOT) else str(args.guide),
        "guide_px": {"width": Image.open(args.guide).size[0], "height": Image.open(args.guide).size[1]},
        "stage_px": {"width": STAGE_PX[0], "height": STAGE_PX[1]},
        "anchor": "sprite foot (bottom-center at lower edge of white marker)",
        "display_seats": anchors,
        "markers": [asdict(markers[s]) for s in range(1, 9)],
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(anchors, indent=2))


if __name__ == "__main__":
    main()