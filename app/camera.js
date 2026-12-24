// The Athar story camera: one screen. Take or choose a photo, pick the place, a filter and the place's stamp, then post,
// save or share a 9:16 picture. Filters redraw the photograph itself (app/filters.js); the stamp is drawn on its own
// layer above the filter (app/stamps.js), so it stays sharp and is never filtered. Nothing leaves the phone here.
//   openCamera({place})   window.ATHAR_CAM.compose() -> canvas (for tests)
(() => {
  const W = 1080, H = 1920, SAFE_TOP = 250, SAFE_BOT = 380;
  const AR = () => typeof LANG !== 'undefined' && LANG === 'ar';
  const L = (en, ar) => AR() ? ar : en;
  const $ = s => document.querySelector(s);
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  // the five places of the posts map, as stamps
  const FROM_PLACE = {fort: 'liwa', moreeb: 'moreeb', farm: 'date-farms', falcon: 'madinat-zayed', mirfa: 'mirfa', 'khairat-house': 'khairat'};
  const TO_PLACE = Object.fromEntries(Object.entries(FROM_PLACE).map(([a, b]) => [b, a]));
  let S = null, S_here = null;   // the state of the open camera; the stamp of the place you just sealed

  // ---------- the photograph: where its subject is (a light saliency map: where the detail and contrast are) ----------
  function focus(img) {
    const n = 48, c = document.createElement('canvas'), w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    c.width = n; c.height = Math.max(8, Math.round(n * h0 / w0)); const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height).data, lum = i => .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2];
    const E = new Float32Array(c.width * c.height); let sx = 0, sy = 0, st = 0;
    for (let y = 1; y < c.height - 1; y++) for (let x = 1; x < c.width - 1; x++) {
      const i = (y * c.width + x) * 4, e = Math.abs(lum(i + 4) - lum(i - 4)) + Math.abs(lum(i + c.width * 4) - lum(i - c.width * 4));
      E[y * c.width + x] = e; const wgt = e * e; sx += x * wgt; sy += y * wgt; st += wgt;
    }
    return {fx: st ? sx / st / c.width : .5, fy: st ? sy / st / c.height : .5, E, ew: c.width, eh: c.height};
  }
  // cover the 9:16 frame, centred on the subject (then the person can drag it)
  function fitPhoto() {
    const img = S.img, w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height, k = Math.max(W / w0, H / h0);
    S.ph = {k, w: w0 * k, h: h0 * k}; S.ph.x = clampX(W / 2 - S.foc.fx * S.ph.w); S.ph.y = clampY(H / 2 - S.foc.fy * S.ph.h);
  }
  const clampX = x => Math.min(0, Math.max(W - S.ph.w, x)), clampY = y => Math.min(0, Math.max(H - S.ph.h, y));
  // how busy the picture is under a rectangle of the frame (to keep a stamp off the subject)
  function busy(x, y, w, h) {
    const f = S.foc; let t = 0, n = 0;
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {
      const px = x + (i + .5) * w / 6, py = y + (j + .5) * h / 6, u = (px - S.ph.x) / S.ph.w, v = (py - S.ph.y) / S.ph.h;
      const ex = Math.min(f.ew - 1, Math.max(0, Math.round(u * f.ew))), ey = Math.min(f.eh - 1, Math.max(0, Math.round(v * f.eh)));
      t += f.E[ey * f.ew + ex]; n++;
    }
    return t / n;
  }
  // a balanced place for the stamp: the quietest corner inside the safe area for sharing
  // the part of the frame you can actually see on this screen, between the top bar and the controls
  function visibleBand() {
    let top = SAFE_TOP, bot = H - SAFE_BOT;
    try { const r = S.cv.getBoundingClientRect(), k = H / r.height, t = S.el.querySelector('.cm-top').getBoundingClientRect().bottom,
      e = S.el.querySelector('.cm-tools'), eb = e && e.offsetParent ? e.getBoundingClientRect().top : r.bottom;
      top = Math.max(top, (t - r.top) * k + 30); bot = Math.min(bot, (eb - r.top) * k - 30); } catch {}
    return bot - top > 300 ? [top, bot] : [SAFE_TOP, H - SAFE_BOT];
  }
  function suggest() {
    const [y0, y1] = visibleBand();
    let sw = S.st.w; const ratio = S.stamp.height / S.stamp.width; if (sw * ratio > (y1 - y0) * .8) sw = S.st.w = (y1 - y0) * .8 / ratio;
    const sh = sw * ratio, m = 70, opts = [
      [m + sw / 2, y0 + sh / 2], [W - m - sw / 2, y0 + sh / 2], [m + sw / 2, y1 - sh / 2], [W - m - sw / 2, y1 - sh / 2]];
    let best = opts[3], bv = 1e9;
    opts.forEach(([x, y], i) => { const v = busy(x - sw / 2, y - sh / 2, sw, sh) * (i === 3 ? .9 : 1); if (v < bv) { bv = v; best = [x, y]; } });
    S.st.x = best[0]; S.st.y = best[1]; S.st.r = -0.06;
  }

  // ---------- layers ----------
  function filtered() {
    const key = S.filter + ':' + S.src;
    if (S.fkey !== key) { S.fimg = S.filter === 'original' ? null : ATHAR_FILTERS.render(S.img, S.filter, 1920); S.fkey = key; }
    return S.fimg;
  }
  function stampCanvas() {
    const key = [S.place, S.variant, S.ink].join(':');
    if (S.skey !== key) { S.stamp = ATHAR_STAMPS.draw(S.place, S.variant, {ink: S.ink}); S.skey = key; }
    return S.stamp;
  }
  function compose(out, preview) {
    const g = out.getContext('2d'); g.clearRect(0, 0, W, H); g.fillStyle = '#191919'; g.fillRect(0, 0, W, H);
    if (!S.img) return out;
    g.drawImage(S.img, S.ph.x, S.ph.y, S.ph.w, S.ph.h);
    const f = filtered(); if (f) { g.save(); g.globalAlpha = S.amount; g.drawImage(f, S.ph.x, S.ph.y, S.ph.w, S.ph.h); g.restore(); }
    if (S.variant !== 'none') {
      const st = stampCanvas(), sw = S.st.w, sh = sw * st.height / st.width;
      g.save(); g.translate(S.st.x, S.st.y); g.rotate(S.st.r); g.globalAlpha = S.st.op; g.drawImage(st, -sw / 2, -sh / 2, sw, sh); g.restore();
      if (preview && S.sel) { g.save(); g.translate(S.st.x, S.st.y); g.rotate(S.st.r); g.setLineDash([18, 14]); g.lineWidth = 4; g.strokeStyle = '#F3C43D'; g.strokeRect(-sw / 2 - 16, -sh / 2 - 16, sw + 32, sh + 32); g.restore(); }
    }
    return out;
  }
  const draw = () => { if (S && S.cv) compose(S.cv, true); };

  // ---------- gestures: one finger moves (the stamp if you touch it, else the photo); two fingers resize and turn the stamp ----------
  function toStage(e) { const r = S.cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; }
  function onStamp(x, y) {
    if (S.variant === 'none') return false; const st = S.stamp, sw = S.st.w, sh = sw * st.height / st.width;
    const dx = x - S.st.x, dy = y - S.st.y, c = Math.cos(-S.st.r), s = Math.sin(-S.st.r), lx = dx * c - dy * s, ly = dx * s + dy * c;
    return Math.abs(lx) < sw / 2 + 30 && Math.abs(ly) < sh / 2 + 30;
  }
  function wire() {
    const ptr = new Map(); let start = null;
    S.cv.addEventListener('pointerdown', e => {
      if (!S.img) return; S.cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, toStage(e));
      if (ptr.size === 1) { const [x, y] = toStage(e), hit = onStamp(x, y); setSel(hit); start = {x, y, st: {...S.st}, ph: {...S.ph}, on: hit}; }
      else if (ptr.size === 2 && S.sel) { const [a, b] = [...ptr.values()]; start = {pinch: true, d: Math.hypot(a[0] - b[0], a[1] - b[1]), ang: Math.atan2(b[1] - a[1], b[0] - a[0]), st: {...S.st}}; }
    });
    S.cv.addEventListener('pointermove', e => {
      if (!ptr.has(e.pointerId) || !start) return; ptr.set(e.pointerId, toStage(e));
      if (start.pinch && ptr.size === 2) {
        const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        S.st.w = Math.min(W * .95, Math.max(140, start.st.w * d / start.d)); S.st.r = start.st.r + ang - start.ang; draw(); return;
      }
      const [x, y] = toStage(e);
      if (start.on) { const [y0, y1] = visibleBand(); S.st.x = Math.min(W - 40, Math.max(40, start.st.x + x - start.x)); S.st.y = Math.min(y1, Math.max(y0, start.st.y + y - start.y)); }   // never dragged out of sight
      else { S.ph.x = clampX(start.ph.x + x - start.x); S.ph.y = clampY(start.ph.y + y - start.y); }
      draw();
    });
    const up = e => { ptr.delete(e.pointerId); if (ptr.size === 0) start = null; };
    S.cv.addEventListener('pointerup', up); S.cv.addEventListener('pointercancel', up);
    // a mouse wheel or trackpad resizes the selected stamp on a computer
    S.cv.addEventListener('wheel', e => { if (!S.sel) return; e.preventDefault(); S.st.w = Math.min(W * .95, Math.max(140, S.st.w * (1 - e.deltaY / 600))); draw(); }, {passive: false});
  }
  function setSel(on) { S.sel = !!on && S.variant !== 'none'; $('#cm-adj').hidden = !S.sel; if (S.sel && S.tool !== 'stamp') tool('stamp'); draw(); }
  // one tool open at a time; tapping it again closes it
  function tool(t) { S.tool = S.tool === t ? null : t; ['filter', 'stamp', 'cap'].forEach(k => { $('#cm-p-' + k).hidden = S.tool !== k; });
    S.el.querySelectorAll('[data-tool]').forEach(b => { b.classList.toggle('on', b.dataset.tool === S.tool); b.setAttribute('aria-selected', b.dataset.tool === S.tool); }); }
  function mode(m) { S.mode = m; S.el.querySelectorAll('[data-mode]').forEach(b => { b.classList.toggle('on', b.dataset.mode === m); b.setAttribute('aria-checked', b.dataset.mode === m); });
    $('#cm-go').textContent = S.addTo ? L('Add my side', 'أضف زاويتي') : m === 'post' ? L('Publish post', 'انشر المنشور') : L('Share story', 'شارك القصة'); }

  // ---------- the screen ----------
  function placeName(id) { const p = ATHAR_STAMPS.byId[id]; return p ? (AR() && p.ar ? p.ar : p.en) : ''; }
  function shell() {
    const el = document.createElement('div'); el.className = 'cm'; el.setAttribute('translate', 'no'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', L('Story camera', 'كاميرا القصة'));
    el.innerHTML = `
      <div class="cm-stage"><video id="cm-v" playsinline muted autoplay></video><canvas id="cm-cv" width="${W}" height="${H}"></canvas>
        <div class="cm-empty" id="cm-empty"><b lang="ar">أثر</b><span>${L('Take a photo, or choose one', 'التقط صورة، أو اختر واحدة')}</span></div></div>
      <div class="cm-top">
        <button class="cm-x" id="cm-x" aria-label="${L('Close', 'إغلاق')}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <button class="cm-place" id="cm-place"><span class="mono">${L('PLACE', 'المكان')}</span><b id="cm-pname"></b></button>
        <a class="cm-998" href="tel:998" aria-label="${L('Call 998, ambulance', 'اتصل بـ998، الإسعاف')}">998</a>
      </div>
      <div class="cm-shoot" id="cm-shoot">
        <label class="cm-lib"><input type="file" accept="image/*" id="cm-lib" hidden><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14"/><path d="M3 16l5-5 4 4 3-3 6 6"/></svg><span>${L('Gallery', 'المعرض')}</span></label>
        <button class="cm-shut" id="cm-shut" aria-label="${L('Take the photo', 'التقط الصورة')}"><i></i></button>
        <button class="cm-lib" id="cm-flip"><svg viewBox="0 0 24 24"><path d="M4 8h4l2-3h4l2 3h4v11H4z"/><path d="M9 13a3 3 0 0 1 5.2-2M15 13a3 3 0 0 1-5.2 2"/></svg><span>${L('Flip', 'اقلب')}</span></button>
        <input type="file" accept="image/*" capture="environment" id="cm-cam" hidden>
        ${window.ATHAR_DEMO && ATHAR_DEMO.on ? `<button class="cm-words" id="cm-demo">${L('Use a demo photo', 'استخدم صورة تجريبية')}</button>` : ''}
      </div>
      <div class="cm-edit" id="cm-edit" hidden>
        <div class="cm-panel" id="cm-p-filter" hidden>
          <div class="cm-row cm-filters" id="cm-f" role="radiogroup" aria-label="${L('Filter', 'الفلتر')}"></div>
          <label class="cm-amt" id="cm-amt" hidden><span class="mono">${L('STRENGTH', 'القوة')}</span><input type="range" id="cm-amount" min="0.2" max="1" step="0.01" value="1"></label>
        </div>
        <div class="cm-panel" id="cm-p-stamp" hidden>
          <div class="cm-row" id="cm-stamps" role="radiogroup" aria-label="${L('Stamp', 'الختم')}"></div>
          <div class="cm-adj" id="cm-adj" hidden>
            <button id="cm-ink">${L('Light ink', 'حبر فاتح')}</button>
            <label><span class="mono">${L('INK', 'الحبر')}</span><input type="range" id="cm-op" min="0.35" max="1" step="0.01" value="1" aria-label="${L('Stamp opacity', 'شفافية الختم')}"></label>
            <button id="cm-reset">${L('Reset', 'إعادة')}</button>
          </div>
        </div>
        <div class="cm-panel" id="cm-p-cap" hidden>
          <input id="cm-cap" maxlength="200" dir="auto" placeholder="${L('A line about it (optional)', 'سطر عنه (اختياري)')}">
          <label class="cm-myst" id="cm-myst-l" hidden><input type="checkbox" id="cm-myst"> <span></span></label>
        </div>
        <div class="cm-tools" role="tablist">
          <button data-tool="filter" role="tab">${L('Filter', 'فلتر')}</button><button data-tool="stamp" role="tab">${L('Stamp', 'ختم')}</button><button data-tool="cap" role="tab">${L('Words', 'كلمات')}</button>
        </div>
        <div class="cm-go">
          <div class="cm-mode" id="cm-mode" role="radiogroup"><button data-mode="story" role="radio">${L('Story · 24 h', 'قصة · ٢٤ س')}</button><button data-mode="post" role="radio">${L('Post', 'منشور')}</button></div>
          <button class="cm-main" id="cm-go"></button>
          <button class="cm-more-b" id="cm-more-b" aria-label="${L('More', 'المزيد')}"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg></button>
        </div>
      </div>
      <div class="cm-more" id="cm-more" hidden><div class="cm-pin">
        <button id="cm-re">${L('Retake', 'أعد التصوير')}</button>
        <button id="cm-save">${L('Save the photo', 'احفظ الصورة')}</button>
        <button id="cm-share">${L('Share outside Athar', 'شارك خارج أثر')}</button>
        <button id="cm-png">${L('Save the stamp alone (PNG)', 'احفظ الختم وحده (PNG)')}</button>
        <button id="cm-aud-b">${L('Who sees my story', 'من يرى قصتي')}: <b id="cm-aud-n">${L('all my friends', 'كل أصحابي')}</b></button>
        <div class="cm-fr" id="cm-fr" hidden></div>
        <button class="cm-close-more" id="cm-more-x">${L('Done', 'تم')}</button></div></div>
      <div class="cm-places" id="cm-places" hidden></div>`;
    $('.app').appendChild(el); return el;
  }
  function renderStamps() {
    const opts = [['a', L('Stamp', 'طابع')], ['b', L('Seal', 'ختم')], ['none', L('None', 'بدون')]];
    $('#cm-stamps').innerHTML = opts.map(([v, t]) => `<button role="radio" aria-checked="${S.variant === v}" class="${S.variant === v ? 'on' : ''}" data-cm-v="${v}">${v === 'none' ? '<i class="cm-no"></i>' : '<canvas></canvas>'}<span>${t}</span></button>`).join('');
    document.querySelectorAll('#cm-stamps [data-cm-v]').forEach(b => {
      const c = b.querySelector('canvas'); if (c) { const st = ATHAR_STAMPS.draw(S.place, b.dataset.cmV, {ink: 'light'}); c.width = 96; c.height = 96 * st.height / st.width; c.getContext('2d').drawImage(st, 0, 0, c.width, c.height); }
      b.onclick = () => { const was = S.variant; S.variant = b.dataset.cmV; if (S.variant !== 'none') { stampCanvas(); if (was === 'none' || S.st.x == null) { S.st.w = S.variant === 'b' ? 400 : 360; suggest(); } } setSel(S.variant !== 'none'); renderStamps(); };
    });
  }
  function renderFilters() {
    const names = ATHAR_FILTERS.NAMES;
    $('#cm-f').innerHTML = Object.keys(names).map(k => `<button role="radio" aria-checked="${S.filter === k}" class="${S.filter === k ? 'on' : ''}" data-f="${k}"><canvas></canvas><span>${AR() ? names[k][1] : names[k][0]}</span></button>`).join('');
    document.querySelectorAll('#cm-f [data-f]').forEach(b => {
      const t = ATHAR_FILTERS.render(S.img, b.dataset.f, 120), c = b.querySelector('canvas'); c.width = t.width; c.height = t.height; c.getContext('2d').drawImage(t, 0, 0);
      b.onclick = () => { S.filter = b.dataset.f; S.amount = 1; $('#cm-amount').value = 1; $('#cm-amt').hidden = S.filter === 'original'; renderFilters(); draw(); };
    });
  }
  function setPlace(id, why) {
    S.place = id; $('#cm-pname').textContent = placeName(id); S.skey = null;
    if (S.img && S.variant !== 'none') { stampCanvas(); renderStamps(); draw(); }
    if (why && window.toast) toast(why);
  }
  function openPlaces() {
    const box = $('#cm-places');
    box.innerHTML = `<div class="cm-ph"><b>${L('Where are you?', 'أين أنت؟')}</b><button id="cm-near">${L('Suggest from my location', 'اقترح من موقعي')}</button></div>
      <p class="cm-note">${L('This is a tag for your picture. Only scanning a place’s Seal counts as a visit.', 'هذا وسم لصورتك. فقط مسح ختم المكان يُحسب زيارة.')}</p>
      <div class="cm-plist">${S_here && ATHAR_STAMPS.byId[S_here] ? `<button data-cm-p="${S_here}" class="${S_here === S.place ? 'on' : ''}"><b class="cm-here">${L('WHERE YOU SCANNED', 'حيث مسحت')}</b><span>${esc(ATHAR_STAMPS.byId[S_here].en)}</span></button>` : ''}${ATHAR_STAMPS.PLACES.map(p => `<button data-cm-p="${p.id}" class="${p.id === S.place ? 'on' : ''}"><b lang="ar">${esc(p.ar)}</b><span>${esc(p.en)}</span></button>`).join('')}</div>`;
    box.hidden = false;
    box.querySelectorAll('[data-cm-p]').forEach(b => b.onclick = () => { setPlace(b.dataset.cmP); box.hidden = true; });
    $('#cm-near').onclick = () => {
      if (!navigator.geolocation) return toast(L('Location is not available here', 'الموقع غير متاح هنا'));
      navigator.geolocation.getCurrentPosition(pos => {
        const p = ATHAR_STAMPS.nearest(pos.coords.latitude, pos.coords.longitude);   // used here only, never stored or sent
        if (!p) return toast(L('No Athar place near you. Choose one from the list.', 'لا مكان من أماكن أثر قريب منك. اختر من القائمة.'));
        setPlace(p.id, L(`Suggested: ${p.en}`, `اقتراح: ${p.ar}`)); box.hidden = true;
      }, () => toast(L('Location was not allowed. Choose from the list.', 'لم يُسمح بالموقع. اختر من القائمة.')), {timeout: 8000, maximumAge: 600000});
    };
  }
  async function startVideo() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
    try { S.stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: S.facing || 'environment', width: {ideal: 1920}, height: {ideal: 1080}}, audio: false}); }
    catch { return false; }
    if (!S) { S_stop(); return false; }
    const v = $('#cm-v'); v.srcObject = S.stream; await v.play().catch(() => {}); S.el.classList.add('live'); return true;
  }
  function S_stop() { if (S && S.stream) { S.stream.getTracks().forEach(t => t.stop()); S.stream = null; } }
  function useImage(img, src) {
    S_stop(); S.el.classList.remove('live'); S.img = img; S.src = src; S.fkey = null; S.filter = 'original'; S.amount = 1;
    S.foc = focus(img); fitPhoto(); S.st = {x: null, y: null, w: 360, r: 0, op: 1}; S.variant = 'a'; stampCanvas(); suggest();
    $('#cm-shoot').hidden = true; $('#cm-edit').hidden = false; $('#cm-empty').hidden = true; $('#cm-amt').hidden = true;
    renderFilters(); renderStamps(); tool(null); suggest(); setSel(false); draw();
  }
  function fromFile(f) { if (!f) return; const img = new Image(); img.onload = () => useImage(img, f.name + f.size); img.src = URL.createObjectURL(f); }
  function snap() {
    const v = $('#cm-v'); if (!v.videoWidth) return; const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0); const img = new Image(); img.onload = () => useImage(img, 'cam' + Date.now()); img.src = c.toDataURL('image/jpeg', .92);
  }
  const blobOf = (cv, type = 'image/jpeg') => new Promise(ok => cv.toBlob(ok, type, .92));
  const fileName = ext => `athar-${S.place}-${new Date().toISOString().slice(0, 10)}.${ext}`;
  function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.parentNode.removeChild(a); }, 1500); }
  async function exportPic() { const out = document.createElement('canvas'); out.width = W; out.height = H; compose(out, false); return blobOf(out); }
  async function share(blob, name) {
    const file = new File([blob], name, {type: blob.type});
    if (navigator.canShare && navigator.canShare({files: [file]})) { try { await navigator.share({files: [file], title: 'Athar · ' + placeName(S.place)}); return; } catch (e) { if (e.name === 'AbortError') return; } }
    download(blob, name); toast(L('Saved to your device. Share it from your photos.', 'حُفظت في جهازك. شاركها من صورك.'));
  }

  // publishing: a story goes out at once to your friends (or the ones chosen under More); a post opens with your words
  async function publish() {
    const b = $('#cm-go'); b.disabled = true; const out = document.createElement('canvas'); out.width = W; out.height = H; compose(out, false);
    const cap = $('#cm-cap').value;
    try {
      if (S.addTo) { await ATHAR_TRACES.addSide(S.addTo, out, cap); toast(L('Your side is on their story.', 'زاويتك على قصتهم.')); }
      else if (S.mode === 'post') { const blob = await new Promise(ok => out.toBlob(ok, 'image/jpeg', .92)), img = new Image(), place = TO_PLACE[S.place] || 'dhafra';
        img.onload = () => { close(); if (window.openPostWith) openPostWith(img, place, cap); }; img.src = URL.createObjectURL(blob); return; }
      else { if (S.who && !S.who.length) { b.disabled = false; return toast(L('Choose at least one friend under More.', 'اختر صديقًا واحدًا على الأقل من «المزيد».')); }
        await ATHAR_TRACES.post(out, {cap, tag: S.place, who: S.who || null, mystery: $('#cm-myst').checked});
        toast(L('Your story is out. The sand takes it back tomorrow.', 'قصتك خرجت. يستعيدها الرمل غدًا.')); if (window.ATHAR_FB && !(window.ATHAR_DEMO && ATHAR_DEMO.on)) ATHAR_FB.maybe('app'); }
      close(); if (window.show) show('feed');
    } catch (e) { b.disabled = false; toast(e.message); }
  }
  async function pickFriends() {
    const fr = $('#cm-fr'); fr.hidden = !fr.hidden; if (fr.hidden) return;
    const fs = await ATHAR_TRACES.friends();
    fr.innerHTML = fs.length ? `<label><input type="radio" name="cm-aud" value="all" ${S.who ? '' : 'checked'}> ${L('All my friends', 'كل أصحابي')}</label>` + fs.map(f => `<label><input type="checkbox" value="${f.id}" ${S.who && S.who.includes(f.id) ? 'checked' : ''}> ${esc(f.name || L('A friend', 'صديق'))}</label>`).join('')
      : `<p class="cm-note">${L('Add friends first, from Circle.', 'أضف أصحابًا أولًا، من دائرتك.')}</p>`;
    fr.onchange = () => { const ids = [...fr.querySelectorAll('input[type=checkbox]:checked')].map(i => i.value), all = fr.querySelector('input[value=all]');
      if (all && all.checked && ids.length) all.checked = false; S.who = ids.length ? ids : null; if (all && !ids.length) all.checked = true;
      $('#cm-aud-n').textContent = S.who ? L(`${ids.length} chosen`, `${ids.length} مختارين`) : L('all my friends', 'كل أصحابي'); };
  }
  function open(o = {}) {
    if (S) close();
    const sealed = typeof sealedPlaceNow === 'function' ? sealedPlaceNow() : null;
    const here = window.NASIB_HERE;   // set when a Seal was just checked by the server at a participating place
    if (here && here.id && window.ATHAR_STAMPS && /khairat|بيت الخيرات/i.test(here.name || '')) S_here = 'khairat';
    else if (here && here.id && window.ATHAR_STAMPS && !FROM_PLACE[here.id]) S_here = ATHAR_STAMPS.business(here.id, here.name, /farm|مزرع|نخل/i.test(here.name) ? 'farm' : 'shop').id;
    S = {place: o.place || S_here || (sealed && FROM_PLACE[sealed.id]) || 'dhafra', variant: 'a', ink: 'light', filter: 'original', amount: 1, sel: false, st: {w: 360, r: 0, op: 1}, addTo: o.addTo || null, who: null, tool: null, facing: 'environment'};
    S.el = shell(); S.cv = $('#cm-cv'); setPlace(S.place); wire(); draw();
    mode(o.mode === 'post' ? 'post' : 'story'); if (S.addTo) $('#cm-mode').hidden = true;
    S.el.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => mode(b.dataset.mode));
    S.el.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => tool(b.dataset.tool));
    $('#cm-go').onclick = publish;
    const ep = !S.addTo && window.storyEpisodeNow ? storyEpisodeNow() : null;
    if (ep) { $('#cm-myst-l').hidden = false; $('#cm-myst-l span').textContent = L(`Part of my investigation: ${ep}`, `جزء من تحقيقي: ${ep}`); }
    $('#cm-more-b').onclick = () => { $('#cm-more').hidden = false; $('#cm-aud-b').hidden = S.mode !== 'story' || !!S.addTo; };
    $('#cm-more-x').onclick = () => { $('#cm-more').hidden = true; };
    $('#cm-aud-b').onclick = pickFriends;
    $('#cm-flip').onclick = () => { S.facing = S.facing === 'environment' ? 'user' : 'environment'; S_stop(); startVideo(); };
    $('#cm-x').onclick = close;
    if ($('#cm-demo')) $('#cm-demo').onclick = () => { const img = new Image(); img.onload = () => useImage(img, 'demo-palms'); img.src = S && S.place === 'khairat' ? 'docs/partnerships/khairat-house/photos/fresh-produce.jpg' : 'assets/photo-plain/palm-grove.jpg'; };
    $('#cm-place').onclick = openPlaces;
    $('#cm-lib').onchange = e => fromFile(e.target.files[0]);
    $('#cm-cam').onchange = e => fromFile(e.target.files[0]);
    $('#cm-shut').onclick = () => S.stream ? snap() : $('#cm-cam').click();
    $('#cm-re').onclick = () => { $('#cm-more').hidden = true; S.img = null; $('#cm-edit').hidden = true; $('#cm-shoot').hidden = false; $('#cm-empty').hidden = false; draw(); startVideo(); };
    $('#cm-amount').oninput = e => { S.amount = +e.target.value; draw(); };
    $('#cm-op').oninput = e => { S.st.op = +e.target.value; draw(); };
    $('#cm-ink').onclick = () => { S.ink = S.ink === 'light' ? 'dark' : 'light'; $('#cm-ink').textContent = S.ink === 'light' ? L('Dark ink', 'حبر داكن') : L('Light ink', 'حبر فاتح'); stampCanvas(); draw(); };
    $('#cm-ink').textContent = L('Dark ink', 'حبر داكن');
    $('#cm-reset').onclick = () => { S.st.w = S.variant === 'b' ? 400 : 360; S.st.op = 1; $('#cm-op').value = 1; suggest(); draw(); };
    $('#cm-save').onclick = async () => { download(await exportPic(), fileName('jpg')); toast(L('Saved', 'حُفظت')); };
    $('#cm-share').onclick = async () => share(await exportPic(), fileName('jpg'));
    $('#cm-png').onclick = async () => { const st = ATHAR_STAMPS.draw(S.place, S.variant === 'none' ? 'a' : S.variant, {ink: S.ink}); share(await blobOf(st, 'image/png'), fileName('png')); };
    startVideo().then(ok => { if (!ok && S) S.el.classList.add('nolive'); });
  }
  function close() { if (!S) return; S_stop(); S.el.parentNode && S.el.parentNode.removeChild(S.el); S = null; }
  window.ATHAR_FOCUS = focus;   // where a photograph's subject is (also used by the film)
  window.openCamera = open;
  window.ATHAR_CAM = {open, close, compose: () => { const out = document.createElement('canvas'); out.width = W; out.height = H; return compose(out, false); }, get state() { return S; }};
})();
