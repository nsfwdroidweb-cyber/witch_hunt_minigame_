#!/usr/bin/env python3
"""Extract face crops from seat 4 (N cushion, facing S) day sprites for portrait review.

Outputs draft PNGs — not wired to runtime {teenId}_portrait.png until art approves.
"""

from __future__ import annotations

import json
from collections import deque
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = Path(__file__).resolve().parents[2]
TEENS_DIR = REPO_ROOT / "assets" / "teens"
OUT_DIR = TEENS_DIR / "portrait-drafts"
INSPECT_DIR = OUT_DIR / "inspection"
SEAT_INDEX = 4  # N cushion · facing_8dir S toward hub

TEEN_META: list[tuple[str, str, str]] = [
    ("T01", "t01", "Marcus"),
    ("T02", "t02", "Courtney"),
    ("T03", "t03", "Brian"),
    ("T04", "t04", "Keisha"),
    ("T05", "t05", "Priya"),
    ("T06", "t06", "Brett"),
    ("T07", "t07", "Marissa"),
    ("T08", "t08", "Miguel"),
    ("T09", "t09", "Aisha"),
    ("T10", "t10", "David"),
    ("T11", "t11", "Stephanie"),
    ("T12", "t12", "Derek"),
]

OUT_PX = 128

# Defaults for teens without overrides.
DEFAULT_H = 0.40
DEFAULT_W = 0.70
DEFAULT_TOP_BIAS = 0.0
DEFAULT_SCALE_BOOST = 1.0


@dataclass(frozen=True)
class CropProfile:
    h: float = DEFAULT_H
    w: float = DEFAULT_W
    top_bias: float = DEFAULT_TOP_BIAS
    scale_boost: float = DEFAULT_SCALE_BOOST
    center_skin: bool = False
    skin_upper_ratio: float = 0.48


# Per-teen tuning after visual QA (seat04 · facing S).
TEEN_CROP: dict[str, CropProfile] = {
    "t02": CropProfile(h=0.33, w=0.54, top_bias=0.05, scale_boost=1.34, center_skin=True, skin_upper_ratio=0.42),
    "t03": CropProfile(h=0.30, w=0.54, top_bias=0.09, scale_boost=1.55, center_skin=True, skin_upper_ratio=0.34),
    "t07": CropProfile(h=0.34, w=0.56, top_bias=0.04, scale_boost=1.38, center_skin=True, skin_upper_ratio=0.40),
    "t09": CropProfile(h=0.32, w=0.58, top_bias=0.22, scale_boost=1.45, center_skin=True, skin_upper_ratio=0.38),
    "t11": CropProfile(h=0.33, w=0.56, top_bias=0.09, scale_boost=1.38, center_skin=True, skin_upper_ratio=0.42),
}


def skin_mask_rgb(arr: np.ndarray) -> np.ndarray:
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    a = arr[..., 3]
    vis = a > 100
    avg = (r.astype(np.int16) + g.astype(np.int16) + b.astype(np.int16)) / 3.0
    sat = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    return (
        vis
        & (r > g)
        & (g >= b - 8)
        & (r > 105)
        & (r - b > 18)
        & (avg < 235)
        & (sat < 85)
    )


def flood_defringe(arr: np.ndarray) -> np.ndarray:
    """Remove halos reachable from transparent pixels (white/grey mattes)."""
    h, w = arr.shape[:2]
    a = arr[..., 3]
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    mx = np.maximum(np.maximum(r, g), b)
    sat = mx - np.minimum(np.minimum(r, g), b)

    def is_halo(y: int, x: int) -> bool:
        if a[y, x] < 8:
            return True
        if a[y, x] < 255 and mx[y, x] >= 175 and sat[y, x] <= 55:
            return True
        if mx[y, x] >= 208 and sat[y, x] <= 36:
            return True
        if mx[y, x] >= 165 and sat[y, x] <= 12:
            return True
        return False

    kill = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for y in range(h):
        for x in range(w):
            if a[y, x] < 8:
                q.append((y, x))
                kill[y, x] = True
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if ny < 0 or ny >= h or nx < 0 or nx >= w or kill[ny, nx]:
                continue
            if is_halo(ny, nx):
                kill[ny, nx] = True
                q.append((ny, nx))
    arr[kill, 3] = 0

    # Interior light speckles touching removed halo.
    for _ in range(2):
        a2 = arr[..., 3]
        vis = a2 > 0
        if not vis.any():
            break
        mx = np.maximum(np.maximum(arr[..., 0], arr[..., 1]), arr[..., 2])
        sat = mx - np.minimum(np.minimum(arr[..., 0], arr[..., 1]), arr[..., 2])
        pad = np.pad(a2, 1, mode="constant", constant_values=0)
        touch_clear = (
            (pad[0:-2, 1:-1] == 0)
            | (pad[2:, 1:-1] == 0)
            | (pad[1:-1, 0:-2] == 0)
            | (pad[1:-1, 2:] == 0)
        )
        speck = vis & touch_clear & (mx >= 172) & (sat <= 48)
        arr[speck, 3] = 0

    rgb = arr[..., :3].astype(np.float32)
    alpha = arr[..., 3].astype(np.float32) / 255.0
    arr[..., :3] = np.clip(np.round(rgb * alpha[..., np.newaxis]), 0, 255).astype(np.uint8)
    return arr


def defringe_rgba(im: Image.Image) -> Image.Image:
    arr = np.array(im.convert("RGBA"), dtype=np.uint8)
    return Image.fromarray(flood_defringe(arr))


def compute_crop_box(
    arr: np.ndarray,
    bbox: tuple[int, int, int, int],
    profile: CropProfile,
) -> tuple[int, int, int, int]:
    x0, y0, x1, y1 = bbox
    bw, bh = x1 - x0, y1 - y0
    sub = arr[y0:y1, x0:x1]
    fh = max(1, int(bh * profile.h))
    fw = max(1, int(bw * profile.w))

    top_off = int(bh * profile.top_bias)
    left = x0 + (bw - fw) // 2
    top = y0 + top_off

    if profile.center_skin:
        skin = skin_mask_rgb(sub)
        if skin.any():
            ys, xs = np.where(skin)
            # Upper-body skin (face); ignore hands low in frame.
            upper = ys <= int(bh * profile.skin_upper_ratio)
            if upper.any():
                ys = ys[upper]
                xs = xs[upper]
            cy = int(np.median(ys))
            cx = int(np.median(xs))
            top = y0 + max(0, min(bh - fh, cy - fh // 2))
            left = x0 + max(0, min(bw - fw, cx - fw // 2))

    return left, top, left + fw, top + fh


def extract_face(src: Image.Image, slug: str) -> Image.Image:
    profile = TEEN_CROP.get(slug, CropProfile())
    im = defringe_rgba(src.convert("RGBA"))
    arr = np.array(im)
    bbox = im.getbbox()
    if not bbox:
        return im

    crop = compute_crop_box(arr, bbox, profile)
    face = im.crop(crop)

    fw, fh = face.size
    scale = (OUT_PX / max(fw, fh)) * profile.scale_boost
    nw = max(1, int(fw * scale))
    nh = max(1, int(fh * scale))
    resized = face.resize((nw, nh), Image.Resampling.NEAREST)

    canvas = Image.new("RGBA", (OUT_PX, OUT_PX), (0, 0, 0, 0))
    ox = (OUT_PX - nw) // 2
    oy = (OUT_PX - nh) // 2
    canvas.paste(resized, (ox, oy), resized)
    return defringe_rgba(canvas)


def outline_audit(im: Image.Image) -> dict[str, int]:
    arr = np.array(im.convert("RGBA"))
    a = arr[..., 3]
    vis = a > 0
    if not vis.any():
        return {"visible": 0, "border_light": 0, "border_grey": 0}
    mx = np.maximum(np.maximum(arr[..., 0], arr[..., 1]), arr[..., 2])
    sat = mx - np.minimum(np.minimum(arr[..., 0], arr[..., 1]), arr[..., 2])
    pad = np.pad(a, 1, mode="constant", constant_values=0)
    touch = (
        (pad[0:-2, 1:-1] == 0)
        | (pad[2:, 1:-1] == 0)
        | (pad[1:-1, 0:-2] == 0)
        | (pad[1:-1, 2:] == 0)
    )
    border = vis & touch
    light = int(np.sum(border & (mx >= 175) & (sat <= 55)))
    grey = int(np.sum(border & (mx >= 150) & (sat <= 22)))
    return {
        "visible": int(vis.sum()),
        "border_light": light,
        "border_grey": grey,
    }


def save_inspection(slug: str, src: Image.Image, draft: Image.Image) -> None:
    INSPECT_DIR.mkdir(parents=True, exist_ok=True)
    scale = 4
    src_a = defringe_rgba(src.convert("RGBA"))
    bbox = src_a.getbbox() or (0, 0, src_a.width, src_a.height)
    x0, y0, x1, y1 = bbox
    marked = src_a.copy()
    d = ImageDraw.Draw(marked)
    profile = TEEN_CROP.get(slug, CropProfile())
    crop = compute_crop_box(np.array(src_a), bbox, profile)
    d.rectangle(crop, outline=(255, 64, 64, 255), width=1)
    d.rectangle(bbox, outline=(64, 200, 255, 180), width=1)

    panel = Image.new(
        "RGBA",
        (max(marked.width, draft.width) * scale + draft.width * scale + 12, max(marked.height, draft.height) * scale),
        (20, 16, 28, 255),
    )
    panel.paste(marked.resize((marked.width * scale, marked.height * scale), Image.Resampling.NEAREST), (0, 0))
    dx = marked.width * scale + 12
    panel.paste(draft.resize((draft.width * scale, draft.height * scale), Image.Resampling.NEAREST), (dx, 0))
    panel.save(INSPECT_DIR / f"{slug}_inspect.png")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest: list[dict[str, str | dict[str, int]]] = []

    for teen_id, slug, name in TEEN_META:
        src_path = TEENS_DIR / f"{slug}_seat{SEAT_INDEX:02d}_day.png"
        if not src_path.is_file():
            raise SystemExit(f"Missing source sprite: {src_path}")
        src = Image.open(src_path)
        face = extract_face(src, slug)
        out_name = f"{slug}_face_draft.png"
        out_path = OUT_DIR / out_name
        face.save(out_path)
        audit = outline_audit(face)
        save_inspection(slug, src, face)
        manifest.append(
            {
                "teenId": teen_id,
                "name": name,
                "sourceSprite": f"{slug}_seat{SEAT_INDEX:02d}_day.png",
                "seatIndex": str(SEAT_INDEX),
                "cushion": "N",
                "facing": "S (toward hub)",
                "draftPortrait": f"portrait-drafts/{out_name}",
                "runtimeTarget": f"{slug}_portrait.png",
                "outlineAudit": audit,
                "cropProfile": TEEN_CROP.get(slug, CropProfile()).__dict__,
            }
        )

    (OUT_DIR / "manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n", encoding="utf-8"
    )

    cols, rows = 4, 3
    cell = OUT_PX + 36
    label_h = 28
    sheet = Image.new("RGBA", (cols * cell, rows * (cell + label_h)), (24, 18, 32, 255))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 11)
        small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 9)
    except OSError:
        font = ImageFont.load_default()
        small = font

    for i, entry in enumerate(manifest):
        col, row = i % cols, i // cols
        face = Image.open(OUT_DIR / Path(str(entry["draftPortrait"])).name)
        x = col * cell + (cell - OUT_PX) // 2
        y = row * (cell + label_h) + 8
        sheet.paste(face, (x, y), face)
        tx = col * cell + 8
        ty = y + OUT_PX + 4
        draw.text((tx, ty), str(entry["teenId"]), fill=(245, 235, 220, 255), font=font)
        draw.text((tx, ty + 12), str(entry["name"]), fill=(201, 168, 108, 255), font=small)
        audit = entry["outlineAudit"]
        if isinstance(audit, dict) and (audit.get("border_light", 0) or audit.get("border_grey", 0)):
            draw.text(
                (tx, ty + 24),
                f"edge:{audit.get('border_light', 0)}g{audit.get('border_grey', 0)}",
                fill=(180, 120, 120, 255),
                font=small,
            )

    sheet_path = OUT_DIR / "portrait-review-sheet.png"
    sheet.save(sheet_path)

    md_lines = [
        "# Portrait face drafts (review only)",
        "",
        "Captured from **seat 4 (N cushion, facing S)** day sprites.",
        "",
        f"Review sheet: [`portrait-review-sheet.png`](./portrait-review-sheet.png)",
        "",
        "Per-teen crop inspection (source bbox + crop rect): [`inspection/`](./inspection/)",
        "",
        "| Teen | Name | Draft | Edge light px | Edge grey px |",
        "| --- | --- | --- | ---: | ---: |",
    ]
    for e in manifest:
        a = e["outlineAudit"]
        assert isinstance(a, dict)
        md_lines.append(
            f"| {e['teenId']} | {e['name']} | [`{Path(str(e['draftPortrait'])).name}`](./{Path(str(e['draftPortrait'])).name}) | {a.get('border_light', 0)} | {a.get('border_grey', 0)} |"
        )
    md_lines.extend(
        [
            "",
            "**Corrected crops (v1):** T02 Courtney, T03 Brian, T07 Marissa, T09 Aisha, T11 Stephanie — skin-centered window + scale boost.",
            "",
            "```bash",
            "python3 assets/pipeline/extract_portrait_faces.py",
            "```",
            "",
        ]
    )
    (OUT_DIR / "README.md").write_text("\n".join(md_lines), encoding="utf-8")

    print(f"Wrote {len(manifest)} drafts to {OUT_DIR}")
    print(f"Sheet: {sheet_path}")
    for e in manifest:
        a = e["outlineAudit"]
        assert isinstance(a, dict)
        print(
            f"  {e['teenId']}: edge light={a.get('border_light')} grey={a.get('border_grey')}"
        )


if __name__ == "__main__":
    main()