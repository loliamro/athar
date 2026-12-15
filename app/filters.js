// Athar photo filters. Each one redraws the photograph pixel by pixel in Athar's own palette, the way the editorial
// photographs in assets/dune/photo were made (duotone, riso, halftone); none is a colour layer over the picture.
//   ATHAR_FILTERS.render(img, name, maxSide) -> canvas      names: original, red, ultramarine, desert, editorial
(() => {
  const INK = [25, 25, 25], IVORY = [245, 239, 227], VERM = [237, 67, 43], ULTRA = [37, 56, 217], SAFF = [243, 196, 61];
  const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // a three-stop map: shadows -> middle colour -> highlights, with a contrast curve on the way
  const tritone = (lo, mid, hi) => l => l < .5 ? mix(lo, mid, l * 2) : mix(mid, hi, (l - .5) * 2);
  const curve = (l, k) => 1 / (1 + Math.exp(-k * (l - .5)));   // s-curve
  const norm = (l, k) => { const a = curve(0, k), b = curve(1, k); return (curve(l, k) - a) / (b - a); };
  let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  function base(img, maxSide) {
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height, s = Math.min(1, maxSide / Math.max(w0, h0));
    const c = document.createElement('canvas'); c.width = Math.round(w0 * s); c.height = Math.round(h0 * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c;
  }
  function eachPixel(c, f) {
    const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) { const o = f(p[i], p[i + 1], p[i + 2], (i / 4) % c.width, Math.floor(i / 4 / c.width)); p[i] = o[0]; p[i + 1] = o[1]; p[i + 2] = o[2]; }
    g.putImageData(d, 0, 0); return c;
  }
  const F = {
    original: c => c,
    // red: Athar's vermilion duotone, ink shadows and ivory highlights, strong contrast
    red: c => { const map = tritone(INK, VERM, IVORY); return eachPixel(c, (r, g, b) => map(norm(lum(r, g, b) / 255, 7))); },
    // ultramarine: riso print, blue ink on ivory paper, with paper grain and slight misregistration of the ink
    ultramarine: c => {
      seed = 7; const map = tritone([18, 24, 90], ULTRA, IVORY), w = c.width, src = c.getContext('2d').getImageData(0, 0, w, c.height).data;
      return eachPixel(c, (r, g, b, x, y) => { const j = (Math.min(y + 2, c.height - 1) * w + Math.min(x + 2, w - 1)) * 4;   // ink lands a little off
        const l = norm((lum(r, g, b) * .7 + lum(src[j], src[j + 1], src[j + 2]) * .3) / 255, 6) + (rnd() - .5) * .08; return map(Math.max(0, Math.min(1, l))); });
    },
    // desert: a warm grade, lifted sand-coloured shadows, saffron highlights, film grain and a soft vignette
    desert: c => {
      seed = 3; const w = c.width, h = c.height;
      return eachPixel(c, (r, g, b, x, y) => {
        let l = lum(r, g, b) / 255; const dx = x / w - .5, dy = y / h - .5, vig = 1 - Math.min(.45, (dx * dx + dy * dy) * 1.3);
        let o = [r * 1.08 + 18, g * .98 + 8, b * .72];                     // warmer, less blue
        o = mix(o, mix([120, 84, 52], SAFF, l), .28);                       // sand in the shadows, saffron in the light
        const n = (rnd() - .5) * 22;
        return o.map(v => Math.max(0, Math.min(255, v * vig + n)));
      });
    },
    // editorial: an ink halftone on ivory, dots sized by darkness, like Athar's printed pages
    editorial: c => {
      const w = c.width, h = c.height, g = c.getContext('2d'), src = g.getImageData(0, 0, w, h).data, cell = Math.max(5, Math.round(Math.max(w, h) / 150));
      g.fillStyle = `rgb(${IVORY})`; g.fillRect(0, 0, w, h); g.fillStyle = `rgb(${INK})`;
      for (let y = 0; y < h; y += cell) for (let x = (y / cell) % 2 ? cell / 2 : 0; x < w; x += cell) {
        const j = (Math.min(h - 1, Math.round(y + cell / 2)) * w + Math.min(w - 1, Math.round(x + cell / 2))) * 4;
        const dark = 1 - norm(lum(src[j], src[j + 1], src[j + 2]) / 255, 5), r = Math.sqrt(dark) * cell * .62;
        if (r > .4) { g.beginPath(); g.arc(x + cell / 2, y + cell / 2, r, 0, 7); g.fill(); }
      }
      return c;
    },
  };
  const NAMES = {original: ['Original', 'الأصل'], red: ['Red', 'أحمر'], ultramarine: ['Ultramarine', 'لازوردي'], desert: ['Desert', 'صحراء'], editorial: ['Editorial', 'تحريري']};
  window.ATHAR_FILTERS = {NAMES, render: (img, name = 'original', maxSide = 1080) => (F[name] || F.original)(base(img, maxSide))};
})();
