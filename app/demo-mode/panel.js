// Demo Mode, part 3 of 4: the one floating button (always loaded) and the one six-stage demonstration (only in Demo Mode).
// Each stage presses the app's own buttons on the app's own screens, then waits. The presenter has Back, Next and Exit.
// The place is Al Khairat House, a real shop. The friend, the code and the scan are simulated by engine.js, and the screen says so all the time.
(() => {
  const DM = window.ATHAR_DM; if (!DM) return;
  const AR = () => document.documentElement.lang === 'ar';
  const L = (en, ar) => AR() ? ar : en;
  const $ = s => document.querySelector(s);
  const app = () => $('#app');
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICO = {x: 'M6 6l12 12M18 6L6 18', play: 'M8 5v14l11-7z', next: 'M9 5l7 7-7 7', back: 'M15 5 8 12l7 7'};
  const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true" class="dm-i dm-i-${k}"><path d="${ICO[k]}"/></svg>`;

  // =============================================== the floating button (normal Athar) ==================================
  // One round button on the right edge. It can be moved up and down, pushed into the edge, and pulled out again.
  // It steps aside by itself (leaving the small handle) whenever words or a control are under it.
  function floating() {
    if (!DM.available || (window.ATHAR_DEMO && ATHAR_DEMO.on)) return;
    const S = (() => { try { return JSON.parse(localStorage.getItem('athar.dmfab')) || {}; } catch { return {}; } })();   // {y: 0..1, hid}
    const save = () => localStorage.setItem('athar.dmfab', JSON.stringify({y: S.y, hid: S.hid}));
    const SIZE = 60, b = document.createElement('button'); b.className = 'dm-fab'; b.type = 'button'; b.setAttribute('translate', 'no');
    b.innerHTML = `<span class="dm-fab-c">${ico('play')}<b></b></span><span class="dm-fab-h" aria-hidden="true"></span>`;
    app().appendChild(b);
    const paint = () => { b.querySelector('b').textContent = L('Demo', 'العرض'); b.lang = AR() ? 'ar' : 'en'; b.setAttribute('aria-label', b.classList.contains('tuck') ? L('Show the demo button', 'أظهر زر العرض') : L('Watch the Athar demo, about one minute', 'شاهد عرض أثر، نحو دقيقة')); };
    let y = 0, peek = 0, where = '', drag = null;
    const H = () => app().clientHeight, limits = () => { const n = $('#app > .intro') ? null : $('.nav'); return [76, H() - (n ? n.offsetHeight : 12) - SIZE - 10]; };
    const clamp = v => { const [a, z] = limits(); return Math.max(a, Math.min(z, v)); };
    const place = v => { y = clamp(v); b.style.top = y + 'px'; };
    // is there anything to read or press where the circle would stand at this height?
    function busy(top) {
      const A = app().getBoundingClientRect(), x1 = A.right - 8, x0 = x1 - SIZE, y0 = A.top + top, y1 = y0 + SIZE, seen = new Set();
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        const e = document.elementsFromPoint(x0 + (SIZE - 1) * i / 4, y0 + (SIZE - 1) * j / 4).find(n => !b.contains(n)); if (!e || seen.has(e)) continue; seen.add(e);
        if (e.closest('button,a,input,textarea,select,label,canvas,video,[role=button]')) return true;
        for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) { const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (q.right > x0 && q.left < x1 && q.bottom > y0 && q.top < y1) return true; }
      }
      return false;
    }
    const layer = () => { const sp = $('#splash'); return $('#app > .cm, #app > .sv, #app > .rw, #app > .rw-offer, #app > .tr-view, #ar') || (sp && getComputedStyle(sp).display !== 'none'); };
    const sheet = () => $('.sheet.on');
    function settle() {
      if (drag) return;
      const full = !!layer(); b.hidden = full; if (full) return;                        // camera, stories, AR: the whole screen is theirs
      const intro = $('#app > .intro'), sig = intro ? 'i' + (intro.querySelector('h3') || {}).textContent : ($('.view.on') || {}).id + innerWidth + 'x' + innerHeight;
      if (sig !== where) {                                                              // a new screen: the nearest free spot to where the person left it
        where = sig; const want = clamp((S.y ?? .52) * H()); let best = want;
        if (!sheet()) for (let d = 0; d < H(); d += 14) { const u = [want - d, want + d].find(v => v === clamp(v) && !busy(v)); if (u !== undefined) { best = u; break; } }
        place(best);
      } else place(y);
      b.classList.toggle('tuck', S.hid ? !peek : !peek && (!!sheet() || busy(y))); paint();
    }
    let t = 0; const later = (ms = 140) => { if (!t) t = setTimeout(() => { t = 0; settle(); }, ms); };          // the app changes often: look at a steady pace, never postpone
    new MutationObserver(m => { if (m.some(x => !b.contains(x.target))) later(260); }).observe(app(), {childList: true, subtree: true, attributes: true, attributeFilter: ['class']});
    app().addEventListener('scroll', () => later(90), true); addEventListener('resize', () => later());
    const lang0 = window.setLang; window.setLang = function () { const r = lang0.apply(this, arguments); paint(); where = ''; later(); return r; };
    const show = () => { S.hid = false; save(); clearTimeout(peek); peek = setTimeout(() => { peek = 0; settle(); }, 5000); settle(); };
    const hide = () => { S.hid = true; clearTimeout(peek); peek = 0; save(); settle(); };
    let moved = false;
    b.addEventListener('pointerdown', e => { if (e.button) return; moved = false; drag = {x: e.clientX, y: e.clientY, top: y, tuck: b.classList.contains('tuck')}; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!moved && Math.hypot(dx, dy) < 7) return; moved = true; b.classList.add('drag'); place(drag.top + dy); if (!drag.tuck) b.style.setProperty('--dx', Math.max(0, dx) + 'px'); });
    const drop = e => { if (!drag) return; const d = drag, dx = e.clientX - d.x; drag = null; b.classList.remove('drag'); b.style.removeProperty('--dx'); if (!moved) return;
      S.y = y / H(); save(); if (!d.tuck && dx > 26) hide(); else if (d.tuck && dx < -12) show(); else settle(); };
    b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', drop);
    b.addEventListener('click', () => { if (moved) { moved = false; return; } if (b.classList.contains('tuck')) return show(); enter(); });
    b.addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); place(y + (k === 'ArrowUp' ? -24 : 24)); S.y = y / H(); save(); settle(); } else if (k === 'ArrowRight' || k === 'Delete') { e.preventDefault(); hide(); } else if (k === 'ArrowLeft') { e.preventDefault(); show(); } });
    paint(); settle(); [600, 1500, 3500].forEach(ms => setTimeout(settle, ms));
  }
  function enter() {
    if ($('.dm-curtain')) return; const c = document.createElement('div'); c.className = 'dm-curtain'; c.innerHTML = '<b lang="ar">أثر</b>'; document.body.appendChild(c);
    setTimeout(() => DM.start('guided', AR() ? 'ar' : 'en'), REDUCE ? 0 : 260);
  }
  DM.open = enter;
  if (!DM.on) { floating(); return; }

  // =============================================== the demonstration ===================================================
  const E = window.ATHAR_DM_ENGINE, DS = window.ATHAR_DEMO_STATE; if (!E) return;
  const get = k => localStorage.getItem('dm.' + k), put = (k, v) => localStorage.setItem('dm.' + k, v);
  let k = +(get('stage') || 0), beat = 0, playing = false, done = false, ready = false, whose = '1';
  // the presenter has the control: a stage is a few steps, each step is one motion, and between steps everything waits for Next
  let step = 0, goal = 0, quick = false, gate = null, rested = null;               // goal = the step a replay stops at; quick = without the motion

  // ---------- where the case is now, read from the case itself ----------
  function level() {
    const D = E.state, s = E.cur(); if (!D.players[E.P1]) return 0; if (!s) return 1;
    if (s.status === 'active') {
      const shown = u => D.items.some(i => i.session_id === s.id && i.user_id === u && i.key.startsWith('ev.') && i.shared_to);
      if (!shown(E.P1) || !shown(E.P2)) return 2;
      return !localStorage.getItem('athar.join.' + s.id) ? 3 : !localStorage.getItem('athar.scene.' + s.id) ? 4 : 5;
    }
    if (s.status === 'solved') return D.visits.length ? 6.5 : 6;
    return E.chose(s, E.P1, 'leave') ? 8 : 7;
  }

  // ---------- small steps that stop at once when the presenter moves on ----------
  const STOP = {}; let run = 0;
  const alive = t => { if (t !== run) throw STOP; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function kit(t) {
    const wait = async ms => { for (const end = Date.now() + ms; Date.now() < end && !quick;) { await sleep(Math.min(40, Math.max(1, end - Date.now()))); alive(t); } if (quick) await sleep(20); alive(t); };
    const hold = async () => { alive(t); if (step < goal) { step++; return; }
      quick = false; playing = false; put('step', step); words(); const press = new Promise(ok => { gate = ok; }); if (rested) rested(); await press; alive(t); step++; playing = true; hush(); words(); };
    const seen = (sel, doc = document) => [...doc.querySelectorAll(sel)].find(e => e.getClientRects().length && !e.disabled);
    const until = async (f, ms = 7000) => { for (const end = Date.now() + ms; ;) { alive(t); const r = f(); if (r) return r; if (Date.now() > end) throw new Error('waited too long'); await sleep(40); } };
    const say = n => { alive(t); beat = n; words(); };
    // bring a part of the screen into view, calmly; at = where it should stand (0 top, .5 middle)
    const to = async (sel, at = .5, ms = 650, doc = document) => { const e = await until(() => typeof sel === 'string' ? seen(sel, doc) : sel), s = scroller(e), r = e.getBoundingClientRect(), b = s === doc.scrollingElement ? {top: 0} : s.getBoundingClientRect();
      if (at === 'near') { if (r.top >= b.top + 8 && r.bottom <= b.top + s.clientHeight - 8) return e; at = .6; }
      const z = r.height > s.clientHeight ? 0 : at, y = s.scrollTop + r.top - b.top - (s.clientHeight - r.height) * z; await glide(s, Math.max(0, Math.min(s.scrollHeight - s.clientHeight, y)), ms, t); return e; };
    const tap = async sel => { let e = await to(sel, .55, 420); e = await until(() => seen(sel)); mark(e); await wait(420);
      const c0 = window.confirm; window.confirm = () => true; try { e.click(); } finally { window.confirm = c0; } return e; };
    const partner = async key => { await until(() => (E.partnerNext() || {}).key === key || 1); const n = E.partnerNext(); if (n && n.key === key) await E.step(); alive(t); };
    return {wait, hold, until, say, to, tap, partner, ring};
  }
  const scroller = e => { for (let p = e.parentElement; p; p = p.parentElement) { const o = p.ownerDocument.defaultView.getComputedStyle(p).overflowY; if (/auto|scroll/.test(o) && p.scrollHeight > p.clientHeight + 2) return p; } return e.ownerDocument.scrollingElement; };
  async function glide(el, to, ms, t) { const a = el.scrollTop, d = to - a; if (Math.abs(d) < 3) return; if (REDUCE || quick) { el.scrollTop = to; return; } for (let s = performance.now(), p = 0; p < 1;) { await new Promise(requestAnimationFrame); alive(t); p = quick ? 1 : Math.min(1, (performance.now() - s) / ms); el.scrollTop = a + d * (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2); } }
  // positions are measured on screen, so they hold inside the farm's frame too
  function at(e, doc = document) { const r = e.getBoundingClientRect(), fr = doc !== document ? doc.defaultView.frameElement : null, f = fr ? fr.getBoundingClientRect() : {left: 0, top: 0}, z = fr ? f.width / fr.clientWidth || 1 : 1; return {x: f.left + r.left * z, y: f.top + r.top * z, w: r.width * z, h: r.height * z}; }
  function mark(e, x, y) { if (quick) return; const r = at(e), m = document.createElement('i'); m.className = 'dm-tap'; m.style.left = (x ?? r.x + r.w / 2) + 'px'; m.style.top = (y ?? r.y + r.h / 2) + 'px'; document.body.appendChild(m); setTimeout(() => m.remove(), 900); }
  // a frame around what the sentence speaks about. It waits with the presenter, so it follows its target if the app redraws or scrolls
  let ringed = null;
  const unring = () => { ringed = null; document.querySelectorAll('.dm-ring').forEach(m => m.remove()); };
  function ring(sel) {
    unring(); const me = ringed = {}, marks = [];
    (function follow() {
      if (ringed !== me) return; const d = $('.device').getBoundingClientRect(), list = [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length);
      while (marks.length < list.length) { const m = document.createElement('i'); m.className = 'dm-ring'; document.body.appendChild(m); marks.push(m); }
      marks.forEach((m, i) => { const r = list[i] && at(list[i]); if (!r) { m.hidden = true; return; }
        const x = Math.max(d.left + 3, r.x - 5), y = Math.max(d.top + 3, r.y - 5), w = Math.min(d.right - 3, r.x + r.w + 5) - x, h = Math.min(d.bottom - 3, r.y + r.h + 5) - y; m.hidden = h < 12 || w < 12;
        const css = `left:${x}px;top:${y}px;width:${Math.max(0, w)}px;height:${Math.max(0, h)}px`; if (m.dataset.at !== css) { m.dataset.at = css; m.style.cssText = css; } });
      requestAnimationFrame(follow);
    })();
  }

  // ---------- one colour wipe: between stages, and from one player's phone to the other's ----------
  async function wipe(cls, html, f, hold = 0) {
    if (quick) { unring(); return f(); }
    unring(); const w = document.createElement('div'); w.className = 'dm-wipe ' + cls; w.innerHTML = html; $('.device').appendChild(w);
    await sleep(REDUCE ? 0 : 300); try { await f(); await sleep(hold); } finally { w.classList.add('out'); setTimeout(() => w.remove(), REDUCE ? 0 : 340); }
  }
  const P = v => v === '2' ? [L('Player 2', 'اللاعب ٢'), L('Salem (simulated)', 'سالم (مُحاكى)')] : [L('Player 1', 'اللاعب ١'), NAME()];
  const NAME = () => L('Maryam', 'مريم');
  async function see(v, q) {
    await wipe('p' + v, `<b>${P(v)[0]}</b><span>${v === '2' ? L('Salem joins on his own phone (simulated)', 'سالم ينضم من هاتفه (محاكاة)') : P(v)[1]}</span>`, async () => { await E.switchTo(v); whose = v; words(); window.closeSheet(); await openCase(); }, q ? 750 : 0);
    if (q) await q.wait(320);
  }

  // ---------- the farm's phone: the real business portal, in a frame ----------
  function closePhone() { const p = $('.dm-ph'); if (p) p.remove(); }
  const farm = () => $('.dm-ph iframe').contentDocument;
  async function phone(where) {
    let p = $('.dm-ph');
    if (!p) { window.closeSheet(); p = document.createElement('div'); p.className = 'dm-ph'; p.innerHTML = `<iframe title="${L('Athar for business, sample code', 'أثر للأعمال، رمز نموذجي')}" src="app/business.html"></iframe>`; app().appendChild(p); }
    const f = p.querySelector('iframe'), ok = () => { try { return f.contentDocument.querySelector('#seal-qr svg') && f.contentDocument.querySelector('.dm-host') && f.contentDocument.querySelector('#nh-met'); } catch { return null; } };
    for (let n = 0; !ok() && n < 200 && p.isConnected; n++) await sleep(50);
    if (where && ok()) f.contentDocument.querySelector(where).click();
    whose = 'farm'; words(); return p;
  }
  // read the code that is on the farm's screen with the same QR reader the app's camera uses
  async function readScreen(p) {
    try {
      const svg = p.querySelector('iframe').contentDocument.querySelector('#seal-qr svg').cloneNode(true); svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', 600); svg.setAttribute('height', 600);
      const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.outerHTML); await im.decode();
      const c = document.createElement('canvas'); c.width = c.height = 680; const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#fff'; g.fillRect(0, 0, 680, 680); g.drawImage(im, 40, 40, 600, 600);
      const r = window.jsQR && window.jsQR(g.getImageData(0, 0, 680, 680).data, 680, 680); return r && r.data;
    } catch { return null; }
  }
  async function scan(q) {
    const p = await phone(), i = document.createElement('div'); i.className = 'dm-scan'; i.innerHTML = `<i></i><span>${L('Simulated scan', 'مسح مُحاكى')}</span>`; p.appendChild(i);
    try { const f = p.querySelector('iframe').contentDocument, b = f.querySelector('#seal-qr svg').getBoundingClientRect(), g = i.firstChild.style; Object.assign(g, {position: 'absolute', width: b.width + 'px', left: b.left + 'px', top: b.top + 'px'}); Object.assign(i.lastChild.style, {position: 'absolute', top: b.top + b.height / 2 - 20 + 'px'}); } catch { /* centred */ }
    if (q) { await q.wait(900); await q.hold(); } else await sleep(1350); const code = await readScreen(p) || await DS.sealCode();
    closePhone(); whose = '1'; words(); window.openSheet('<div></div>'); await window.handleCode(code);
  }
  // in the demonstration the app's own scan button leads to the farm's Seal, not to this device's camera
  window.openScan = () => go(3);

  // the case shows a paper on top only until it has been drawn once; this one arrived behind the wipe, so it is still news
  const unread = key => { const sn = JSON.parse(localStorage.getItem('athar.story.seen') || '{}'); E.state.items.forEach(i => { if (i.key === key) delete sn[i.id]; }); localStorage.setItem('athar.story.seen', JSON.stringify(sn)); };

  const keepNews = key => { const t = run, s = step, id = setInterval(() => t === run && s === step ? unread(key) : clearInterval(id), 100); };                  // and it stays news for as long as the presenter speaks about it

  // ---------- the six stages. level = what must already have happened (engine.js plays the game's own rules up to it) ----------
  const hush = () => { const t = $('#toast'); if (t) t.classList.remove('on'); };        // a message that belongs to the moment before
  const home = async () => { window.closeSheet(); window.show('walk'); $('#v-walk').scrollTop = 0; await window.storyRefresh(); };
  const openCase = async () => { await home(); window.storyOpen(); for (let n = 0; n < 60 && !$('#sheet-in .st-top, #sheet-in .cs-scene'); n++) await sleep(30); $('#sheet-in').scrollTop = 0; };
  const STAGES = [
    {id: 'halves', steps: 3, level: 2, h: ['Nobody has the full story.', 'ما أحد عنده القصة كاملة.'], c: [
      ['Liwa, 1970. Two players, two different clues, one mystery.', 'ليوا، ١٩٧٠. لاعبان، ودليلان مختلفان، ولغز واحد.'],
      ['Player 1 can clear only Moza and Hamad.', 'اللاعب ١ يبرّئ موزة وحمد فقط.'],
      ['Player 2 can clear only Rashid and Obaid. They need each other.', 'واللاعب ٢ يبرّئ راشد وعبيد فقط. كلٌّ منهما يحتاج الآخر.']],
      view: openCase, play: async q => { await q.hold(); q.say(1); await q.to('.cs-line', .45); q.ring('.cs-p.cleared');
        await q.hold(); await see('2', q); q.say(2); await q.to('.cs-line', .45, 450); q.ring('.cs-p.cleared'); }},
    {id: 'solve', steps: 5, level: 3, h: ['Put the halves together.', 'اجمعا النصفين.'], c: [
      ['Each player holds half of a torn page. Together, they can read it.', 'مع كل لاعب نصف ورقة ممزّقة. وباجتماعهما تُقرأ.'],
      ['Four people have an alibi. Only the collector does not.', 'أربعة لديهم عذر. وحده جامع التحف بلا عذر.'],
      ['One thing was left at the scene. It is his.', 'شيء واحد تُرك في المكان، وهو له.'],
      ['They name the thief together. Case solved.', 'يسمّيان السارق معًا. حُلّت القضية.']],
      view: openCase, play: async q => { await q.to('.cs-join', .4); await q.hold(); let r = await q.until(() => $('.cj-slide')); mark(r, at(r).x + (AR() ? at(r).w - 12 : 12));
        for (let v = 0, end = false; !end; end = v === 100, v = Math.min(100, v + (quick ? 25 : 4))) { await q.wait(38); r = $('.cj-slide'); if (!r) break; r.value = v; r.dispatchEvent(new Event('input', {bubbles: true})); }
        await q.until(() => $('.cs-reveal')); q.say(1); await q.to('.cs-reveal', .25, 350); q.ring('.cs-p.last');
        await q.hold(); unring(); const n = +(await q.until(() => $('[data-cs-scene]'))).dataset.who; q.say(2); await q.tap('[data-cs-scene]');
        const cv = await q.until(() => { const c = $('#wc-c'); return c && c.width > 310 && c; }); await q.to(cv, .4, 350);
        await q.hold(); const b = cv.getBoundingClientRect(), x = b.left + b.width * [.22, .7, .45, .78, .3][n - 1], y = b.top + b.height * [.74, .66, .8, .72, .62][n - 1];
        mark(cv, x, y); await q.wait(380); cv.dispatchEvent(new MouseEvent('click', {bubbles: true, clientX: x, clientY: y})); await q.wait(1500); await q.tap('.wc .btn.clay');
        await q.to(await q.until(() => $('.cs-main[data-accuse]')), .6); q.ring('.cs-p.last');
        await q.hold(); unring(); await q.tap('.cs-main[data-accuse]'); await q.until(() => E.cur().status !== 'active'); q.say(3); await q.wait(300); $('#sheet-in').scrollTop = 0; }},
    {id: 'place', steps: 3, level: 6, h: ['The case leads to a real place.', 'القضية تقودكما إلى مكان حقيقي.'], c: [
      ['Their ending opens at a real shop in Madinat Zayed.', 'نهايتهما تُفتح في محل حقيقي في مدينة زايد.'],
      ['Both players go to Al Khairat House, our first partner, to unlock it.', 'يذهب اللاعبان إلى بيت الخيرات، أول شريك لنا، ليفتحاها.'],
      ['Every case is a reason to explore Al Dhafra. (Example counts)', 'كل قضية سبب لاستكشاف الظفرة. (الأعداد للمثال)']],
      view: openCase, play: async q => { q.ring('#sheet-in .st-top h3');
        await q.hold(); unring(); q.say(1); await q.to('.st-visit [data-st-scan]', .8, 800); q.ring('.st-visit [data-st-scan]');
        await q.hold(); unring();
        await wipe('', '', async () => { window.closeSheet(); window.show('atlas'); const s = $('#v-atlas'); s.scrollTop = 0; s.scrollTop = $('#locs').getBoundingClientRect().top - s.getBoundingClientRect().top - 64; }); q.say(2); await q.wait(500); const v = $('#v-atlas'); await glide(v, v.scrollTop + 230, 1500, run); }},
    {id: 'seal', steps: 4, level: 6, h: ['Visit. Scan. Unlock.', 'زُر. امسح. افتح النهاية.'], c: [
      ['The shop shows an Athar Seal: a code that keeps changing. (Sample code)', 'يعرض المحل ختم أثر: رمز يتغيّر باستمرار. (رمز نموذجي)'],
      ['Visitors scan it on arrival. Here the code and the scan are simulated.', 'يمسحه الزوّار عند وصولهم. والرمز والمسح هنا محاكاة.'],
      ['The visit is confirmed.', 'تأكّدت الزيارة.'],
      ['And the ending opens, with the shop’s own words.', 'وتُفتح النهاية، وفيها كلمات المحل نفسه.']],
      view: async () => { await home(); await phone(); const f = farm(), s = f.scrollingElement, top = f.querySelector('.dm-host').offsetHeight + 12, q = f.querySelector('#seal-qr').getBoundingClientRect(), h = f.querySelector('#seal-name, #place-name') || [...f.querySelectorAll('h1,h2,h3')].filter(x => x.getClientRects().length && x.getBoundingClientRect().top < q.top).pop(), t = h ? h.getBoundingClientRect().top : q.top;
        s.scrollTop += q.bottom - t + top + 20 < s.clientHeight ? t - top : q.top - top; },
      play: async q => { await q.hold(); q.say(1); await scan(q); await q.until(() => $('#sheet-in .res .burst')); q.say(2); if ((E.partnerNext() || {}).key === 'visit') await q.partner('visit'); await q.until(() => E.cur().status !== 'solved');
        await q.hold(); await wipe('', '', openCase); q.say(3); }},
    {id: 'leave', steps: 4, level: 7, h: ['Leave your أثر.', 'اترك أثرك.'], c: [
      ['Bury your half here for the next visitor.', 'ادفن نصفك هنا للزائر التالي.'],
      ['Someone finds it later, and a new story starts from yours.', 'يجده أحدهم لاحقًا، فتبدأ من قصتك قصة جديدة.'],
      ['Share the day, with the stamp of the place.', 'شارك يومك، وعليه ختم المكان.'],
      ['Today’s memories become tomorrow’s discoveries. (Example accounts)', 'ذكريات اليوم اكتشافات الغد. (حسابات للمثال)']],
      view: async () => { await openCase(); const b = $('[data-st-choose][data-c="bury"]'); if (b) b.scrollIntoView({block: 'center'}); },
      play: async q => { q.ring('[data-st-choose][data-c="bury"]');
        await q.hold(); unring(); await q.tap('[data-st-choose][data-c="bury"]'); await q.until(() => level() === 8); await q.wait(500);
        await wipe('', `<b>${L('Later', 'لاحقًا')}</b><span>${L('Another visitor scans the shop’s Seal (simulated)', 'زائر آخر يمسح ختم المحل (محاكاة)')}</span>`, async () => { window.closeSheet(); await E.step(); await E.step(); hush(); await sleep(500); unread('was_found'); await openCase(); }, 700); q.say(1); await q.wait(450); await q.to('.st-latest', 'near', 350); q.ring('.st-latest'); keepNews('was_found');
        await q.hold(); unring();
        await wipe('', '', async () => { window.closeSheet(); window.ATHAR_MODE.set('com'); $('#v-feed').scrollTop = 0; window.openCamera({mode: 'story'}); await q.until(() => $('#cm-demo')); $('#cm-demo').click(); }); q.say(2);
        await q.hold(); await q.tap('#cm-go'); await q.until(() => !$('.cm')); q.say(3); await q.wait(700); hush(); const v = $('#v-feed'), m = $('#v-feed .modebar'); await glide(v, v.scrollTop + $('#tr-strip').getBoundingClientRect().top - v.getBoundingClientRect().top - (m ? m.offsetHeight : 0) - 4, 800, run); q.ring('#tr-strip [data-sr="me"]'); }},
    {id: 'business', steps: 2, level: 8, h: ['Every visit helps a local shop.', 'كل زيارة تدعم محلًا محليًّا.'], c: [
      ['Al Khairat House, Madinat Zayed: our first confirmed partner.', 'بيت الخيرات في مدينة زايد: أول شريك مؤكّد لنا.'],
      ['Joining is free. Owners see the visits Athar brings. (Sample numbers)', 'الانضمام مجاني، ويرى المالك الزيارات التي يجلبها أثر. (أرقام للمثال)']],
      view: async () => { window.closeSheet(); window.show('atlas'); $('[data-biz]').click(); await sleep(120); $('#sheet-in').scrollTop = 0; },
      play: async q => { await q.to('.biz-id .biz-st.v', 'near', 700); q.ring('.biz-id .biz-st.v');
        await q.hold(); await wipe('', '', async () => { await phone('#nh-met'); await sleep(250); farm().scrollingElement.scrollTop = 0; }); q.say(1); }},
  ];
  // an optional extra scene inside stage 5, opened only by the key 7 (or by the card in Community): the Next, Back and 1 to 6 sequence is the same as without it
  const EXTRA = {id: 'rewards', steps: 3, level: 8, h: ['Share. Earn. Come back.', 'شارك. اكسب. وارجع.'], c: [
      ['They share the discovery, stamped. This post has 24 likes. (Simulated)', 'يشاركان اكتشافهما وعليه الختم. لهذا المنشور ٢٤ إعجابًا. (محاكاة)'],
      ['Every 25 likes earns 10 Grains. (Simulated likes)', 'كل ٢٥ إعجابًا تكسب ١٠ حبات. (إعجابات مُحاكاة)'],
      ['Grains are spent at local shops: a reason to come back. (Example rewards)', 'تُصرف الحبات في المحلات المحلية: سبب للعودة. (مكافآت للمثال)']],
      view: async () => { const R = window.ATHAR_CR.demo, till = async f => { for (let n = 0; n < 150; n++) { const r = f(); if (r) return r; await sleep(30); } throw new Error('waited too long'); };
        window.closeSheet(); window.ATHAR_MODE.set('com'); window.openCamera({mode: 'post', place: 'khairat'}); (await till(() => $('#cm-demo'))).click(); await till(() => $('#cm-edit') && !$('#cm-edit').hidden); const y = window.ATHAR_CAM.state.st.y / 1920; $('#cm-go').click();
        await till(() => $('#po-go') && !$('#cap-prev').hidden); $('#po-text').value = L('We solved it. This is where it ended.', 'حلّيناها. وهنا كانت النهاية.'); $('#po-go').click();
        const id = (await till(() => window.myPosts()[0])).id; await R.prepare(id, E.state.pub, y); $('.mypost .pimg').loading = 'eager'; await till(() => $('.mypost .pimg').naturalWidth); hush(); extraPost = id;
        const v = $('#v-feed'), b = v.getBoundingClientRect(), r = $('[data-cr-line]').getBoundingClientRect(); v.scrollTop += r.bottom - b.bottom + 74; },
      play: async q => { q.ring('[data-cr-line]');
        await q.hold(); unring(); q.say(1); window.ATHAR_CR.demo.like(extraPost); { const v = $('#v-feed'), over = $('.cr-win').getBoundingClientRect().bottom + 10 - $('.nav').getBoundingClientRect().top; if (over > 0) await glide(v, v.scrollTop + over, 350, run); } await q.wait(1200);
        await q.hold(); await q.wait(60); window.openPouch(); q.say(2); const r = await q.until(() => $('#sheet-in .pouch .list-row .btn.gold')); await q.wait(300); await q.to(r, .5, 700); q.ring('#sheet-in .pouch .list-row:has(.btn.gold)'); }};
  let extra = false, extraPost = null; const cur = () => extra ? EXTRA : STAGES[k];
  const LAST = STAGES.length;                                                       // one step after the sixth stage: the closing line

  // ---------- moving: one move at a time, the last press wins ----------
  function closeLayers() { unring(); closePhone(); ['#cm-x', '#rw-x', '.sv-x', '#sv-x'].forEach(s => { const b = $(s); if (b) b.click(); }); document.querySelectorAll('#app > .intro, #app > .cm, #app > .sv, #app > .rw, .dm-end').forEach(e => e.remove()); }
  let want = null, moving = null;
  function go(n, opt = {}) {
    run++; playing = false; want = {n: Math.max(0, Math.min(LAST, n)), ...opt};
    return moving || (moving = (async () => {
      try { while (want) { const w = want; want = null; quick = false; await wipe('', '', () => arrive(w)); } } finally { moving = null; words(); }
    })());
  }
  // Next: the next step. While something moves, Next only finishes that motion, so a double press never skips a step.
  let pressed = 0;
  function next() {
    const now = Date.now(), twice = now - pressed < 300; pressed = now; if (moving) return;
    if (playing) { if (!twice) quick = true; return; }
    if (k === LAST) return exit();
    if (done) return go(k + 1);
    if (gate) { const g = gate; gate = null; playing = true; g(); }
  }
  // Back: the step before, with the case exactly as it was then
  function back() { if (moving) return; if (k === LAST) return go(k - 1, {fresh: true, step: 99}); if (extra) return go(k, {fresh: true, extra: step > 0, step: step ? step - 1 : 99}); if (step) return go(k, {fresh: true, step: step - 1}); if (k) go(k - 1, {fresh: true, step: 99}); }
  async function arrive({n, fresh, step: to = 0, extra: x = false}) {
    E.cancel(); gate = null; step = 0; closeLayers(); hush(); k = n; extra = x && k === 4; put('stage', k); beat = 0; done = false; whose = '1'; words();
    if (k === LAST) { done = true; window.closeSheet(); finale(); return words(); }
    const s = cur();
    if (E.me() !== E.P1) await E.switchTo('1');
    if (fresh || level() !== s.level) { E.state.name = NAME(); await E.build(s.level); }
    try { await s.view(); } catch (e) { console.warn('Demo Mode, opening ' + s.id + ':', e.message); if (!want) { await sleep(300); await s.view().catch(() => {}); } }   // a slow phone: once more, and never stuck
    words(); if (!want) await play(Math.min(to, s.steps - 1));
  }
  // start the stage and carry it, unseen, to the step asked for; from there on every step waits for the presenter
  function play(to) {
    const t = ++run, s = cur(); goal = to; quick = true; playing = true;
    return new Promise(ok => { rested = ok; (async () => {
      try { await s.play(kit(t), t); }
      catch (e) { if (e === STOP) return; console.warn('Demo Mode, stage ' + s.id + ':', e.message); }
      if (t !== run) return;
      quick = false; playing = false; done = true; hush(); step = s.steps - 1; put('step', step); words();
    })().finally(ok); });
  }
  const exit = () => { run++; E.cancel(); const c = document.createElement('div'); c.className = 'dm-curtain'; c.innerHTML = '<b lang="ar">أثر</b>'; document.body.appendChild(c); DM.exit(); };

  // the closing line: the word أثر arrives as two torn halves and joins, as the page did
  function finale() {
    const e = document.createElement('div'); e.className = 'dm-end'; e.innerHTML = `<div class="dm-word" lang="ar" role="img" aria-label="أثر"><i>أثر</i><i>أثر</i></div><div class="dm-weave" aria-hidden="true"></div>
      <p class="a" lang="${L('en', 'ar')}">${L('Nobody has the full story.', 'ما أحد عنده القصة كاملة.')}</p><p class="b" lang="${L('ar', 'en')}" dir="${L('rtl', 'ltr')}">${L('ما أحد عنده القصة كاملة.', 'Nobody has the full story.')}</p><button id="dm-again">${L('Watch again', 'شاهده مرة أخرى')}</button>`;
    app().appendChild(e); $('#dm-again').onclick = () => go(0, {fresh: true});
  }

  // ---------- the frame: a headline and one sentence above, Back and Next below ----------
  const bar = document.createElement('section'); bar.className = 'dm'; bar.setAttribute('translate', 'no');
  const shield = document.createElement('div'); shield.className = 'dm-shield';                    // until a stage's last step a stray touch does nothing; then the app is live
  document.body.append(bar); $('.device').appendChild(shield);
  function frame() {                                                                                // every sentence is laid out at once, so the app never changes size when the words change
    const stack = (cls, list) => `<div class="dm-stack ${cls}">${list.map(([id, t]) => `<span data-w="${id}">${t}</span>`).join('')}</div>`;
    bar.dir = AR() ? 'rtl' : 'ltr'; bar.setAttribute('aria-label', L('Athar demonstration', 'عرض أثر'));
    const word = t => t.replace(/أثر/, m => AR() ? m : `<bdi lang="ar">${m}</bdi>`);
    bar.innerHTML = `<header class="dm-h"><div class="dm-t"><button id="dm-exit" aria-label="${L('Exit the demo', 'اخرج من العرض')}">${ico('x')}<span>${L('Exit', 'خروج')}</span></button><span class="dm-sim" role="note">${L('Demo · simulated session', 'عرض · جلسة محاكاة')}</span><button id="dm-lang" lang="${L('ar', 'en')}">${L('عربي', 'English')}</button></div>
        <div class="dm-say" aria-live="polite">${stack('dm-hl', STAGES.map((s, i) => [i, word(L(...s.h))]).concat([['x', word(L(...EXTRA.h))]], [[LAST, L('That is Athar.', 'هذا هو أثر.')]]))}${stack('dm-c', STAGES.flatMap((s, i) => s.c.map((c, j) => [i + '.' + j, L(...c)])).concat(EXTRA.c.map((c, j) => ['x.' + j, L(...c)]), [[LAST + '.0', L('One mystery, two friends, and a real place to go.', 'لغز واحد، وصديقان، ومكان حقيقي تذهبان إليه.')]]))}</div>
        <div class="dm-who"></div></header>
      <footer class="dm-f"><button id="dm-back">${ico('back')}<span>${L('Back', 'السابق')}</span></button><div class="dm-n"><b></b><span class="dm-seg" aria-hidden="true">${STAGES.map(() => '<i></i>').join('')}</span></div><button id="dm-next"><span></span>${ico('next')}</button></footer>`;
    $('#dm-exit').onclick = exit; $('#dm-back').onclick = back; $('#dm-next').onclick = next;
    $('#dm-lang').onclick = () => window.setLang(AR() ? 'en' : 'ar');
  }
  function words() {
    bar.querySelectorAll('.dm-hl span').forEach(e => e.classList.toggle('on', e.dataset.w === String(extra ? 'x' : k)));
    bar.querySelectorAll('.dm-c span').forEach(e => e.classList.toggle('on', e.dataset.w === (extra ? 'x' : k) + '.' + beat));
    const w = bar.querySelector('.dm-who'), duo = k < 2 && whose !== 'farm'; w.className = 'dm-who w' + whose + (duo ? ' duo' : '') + (k === LAST ? ' off' : '');
    const one = v => `<span class="t${v}${whose === v ? ' on' : ''}"><b>${P(v)[0]}</b> ${P(v)[1]}</span>`;
    w.innerHTML = whose === 'farm' ? `<span class="on">${k === 5 ? `<b>${L('Example owner’s view', 'مثال لشاشة المالك')}</b> ${L('sample numbers', 'أرقام للمثال')}` : `<b>${L('The shop’s phone', 'هاتف المحل')}</b> ${L('sample code', 'رمز نموذجي')}`}</span>` : duo ? `<span class="t1${whose === '1' ? ' on' : ''}"><b>${P('1')[0]}</b></span><span class="t2${whose === '2' ? ' on' : ''}"><b>${P('2')[0]}</b> ${L('(simulated)', '(محاكاة)')}</span>` : one('1');
    bar.querySelector('.dm-n b').textContent = k === LAST ? '' : L(`${k + 1} of ${LAST}`, `${'٠١٢٣٤٥٦'[k + 1]} من ${'٠١٢٣٤٥٦'[LAST]}`);
    bar.querySelectorAll('.dm-seg i').forEach((e, i) => { e.className = i < k ? 'on' : i === k ? 'now' : ''; e.style.setProperty('--p', i === k ? (step + 1) / cur().steps : 1); });
    $('#dm-back').disabled = !k && !step; const nx = $('#dm-next'); nx.classList.toggle('busy', playing || !!moving); nx.querySelector('span').textContent = k === LAST ? L('Open Athar', 'افتح أثر') : k === LAST - 1 && step === STAGES[k].steps - 1 ? L('Finish', 'الختام') : L('Next', 'التالي');
    document.documentElement.classList.toggle('dm-playing', !done || !!moving); document.documentElement.classList.toggle('dm-moving', !!moving); document.documentElement.classList.toggle('dm-last', k === LAST);
  }
  function fit() {                                                                                 // on a big screen the app is shown larger, as a phone; on a phone it takes all the room there is
    const st = document.documentElement.style, wide = innerWidth >= 900;
    st.setProperty('--dm-top', bar.querySelector('.dm-h').offsetHeight + 'px'); st.setProperty('--dm-bot', bar.querySelector('.dm-f').offsetHeight + 'px');
    st.setProperty('--dm-zoom', wide ? Math.max(1, Math.min(2, (innerHeight - 48) / 760)).toFixed(3) : 1);
  }
  addEventListener('resize', fit);
  // arrow keys, and the PageUp / PageDown that presentation clickers send
  addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const f = AR() ? 'ArrowLeft' : 'ArrowRight', b = AR() ? 'ArrowRight' : 'ArrowLeft';
    if ((e.key === f || e.key === 'PageDown') && k < LAST) { e.preventDefault(); if (!e.repeat) next(); } else if ((e.key === b || e.key === 'PageUp') && (k || step)) { e.preventDefault(); if (!e.repeat) back(); }
    else if (/^[1-6]$/.test(e.key)) go(e.key - 1, {fresh: true}); else if (e.key === '7' && window.ATHAR_CR) go(4, {fresh: true, extra: true}); });                                     // 1 to 6: straight to a stage, when time is short
  const lang0 = window.setLang; window.setLang = function () { const was = document.documentElement.lang, r = lang0.apply(this, arguments); if (was !== document.documentElement.lang) { localStorage.setItem('biz.lang', AR() ? 'ar' : 'en'); frame(); fit(); words(); if (ready) go(k, {fresh: true, step, extra}); } return r; };   // the same step again, in the other language

  // ---------- start: get what the demo needs onto the device first, so the hall's network matters less ----------
  const script = (test, src) => test() ? Promise.resolve() : new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = () => ok(); document.head.append(s); });
  async function boot() {
    frame(); words(); fit(); document.fonts && document.fonts.ready.then(fit); E.auto = true; E.delay = 400;
    await Promise.all([script(() => window.qrcode, 'app/vendor/qrcode.js'), script(() => window.jsQR, 'app/vendor/jsQR.js')]);
    ['app/business.html', 'app/app.css', 'app/business-athar.css', 'app/nasib-host.js', 'app/demo-mode/host.js'].forEach(u => fetch(u).catch(() => {}));
    ['assets/photo-plain/dhafra/liwa-oasis-palms-view.jpg', ...['business-logo.png', 'storefront.jpg', 'fresh-produce.jpg'].map(f => 'docs/partnerships/khairat-house/photos/' + f)].forEach(u => { new Image().src = u; });
    ready = true; const p = go(k, {fresh: k < LAST, step: +(get('step') || 0)}); setTimeout(() => document.documentElement.classList.add('dm-ready'), 340); await p;
  }
  window.ATHAR_DM_PANEL = {go, level, STAGES, LAST, scan, phone, see, get stage() { return k; }, get extra() { return extra; }, EXTRA, get beat() { return beat; }, get step() { return step; }, next, back, get playing() { return playing; }, get done() { return done; }, get ready() { return ready; }, get moving() { return !!moving; }};
  boot().catch(e => { console.error('Demo Mode could not start:', e); document.documentElement.classList.add('dm-ready'); document.documentElement.classList.remove('dm-playing'); window.toast(L('The demo could not start. Exit and try again.', 'تعذّر بدء العرض. اخرج وحاول مرة أخرى.')); });
})();
