#!/usr/bin/env python3
"""v1.71: schneidet 4 Porträt-Listen (4×3) aus assets_raw/portraits/sheet_*.{png,jpg} in 48 quadratische 256×256-WebP (public/assets/portraits/).
Aufruf: python3 scripts/slicePortraits.py  (Pillow). Sicherer Rand gegen Gitterlinien; Quadrat mittig in der Zelle (Gesicht = Zellmitte)."""
import os
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC = os.path.join(ROOT, 'assets_raw', 'portraits'); OUT = os.path.join(ROOT, 'public', 'assets', 'portraits')
SHEETS = {'sheet_staff_m': 'staff_m', 'sheet_staff_f': 'staff_f', 'sheet_clients_m': 'client_m', 'sheet_clients_f': 'client_f'}
COLS, ROWS, MARGIN = 4, 3, 0.03  # MARGIN = Anteil der Zellhöhe, der oben/unten wegfällt
os.makedirs(OUT, exist_ok=True)
for sheet, prefix in SHEETS.items():
    path = next((os.path.join(SRC, sheet + e) for e in ('.png', '.jpg') if os.path.exists(os.path.join(SRC, sheet + e))), None)
    if not path: raise SystemExit(f'fehlt: {sheet}')
    im = Image.open(path).convert('RGB'); cw, ch = im.width / COLS, im.height / ROWS; side = ch * (1 - 2 * MARGIN)
    for r in range(ROWS):
        for c in range(COLS):
            cx, y0 = (c + 0.5) * cw, r * ch + ch * MARGIN
            tile = im.crop((round(cx - side / 2), round(y0), round(cx + side / 2), round(y0 + side))).resize((256, 256), Image.LANCZOS)
            q = 82
            while True:
                dst = os.path.join(OUT, f'{prefix}_{r * COLS + c + 1:02d}.webp'); tile.save(dst, 'WEBP', quality=q, method=6)
                if os.path.getsize(dst) <= 14500 or q <= 60: break
                q -= 6
print(len(os.listdir(OUT)), 'Dateien')
