// Athar location stamps: one original emblem per place, two art-directed stamps each
//   A: a perforated editorial postage stamp      B: a round passport seal with curved lettering
// Drawn on a transparent canvas with the page's own fonts, so they stay sharp over any filter and can be exported as PNG.
// Places are towns, islands and festivals of Al Dhafra. Coordinates are approximate town centres, used only to
// suggest a place on this phone; they are never published and never count as a visit (only a Seal does).
//   ATHAR_STAMPS.PLACES, .draw(placeId, variant 'a'|'b', {ink:'dark'|'light', date, px}) -> canvas, .nearest(lat, lon)
(() => {
  const C = {ink: '#191919', ivory: '#F5EFE3', v: '#ED432B', u: '#2538D9', s: '#F3C43D', d: '#425D43'};
  // [id, English, Arabic, region line, accent, approx lat, lon, emblem, band]
  const RAW = [
    ['liwa', 'Liwa', 'ليوا', 'Al Dhafra', 'v', 23.13, 53.77, 'oasis', 'sadu'],
    ['moreeb', 'Tal Moreeb', 'تل مرعب', 'Liwa · Al Dhafra', 'v', 22.98, 54.07, 'peak', 'chev'],
    ['madinat-zayed', 'Madinat Zayed', 'مدينة زايد', 'Al Dhafra', 'u', 23.68, 53.70, 'arches', 'dots'],
    ['mirfa', 'Mirfa', 'المرفأ', 'Al Dhafra coast', 'u', 24.10, 53.53, 'dhow', 'waves'],
    ['ghayathi', 'Ghayathi', 'غياثي', 'Al Dhafra', 'd', 23.84, 52.80, 'ghaf', 'sadu'],
    ['ruwais', 'Ruwais', 'الرويس', 'Al Dhafra coast', 'u', 24.11, 52.73, 'lights', 'waves'],
    ['sila', 'Sila', 'السلع', 'The far west · Al Dhafra', 'v', 24.03, 51.77, 'sunset', 'chev'],
    ['delma', 'Delma Island', 'جزيرة دلما', 'Al Dhafra · the Gulf', 'u', 24.50, 52.31, 'pearl', 'waves'],
    ['dhafra-festival', 'Al Dhafra Festival', 'مهرجان الظفرة', 'Madinat Zayed', 's', 23.68, 53.70, 'camel', 'sadu'],
    ['liwa-festival', 'Liwa International Festival', 'مهرجان ليوا الدولي', 'Tal Moreeb · Liwa', 'v', 22.98, 54.07, 'race', 'chev'],
    ['date-festival', 'Liwa Date Festival', 'مهرجان ليوا للرطب', 'Liwa', 's', 23.13, 53.77, 'dates', 'dots'],
    ['date-farms', 'Date farms', 'مزارع النخيل', 'Liwa · Al Dhafra', 'd', null, null, 'rows', 'sadu'],
    ['khairat', 'Al Khairat House', 'بيت الخيرات', 'Madinat Zayed · Al Dhafra', 'v', 23.6618, 53.7324, 'storehouse', 'sadu'],   // a real shop; coordinates from its public Google Maps listing
    ['dhafra', 'Al Dhafra', 'الظفرة', 'United Arab Emirates', 'v', null, null, 'dunes', 'sadu'],
  ];
  const PLACES = RAW.map(([id, en, ar, region, accent, lat, lon, emblem, band]) => ({id, en, ar, region, accent, lat, lon, emblem, band}));
  const byId = Object.fromEntries(PLACES.map(p => [p.id, p]));
  // a participating business gets its own stamp from its name (the emblem follows its kind)
  function business(id, name, kind) { const p = {id: 'biz:' + id, en: name, ar: '', region: 'Al Dhafra', accent: 'v', emblem: kind === 'farm' ? 'rows' : 'dunes', band: 'sadu', biz: true}; byId[p.id] = p; return p; }

  // ---------- emblems, drawn in a 200 x 200 box ----------
  const L = (g, pts) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); };
  function palm(g, x, y, h, lean = 0) {
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * .6, y - h * .5, x + lean, y - h); g.stroke();
    const tx = x + lean, ty = y - h;
    for (const [a, l] of [[-2.6, .55], [-2.1, .6], [-1.5, .45], [-1.0, .6], [-.5, .55], [-3.0, .4], [.1, .4]]) {
      const ex = tx + Math.cos(a) * h * l, ey = ty + Math.sin(a) * h * l * .55 + h * .22 * Math.abs(Math.cos(a));
      g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * h * l * .55, ty + Math.sin(a) * h * l * .7 - 6, ex, ey); g.stroke();
    }
  }
  function waves(g, y, n = 3, gap = 12, x0 = 20, x1 = 180, amp = 5) {
    for (let k = 0; k < n; k++) { g.beginPath(); for (let x = x0; x <= x1; x += 2) { const yy = y + k * gap + Math.sin((x + k * 9) / 9) * amp; x === x0 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); }
  }
  const EMB = {
    oasis(g, a) { // Liwa: the sun over the crescent of dunes, two palms, the oasis water
      g.fillStyle = a; g.beginPath(); g.arc(142, 58, 22, 0, 7); g.fill();
      g.beginPath(); g.moveTo(10, 150); g.bezierCurveTo(60, 104, 110, 120, 190, 140); g.stroke();
      g.beginPath(); g.moveTo(10, 172); g.bezierCurveTo(70, 140, 130, 150, 190, 168); g.stroke();
      palm(g, 62, 150, 70, -8); palm(g, 92, 142, 52, 10);
      g.save(); g.lineWidth *= .7; g.beginPath(); g.ellipse(120, 186, 46, 7, 0, 0, 7); g.stroke(); g.restore();
    },
    peak(g, a) { // Tal Moreeb: the great dune, its elevation lines, the climb
      g.beginPath(); g.moveTo(8, 186); g.bezierCurveTo(70, 180, 92, 40, 118, 32); g.bezierCurveTo(140, 60, 160, 150, 192, 186); g.closePath(); g.fillStyle = a; g.fill();
      g.save(); g.globalCompositeOperation = 'destination-out'; g.lineWidth *= .55;
      for (let k = 1; k <= 4; k++) { g.beginPath(); g.moveTo(8 + k * 16, 186); g.bezierCurveTo(70 + k * 8, 182, 96 + k * 3, 52 + k * 26, 118, 32 + k * 30); g.stroke(); }
      g.restore();
      g.save(); g.setLineDash([5, 6]); g.beginPath(); g.moveTo(186, 194); g.bezierCurveTo(150, 170, 150, 90, 118, 32); g.stroke(); g.restore();
      L(g, [118, 32, 118, 8]); g.stroke(); g.fillStyle = g.strokeStyle;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) g.fillRect(118 + i * 7, 8 + j * 7, 7, 7);
      g.strokeRect(118, 8, 21, 14);
    },
    arches(g, a) { // Madinat Zayed: a colonnade of arches under an eight-point star
      const star = (cx, cy, r) => { g.beginPath(); for (let i = 0; i < 16; i++) { const rr = i % 2 ? r * .58 : r, t = i * Math.PI / 8 - Math.PI / 2; g.lineTo(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr); } g.closePath(); };
      star(100, 40, 24); g.fillStyle = a; g.fill();
      L(g, [14, 182, 186, 182]); g.stroke(); L(g, [14, 92, 186, 92]); g.stroke();
      for (let i = 0; i < 5; i++) { const x = 22 + i * 32; g.beginPath(); g.moveTo(x, 182); g.lineTo(x, 132); g.quadraticCurveTo(x + 2, 108, x + 13, 100); g.quadraticCurveTo(x + 24, 108, x + 26, 132); g.lineTo(x + 26, 182); g.stroke(); }
    },
    dhow(g, a) { // Mirfa: the dhow, its lateen sail, the sea
      g.fillStyle = a; g.beginPath(); g.moveTo(98, 24); g.quadraticCurveTo(150, 70, 166, 118); g.lineTo(80, 118); g.quadraticCurveTo(96, 80, 98, 24); g.fill();
      L(g, [100, 18, 100, 126]); g.stroke();
      g.beginPath(); g.moveTo(26, 120); g.lineTo(178, 116); g.quadraticCurveTo(170, 142, 140, 146); g.lineTo(52, 146); g.quadraticCurveTo(34, 138, 26, 120); g.closePath(); g.stroke();
      waves(g, 164, 3, 11, 12, 188, 4);
    },
    ghaf(g, a) { // Ghayathi: the ghaf tree that holds the sand
      g.fillStyle = a; for (const [x, y, r] of [[64, 74, 26], [96, 58, 32], [134, 70, 28], [80, 96, 22], [120, 96, 24], [150, 92, 18], [46, 96, 16]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      g.beginPath(); g.moveTo(96, 176); g.quadraticCurveTo(92, 140, 100, 104); g.moveTo(98, 140); g.quadraticCurveTo(80, 124, 70, 104); g.moveTo(100, 130); g.quadraticCurveTo(122, 118, 132, 100); g.stroke();
      g.beginPath(); g.moveTo(8, 186); g.bezierCurveTo(60, 168, 140, 168, 192, 186); g.stroke();
    },
    lights(g, a) { // Ruwais: a coast of lights at night
      g.fillStyle = a; for (const [x, h] of [[54, 96], [84, 126], [116, 108], [146, 80]]) { g.fillRect(x - 5, 150 - h, 10, h); g.beginPath(); g.arc(x, 150 - h - 9, 5, 0, 7); g.fill(); }
      for (const [x, y] of [[30, 34], [172, 46], [120, 22], [64, 18]]) { g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fillStyle = g.strokeStyle; g.fill(); }
      L(g, [10, 150, 190, 150]); g.stroke(); waves(g, 166, 2, 12, 10, 190, 3);
    },
    sunset(g, a) { // Sila: the last sunset of the country, over the sea
      g.save(); g.beginPath(); g.rect(0, 0, 200, 124); g.clip(); g.fillStyle = a; g.beginPath(); g.arc(100, 124, 70, 0, 7); g.fill();
      g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 5; k++) g.fillRect(0, 70 + k * 11, 200, 3 + k * 1.2); g.restore();
      L(g, [8, 124, 192, 124]); g.stroke(); waves(g, 140, 3, 13, 14, 186, 3);
      g.beginPath(); g.moveTo(40, 30); g.lineTo(14, 30); g.moveTo(22, 22); g.lineTo(14, 30); g.lineTo(22, 38); g.stroke();
    },
    pearl(g, a) { // Delma: the ribbed pearl shell, a strand of pearls, the diver's weight
      const bx = 78, by = 170, R = 74;
      g.beginPath(); g.moveTo(bx - 16, by); for (let i = 0; i <= 12; i++) { const t = Math.PI + i / 12 * Math.PI, r = R + (i % 2 ? -6 : 4); g.lineTo(bx + Math.cos(t) * r, by - 10 + Math.sin(t) * r * .95); } g.lineTo(bx + 16, by); g.closePath(); g.stroke();
      for (let i = 1; i < 12; i += 2) { const t = Math.PI + i / 12 * Math.PI; L(g, [bx, by - 4, bx + Math.cos(t) * (R - 10), by - 10 + Math.sin(t) * (R - 10) * .95]); g.stroke(); }
      g.strokeRect(bx - 16, by - 2, 32, 10);
      g.fillStyle = a; for (let i = 0; i < 6; i++) { const t = i / 5, x = 150 + Math.sin(t * 3) * 18, y = 92 + t * 76; g.beginPath(); g.arc(x, y, 8 - i * .6, 0, 7); g.fill(); }
      g.save(); g.setLineDash([3, 5]); L(g, [176, 8, 176, 58]); g.stroke(); g.restore(); g.fillStyle = g.strokeStyle; g.fillRect(170, 58, 12, 14);
      waves(g, 22, 2, 9, 12, 150, 3);
    },
    camel(g, a) { // Al Dhafra Festival: a camel in profile under the festival rosette, its saddle cloth in colour
      g.save(); g.fillStyle = a; g.beginPath(); for (let i = 0; i < 24; i++) { const r = i % 2 ? 11 : 19, t = i * Math.PI / 12; g.lineTo(44 + Math.cos(t) * r, 30 + Math.sin(t) * r); } g.closePath(); g.fill(); g.restore();
      const ink = g.strokeStyle; g.fillStyle = ink;
      g.beginPath(); g.moveTo(36, 100); g.bezierCurveTo(40, 84, 52, 74, 64, 70); g.bezierCurveTo(72, 48, 94, 46, 102, 66);
      g.bezierCurveTo(108, 78, 116, 82, 124, 78); g.bezierCurveTo(134, 72, 138, 56, 142, 44); g.bezierCurveTo(144, 36, 152, 32, 162, 34);
      g.lineTo(176, 40); g.bezierCurveTo(181, 44, 179, 51, 172, 51); g.lineTo(160, 51); g.bezierCurveTo(152, 53, 150, 62, 148, 72);
      g.bezierCurveTo(144, 88, 140, 100, 130, 108); g.bezierCurveTo(118, 116, 72, 118, 54, 112); g.bezierCurveTo(44, 110, 38, 106, 36, 100); g.closePath(); g.fill();
      g.save(); g.lineWidth *= 1.5; for (const [x0, x1, k] of [[58, 54, 140], [68, 70, 142], [116, 112, 140], [126, 130, 142]]) { g.beginPath(); g.moveTo(x0, 108); g.lineTo((x0 + x1) / 2 + 2, k); g.lineTo(x1, 176); g.stroke(); } g.restore();
      g.beginPath(); g.moveTo(37, 98); g.quadraticCurveTo(28, 108, 32, 124); g.stroke();
      g.fillStyle = a; g.beginPath(); g.moveTo(70, 66); g.lineTo(104, 70); g.lineTo(100, 98); g.lineTo(72, 98); g.closePath(); g.fill();
      g.fillStyle = ink; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(74 + i * 7, 98); g.lineTo(77.5 + i * 7, 90); g.lineTo(81 + i * 7, 98); g.fill(); }
      g.beginPath(); g.arc(164, 40, 2.4, 0, 7); g.fillStyle = C.ivory; g.fill();
      L(g, [14, 178, 186, 178]); g.stroke();
    },
    race(g, a) { // Liwa International Festival: the dune, a climb in an arc, the speed of it
      g.fillStyle = a; g.beginPath(); g.moveTo(10, 186); g.bezierCurveTo(70, 182, 110, 60, 150, 56); g.bezierCurveTo(172, 70, 180, 150, 192, 186); g.closePath(); g.fill();
      g.save(); g.setLineDash([7, 6]); g.beginPath(); g.moveTo(20, 150); g.bezierCurveTo(60, 70, 120, 20, 176, 30); g.stroke(); g.restore();
      for (let k = 0; k < 4; k++) { L(g, [8, 64 + k * 10, 44 - k * 6, 64 + k * 10]); g.stroke(); }
      g.beginPath(); g.arc(176, 30, 6, 0, 7); g.fillStyle = g.strokeStyle; g.fill();
    },
    dates(g, a) { // Liwa Date Festival: a heavy cluster of dates under a frond
      g.beginPath(); g.moveTo(20, 40); g.quadraticCurveTo(100, 0, 184, 36); g.stroke();
      for (let i = 0; i < 9; i++) { const x = 30 + i * 18; g.beginPath(); g.moveTo(x, 26 - Math.sin(i / 8 * Math.PI) * 14); g.lineTo(x - 6, 54 - Math.sin(i / 8 * Math.PI) * 8); g.stroke(); }
      L(g, [100, 22, 100, 72]); g.stroke();
      g.fillStyle = a; const rows = [5, 6, 6, 5, 4, 3, 2];
      rows.forEach((n, r) => { for (let i = 0; i < n; i++) { const x = 100 + (i - (n - 1) / 2) * 17, y = 84 + r * 16; L(g, [100, 72, x, y - 8]); g.save(); g.lineWidth *= .4; g.stroke(); g.restore(); g.beginPath(); g.ellipse(x, y, 7, 9.5, 0, 0, 7); g.fill(); } });
    },
    rows(g, a) { // date farms: rows of palms running to the horizon
      L(g, [8, 112, 192, 112]); g.stroke();
      for (const [x, y, h] of [[30, 186, 74], [76, 176, 60], [114, 166, 48], [146, 156, 38], [172, 148, 30]]) palm(g, x, y, h, 4);
      g.save(); g.lineWidth *= .6; for (let k = 0; k < 4; k++) { L(g, [8, 192 - k * 2, 192, 150 + k * 10]); g.stroke(); } g.restore();
      g.fillStyle = a; g.beginPath(); g.arc(162, 44, 16, 0, 7); g.fill();
    },
    storehouse(g, a) { // Khairat House (بيت = house): a storehouse under sadu teeth, a door, sacks and crates
      g.fillStyle = a; g.beginPath(); g.arc(160, 44, 17, 0, 7); g.fill();
      L(g, [24, 186, 176, 186]); g.stroke();
      L(g, [34, 186, 34, 98, 166, 98, 166, 186]); g.stroke();
      const teeth = [34, 98]; for (let x = 34; x < 166; x += 22) teeth.push(x + 11, 80, x + 22, 98); L(g, teeth); g.stroke();
      g.beginPath(); g.moveTo(80, 186); g.lineTo(80, 140); g.arc(100, 140, 20, Math.PI, 0); g.lineTo(120, 186); g.stroke();
      g.save(); g.lineWidth *= .7; g.strokeRect(44, 152, 26, 34); L(g, [44, 169, 70, 169]); g.stroke();
      g.beginPath(); g.ellipse(139, 172, 15, 12, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(153, 177, 11, 9, 0, 0, 7); g.stroke(); g.restore();
    },
    dunes(g, a) { // Al Dhafra: dunes under a sadu sun
      g.fillStyle = a; g.beginPath(); g.moveTo(100, 22); g.lineTo(126, 60); g.lineTo(74, 60); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(100, 98); g.lineTo(126, 60); g.lineTo(74, 60); g.closePath(); g.stroke();
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(8, 124 + k * 22); g.bezierCurveTo(60, 96 + k * 22, 120, 140 + k * 18, 192, 112 + k * 24); g.stroke(); }
    },
  };
  // a band of Athar ornament under the name
  function band(g, kind, x, y, w, h, col, acc) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = col; g.strokeStyle = col;
    if (kind === 'sadu') { for (let i = 0; i * h < w; i++) { g.fillStyle = i % 3 === 1 ? acc : col; g.beginPath(); g.moveTo(x + i * h, y + h); g.lineTo(x + i * h + h / 2, y); g.lineTo(x + i * h + h, y + h); g.fill(); } }
    else if (kind === 'chev') { g.lineWidth = h / 5; for (let i = -1; i * h < w; i++) { L(g, [x + i * h, y + h * .8, x + i * h + h / 2, y + h * .2, x + i * h + h, y + h * .8]); g.stroke(); } }
    else if (kind === 'waves') { g.lineWidth = h / 6; g.beginPath(); for (let t = 0; t <= w; t += 2) { const yy = y + h / 2 + Math.sin(t / h * 2.4) * h * .3; t ? g.lineTo(x + t, yy) : g.moveTo(x, yy); } g.stroke(); }
    else { for (let i = 0; i * h < w; i++) { g.fillStyle = i % 4 === 2 ? acc : col; g.beginPath(); g.arc(x + i * h + h / 2, y + h / 2, h * .28, 0, 7); g.fill(); } }
    g.restore();
  }
  // ink wear: a stamp is pressed, not printed
  function wear(g, w, h, seed) {
    let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    g.save(); g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < w * h / 900; i++) { g.globalAlpha = .25 + r() * .6; g.beginPath(); g.arc(r() * w, r() * h, .6 + r() * 2.2 * (w / 1000), 0, 7); g.fill(); }
    g.restore();
  }
  const hash = t => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1;
  const fmtDate = d => d.toLocaleDateString('en-GB', {day: '2-digit', month: 'short', year: 'numeric'}).toUpperCase();
  const arDigits = t => String(t).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  function fitText(g, text, font, max, size) { let s = size; g.font = font.replace('%', s); while (g.measureText(text).width > max && s > 10) { s -= 2; g.font = font.replace('%', s); } return s; }

  // A: a perforated postage stamp, editorial
  function drawA(p, o) {
    const W = 800, H = 1000, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const ink = o.ink === 'light' ? C.ivory : C.ink, acc = C[p.accent] || C.v, lw = 9;
    g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
    // perforated edge: a frame with round bites taken out of it
    const m = 26, r = 13;
    g.fillRect(m, m, W - 2 * m, H - 2 * m);
    g.save(); g.globalCompositeOperation = 'destination-out';
    for (let x = m; x <= W - m + 1; x += 2 * r + 6) for (const y of [m, H - m]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    for (let y = m; y <= H - m + 1; y += 2 * r + 6) for (const x of [m, W - m]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillRect(m + 22, m + 22, W - 2 * m - 44, H - 2 * m - 44);
    g.restore();
    const x0 = m + 52, x1 = W - m - 52, y0 = m + 52, fy = H - m - 54;
    g.lineWidth = 3; L(g, [x0, fy - 36, x1, fy - 36]); g.stroke();
    g.font = '500 24px "IBM Plex Mono"'; g.textAlign = 'left'; g.fillText(o.date || '', x0, fy);
    g.textAlign = 'right'; g.font = '700 34px "Reem Kufi"'; g.fillStyle = acc; g.fillText('أثر', x1, fy + 4); g.fillStyle = ink;
    g.font = '800 24px "Bricolage Grotesque"'; g.fillText('athar', x1 - 64, fy);
    let y = fy - 60;
    g.textAlign = 'left'; g.font = '500 24px "IBM Plex Mono"'; g.fillText(p.region.toUpperCase(), x0, y); y -= 40;
    const s2 = fitText(g, p.en.toUpperCase(), '800 %px "Bricolage Grotesque"', x1 - x0, 56); g.fillText(p.en.toUpperCase(), x0, y); y -= s2 * .95 + 14;
    if (p.ar) { g.textAlign = 'right'; g.direction = 'rtl'; const s1 = fitText(g, p.ar, '700 %px "Reem Kufi"', x1 - x0, 118); g.fillText(p.ar, x1, y); y -= s1 * 1.05 + 8; g.direction = 'ltr'; }
    y -= 30; band(g, p.band, x0, y, x1 - x0, 30, ink, acc);
    const room = y - 26 - y0, es = Math.min((x1 - x0) / 200, room / 200);
    g.save(); g.translate(x0 + ((x1 - x0) - 200 * es) / 2, y0 + (room - 200 * es) / 2); g.scale(es, es); g.lineWidth = lw / es; EMB[p.emblem](g, acc); g.restore();
    wear(g, W, H, hash(p.id + 'a'));
    return cv;
  }
  // B: a round passport seal
  function drawB(p, o) {
    const S = 1000, cv = document.createElement('canvas'); cv.width = S; cv.height = S; const g = cv.getContext('2d'), c = S / 2;
    const ink = o.ink === 'light' ? C.ivory : C.ink, acc = C[p.accent] || C.v;
    g.strokeStyle = ink; g.fillStyle = ink; g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = 14; g.beginPath(); g.arc(c, c, 474, 0, 7); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.arc(c, c, 448, 0, 7); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.arc(c, c, 330, 0, 7); g.stroke();
    // teeth of the seal ring
    g.save(); g.lineWidth = 4; for (let i = 0; i < 120; i++) { const t = i / 120 * Math.PI * 2; L(g, [c + Math.cos(t) * 452, c + Math.sin(t) * 452, c + Math.cos(t) * 466, c + Math.sin(t) * 466]); g.stroke(); } g.restore();
    // curved English along the top, region along the bottom (Latin letters can be set one by one; Arabic stays whole)
    const arc = (text, r, mid, size, weight, inside) => {
      g.font = `${weight} ${size}px "Bricolage Grotesque"`; const sp = size * .14; let total = 0; const ws = [...text].map(ch => { const w = g.measureText(ch).width + sp; total += w; return w; });
      let a = mid - (inside ? -1 : 1) * total / r / 2;
      [...text].forEach((ch, i) => { const half = ws[i] / 2 / r; a += (inside ? -1 : 1) * half; g.save(); g.translate(c + Math.cos(a) * r, c + Math.sin(a) * r); g.rotate(a + (inside ? -Math.PI / 2 : Math.PI / 2)); g.textAlign = 'center'; g.fillText(ch, 0, inside ? size * .35 : size * .35); g.restore(); a += (inside ? -1 : 1) * half; });
    };
    let en = p.en.toUpperCase(); let es = 64; g.font = `800 ${es}px "Bricolage Grotesque"`; while (g.measureText(en).width * 1.14 > 2.6 * 390 && es > 34) { es -= 4; g.font = `800 ${es}px "Bricolage Grotesque"`; }
    arc(en, 390, -Math.PI / 2, es, 800, false);
    arc((p.region + ' · ' + (o.date || '')).toUpperCase(), 392, Math.PI / 2, 30, 600, true);
    // two small stars where the words part
    for (const t of [Math.PI * .02, Math.PI * .98]) { g.save(); g.translate(c + Math.cos(t) * 390, c + Math.sin(t) * 390); g.fillStyle = acc; g.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? 7 : 16, tt = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(tt) * rr, Math.sin(tt) * rr); } g.fill(); g.restore(); }
    // the emblem in the heart of the seal, the Arabic name across it
    g.save(); g.beginPath(); g.arc(c, c, 322, 0, 7); g.clip();
    g.save(); g.translate(c - 220, c - 300); g.scale(2.2, 2.2); g.lineWidth = 4.6; EMB[p.emblem](g, acc); g.restore(); g.restore();
    if (p.ar) {
      g.textAlign = 'center'; g.direction = 'rtl'; const s = fitText(g, p.ar, '700 %px "Reem Kufi"', 520, 120);
      const tw = g.measureText(p.ar).width, by = c + 238;
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillRect(c - tw / 2 - 26, by - s * .92, tw + 52, s * 1.2); g.restore();
      g.fillStyle = ink; g.fillText(p.ar, c, by); g.direction = 'ltr';
    }
    else { g.textAlign = 'center'; const s = fitText(g, p.en, '800 %px "Bricolage Grotesque"', 520, 72), tw = g.measureText(p.en).width, by = c + 230;
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillRect(c - tw / 2 - 24, by - s * .9, tw + 48, s * 1.15); g.restore(); g.fillStyle = ink; g.fillText(p.en, c, by); }
    g.font = '700 30px "Reem Kufi"'; g.textAlign = 'center'; g.fillStyle = acc; g.fillText('أثر · athar', c, c + 300);
    wear(g, S, S, hash(p.id + 'b'));
    return cv;
  }
  let fontsP = null;
  const fonts = () => fontsP || (fontsP = Promise.all(['700 40px "Reem Kufi"', '800 40px "Bricolage Grotesque"', '600 40px "Bricolage Grotesque"', '500 20px "IBM Plex Mono"'].map(f => document.fonts.load(f, 'أثر Athar'))).catch(() => {}));
  function draw(id, variant = 'a', o = {}) { const p = byId[id] || byId.dhafra; o = {date: fmtDate(o.when || new Date()), ...o}; return variant === 'b' ? drawB(p, o) : drawA(p, o); }
  function nearest(lat, lon) {
    let best = null, bd = 1e9;
    for (const p of PLACES) { if (p.lat == null) continue; const d = Math.hypot(p.lat - lat, (p.lon - lon) * Math.cos(lat * Math.PI / 180)) * 111; if (d < bd) { bd = d; best = p; } }
    return bd < 40 ? best : null;     // more than 40 km from every town: no suggestion
  }
  window.ATHAR_STAMPS = {PLACES, byId, business, draw, fonts, nearest, fmtDate, arDigits};
})();
