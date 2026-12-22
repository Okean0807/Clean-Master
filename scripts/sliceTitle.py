#!/usr/bin/env python3
"""v1.72: konvertiert assets_raw/title/hero_{mobile,desktop}.{png,jpg} -> public/assets/title/*.webp (Breite 720 / 1600, Qualität 82)."""
import os
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '..'); S = os.path.join(R, 'assets_raw', 'title'); O = os.path.join(R, 'public', 'assets', 'title'); os.makedirs(O, exist_ok=True)
for name, w in (('hero_mobile', 720), ('hero_desktop', 1600)):
    p = next((os.path.join(S, name + e) for e in ('.png', '.jpg') if os.path.exists(os.path.join(S, name + e))), None)
    if not p: raise SystemExit('fehlt: ' + name)
    im = Image.open(p).convert('RGB'); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    dst = os.path.join(O, name + '.webp'); im.save(dst, 'WEBP', quality=82, method=6); print(name, im.size, os.path.getsize(dst) // 1024, 'KB')
