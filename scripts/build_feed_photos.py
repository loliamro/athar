"""
Athar feed photographs: applies the original Athar treatments (same algorithms as scripts/build_assets.py:
duotone, halftone, threshold, riso; same palette) to the licensed Al Dhafra photographs in assets/photo-plain/dhafra/.
Usage:  python scripts/build_feed_photos.py
Only some photographs are treated on purpose: the feed is mostly natural photography with Athar's prints among it.
Treated files are adaptations under the same licence as the source (see assets/photo-plain/dhafra/CREDITS.md).
"""
import math, os
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'assets', 'photo-plain', 'dhafra')
OUT = os.path.join(ROOT, 'assets', 'dune', 'photo')
P = {'vermilion': '#ED432B', 'ultramarine': '#2538D9', 'saffron': '#F3C43D', 'ivory': '#F5EFE3', 'ink': '#191919', 'date': '#425D43'}
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

def duotone(im, dark, light):
    g = ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=1)
    return ImageOps.colorize(g, rgb(P[dark]), rgb(P[light]))

def halftone(im, ink, paper, cell=9, angle=15):
    g = ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=2)
    w, h = g.size
    big = Image.new('RGB', (w * 2, h * 2), rgb(P[paper])); d = ImageDraw.Draw(big)
    rad = math.radians(angle); c, s = math.cos(rad), math.sin(rad)
    diag = int(math.hypot(w, h)) + cell
    for gy in range(-diag, diag, cell):
        for gx in range(-diag, diag, cell):
            x = gx * c - gy * s + w / 2; y = gx * s + gy * c + h / 2
            if 0 <= x < w and 0 <= y < h:
                v = 1 - g.getpixel((int(x), int(y))) / 255
                r = (cell * 0.72) * math.sqrt(v)
                if r > .4: d.ellipse([2 * (x - r), 2 * (y - r), 2 * (x + r), 2 * (y + r)], fill=rgb(P[ink]))
    return big.resize((w, h), Image.LANCZOS)

def threshold(im, ink, paper):
    g = ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=2).convert('1')
    return ImageOps.colorize(g.convert('L'), rgb(P[ink]), rgb(P[paper]))

def riso(im, a, b, paper='ivory'):
    g = ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=1)
    w, h = g.size
    base = Image.new('RGB', (w, h), rgb(P[paper]))
    for ink, shift, gamma in ((a, (0, 0), 1.0), (b, (5, 3), 1.6)):
        mask = ImageOps.invert(g).point(lambda v: int(255 * (v / 255) ** gamma))
        layer = Image.new('RGB', (w, h), rgb(P[ink]))
        base = Image.composite(Image.blend(base, layer, 1), base, mask.transform((w, h), Image.AFFINE, (1, 0, -shift[0], 0, 1, -shift[1])).point(lambda v: int(v * .82)))
    return base.filter(ImageFilter.UnsharpMask(1, 60))

FN = {'duotone': duotone, 'halftone': halftone, 'threshold': threshold, 'riso': riso}
PLAN = {
    'delma-sunrise': [('duotone', ('vermilion', 'ivory'))],
    'dune-sunset-walker': [('duotone', ('vermilion', 'saffron'))],
    'tal-moreeb-dunes': [('riso', ('vermilion', 'ultramarine'))],
    'delma-port-dhows': [('duotone', ('ultramarine', 'ivory'))],
    'liwa-fort-courtyard': [('duotone', ('ultramarine', 'saffron'))],
    'liwa-bazaar': [('halftone', ('ink', 'ivory'))],
    'dhafeer-palms': [('halftone', ('date', 'saffron'))],
    'liwa-road-dune': [('halftone', ('ultramarine', 'ivory'))],
    'liwa-fort-arch': [('threshold', ('ink', 'ivory'))],
    'delma-rocky-shore': [('riso', ('ultramarine', 'vermilion'))],
    'date-grove-aerial': [('riso', ('date', 'vermilion'))],
    'liwa-oasis-palms-view': [('duotone', ('date', 'saffron'))],
    'sadu-weaving-women': [('duotone', ('vermilion', 'ivory'))],
}
for slug, plan in PLAN.items():
    src = Image.open(os.path.join(SRC, slug + '.jpg')).convert('RGB')
    src.thumbnail((900, 900), Image.LANCZOS)
    for kind, args in plan:
        name = f'dhafra-{slug}-{kind}-{args[0]}.webp'
        FN[kind](src, *args).save(os.path.join(OUT, name), 'WEBP', quality=78, method=6)
        print(name)
