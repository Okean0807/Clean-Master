#!/usr/bin/env python3
"""v1.36: schneidet assets_raw/sprites.jpg in einzelne transparente WebP-Sprites (public/assets/).
Aufruf: python3 scripts/sliceSprites.py  (Pillow + numpy). Schritte: Reihenbänder finden, Spalten trennen,
Beschriftungen abschneiden, Hintergrund per Flood-Fill freistellen (Kantenentfärbung), auf max. 256 px skalieren."""
import os, sys
import numpy as np
from PIL import Image

SRC = os.path.join(os.path.dirname(__file__), '..', 'assets_raw', 'sprites.jpg')
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
ROWS = [
    ['nav_buero', 'nav_kunden', 'nav_einkauf', 'nav_lager', 'nav_mitarbeiter', 'nav_stadtplan', 'nav_menue', 'hq_1_garage', 'hq_2_gewerbebox', 'hq_3_lagerhalle'],
    ['bldg_wohnhaus', 'bldg_buerogebaeude', 'bldg_arztpraxis', 'bldg_villa', 'bldg_industrie', 'bldg_treppenhaus', 'bldg_supermarkt', 'veh_kombi', 'veh_hochdachkombi', 'veh_grosstransporter', 'veh_pritsche'],
    ['mach_leiter', 'mach_einscheibe', 'mach_scheuersaug', 'mach_nasssauger', 'mach_extraktor', 'mach_osmose', 'mach_hochdruck', 'mach_reinigungswagen', 'chem_sauer', 'chem_neutral', 'chem_alkalisch', 'cloths_4farben', 'kit_rucksack'],
    ['avatar_inhaber', 'avatar_vorarbeiter', 'avatar_fachkraft', 'avatar_neuling', 'avatar_disposition', 'kasse', 'ruf', 'schluessel', 'vertrag', 'zertifikat', 'abmahnung'],
]
MAX = 256

def runs(v, min_gap=1, min_len=1):
    out, s, gap = [], None, 0
    for i, x in enumerate(v):
        if x:
            if s is None: s = i
            gap = 0; e = i
        elif s is not None:
            gap += 1
            if gap >= min_gap: out.append((s, e + 1)); s = None
    if s is not None: out.append((s, e + 1))
    return [r for r in out if r[1] - r[0] >= min_len]

def flood_bg(near):
    """Hintergrund = mit dem Rand verbundene Pixel (near=True)."""
    h, w = near.shape; seen = np.zeros_like(near, bool)
    seen[0, :] = near[0, :]; seen[-1, :] = near[-1, :]; seen[:, 0] |= near[:, 0]; seen[:, -1] |= near[:, -1]
    while True:
        n = seen.copy()
        n[1:, :] |= seen[:-1, :]; n[:-1, :] |= seen[1:, :]; n[:, 1:] |= seen[:, :-1]; n[:, :-1] |= seen[:, 1:]
        n &= near
        if (n == seen).all(): return seen
        seen = n

def cut(img, bg, box):
    x0, y0, x1, y1 = box; pad = 12
    x0, x1 = max(0, x0 - pad), min(img.shape[1], x1 + pad)  # vertikal kein Rand: Überschriften/Beschriftungen bleiben draußen
    c = img[y0:y1, x0:x1].astype(float); d = np.abs(c - bg).sum(axis=2)
    bgm = flood_bg(d < 34)
    # Kantenzone um den Hintergrund
    z = bgm.copy()
    for _ in range(3):
        n = z.copy(); n[1:, :] |= z[:-1, :]; n[:-1, :] |= z[1:, :]; n[:, 1:] |= z[:, :-1]; n[:, :-1] |= z[:, 1:]; z = n
    a = np.where(z, np.clip((d - 10) / 34, 0, 1), 1.0)
    a[bgm & (d < 14)] = 0
    af = np.maximum(a, 1e-3)[..., None]
    col = np.clip((c - (1 - a)[..., None] * bg) / af, 0, 255)
    rgba = np.dstack([col, a * 255]).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA'); bb = im.getchannel('A').point(lambda v: 255 if v > 14 else 0).getbbox()
    if not bb: return None
    im = im.crop((max(0, bb[0] - 4), max(0, bb[1] - 4), min(im.width, bb[2] + 4), min(im.height, bb[3] + 4)))
    s = MAX / max(im.size)
    if s < 1: im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    return im

def main():
    os.makedirs(OUT, exist_ok=True)
    img = np.array(Image.open(SRC).convert('RGB')); bg = np.array([241, 245, 248], float)
    d = np.abs(img.astype(float) - bg).sum(axis=2); m = d > 40
    # Trennlinien (lange dünne Linien) aus der Maske entfernen
    for x in range(m.shape[1]):
        for a, b in runs(m[:, x], min_gap=1, min_len=240): m[a:b, x] = False
    for y in range(m.shape[0]):
        for a, b in runs(m[y, :], min_gap=1, min_len=500): m[y, a:b] = False
    bands = runs(m.sum(axis=1) > 3, min_gap=4, min_len=9)
    # Icon-Bänder = größte Bänder, die auf Überschrift folgen: Höhe > 150
    icon = [b for b in bands if b[1] - b[0] > 150]
    if len(icon) != 4: print('Bänder', bands, icon); sys.exit('Erwarte 4 Icon-Reihen')
    n = 0
    for (y0, y1), names in zip(icon, ROWS):
        band = m[y0:y1]
        # Überschrift/Beschriftung abtrennen: nur der höchste zusammenhängende Zeilenblock sind die Icons
        rr = runs(band.sum(axis=1) > 0, min_gap=4, min_len=3)
        top = max(rr, key=lambda r: r[1] - r[0]); y0c, y1c = y0 + top[0], y0 + top[1]
        sub = m[y0c:y1c]
        cols = []
        for g in range(16, 1, -1):  # größte Lücke, die genau die erwartete Spaltenzahl ergibt
            cols = runs(sub.sum(axis=0) > 0, min_gap=g, min_len=30)
            if len(cols) == len(names): break
        if len(cols) != len(names): print('Spalten', len(cols), 'erwartet', len(names), cols); sys.exit('Spaltenzahl stimmt nicht')
        for (cx0, cx1), name in zip(cols, names):
            ys = np.where(sub[:, cx0:cx1].any(axis=1))[0]
            im = cut(img, bg, (cx0, y0c + ys.min(), cx1, y0c + ys.max() + 1))
            if im is None: sys.exit('leer: ' + name)
            im.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=90, method=6); n += 1
    print('OK', n, 'Sprites ->', os.path.abspath(OUT))

if __name__ == '__main__': main()
