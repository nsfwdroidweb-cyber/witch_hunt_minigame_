#!/usr/bin/env python3
"""Slice Sky's 12×8 teen roster sheet into per-teen / per-seat PNGs."""

from __future__ import annotations

import argparse
import json
import math
import shutil
import sys
from dataclasses import asdict, dataclass
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PIPELINE = Path(__file__).resolve().parent
sys.path.insert(0, str(PIPELINE))
from remove_background import remove_background  # noqa: E402

# Sheet column order (left → right, after label column)
ANGLE_COLS: tuple[str, ...] = ("N", "NE", "E", "SE", "S", "SW", "W", "NW")

# game seatIndex → sheet column label (cushion on rim)
SEAT_TO_COLUMN: dict[int, str] = {
    1: "SE",
    2: "E",
    3: "NE",
    4: "N",
    5: "NW",
    6: "W",
    7: "SW",
    8: "S",
}

# Delivered sheet layouts (px). Label column is left of ``col_edges[0]``.
# v2 (no pillows): 864×1152, 9 grid columns (label + 8 directions), ~84px teen rows.
SHEET_V2_SIZE: tuple[int, int] = (864, 1152)
SHEET_V2_ROW_EDGES: tuple[int, ...] = (
    118,
    203,
    287,
    372,
    457,
    541,
    626,
    710,
    795,
    879,
    964,
    1048,
    1133,
)
# Eight sprite columns N..NW (label column is x < col_edges[0]).
SHEET_V2_COL_EDGES: tuple[int, ...] = (
    114,
    205,
    296,
    388,
    479,
    570,
    662,
    753,
    845,
)
# Legacy v1 reference sheet (768×1024)
SHEET_V1_COL_EDGES: tuple[int, ...] = (101, 182, 264, 345, 426, 508, 589, 670, 751)

TEENS: tuple[tuple[str, str], ...] = (
    ("T01", "marcus"),
    ("T02", "courtney"),
    ("T03", "brian"),
    ("T04", "keisha"),
    ("T05", "priya"),
    ("T06", "brett"),
    ("T07", "marissa"),
    ("T08", "miguel"),
    ("T09", "aisha"),
    ("T10", "david"),
    ("T11", "stephanie"),
    ("T12", "derek"),
)


@dataclass
class GridBounds:
    """Pixel bounds [inclusive] for the sprite grid (excludes title)."""

    left: int
    top: int
    right: int
    bottom: int
    col_edges: list[int]  # len 9 → 8 data columns
    row_edges: list[int]  # len 13 → 1 header + 12 teens; data rows use indices 1..12

    def to_json(self) -> str:
        return json.dumps(asdict(self), indent=2)


def _cluster_lines(indices: list[int], max_gap: int = 4) -> list[int]:
    if not indices:
        return []
    clusters: list[list[int]] = []
    for i in indices:
        if clusters and i - clusters[-1][-1] <= max_gap:
            clusters[-1].append(i)
        else:
            clusters.append([i])
    return [sum(c) // len(c) for c in clusters]


def _detect_row_edges_grey_grid(gray, x_l: int, x_r: int, y_lo: int = 110, y_hi: int | None = None) -> list[int] | None:
    """Horizontal grid lines (light grey) → row edges; header row + 12 teens."""
    import numpy as np

    if y_hi is None:
        y_hi = gray.shape[0] - 8
    grey_ys: list[int] = []
    for y in range(y_lo, min(y_hi, gray.shape[0])):
        seg = gray[y, x_l:x_r]
        if seg.std() < 12 and 200 <= seg.mean() <= 245:
            grey_ys.append(y)
    if not grey_ys:
        return None
    clusters: list[list[int]] = []
    for y in grey_ys:
        if clusters and y - clusters[-1][-1] <= 3:
            clusters[-1].append(y)
        else:
            clusters.append([y])
    centers = [sum(c) // len(c) for c in clusters]
    merged = [centers[0]]
    for c in centers[1:]:
        if c - merged[-1] < 8:
            merged[-1] = (merged[-1] + c) // 2
        else:
            merged.append(c)
    # Expect title top, header bottom, then 12 teen row lines
    if len(merged) < 13:
        return None
    # First line below title; 12 teen bands ⇒ 13 edges from merged[0] .. merged[12]
    return merged[:13]


def _detect_row_edges_ink(
    gray,
    x_l: int,
    x_r: int,
    h: int,
    *,
    data_rows: int = 12,
) -> list[int]:
    """Return len(data_rows)+1 edges for teen rows (header excluded)."""
    import numpy as np

    header_floor = 130
    teen_floor = 185  # below column-header ink band
    y_scan = 120
    sprite = gray[y_scan : h - 12, x_l:x_r]
    ink = (sprite < 215).mean(axis=1)
    kernel = np.ones(9) / 9
    sm = np.convolve(ink, kernel, mode="same")
    min_sep = 50
    peaks: list[int] = []
    for i in np.argsort(sm)[::-1]:
        if sm[i] < 0.12:
            break
        y = int(i) + y_scan
        if y < teen_floor:
            continue
        if all(abs(y - p) > min_sep for p in peaks):
            peaks.append(y)
        if len(peaks) >= data_rows:
            break
    peaks = sorted(peaks)
    if len(peaks) == data_rows - 1:
        gaps = [peaks[i + 1] - peaks[i] for i in range(len(peaks) - 1)]
        peaks.append(peaks[-1] + int(sum(gaps) / len(gaps)))
    if len(peaks) != data_rows:
        return [
            130,
            216,
            278,
            350,
            426,
            503,
            577,
            653,
            730,
            802,
            877,
            953,
            min(h - 8, 1016),
        ]
    edges = [header_floor]
    for i in range(len(peaks) - 1):
        edges.append((peaks[i] + peaks[i + 1]) // 2)
    edges.append(max(edges[-1] + 48, min(h - 8, peaks[-1] + 45)))
    return edges


def _merge_close_lines(lines: list[int], min_sep: int = 12) -> list[int]:
    if not lines:
        return []
    out = [lines[0]]
    for x in lines[1:]:
        if x - out[-1] < min_sep:
            out[-1] = (out[-1] + x) // 2
        else:
            out.append(x)
    return out


def grid_bounds_for_v2_sheet() -> GridBounds:
    """Fixed bounds for 864×1152 no-pillow teen roster (validated crops)."""
    col = list(SHEET_V2_COL_EDGES)
    rows = list(SHEET_V2_ROW_EDGES)
    return GridBounds(left=col[0], top=rows[0], right=col[-1], bottom=rows[-1], col_edges=col, row_edges=rows)


def detect_grid(img: Image.Image) -> GridBounds:
    """Auto-detect grid lines on Sky's grey roster sheet."""
    import numpy as np

    arr = np.array(img.convert("RGB"))
    gray = arr.mean(axis=2)
    h, w = gray.shape

    if (w, h) == SHEET_V2_SIZE:
        return GridBounds(
            left=SHEET_V2_COL_EDGES[0],
            top=SHEET_V2_ROW_EDGES[0],
            right=SHEET_V2_COL_EDGES[-1],
            bottom=SHEET_V2_ROW_EDGES[-1],
            col_edges=list(SHEET_V2_COL_EDGES),
            row_edges=list(SHEET_V2_ROW_EDGES),
        )

    # Vertical lines: full grid height (below title)
    y0, y1 = 70, h - 20
    band = gray[y0:y1, :]
    dark = band < 200
    col_frac = dark.mean(axis=0)
    vx = _cluster_lines([x for x in range(w) if col_frac[x] > 0.22])
    vx = _merge_close_lines(vx, min_sep=10)

    # Pick 9 edges spanning 8 sprite columns (skip label column left of first gap > 50px)
    col_edges: list[int] | None = None
    for i in range(len(vx) - 8):
        seg = vx[i : i + 9]
        gaps = [seg[j + 1] - seg[j] for j in range(8)]
        if all(70 <= g <= 95 for g in gaps) and seg[0] >= 90:
            col_edges = seg
            break
    if col_edges is None:
        col_edges = list(SHEET_V1_COL_EDGES)

    x_l, x_r = col_edges[0], col_edges[-1]
    row_edges = _detect_row_edges_grey_grid(gray, max(0, x_l - 80), min(w, x_r + 20))
    if row_edges is None or len(row_edges) != 13:
        row_edges = _detect_row_edges_ink(gray, x_l, x_r, h)

    return GridBounds(
        left=col_edges[0],
        top=row_edges[0],
        right=col_edges[-1],
        bottom=row_edges[-1],
        col_edges=list(col_edges),
        row_edges=list(row_edges),
    )


def cell_rect(grid: GridBounds, row: int, col: int, inner_margin: int) -> tuple[int, int, int, int]:
    """row 1..12 = teens (maps to row_edges[0..11] and [1..12]). col 0..7 = N..NW."""
    y0 = grid.row_edges[row - 1] + 1 + inner_margin
    y1 = grid.row_edges[row] - 1 - inner_margin
    x0 = grid.col_edges[col] + 1 + inner_margin
    x1 = grid.col_edges[col + 1] - 1 - inner_margin
    return x0, y0, x1, y1


def make_contact_sheet(cells: list[Image.Image], labels: list[str]) -> Image.Image:
    if not cells:
        return Image.new("RGBA", (1, 1))
    cw = max(c.width for c in cells)
    ch = max(c.height for c in cells)
    pad = 4
    label_h = 14
    out = Image.new("RGBA", (cw * len(cells) + pad * (len(cells) + 1), ch + label_h + pad * 2), (32, 32, 40, 255))
    from PIL import ImageDraw

    draw = ImageDraw.Draw(out)
    for i, (im, lab) in enumerate(zip(cells, labels, strict=True)):
        x = pad + i * (cw + pad)
        out.alpha_composite(im, (x, label_h + pad))
        draw.text((x + 2, 2), lab, fill=(220, 220, 230, 255))
    return out


def slice_sheet(
    source: Path,
    out_root: Path,
    *,
    inner_margin: int = 2,
    remove_bg: bool = True,
    previews: bool = True,
    grid_override: GridBounds | None = None,
) -> tuple[GridBounds, int]:
    img = Image.open(source)
    grid = grid_override or detect_grid(img)
    out_root.mkdir(parents=True, exist_ok=True)
    preview_dir = out_root / "previews"
    if previews:
        preview_dir.mkdir(parents=True, exist_ok=True)

    written = 0
    for teen_row, (teen_id, slug) in enumerate(TEENS, start=1):
        teen_dir = out_root / f"{teen_id.lower()}_{slug}"
        teen_dir.mkdir(parents=True, exist_ok=True)
        preview_cells: list[Image.Image] = []
        preview_labels: list[str] = []

        for col_i, col_name in enumerate(ANGLE_COLS):
            box = cell_rect(grid, teen_row, col_i, inner_margin)
            cell = img.crop(box)
            if remove_bg:
                cell = remove_background(cell)
            else:
                cell = cell.convert("RGBA")

            seat_path = teen_dir / f"seat_{col_name}.png"
            cell.save(seat_path, optimize=True)
            written += 1
            preview_cells.append(cell)
            preview_labels.append(col_name)

            for seat_idx, seat_col in SEAT_TO_COLUMN.items():
                if seat_col != col_name:
                    continue
                seat_suffix = f"{seat_idx:02d}"
                flat_day = out_root / f"{teen_id.lower()}_seat{seat_suffix}_day.png"
                shutil.copy2(seat_path, flat_day)
                written += 1
                alias = teen_dir / f"{teen_id.lower()}_seat{seat_suffix}.png"
                shutil.copy2(seat_path, alias)

        if previews:
            sheet = make_contact_sheet(preview_cells, preview_labels)
            sheet.save(preview_dir / f"{teen_id.lower()}_{slug}_seats.png", optimize=True)

    meta = out_root / "grid-detect.json"
    meta.write_text(grid.to_json() + "\n", encoding="utf-8")
    return grid, written


def main() -> None:
    parser = argparse.ArgumentParser(description="Slice 12×8 teen roster sheet")
    parser.add_argument(
        "source",
        type=Path,
        nargs="?",
        default=ROOT / "assets" / "teens" / "source" / "teen-roster-sheet-v2-no-pillows.jpg",
    )
    parser.add_argument(
        "-o",
        "--output-dir",
        type=Path,
        default=ROOT / "assets" / "teens",
    )
    parser.add_argument("--margin", type=int, default=2, help="Inner trim inside each cell (px)")
    parser.add_argument("--remove-bg", action="store_true", default=True)
    parser.add_argument("--no-remove-bg", action="store_false", dest="remove_bg")
    parser.add_argument("--no-previews", action="store_true")
    parser.add_argument("--print-grid", action="store_true")
    parser.add_argument("--grid-json", type=Path, help="Use fixed grid bounds JSON")
    args = parser.parse_args()

    override = None
    if args.grid_json:
        data = json.loads(args.grid_json.read_text(encoding="utf-8"))
        override = GridBounds(**data)

    grid, count = slice_sheet(
        args.source,
        args.output_dir,
        inner_margin=args.margin,
        remove_bg=args.remove_bg,
        previews=not args.no_previews,
        grid_override=override,
    )
    if args.print_grid:
        print(grid.to_json())
    print(f"Wrote {count} PNG files (+ grid-detect.json) → {args.output_dir}", file=sys.stderr)


if __name__ == "__main__":
    main()