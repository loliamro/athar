"""
Athar asset pack builder (reproducible).

Usage:
  python scripts/build_assets.py <acquisition_dir>

<acquisition_dir> must contain:
  naqsh/<collection>/*.svg   CC0 ornaments from github.com/Omaraldeek3/naqsh-svg-studio (public/assets)
  src/*.jpg + src/meta.json  photographs from Wikimedia Commons (licence per file in meta.json)

Writes everything to assets/dune/ and assets/dune/manifest.json.
No third-party code is executed: Naqsh SVGs are read as text, checked, and recoloured.
"""
import json, math, os, random, re, sys, hashlib
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ACQ = sys.argv[1]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'assets', 'dune')

# ---------------------------------------------------------------- palette
P = {'vermilion': '#ED432B', 'ultramarine': '#2538D9', 'saffron': '#F3C43D',
     'ivory': '#F5EFE3', 'ink': '#191919', 'date': '#425D43'}
PAIRS = [('ink', 'ivory'), ('ultramarine', 'ivory'), ('vermilion', 'ivory'), ('date', 'saffron'),
         ('ink', 'saffron'), ('ultramarine', 'saffron'), ('vermilion', 'saffron'), ('date', 'ivory')]
manifest = []


def rgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def add(path, kind, use, source='Original, made for Athar', author='Athar team (Team SDG)', license='CC0-1.0 (Athar original)'):
    manifest.append({'path': 'assets/dune/' + path.replace('\\', '/'), 'kind': kind, 'use': use,
                     'source': source, 'author': author, 'license': license})


def write(path, text):
    full = os.path.join(OUT, path); os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, 'w', encoding='utf-8').write(text)


# ================================================================= 1. PHOTO TREATMENTS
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
    g = ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=2).convert('1')  # Floyd-Steinberg dither
    return ImageOps.colorize(g.convert('L'), rgb(P[ink]), rgb(P[paper]))


def riso(im, a, b, paper='ivory'):
    """Two-ink overprint with a slight registration offset, like a risograph."""
    g = ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=1)
    w, h = g.size
    base = Image.new('RGB', (w, h), rgb(P[paper]))
    for ink, shift, gamma in ((a, (0, 0), 1.0), (b, (5, 3), 1.6)):
        mask = ImageOps.invert(g).point(lambda v: int(255 * (v / 255) ** gamma))
        layer = Image.new('RGB', (w, h), rgb(P[ink]))
        base = Image.composite(Image.blend(base, layer, 1), base, mask.transform((w, h), Image.AFFINE, (1, 0, -shift[0], 0, 1, -shift[1])).point(lambda v: int(v * .82)))
    return base.filter(ImageFilter.UnsharpMask(1, 60))


PHOTO_PLAN = {  # photo -> treatments (kind, args)
    'liwa-fort': [('duotone', ('ultramarine', 'ivory')), ('halftone', ('ink', 'saffron'))],
    'liwa-fort-night': [('duotone', ('ink', 'saffron'))],
    'empty-quarter': [('duotone', ('vermilion', 'ivory')), ('riso', ('vermilion', 'ultramarine'))],
    'oasis-palms': [('duotone', ('date', 'saffron')), ('threshold', ('date', 'ivory'))],
    'oasis-road': [('halftone', ('ultramarine', 'ivory'))],
    'liwa-sunset': [('riso', ('vermilion', 'saffron')), ('duotone', ('ink', 'vermilion'))],
    'palm-grove-a': [('duotone', ('date', 'ivory'))],
    'palm-grove-b': [('halftone', ('date', 'saffron'))],
    'sadu-majlis': [('duotone', ('vermilion', 'ivory')), ('threshold', ('ink', 'ivory'))],
    'camel-race-liwa': [('riso', ('ultramarine', 'vermilion')), ('halftone', ('ink', 'ivory'))],
    'sand-race': [('duotone', ('ink', 'ivory'))],
    'dates-festival': [('duotone', ('vermilion', 'saffron')), ('halftone', ('vermilion', 'ivory'))],
    'road-to-moreeb': [('threshold', ('ultramarine', 'saffron'))],
    'liwa-satellite': [('duotone', ('date', 'ivory'))],
    'liwa-modis': [('halftone', ('ink', 'ivory')), ('duotone', ('ultramarine', 'saffron'))],
    'life-in-desert': [('riso', ('date', 'vermilion'))],
}
FN = {'duotone': duotone, 'halftone': halftone, 'threshold': threshold, 'riso': riso}


def build_photos():
    meta = json.load(open(os.path.join(ACQ, 'src', 'meta.json'), encoding='utf-8'))
    os.makedirs(os.path.join(OUT, 'photo'), exist_ok=True)
    for slug, plan in PHOTO_PLAN.items():
        src = Image.open(os.path.join(ACQ, 'src', slug + '.jpg')).convert('RGB')
        src.thumbnail((1100, 1100), Image.LANCZOS)
        m = meta[slug]
        for kind, args in plan:
            out = FN[kind](src, *args)
            name = f'photo/{slug}-{kind}-{args[0]}.webp'
            out.save(os.path.join(OUT, name), 'WEBP', quality=78, method=6)
            add(name, 'photo-treatment', f'{kind} of "{m["title"][5:]}" for editorial layouts',
                source=m['source'], author=m['author'], license=m['license'] + ' (treated: adaptation)')


# ================================================================= 2. ATHAR WEAVE (original, Sadu-informed)
# Research basis: Al Sadu is a warp-faced plain weave with narrow bands of geometric designs in rhythmic
# repetition and symmetry (UNESCO). Named designs include Asnan Al Khail (horse teeth), grain, tree and a
# chain of overlapping rings that signifies unity. This system re-builds those STRUCTURES on a warp grid;
# it does not reproduce any specific historic textile.
def band(kind, y, h, W, fg, bg, alt):
    s = f'<rect x="0" y="{y}" width="{W}" height="{h}" fill="{bg}"/>'
    u = h  # unit size follows band height
    if kind == 'teeth':  # Asnan Al Khail
        n = int(max(4, W // u)); step = W / n
        s += ''.join(f'<path d="M{i*step:.1f} {y+h}L{(i+.5)*step:.1f} {y}L{(i+1)*step:.1f} {y+h}Z" fill="{fg}"/>' for i in range(n))
    elif kind == 'teeth2':  # mirrored teeth, two inks
        n = int(max(4, W // u)); step = W / n
        s += ''.join(f'<path d="M{i*step:.1f} {y}L{(i+.5)*step:.1f} {y+h/2}L{(i+1)*step:.1f} {y}Z" fill="{fg}"/><path d="M{i*step:.1f} {y+h}L{(i+.5)*step:.1f} {y+h/2}L{(i+1)*step:.1f} {y+h}Z" fill="{alt}"/>' for i in range(n))
    elif kind == 'grain':
        c = max(3, h / 4); n = int(W // (c * 2))
        for r in range(int(h // (c * 2)) or 1):
            off = c if r % 2 else 0
            s += ''.join(f'<rect x="{i*c*2+off:.1f}" y="{y+r*c*2+c/2:.1f}" width="{c:.1f}" height="{c:.1f}" fill="{fg}"/>' for i in range(n))
    elif kind == 'diamond':
        n = int(max(3, W // (u * 1.4))); step = W / n
        for i in range(int(n)):
            cx, cy = (i + .5) * step, y + h / 2
            for k, col in ((1, fg), (.62, bg), (.32, alt)):
                s += f'<path d="M{cx-step/2*k:.1f} {cy}L{cx} {cy-h/2*k:.1f}L{cx+step/2*k:.1f} {cy}L{cx} {cy+h/2*k:.1f}Z" fill="{col}"/>'
    elif kind == 'rings':  # chain of overlapping rings: unity of the group
        r = h * .36; n = int(W // (r * 1.4)) + 1
        s += ''.join(f'<circle cx="{i*r*1.4+r:.1f}" cy="{y+h/2:.1f}" r="{r:.1f}" fill="none" stroke="{fg}" stroke-width="{max(1.5,h*.08):.1f}"/>' for i in range(n))
    elif kind == 'step':
        n = int(max(4, W // u)); step = W / n; q = h / 3
        d = f'M0 {y+h}' + ''.join(f'V{y+h-q*((i%3)+1):.1f}H{(i+1)*step:.1f}' for i in range(n)) + f'V{y+h}Z'
        s += f'<path d="{d}" fill="{fg}"/>'
    elif kind == 'tree':
        n = int(max(3, W // (u * 1.2))); step = W / n
        for i in range(int(n)):
            cx = (i + .5) * step
            s += f'<path d="M{cx} {y+h*.08}L{cx+step*.32:.1f} {y+h*.42}H{cx-step*.32:.1f}Z" fill="{fg}"/><path d="M{cx} {y+h*.36}L{cx+step*.4:.1f} {y+h*.78}H{cx-step*.4:.1f}Z" fill="{fg}"/><rect x="{cx-step*.05:.1f}" y="{y+h*.78:.1f}" width="{step*.1:.1f}" height="{h*.18:.1f}" fill="{alt}"/>'
    elif kind == 'warp':  # fine warp stripes
        n = int(W // 4)
        s += ''.join(f'<rect x="{i*4}" y="{y}" width="2" height="{h}" fill="{fg if i%3 else alt}"/>' for i in range(n))
    return s


KINDS = ['teeth', 'teeth2', 'grain', 'diamond', 'rings', 'step', 'tree', 'warp']


def weave(seed, W=480, H=480, inks=None):
    """Symmetric band sequence like a Sadu strip: build half, mirror it. Two or three inks plus ground."""
    rnd = random.Random(seed)
    if not inks:
        ground = rnd.choice(['ivory', 'ivory', 'ink', 'saffron'])
        others = [k for k in P if k != ground]
        inks = [P[ground]] + [P[k] for k in rnd.sample(others, 3)]
    if len(inks) < 3: inks = (inks * 3)[:3]
    ground, ink1, ink2 = inks[0], inks[1], inks[2]
    kinds = rnd.sample(KINDS, 3)
    half, y = [], 0
    while y < H / 2:
        h = rnd.choice([8, 12, 18, 26, 36])
        k = rnd.random()
        if k < .3: half.append(('space', h))
        elif k < .45: half.append(('line', 4))
        else: half.append((rnd.choice(kinds), h))
        y += half[-1][1]
    seq = half + half[::-1]
    scale = H / sum(h for _, h in seq)
    parts, y = [f'<rect width="{W}" height="{H}" fill="{ground}"/>'], 0.0
    for i, (kind, h) in enumerate(seq):
        h = h * scale
        fg, alt = (ink1, ink2) if i % 2 else (ink2, ink1)
        if kind == 'line': parts.append(f'<rect x="0" y="{y:.1f}" width="{W}" height="{h:.1f}" fill="{ink1}"/>')
        elif kind != 'space': parts.append(band(kind, round(y, 1), round(h, 1), W, fg, ground, alt))
        y += h
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" shape-rendering="crispEdges">{"".join(parts)}</svg>'


def build_weave():
    names = ['majlis', 'liwa-noon', 'moreeb-dusk', 'harvest', 'gathering', 'caravan', 'horse-teeth', 'grain-road',
             'ring-chain', 'date-season', 'coast', 'night-loom', 'festival', 'keepers', 'family', 'summer-x3',
             'spring-x2', 'autumn-x2', 'winter-x1', 'dhafrawi']
    for i, n in enumerate(names):
        seed = int(hashlib.md5(n.encode()).hexdigest()[:8], 16)
        W, H = (480, 160) if i % 3 == 2 else (480, 480)
        write(f'weave/weave-{n}.svg', weave(seed, W, H))
        add(f'weave/weave-{n}.svg', 'athar-weave', 'Band pattern for identities, strips and transitions (Sadu-informed, original)')


# ================================================================= 3. GEOMETRY (Naqsh CC0, recoloured)
def recolor(svg, inks):
    cols = list(dict.fromkeys(re.findall(r'#[0-9a-fA-F]{6}', svg)))
    lum = lambda c: sum(v * w for v, w in zip(rgb(c), (.2126, .7152, .0722)))
    order = sorted(cols, key=lum, reverse=True)
    for i, c in enumerate(order):
        svg = svg.replace(c, P['ivory'] if i == 0 else inks[(i - 1) % len(inks)])
    svg = re.sub(r'opacity="\.[0-4]\d*"', 'opacity=".85"', svg)
    return re.sub(r'<title>.*?</title>', '', svg, flags=re.S)


def build_geometry():
    picks = []
    for col, n in (('islamic', 14), ('rosettes', 8), ('patterns', 4), ('dividers', 4)):
        files = sorted(os.listdir(os.path.join(ACQ, 'naqsh', col)))
        picks += [(col, f) for f in files[::max(1, len(files) // n)][:n]]
    for i, (col, f) in enumerate(picks):
        svg = open(os.path.join(ACQ, 'naqsh', col, f), encoding='utf-8').read()
        assert '<script' not in svg.lower() and 'foreignobject' not in svg.lower()
        a, b = PAIRS[i % len(PAIRS)]
        inks = [P[a], P[PAIRS[(i + 3) % len(PAIRS)][0]]]
        name = f'geometry/geo-{i+1:02d}-{col}.svg'
        write(name, recolor(svg, inks))
        add(name, 'geometry', 'Recoloured modular geometry for location identities and editorial blocks',
            source=f'https://github.com/Omaraldeek3/naqsh-svg-studio/blob/main/public/assets/{col}/{f}',
            author='Naqsh SVG Studio (Omaraldeek3)', license='CC0-1.0 (recoloured)')


# ================================================================= 4. SYMBOLS (brand + navigation)
SYM = {
    'athar-mark': '<path d="M8 40c10-10 20-16 32-16s20 6 32 16" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><ellipse cx="30" cy="18" rx="5" ry="8" transform="rotate(-20 30 18)"/><ellipse cx="48" cy="10" rx="5" ry="8" transform="rotate(-20 48 10)"/>',
    'trace': '<ellipse cx="28" cy="46" rx="9" ry="14" transform="rotate(-18 28 46)"/><ellipse cx="52" cy="24" rx="9" ry="14" transform="rotate(-18 52 24)"/>',
    'shot': '<path d="M8 22h14l6-10h24l6 10h14v46H8z" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><rect x="28" y="30" width="24" height="24" transform="rotate(45 40 42)"/>',
    'oasis': '<path d="M38 70V36h4v34z"/><path d="M40 36C30 24 16 24 8 32c12-4 22 0 32 4zm0 0c10-12 24-12 32-4-12-4-22 0-32 4zm0 0c-4-16-14-24-26-24 10 4 18 12 26 24zm0 0c4-16 14-24 26-24-10 4-18 12-26 24z"/>',
    'ride': '<path d="M40 6 12 18v20c0 18 12 30 28 38 16-8 28-20 28-38V18z" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><path d="M28 40l8 8 16-18" fill="none" stroke="currentColor" stroke-width="6"/>',
    'pouch': '<path d="M26 16h28l-6-10H32zM24 20c-8 12-12 22-12 32 0 12 10 22 22 22h12c12 0 22-10 22-22 0-10-4-20-12-32z"/>',
    'cup': '<path d="M22 8h36v20a18 18 0 0 1-36 0z"/><rect x="36" y="46" width="8" height="14"/><rect x="24" y="62" width="32" height="8"/>',
    'atlas': '<path d="M8 16l20-8 24 8 20-8v56l-20 8-24-8-20 8z" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><path d="M28 8v56M52 16v56" stroke="currentColor" stroke-width="6"/>',
    'profile': '<circle cx="40" cy="26" r="14"/><path d="M12 72c2-16 14-24 28-24s26 8 28 24z"/>',
    'fort': '<path d="M10 72V30h8V18h8v12h8V18h12v12h8V18h8v12h8v42H50V56a10 10 0 0 0-20 0v16z"/>',
    'dune': '<circle cx="58" cy="22" r="10"/><path d="M4 70c10-22 24-34 40-34s28 12 32 34z"/>',
    'palm': '<path d="M38 72V40h4v32z"/><path d="M40 40C30 28 14 28 6 36c12-4 24 0 34 4zm0 0c10-12 26-12 34-4-12-4-24 0-34 4zm0 0c-4-16-14-24-26-24 10 4 18 12 26 24zm0 0c4-16 14-24 26-24-10 4-18 12-26 24z"/>',
    'falcon': '<path d="M26 72c0-18 4-28 14-36-10 0-18-6-18-18 8 4 16 4 22 0 10 0 18 8 18 18 0 6-4 10-8 14l8 22z"/><path d="M52 18l10 2-8 4z"/>',
    'dhow': '<path d="M10 54h60l-8 12H18z"/><path d="M40 8v44h-4V10zM42 12l20 34H42z"/><path d="M4 74c6-4 12-4 18 0s12 4 18 0 12-4 18 0 12 4 18 0v4H4z"/>',
    'season': '<circle cx="40" cy="40" r="30" fill="none" stroke="currentColor" stroke-width="6"/><path d="M40 10v30h30" fill="none" stroke="currentColor" stroke-width="6"/>',
}


def build_symbols():
    for n, body in SYM.items():
        write(f'symbols/{n}.svg', f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" fill="currentColor">{body}</svg>')
        add(f'symbols/{n}.svg', 'symbol', f'Brand/navigation symbol "{n}" on an 80-unit grid')


# ================================================================= 5. MASKS (objectBoundingBox clip paths)
MASKS = {
    'arch': 'M0,1V.42C0,.19.22,0,.5,0S1,.19,1,.42V1Z',
    'teeth-top': 'M0,.08' + ''.join(f'L{(i+.5)/12:.4f},0L{(i+1)/12:.4f},.08' for i in range(12)) + 'V1H0Z',
    'step': 'M0,1V.3H.2V.15H.4V0H.6V.15H.8V.3H1V1Z',
    'ticket': 'M0,0H.42A.08.06,0,0,0,.58,0H1V1H.58A.08.06,0,0,0,.42,1H0Z',
    'sun': 'M0,1V.5A.5.5,0,0,1,1,.5V1Z',
    'dune-edge': 'M0,.12C.2,0,.35,.02,.5,.08S.8,.16,1,.04V1H0Z',
    'split': 'M0,0H1V.7L0,1Z',
    'diamond': 'M.5,0L1,.5L.5,1L0,.5Z',
    'notch': 'M0,0H.86L1,.14V1H.14L0,.86Z',
    'tall-arch': 'M.12,1V.3A.38.3,0,0,1,.88,.3V1Z',
}


def build_masks():
    for n, d in MASKS.items():
        write(f'masks/{n}.svg', f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" width="200" height="200"><clipPath id="{n}" clipPathUnits="objectBoundingBox"><path d="{d}"/></clipPath><path d="{d}" fill="#191919"/></svg>')
        add(f'masks/{n}.svg', 'mask', f'Photo mask "{n}" (clipPathUnits=objectBoundingBox)')


# ================================================================= 6. STAMPS (collectibles, ticket-based)
STAMPS = [  # id, ar, en, symbol, colours (ground, ink), weave seed, how earned
    ('ghaf', 'الغاف', 'Ghaf tree', 'palm', ('date', 'saffron'), 'first-trace', 'First trace'),
    ('oryx', 'المها', 'Arabian oryx', 'dune', ('ivory', 'ink'), 'moreeb', 'Trace at Tal Moreeb'),
    ('falcon', 'الصقر', 'Falcon', 'falcon', ('ultramarine', 'ivory'), 'falcon', 'Trace at Madinat Zayed'),
    ('dallah', 'الدلّة', 'Dallah', 'cup', ('saffron', 'ink'), 'dallah', 'Three traces'),
    ('sadu', 'السدو', 'Sadu', 'season', ('vermilion', 'ivory'), 'sadu', 'Enter a Shot'),
    ('camel', 'الناقة', 'Camel', 'trace', ('ink', 'saffron'), 'camel', 'Back on time from a ride'),
    ('gazelle', 'الغزال', 'Sand gazelle', 'dune', ('saffron', 'vermilion'), 'gazelle', 'Summer trace'),
    ('dhow', 'السفينة', 'Dhow', 'dhow', ('ultramarine', 'saffron'), 'dhow', 'Trace at Mirfa'),
    ('fort', 'حصن ليوا', 'Liwa Fort', 'fort', ('vermilion', 'ivory'), 'fort', 'Place stamp'),
    ('moreeb', 'تل مريب', 'Tal Moreeb', 'dune', ('saffron', 'ink'), 'moreeb2', 'Place stamp'),
    ('farms', 'مزارع الرطب', 'Date farms', 'palm', ('date', 'ivory'), 'farms', 'Place stamp'),
    ('madinat', 'مدينة زايد', 'Madinat Zayed', 'falcon', ('ink', 'ivory'), 'madinat', 'Place stamp'),
    ('mirfa', 'المرفأ', 'Mirfa coast', 'dhow', ('ultramarine', 'ivory'), 'mirfa', 'Place stamp'),
    ('winter', 'الشتاء', 'Winter ×1', 'season', ('ivory', 'ultramarine'), 'winter', 'Season stamp'),
    ('spring', 'الربيع', 'Spring ×2', 'season', ('date', 'saffron'), 'spring', 'Season stamp'),
    ('summer', 'الصيف', 'Summer ×3', 'season', ('vermilion', 'saffron'), 'summer', 'Season stamp'),
    ('autumn', 'الخريف', 'Autumn ×2', 'season', ('saffron', 'date'), 'autumn', 'Season stamp'),
    ('dhafrawi', 'ظفراوي', 'Four Seasons Seal', 'athar-mark', ('ink', 'saffron'), 'dhafrawi', 'Trace in all four seasons'),
    ('keeper', 'حارس', 'Keeper', 'fort', ('date', 'saffron'), 'keeper', 'Local keeper of a place'),
    ('safe', 'بالسلامة', 'Safe rider', 'ride', ('ultramarine', 'saffron'), 'safe', 'Five safe rides'),
]


def stamp_svg(sid, ar, en, sym, cols, seed, how, no):
    g, ink = P[cols[0]], P[cols[1]]
    strip = weave(int(hashlib.md5(seed.encode()).hexdigest()[:8], 16), 240, 48, [P['ink'], P['ivory'], P['vermilion'], P['saffron']]).replace('<svg', '<svg x="20" y="218" width="200" height="40" preserveAspectRatio="none"', 1)
    perf = ''.join(f'<circle cx="{x}" cy="0" r="6"/><circle cx="{x}" cy="300" r="6"/>' for x in range(10, 240, 22)) + ''.join(f'<circle cx="0" cy="{y}" r="6"/><circle cx="240" cy="{y}" r="6"/>' for y in range(12, 300, 22))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300" width="240" height="300">'
            f'<defs><mask id="p-{sid}"><rect width="240" height="300" fill="#fff"/><g fill="#000">{perf}</g></mask></defs>'
            f'<g mask="url(#p-{sid})"><rect width="240" height="300" fill="{g}"/>'
            f'<rect x="12" y="12" width="216" height="276" fill="none" stroke="{ink}" stroke-width="2"/>'
            f'<g transform="translate(140 28) scale(1.05)" fill="{ink}" color="{ink}">{SYM[sym]}</g>'
            f'<text x="24" y="58" font-family="IBM Plex Mono, monospace" font-size="12" fill="{ink}">No. {no:02d}</text>'
            f'<text x="24" y="80" font-family="IBM Plex Mono, monospace" font-size="10" fill="{ink}" opacity=".8">ATHAR · أثر</text>'
            f'<text x="216" y="168" text-anchor="end" font-family="Reem Kufi, sans-serif" font-weight="700" font-size="44" fill="{ink}">{ar}</text>'
            f'<text x="24" y="200" font-family="Bricolage Grotesque, sans-serif" font-weight="700" font-size="17" fill="{ink}">{en}</text>'
            f'{strip}<text x="24" y="282" font-family="IBM Plex Mono, monospace" font-size="9.5" fill="{ink}">{how.upper()}</text></g></svg>')


def build_stamps():
    for i, s in enumerate(STAMPS, 1):
        write(f'stamps/stamp-{s[0]}.svg', stamp_svg(*s, i))
        add(f'stamps/stamp-{s[0]}.svg', 'stamp', f'Collectible stamp "{s[2]}" earned by: {s[6]}')


# ================================================================= 7. EDITORIAL ELEMENTS
def build_editorial():
    E = {
        'rule-teeth': weave(11, 480, 12, [P['ink'], P['ivory']]),
        'rule-grain': f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 12">{band("grain",0,12,480,P["ink"],P["ivory"],P["ink"])}</svg>',
        'rule-rings': f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 24">{band("rings",0,24,480,P["vermilion"],P["ivory"],P["ink"])}</svg>',
        'quote-ar': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 60"><text x="40" y="52" text-anchor="middle" font-family="Reem Kufi" font-size="72" fill="#ED432B">«</text></svg>',
        'arrow-both': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 24"><path d="M2 12h116M14 2 2 12l12 10M106 2l12 10-12 10" fill="none" stroke="#191919" stroke-width="3"/></svg>',
        'folio': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40"><rect width="120" height="40" fill="#191919"/><text x="10" y="26" font-family="IBM Plex Mono" font-size="14" fill="#F5EFE3">NO. 001</text><text x="112" y="27" text-anchor="end" font-family="Reem Kufi" font-size="16" fill="#F3C43D">العدد</text></svg>',
        'season-ring': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">' + ''.join(f'<path d="M40 40L{40+36*math.cos(math.radians(a))} {40+36*math.sin(math.radians(a))}A36 36 0 0 1 {40+36*math.cos(math.radians(a+90))} {40+36*math.sin(math.radians(a+90))}Z" fill="{c}"/>' for a, c in zip((-90, 0, 90, 180), ('#2538D9', '#425D43', '#ED432B', '#F3C43D'))) + '<circle cx="40" cy="40" r="16" fill="#F5EFE3"/></svg>',
        'coord-tag': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 28"><rect width="160" height="28" fill="none" stroke="#191919" stroke-width="2"/><text x="8" y="19" font-family="IBM Plex Mono" font-size="12" fill="#191919">23.13°N 53.77°E</text></svg>',
        'multiplier-x3': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#ED432B"/><text x="40" y="56" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="44" fill="#F5EFE3">×3</text></svg>',
        'hours-bar': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 16">' + ''.join(f'<rect x="{i*10}" y="0" width="8" height="16" fill="{"#191919" if i<16 else "#F3C43D"}"/>' for i in range(24)) + '</svg>',
        'divider-teeth-v': weave(5, 16, 320, [P['ultramarine'], P['ivory']]),
        'caption-mark': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" fill="#191919"/><rect x="8" y="8" width="8" height="8" fill="#F3C43D" transform="rotate(45 12 12)"/></svg>',
        'numeral-frame': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="4" y="4" width="92" height="92" fill="none" stroke="#191919" stroke-width="4"/><path d="M4 30h92M30 4v92" stroke="#191919" stroke-width="2"/></svg>',
        'bilingual-rule': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 24"><path d="M0 12h120M200 12h120" stroke="#191919" stroke-width="2"/><text x="160" y="17" text-anchor="middle" font-family="Reem Kufi" font-size="14" fill="#191919">أثر · ATHAR</text></svg>',
        'registration': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="10" fill="none" stroke="#191919" stroke-width="2"/><path d="M20 0v40M0 20h40" stroke="#191919" stroke-width="2"/></svg>',
    }
    for n, svg in E.items():
        write(f'editorial/{n}.svg', svg)
        add(f'editorial/{n}.svg', 'editorial', f'Editorial element "{n}"')


# ================================================================= 8. EMPTY STATES
EMPTY = [
    ('no-traces', 'الريح هادية', 'The wind is calm. Be the first trace here.', 'moreeb-dusk'),
    ('no-rewards', 'الصرّة فاضية', 'Your pouch is empty. Leave a trace to earn grains.', 'grain-road'),
    ('no-shots', 'ما في لقطات', 'No entries this week. Yours could open the round.', 'festival'),
    ('no-follow', 'ما تابعت أحد', 'Follow a keeper and their places show here.', 'keepers'),
    ('offline', 'بدون إنترنت', 'Offline in the dunes. Saved traces still work.', 'night-loom'),
    ('no-palm', 'ما في نخلة', 'Adopt a palm in Liwa to start your oasis.', 'date-season'),
    ('no-family', 'العائلة', 'Invite family to grow the oasis together.', 'family'),
    ('no-ride', 'لا طلعة', 'No ride in progress. Check in before the dunes.', 'caravan'),
    ('no-results', 'ما لقينا', 'Nothing matches. Try another word.', 'gathering'),
    ('season-end', 'نهاية الموسم', 'The season closed. The Cup moves to Liwa.', 'summer-x3'),
]


def build_empty():
    for n, ar, en, seed in EMPTY:
        strip = weave(int(hashlib.md5(seed.encode()).hexdigest()[:8], 16), 360, 120).replace('<svg', '<svg x="0" y="0" width="360" height="120"', 1)
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" width="360" height="260"><rect width="360" height="260" fill="#F5EFE3"/>{strip}'
               f'<text x="340" y="182" text-anchor="end" font-family="Reem Kufi" font-weight="700" font-size="40" fill="#191919">{ar}</text>'
               f'<text x="20" y="226" font-family="Bricolage Grotesque" font-size="15" fill="#191919">{en}</text></svg>')
        write(f'empty/{n}.svg', svg)
        add(f'empty/{n}.svg', 'empty-state', f'Empty state: {en}')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    build_photos(); build_weave(); build_geometry(); build_symbols(); build_masks(); build_stamps(); build_editorial(); build_empty()
    for n, use in (('weave-reveal', 'Bands weave in row by row'), ('stamp-press', 'Collectible stamp pressed onto the page'),
                   ('kinetic-bilingual', 'Arabic and English headline exchange without breaking joined letters'),
                   ('wind-erase', 'A trace fades as the wind passes'), ('pattern-unfold', 'Location identity unfolds from its band')):
        manifest.append({'path': f'assets/dune/motion.css#{n}', 'kind': 'motion-study', 'use': use, 'source': 'Original', 'author': 'Athar team (Team SDG)', 'license': 'CC0-1.0 (Athar original)'})
    for fam in ('ReemKufi', 'IBMPlexSansArabic', 'BricolageGrotesque', 'IBMPlexMono'):
        manifest.append({'path': f'assets/fonts/{fam}/', 'kind': 'font', 'use': 'Self-hosted typeface', 'source': 'Google Fonts', 'author': 'see OFL.txt', 'license': 'OFL-1.1'})
    json.dump(manifest, open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    from collections import Counter
    print(len(manifest), dict(Counter(m['kind'] for m in manifest)))
