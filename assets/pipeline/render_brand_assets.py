#!/usr/bin/env python3
"""Regenerate logo, title plaque, and favicon PNG/ICO (Pillow)."""
from __future__ import annotations
from pathlib import Path
from PIL import Image

_REPO = Path(__file__).parents[2]
_CLIENT = _REPO / "packages" / "client"
UI_KIT = _CLIENT / "public" / "ui-kit"
WOOD_DEEP, WOOD_MID, WOOD_LITE, WOOD_GRAIN = (58,31,46), (74,40,56), (96,52,70), (44,24,36)
IRON_DARK, IRON_MID, IRON_LITE = (45,50,62), (90,98,116), (122,132,152)
GOLD_DARK, GOLD_MID, GOLD_LITE = (168,120,32), (212,160,48), (248,208,96)
TEXT_CREAM, TEXT_SHADOW = (245,235,224), (28,14,22)
_GLYPHS = {
    " ": ["....."]*7,
    "H": ["#...#","#...#","#...#","#####","#...#","#...#","#...#"],
    "I": ["#####","..#..","..#..","..#..","..#..","..#..","#####"],
    "N": ["#...#","##..#","#.#.#","#..##","#...#","#...#","#...#"],
    "T": ["#####","..#..","..#..","..#..","..#..","..#..","..#.."],
    "U": ["#...#","#...#","#...#","#...#","#...#","#...#","#####"],
    "W": ["#...#","#...#","#...#","#.#.#","#.#.#","##.##","#...#"],
    "C": [".####","#....","#....","#....","#....","#....",".####"],
}

def _put(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height:
        im.putpixel((x,y), c)

def _board(w, h):
    im = Image.new("RGBA", (w,h), (0,0,0,0))
    m, il, it, ir, ib = 3, 7, 6, w-7, h-6
    for y in range(h):
        for x in range(w):
            border = x < m or y < m or x >= w-m or y >= h-m
            if border:
                c = IRON_MID if (x+y)%4 else IRON_DARK
                if (il-2 <= x <= il or ir <= x <= ir+1) and it <= y <= ib:
                    c = IRON_LITE
                _put(im,x,y,(*c,255))
            elif il <= x <= ir and it <= y <= ib:
                s = (y + x//5) % 7
                c = [WOOD_GRAIN,WOOD_DEEP,WOOD_DEEP,WOOD_MID,WOOD_MID,WOOD_LITE,WOOD_LITE][s]
                _put(im,x,y,(*c,255))
    cy = h//2
    for cx in (il+6, ir-6):
        for dy in range(-2,3):
            for dx in range(-2,3):
                if abs(dx)==abs(dy):
                    d = abs(dx)+abs(dy)
                    col = (GOLD_LITE,GOLD_MID,GOLD_DARK)[min(d,2)]
                    _put(im,cx+dx,cy+dy,(*col,255))
    return im

def _text(im, text, ox, oy, scale=2):
    x = ox
    for ch in text:
        g = _GLYPHS.get(ch.upper(), _GLYPHS[" "])
        for row in range(7):
            for col in range(5):
                if g[row][col] != '#':
                    continue
                for sy in range(scale):
                    for sx in range(scale):
                        px, py = x+col*scale+sx, oy+row*scale+sy
                        _put(im,px+1,py+1,(*TEXT_SHADOW,255))
                        _put(im,px,py,(*TEXT_CREAM,255))
        x += 6*scale

def main():
    UI_KIT.mkdir(parents=True, exist_ok=True)
    plaque = _board(166,22)
    scale = 2
    tw = sum(6*scale if c != ' ' else 3*scale for c in 'WITCH HUNT') - scale
    logo = _board(tw+72, 7*scale+36)
    _text(logo, 'WITCH HUNT', 36, 18, scale)
    fav = _board(32,32)
    _text(fav, 'WH', (32 - (6*2+6*2+1*2))//2, 5, 2)
    fav16 = fav.resize((16,16), Image.Resampling.NEAREST)
    for name, img in [('witch-hunt-logo.png',logo),('title-plaque.png',plaque),('favicon-32.png',fav),('favicon-16.png',fav16)]:
        img.save(UI_KIT/name, optimize=True)
    fav.save(UI_KIT/'favicon.ico', format='ICO', sizes=[(16,16),(32,32)])
    fav.save(_CLIENT/'public'/'favicon.ico', format='ICO', sizes=[(16,16),(32,32)])
    for d in (_CLIENT/'public'/'assets'/'ui'/'kit', _REPO/'assets'/'ui'/'kit'):
        d.mkdir(parents=True, exist_ok=True)
        for n in ('witch-hunt-logo.png','title-plaque.png','favicon-32.png','favicon-16.png','favicon.ico'):
            (d/n).write_bytes((UI_KIT/n).read_bytes())
    print('ok', logo.size)

if __name__ == '__main__':
    main()
