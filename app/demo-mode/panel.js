// Demo Mode, part 3 of 4: the way in (always loaded, a button and one screen) and the presenter's controls (only in Demo Mode).
// The panel docks under the app on a phone and beside it on a laptop, so it never covers the app.
// Play presses the app's own buttons, one after another, with a visible touch mark. It draws no screen of its own.
(() => {
  const DM = window.ATHAR_DM; if (!DM) return;
  const AR = () => document.documentElement.lang === 'ar';
  const L = (en, ar) => AR() ? ar : en;
  const $ = s => document.querySelector(s);
  const app = () => $('#app');
  const ICO = {prev: 'M15 5 8 12l7 7', next: 'M9 5l7 7-7 7', play: 'M8 5v14l11-7z', pause: 'M8 5v14M16 5v14', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', x: 'M6 6l12 12M18 6L6 18'};
  const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true" class="dm-i dm-i-${k}"><path d="${ICO[k]}"/></svg>`;

  // ---------- the way in ----------
  let back = null;
  function launcher() {
    if ($('.dm-l')) return;
    back = document.activeElement;
    const el = document.createElement('div'); el.className = 'dm-l'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('translate', 'no');
    app().appendChild(el);
    const draw = () => {
      el.setAttribute('aria-label', L('Demo Mode', 'الوضع التجريبي'));
      el.innerHTML = `<div class="dm-l-top"><div class="logo"><b>athar</b><span lang="ar">أثر</span></div><div><button class="dm-l-lang" id="dm-l-lang">${AR() ? 'English' : 'عربي'}</button><button class="dm-l-x" id="dm-l-x" aria-label="${L('Close', 'إغلاق')}">${ico('x')}</button></div></div>
        <h2>${L('Demo Mode', 'الوضع التجريبي')}</h2><div class="dm-weave" aria-hidden="true"></div>
        <p>${L('The whole two-player mystery on one device. The second player, the farm and the farm’s Seal are simulated. Nothing is sent to anyone, and your own Athar stays as it is.', 'اللغز كاملًا للاعبَين على جهاز واحد. اللاعب الثاني والمزرعة وختمها مُحاكاة. لا يُرسَل شيء لأحد، ويبقى أثرك الخاص كما هو.')}</p>
        ${DM.available ? `<button class="dm-pick a" id="dm-guided"><b>${L('Guided presentation', 'عرض موجّه')}</b><span>${L('Plays the story in about 90 seconds. Pause it at any moment and take over.', 'يعرض القصة في نحو ٩٠ ثانية. أوقفه في أي لحظة وأكمل بنفسك.')}</span></button>
        <button class="dm-pick b" id="dm-free"><b>${L('Free simulation', 'محاكاة حرّة')}</b><span>${L('Play it yourself with a simulated partner, and open every part of Athar.', 'العب بنفسك مع شريك مُحاكى، وافتح كل أجزاء أثر.')}</span></button>`
          : `<p class="dm-no">${L('Demo Mode needs private storage that this browser does not allow. Open Athar in Chrome, Edge or Safari over https.', 'يحتاج الوضع التجريبي إلى تخزين لا يسمح به هذا المتصفح. افتح أثر في Chrome أو Edge أو Safari عبر https.')}</p>`}
        <button class="dm-l-back" id="dm-l-back">${L('Back to Athar', 'ارجع إلى أثر')}</button>`;
      const close = () => { el.remove(); document.removeEventListener('keydown', key); if (back && back.isConnected) back.focus(); };
      $('#dm-l-x').onclick = $('#dm-l-back').onclick = close; el._close = close;
      $('#dm-l-lang').onclick = () => { window.setLang(AR() ? 'en' : 'ar'); draw(); $('#dm-l-lang').focus(); };
      if (DM.available) { const go = k => b => { b.currentTarget.disabled = true; DM.start(k, AR() ? 'ar' : 'en'); }; $('#dm-guided').onclick = go('guided'); $('#dm-free').onclick = go('free'); }
    };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); el._close(); }
      if (e.key === 'Tab') { const f = [...el.querySelectorAll('button')], i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } };
    document.addEventListener('keydown', key);
    draw(); ($('#dm-guided') || $('#dm-l-x')).focus();
  }
  DM.open = launcher;
  document.addEventListener('click', e => { if (e.target.closest('[data-dm-open]')) { e.preventDefault(); launcher(); } });
  if (!DM.on) return;

  // ====================================================================================================================
  const E = window.ATHAR_DM_ENGINE, DS = window.ATHAR_DEMO_STATE; if (!E) return;
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const get = k => localStorage.getItem('dm.' + k), put = (k, v) => localStorage.setItem('dm.' + k, v);
  let k = +(get('stage') || 0), playing = false, tray = get('tray') === '1', part = get('part') || 'controls', ready = false, note = '';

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

  // ---------- playing: small steps that can be paused, skipped or stopped at any point ----------
  const STOP = {}; let run = 0;
  const alive = t => { if (t !== run) throw STOP; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function kit(t) {
    const wait = async ms => { await sleep(ms); alive(t); };
    const seen = (sel, doc = document) => [...doc.querySelectorAll(sel)].find(e => e.getClientRects().length && !e.disabled);
    const until = async (f, ms = 7000) => { for (const end = Date.now() + ms; ;) { alive(t); const r = f(); if (r) return r; if (Date.now() > end) throw new Error('waited too long'); await sleep(60); } };
    const tap = async (sel, doc = document) => {
      let e = await until(() => seen(sel, doc)); e.scrollIntoView({block: 'center', behavior: REDUCE ? 'auto' : 'smooth'}); await wait(450);
      e = await until(() => seen(sel, doc)); mark(e, doc); await wait(380); alive(t);
      const c0 = window.confirm; window.confirm = () => true; try { e.click(); } finally { window.confirm = c0; }
      return e;
    };
    // the partner's turn: they act by themselves in Automatic; while the guide is playing it also asks a Manual partner
    const partner = async key => { await wait(Math.min(E.delay, 1600)); const n = E.partnerNext(); if (n && n.key === key) await E.step(); await until(() => (E.partnerNext() || {}).key !== key); };
    return {wait, until, tap, partner, alive: () => alive(t)};
  }
  function mark(e, doc = document, x, y) {
    const r = e.getBoundingClientRect(), f = doc !== document && doc.defaultView.frameElement ? doc.defaultView.frameElement.getBoundingClientRect() : {left: 0, top: 0};
    const m = document.createElement('i'); m.className = 'dm-tap'; m.style.left = f.left + (x ?? r.left + r.width / 2) + 'px'; m.style.top = f.top + (y ?? r.top + r.height / 2) + 'px';
    document.body.appendChild(m); setTimeout(() => m.remove(), 900);
  }
  async function glide(el, to, ms, t) { const a = el.scrollTop, d = to - a; if (REDUCE) { el.scrollTop = to; return; } for (let s = performance.now(), p = 0; p < 1;) { await new Promise(requestAnimationFrame); alive(t); p = Math.min(1, (performance.now() - s) / ms); el.scrollTop = a + d * (1 - Math.pow(1 - p, 3)); } }

  const home = async () => { window.closeSheet(); window.show('walk'); $('#v-walk').scrollTop = 0; await window.storyRefresh(); };
  const openCase = async () => { await home(); window.storyOpen(); };

  // ---------- the stages, in the game's own order. level = what must already have happened ----------
  const STAGES = [
    {id: 'mystery', level: 0, t: ['A mystery for two', 'لغز للاثنين'], c: ['Nobody has the full story. Each player gets a different half.', 'ما أحد عنده القصة كاملة. كل لاعب يحصل على نصف مختلف.'],
      view: async () => { window.closeSheet(); window.show('walk'); window.storyIntro(0); },
      play: async q => { await q.wait(2600); await q.tap('#si-next'); const n = await q.until(() => $('#si-name')); if (!n.value) n.value = L('Guest', 'ضيف'); await q.wait(900); await q.tap('#si-next'); await q.until(() => $('.si-clue')); await q.wait(3000); await q.tap('[data-si-go="look"]'); await q.wait(500); }},
    {id: 'friend', level: 1, t: ['A friend joins', 'ينضم صديق'], c: ['Send one link. A second player opens it and the case begins. Salem is simulated.', 'أرسل رابطًا واحدًا. يفتحه لاعب ثانٍ وتبدأ القضية. سالم مُحاكى.'],
      view: home, play: async q => { await q.wait(900); await q.tap('#v-walk [data-obj-go="link"]'); await q.partner('join'); await q.wait(1500); }},
    {id: 'evidence', level: 2, t: ['Different evidence', 'أدلة مختلفة'], c: ['Two alibis here, two on the other phone. Neither player can solve it alone.', 'عذران هنا وعذران على الهاتف الآخر. لا يستطيع أي لاعب حلّها وحده.'],
      view: openCase, play: async q => { await q.wait(2300); await see('2'); await q.wait(2700); await see('1'); await q.wait(700); await q.tap('[data-show-all]'); await q.partner('show'); await q.wait(700); }},
    {id: 'halves', level: 3, t: ['Join the torn halves', 'اجمع النصفين'], c: ['Salem’s half has arrived. Slide the two together and the names appear.', 'وصل نصف سالم. حرّك النصفين ليلتقيا فتظهر الأسماء.'],
      view: openCase, play: async (q, t) => { await q.wait(1200); let r = await q.until(() => $('.cj-slide')); r.scrollIntoView({block: 'center'}); mark(r);
        for (let v = 0; v <= 100; v += 4) { await q.wait(50); r = $('.cj-slide'); if (!r) break; r.value = v; r.dispatchEvent(new Event('input', {bubbles: true})); }
        await q.until(() => $('.cs-reveal')); await q.wait(2300); }},
    {id: 'scene', level: 4, t: ['Search the scene', 'فتّش المشهد'], c: ['One thing was left behind under the palms. It belongs to the person with no alibi.', 'شيء واحد تُرك تحت النخيل. هو لمن ليس له عذر.'],
      view: openCase, play: async q => { await q.wait(500); const b = await q.until(() => $('[data-cs-scene]')), n = +b.dataset.who; await q.tap('[data-cs-scene]');
        const cv = await q.until(() => { const c = $('#wc-c'); return c && c.width > 310 && c; }); cv.scrollIntoView({block: 'center', behavior: 'smooth'}); await q.wait(1500);
        const r = cv.getBoundingClientRect(), x = r.left + r.width * [.22, .7, .45, .78, .3][n - 1], y = r.top + r.height * [.74, .66, .8, .72, .62][n - 1];
        mark(cv, document, x, y); await q.wait(350); cv.dispatchEvent(new MouseEvent('click', {bubbles: true, clientX: x, clientY: y})); await q.wait(1500); await q.tap('.wc .btn.clay'); await q.wait(500); }},
    {id: 'accuse', level: 5, t: ['Name the thief', 'سمِّ السارق'], c: ['Four people are cleared. One name is left. The players accuse together.', 'أربعة ثبتت براءتهم. بقي اسم واحد. يتّهمه اللاعبان معًا.'],
      view: openCase, play: async q => { await q.wait(800); await q.tap('.cs-main[data-accuse]'); await q.until(() => E.cur().status !== 'active'); await q.wait(2300); }},
    {id: 'seal', level: 6, t: ['Go there, scan the Seal', 'اذهب وامسح الختم'], c: ['The ending opens only at a real farm. Its Seal is signed and changes every 30 seconds, so a photo of it is useless.', 'النهاية لا تُفتح إلا في مزرعة حقيقية. ختمها موقّع ويتغيّر كل ٣٠ ثانية، فصورته لا تنفع.'],
      view: openCase, play: async q => { await q.wait(1500); await phone('seal'); await q.wait(3200); await scan(q); await q.until(() => $('#sheet-in .res .burst')); if ((E.partnerNext() || {}).key === 'visit') await q.partner('visit'); await q.until(() => E.cur().status !== 'solved'); await q.wait(1900); }},
    {id: 'ending', level: 7, t: ['The ending', 'النهاية'], c: ['Both players are there. Each reads a different ending, with the farmer’s own words.', 'اللاعبان هناك. كلٌّ يقرأ نهاية مختلفة، وفيها كلمات المزارع نفسه.'],
      view: openCase, play: async (q, t) => { await q.wait(2600); const s = $('#sheet-in'); await glide(s, Math.min(s.scrollHeight - s.clientHeight, 420), 1800, t); await q.wait(1800); }},
    {id: 'leave', level: 7, t: ['Leave something behind', 'اترك أثرًا'], c: ['Bury your half for a stranger. Someone who comes later digs it up, and the story goes on.', 'ادفن نصفك لغريب. من يأتي بعدك ينبشه، فتستمر القصة.'],
      view: openCase, play: async q => { await q.wait(500); await q.tap('[data-st-choose][data-c="bury"]'); await q.partner('keep'); await q.partner('stranger'); await q.wait(1800); }},
    {id: 'community', level: 8, t: ['The community', 'المجتمع'], c: ['Photos, 24-hour stories and place stamps. The accounts shown here are labelled examples.', 'صور وقصص لـ٢٤ ساعة وأختام أماكن. الحسابات المعروضة هنا أمثلة موسومة.'],
      view: async () => { window.closeSheet(); window.ATHAR_MODE.set('com'); $('#v-feed').scrollTop = 0; },
      play: async (q, t) => { await q.wait(1500); await glide($('#v-feed'), 620, 2200, t); await q.wait(900); window.openCamera({mode: 'story'}); await q.tap('#cm-demo'); await q.wait(2300); }},
    {id: 'business', level: 8, t: ['What the farm gains', 'ما تكسبه المزرعة'], c: ['Visits, requests and sales the owner marked as paid, week by week. These are sample numbers.', 'الزيارات والطلبات والمبيعات المدفوعة، أسبوعًا بأسبوع. هذه أرقام نموذجية.'],
      view: async () => { await home(); await phone('seal'); }, play: async q => { const d = () => $('.dm-ph iframe').contentDocument; await q.wait(700); await q.tap('#nh-met', d()); await q.wait(5200); }},
  ];

  // ---------- moving between stages: one move at a time, the last press wins ----------
  function closeLayers() { closePhone(); ['#cm-x', '#rw-x', '.sv-x', '#sv-x'].forEach(s => { const b = $(s); if (b) b.click(); }); document.querySelectorAll('#app > .intro, #app > .cm, #app > .sv, #app > .rw').forEach(e => e.remove()); }
  let want = null, moving = null;
  function go(n, opt = {}) {
    run++; want = {n: Math.max(0, Math.min(STAGES.length - 1, n)), ...opt};
    return moving || (moving = (async () => {
      try { while (want) { const w = want; want = null; await enter(w); } } finally { moving = null; }
      draw(); if (playing) loop();
    })());
  }
  async function enter({n, fresh}) {
    E.cancel(); closeLayers(); k = n; put('stage', k); note = '';
    const s = STAGES[k];
    if (E.me() !== E.P1) await E.switchTo('1');
    if (fresh || level() !== s.level) await E.build(s.level);
    draw();
    await s.view();
  }
  async function loop() {
    const t = ++run, s = STAGES[k];
    try { await s.play(kit(t), t); }
    catch (e) { if (e === STOP) return; console.warn('Demo Mode, stage ' + s.id + ':', e.message); }   // the screen was changed by hand: the next stage restores itself
    if (t !== run) return;
    if (k < STAGES.length - 1) return go(k + 1);
    playing = false; note = L('That is Athar. Every screen is open for you to try.', 'هذا هو أثر. كل الشاشات مفتوحة لتجرّبها.'); draw();
  }
  function setPlay(on) {
    if (!on) return pause(); if (playing) return;
    const over = k === STAGES.length - 1 && note; playing = true;          // Play at the very end starts again
    go(over ? 0 : k, {fresh: !!over}); draw();                              // in the middle, the stage starts again from its checkpoint
  }

  async function see(v) {
    const was = $('#sheet').classList.contains('on') && $('#sheet-in .cs-line, #sheet-in .st-visit, #sheet-in [data-st-choose], #sheet-in .st-doc');
    if (!(await E.switchTo(v))) { window.toast(L('Player 2 has not joined yet.', 'اللاعب ٢ لم ينضم بعد.')); return; }
    window.closeSheet(); if (was) window.storyOpen(); else if ($('#v-me').classList.contains('on')) window.show('me');
    draw();
  }

  // ---------- the farm's phone: the real business portal, in a frame ----------
  function closePhone() { const p = $('.dm-ph'); if (p) p.remove(); }
  async function phone(where) {
    let p = $('.dm-ph');
    if (!p) {
      window.closeSheet(); p = document.createElement('div'); p.className = 'dm-ph'; p.setAttribute('translate', 'no');
      p.innerHTML = `<div class="dm-ph-h"><b>${L('The farm’s phone', 'هاتف المزرعة')}</b><span>${L('Simulated', 'محاكاة')}</span><button aria-label="${L('Close', 'إغلاق')}">${ico('x')}</button></div><iframe title="${L('Athar for business, demo farm', 'أثر للأعمال، مزرعة تجريبية')}" src="app/business.html"></iframe>`;
      p.querySelector('button').onclick = () => { closePhone(); draw(); }; app().appendChild(p); draw();
    }
    const f = p.querySelector('iframe'), ok = () => { try { return f.contentDocument && f.contentDocument.querySelector('#seal-qr svg') && f.contentDocument.querySelector('#nh-met'); } catch { return null; } };
    for (let n = 0; !ok() && n < 120 && p.isConnected; n++) await sleep(100);
    if (where && where !== 'seal' && ok()) f.contentDocument.querySelector(where).click();
    return p;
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
  let scanning = false;
  async function scan(q) {
    if (scanning) return; scanning = true; draw();
    try {
      const p = await phone('seal'), i = document.createElement('div'); i.className = 'dm-scan'; i.innerHTML = `<i></i><span>${L('Simulated scan', 'مسح مُحاكى')}</span>`; p.appendChild(i);
      if (q) await q.wait(1300); else await sleep(1300);
      const code = await readScreen(p) || await DS.sealCode();
      closePhone(); window.openSheet('<div></div>'); await window.handleCode(code);
    } finally { scanning = false; draw(); }
  }
  // the app's own scanner keeps working here with a camera; this adds one button to it, in Demo Mode only
  const scan0 = window.openScan;
  window.openScan = function (lead) { scan0(lead); const sc = $('#sc'); if (!sc) return; const b = document.createElement('button'); b.className = 'btn clay dm-simscan'; b.textContent = L('Simulate Scan', 'محاكاة المسح'); b.onclick = () => { pause(); scan(); }; sc.after(b); };

  // ---------- free simulation: the rest of Athar, each opened where it already lives ----------
  const com = v => { window.closeSheet(); window.ATHAR_MODE.set('com'); if (v) window.show(v); };
  const EXPLORE = [
    ['feed', ['Photo feed', 'صور المجتمع'], () => com()],
    ['story', ['24-hour story and stamps', 'قصة ٢٤ ساعة وأختام'], () => { com(); window.openCamera({mode: 'story'}); }],
    ['post', ['Photo post', 'منشور صورة'], () => { com(); window.openCamera({mode: 'post'}); }],
    ['stamps', ['Your place stamps', 'أختام أماكنك'], () => { window.closeSheet(); window.show('me'); $('[data-ptab="stamps"]').click(); }],
    ['clues', ['Clues people left', 'أدلة تركها الناس'], () => { window.closeSheet(); window.show('evidence'); }],
    ['ai', ['AI clue suggestion and speech', 'اقتراح الذكاء الاصطناعي والصوت'], () => words()],
    ['shop', ['Al Khairat House', 'بيت الخيرات'], () => { window.closeSheet(); window.show('atlas'); const b = $('[data-biz]'); if (b) b.click(); }],
    ['seal', ['Business portal and Seal', 'بوابة الأعمال والختم'], () => phone('seal')],
    ['weeks', ['Weekly analytics', 'إحصاءات أسبوعية'], () => phone('#nh-met')],
    ['old', ['Try an old Seal code', 'جرّب رمز ختم قديم'], async () => { window.openSheet('<div></div>'); await window.handleCode(await E.oldCode()); }],
  ];
  // the matcher (app/story-ai.js) and the voice model (app/emergency/mm.js), both on this device
  function words() {
    window.openSheet(`<div class="dm-ai" translate="no"><h3>${L('Which half fits you?', 'أي نصف يناسبك؟')}</h3><p class="fine">${L('An open model reads your words on this device and suggests a half of the mystery. The words never leave it. The first use downloads the model.', 'نموذج مفتوح يقرأ كلماتك على هذا الجهاز ويقترح نصفًا من اللغز. الكلمات لا تغادره. أول استخدام ينزّل النموذج.')}</p>
      <label class="field"><span>${L('Your words (this is an example)', 'كلماتك (هذا مثال)')}</span><textarea id="dm-w" rows="3" maxlength="280" dir="auto">${L('We walked by the fishing boats in Mirfa at sunset.', 'مشينا عند قوارب الصيد في المرفأ وقت الغروب.')}</textarea></label>
      <div class="row2"><button class="btn soft" id="dm-rec">${L('Speak instead', 'تكلّم بدلًا من الكتابة')}</button><button class="btn clay" id="dm-fit">${L('Suggest a half', 'اقترح نصفًا')}</button></div><p class="dm-ai-r" id="dm-air" role="status"></p></div>`);
    const out = t => { const e = $('#dm-air'); if (e) e.textContent = t; };
    $('#dm-fit').onclick = async e => { const b = e.currentTarget, v = $('#dm-w').value.trim(); if (!v) return; b.disabled = true; out(L('Getting the model ready…', 'نجهّز النموذج…'));
      try { const AI = await import(new URL('app/story-ai.js', document.baseURI).href), r = await AI.matchPiece([{text: v, source: ''}], {onProgress: (f, p) => out(`${L('Downloading the model', 'ننزّل النموذج')} ${Math.round(p || 0)}%`)}), R = window.STORY.ROLE[r.role]; out(L(`Suggested: ${R.who.en}’s half.${r.sure ? '' : ' It is a close call.'}`, `الاقتراح: نصف ${R.who.ar}.${r.sure ? '' : ' والفارق بسيط.'}`)); }
      catch { out(L('The model could not be downloaded on this network. The rest of the demo works without it.', 'تعذّر تنزيل النموذج على هذه الشبكة. بقية العرض تعمل بدونه.')); } b.disabled = false; };
    let rec = null;
    $('#dm-rec').onclick = async e => { const b = e.currentTarget; if (rec) return rec.stop();
      try {
        const st = await navigator.mediaDevices.getUserMedia({audio: true}), ch = []; rec = new MediaRecorder(st); rec.ondataavailable = x => ch.push(x.data);
        rec.onstop = async () => { st.getTracks().forEach(x => x.stop()); rec = null; b.textContent = L('Speak again', 'تكلّم مرة أخرى'); if (!$('#dm-w')) return; out(L('Turning your voice into text on this device…', 'نحوّل صوتك إلى نص على هذا الجهاز…'));
          try { const MM = await import(new URL('app/emergency/mm.js', document.baseURI).href), r = await MM.transcribe(new Blob(ch, {type: ch[0] ? ch[0].type : 'audio/webm'}), {onProgress: (f, p) => out(`${L('Downloading the voice model', 'ننزّل نموذج الصوت')} ${Math.round(p || 0)}%`)}); if ($('#dm-w')) $('#dm-w').value = r.text; out(L('Check the text, then suggest a half.', 'راجع النص ثم اقترح نصفًا.')); }
          catch { out(L('The voice model could not be used here. Type instead.', 'تعذّر استخدام نموذج الصوت هنا. اكتب بدلًا منه.')); } };
        rec.start(); setTimeout(() => rec && rec.state === 'recording' && rec.stop(), 20000); b.textContent = L('Stop', 'أوقف'); out(L('Recording…', 'نسجّل…'));
      } catch { rec = null; out(L('The microphone is not available. Type instead.', 'الميكروفون غير متاح. اكتب بدلًا منه.')); } };
  }

  // ---------- the panel ----------
  const tag = document.createElement('div'); tag.className = 'dm-tag'; tag.setAttribute('translate', 'no'); tag.setAttribute('role', 'note');
  const bar = document.createElement('section'); bar.className = 'dm-p'; bar.setAttribute('translate', 'no');
  document.body.append(tag, bar);
  const fit = () => document.documentElement.style.setProperty('--dm-h', bar.offsetHeight + 'px'); new ResizeObserver(fit).observe(bar);
  let sig = '';
  function draw() {
    const s = STAGES[k], v2 = E.me() === E.P2, n = ready ? E.partnerNext() : null, wide = innerWidth >= 900, open = tray || wide;
    const now = [k, playing, open, part, v2, n && n.key, E.auto, E.delay, AR(), ready, scanning, !!$('.dm-ph'), note, !!moving, !!E.state.players[E.P2]].join('|');
    if (now === sig) return; sig = now;
    const foc = bar.contains(document.activeElement) ? document.activeElement.id : null, sc = bar.querySelector('.dm-tray'), top = sc ? sc.scrollTop : 0;
    tag.innerHTML = `<b>${L('Demo Mode — Simulated Session', 'الوضع التجريبي — جلسة محاكاة')}</b><span>${v2 ? L('Player 2’s phone', 'هاتف اللاعب ٢') : L('Player 1’s phone', 'هاتف اللاعب ١')}</span>`; tag.dir = bar.dir = AR() ? 'rtl' : 'ltr'; tag.classList.toggle('p2', v2);
    bar.setAttribute('aria-label', L('Demo controls', 'أدوات العرض')); bar.classList.toggle('open', open);
    const B = (id, txt, cls = '', dis) => `<button id="dm-${id}" class="${cls}" ${dis ? 'disabled' : ''}>${txt}</button>`;
    bar.innerHTML = `<div class="dm-row"><button id="dm-prev" aria-label="${L('Previous checkpoint', 'المرحلة السابقة')}" ${k ? '' : 'disabled'}>${ico('prev')}</button>
        <button id="dm-play" class="dm-main" aria-label="${playing ? L('Pause', 'إيقاف مؤقت') : L('Play', 'تشغيل')}" aria-pressed="${playing}">${ico(playing ? 'pause' : 'play')}</button>
        <button id="dm-next" aria-label="${L('Next stage', 'المرحلة التالية')}" ${k < STAGES.length - 1 ? '' : 'disabled'}>${ico('next')}</button>
        <div class="dm-now"><small><bdi dir="ltr">${k + 1} / ${STAGES.length}</bdi></small><b>${L(...s.t)}</b></div>
        ${wide ? '' : `<button id="dm-more" aria-expanded="${open}" aria-label="${open ? L('Hide the controls', 'أخفِ الأدوات') : L('More controls', 'أدوات أكثر')}">${ico(open ? 'down' : 'up')}</button>`}</div>
      <p class="dm-c" aria-live="polite">${ready ? note || L(...s.c) : L('Preparing the demo…', 'نجهّز العرض…')}</p>
      ${n && !playing ? `<button id="dm-step" class="dm-step"><small>${L('Simulated partner', 'الشريك المُحاكى')}</small><b>${n.label}</b></button>` : ''}
      ${open ? `<div class="dm-tray">
        <div class="dm-tabs" role="tablist">${[['controls', L('Controls', 'التحكم')], ['stages', L('Stages', 'المراحل')], ['explore', L('Explore', 'استكشف')]].map(([a, b]) => `<button role="tab" id="dm-t-${a}" data-part="${a}" aria-selected="${part === a}">${b}</button>`).join('')}</div>
        ${part === 'controls' ? `<div class="dm-seg" role="group" aria-label="${L('Whose phone you see', 'هاتف من تشاهد')}"><button id="dm-p1" aria-pressed="${!v2}">${L('Player 1', 'اللاعب ١')}</button><button id="dm-p2" aria-pressed="${v2}" ${E.state.players[E.P2] ? '' : 'disabled'}>${L('Player 2', 'اللاعب ٢')}</button></div>
        <div class="dm-seg" role="group" aria-label="${L('Simulated partner', 'الشريك المُحاكى')}"><button id="dm-auto" aria-pressed="${E.auto}">${L('Automatic partner', 'شريك تلقائي')}</button><button id="dm-man" aria-pressed="${!E.auto}">${L('Manual partner', 'شريك يدوي')}</button></div>
        ${E.auto ? `<label class="dm-delay"><span>${L('Partner answers after', 'يردّ الشريك بعد')} <b>${(E.delay / 1000).toFixed(1)} ${L('s', 'ث')}</b></span><input type="range" id="dm-delay" min="500" max="5000" step="500" value="${E.delay}"></label>` : ''}<div class="dm-grid">${B('scan', L('Simulate Scan', 'محاكاة المسح'), 'v', scanning)}${B('restage', L('Restart stage', 'أعد المرحلة'))}${B('restart', L('Restart demo', 'أعد العرض'))}${B('exit', L('Exit Demo Mode', 'اخرج من الوضع التجريبي'))}</div>`
          : part === 'stages' ? `<ol class="dm-list">${STAGES.map((x, i) => `<li><button id="dm-s-${i}" data-stage="${i}" ${i === k ? 'aria-current="step"' : ''}><small>${i + 1}</small>${L(...x.t)}</button></li>`).join('')}</ol>`
          : `<div class="dm-grid">${EXPLORE.map(([id, tt]) => B('x-' + id, L(...tt))).join('')}</div>`}</div>` : ''}`;
    const on = (id, f) => { const b = document.getElementById('dm-' + id); if (b) b.onclick = f; };
    on('prev', () => go(k - 1)); on('next', () => go(k + 1)); on('play', () => setPlay(!playing));
    on('more', () => { tray = !tray; put('tray', tray ? '1' : '0'); draw(); });
    on('step', () => E.step().then(() => draw()));
    on('p1', () => { pause(); see('1'); }); on('p2', () => { pause(); see('2'); });
    on('auto', () => { E.auto = true; draw(); }); on('man', () => { E.auto = false; draw(); });
    on('scan', () => { pause(); scan(); }); on('restage', () => go(k, {fresh: true})); on('restart', () => go(0, {fresh: true}));
    on('exit', () => { if (confirm(L('Exit Demo Mode? The simulated session is deleted and your own Athar opens as you left it.', 'تخرج من الوضع التجريبي؟ تُحذف جلسة المحاكاة ويفتح أثرك الخاص كما تركته.'))) { run++; E.cancel(); DM.exit(); } });
    const dl = $('#dm-delay'); if (dl) { dl.oninput = () => { dl.previousElementSibling.querySelector('b').textContent = `${(dl.value / 1000).toFixed(1)} ${L('s', 'ث')}`; }; dl.onchange = () => { E.delay = dl.value; }; }
    bar.querySelectorAll('[data-part]').forEach(b => b.onclick = () => { part = b.dataset.part; put('part', part); draw(); });
    bar.querySelectorAll('[data-stage]').forEach(b => b.onclick = () => go(+b.dataset.stage));
    EXPLORE.forEach(([id, , f]) => on('x-' + id, () => { pause(); closeLayers(); f(); }));
    if (foc) { const f = document.getElementById(foc); if (f) f.focus({preventScroll: true}); } const tr = bar.querySelector('.dm-tray'); if (tr) tr.scrollTop = top;
    fit();
  }
  const pause = () => { if (playing) { playing = false; run++; draw(); } };
  // touching the app while it plays means "I will take it from here"
  document.addEventListener('pointerdown', e => { if (e.isTrusted && playing && e.target.closest('#app')) { pause(); note = L('Paused. You have the controls.', 'توقّف العرض. التحكم معك.'); draw(); } }, true);
  // follow someone who plays by hand
  setInterval(() => { if (!ready || moving) return; if (!playing && E.me() === E.P1) { const l = level(); if (Math.floor(l) !== STAGES[k].level) { const i = STAGES.findIndex(x => x.level === Math.floor(l)); if (i >= 0) { k = i; put('stage', k); note = ''; } } } draw(); }, 400);
  addEventListener('resize', () => draw());
  const lang0 = window.setLang; window.setLang = function () { const r = lang0.apply(this, arguments); localStorage.setItem('biz.lang', AR() ? 'ar' : 'en'); closePhone(); draw(); return r; };

  // ---------- start: get what the demo needs onto the device first, so the hall's network matters less ----------
  const script = (test, src) => test() ? Promise.resolve() : new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = () => ok(); document.head.append(s); });
  async function boot() {
    draw();
    await Promise.all([script(() => window.qrcode, 'app/vendor/qrcode.js'), script(() => window.jsQR, 'app/vendor/jsQR.js')]);
    ['app/business.html', 'app/app.css', 'app/business-athar.css', 'app/nasib-host.js', 'app/demo-mode/host.js'].forEach(u => fetch(u).catch(() => {}));
    new Image().src = 'assets/photo-plain/dhafra/liwa-oasis-palms-view.jpg';
    const first = get('begun') !== '1';
    if (first) { await E.build(0); put('begun', '1'); tray = DM.kind === 'free' && innerHeight > 700; put('tray', tray ? '1' : '0'); if (DM.kind === 'free') window.storyIntro(0); }
    else { await NASIB.init(); await window.storyRefresh(); }                                           // after a refresh: the same case, paused where it was
    ready = true; draw();
    if (first && DM.kind === 'guided') { playing = true; go(0); }
  }
  window.ATHAR_DM_PANEL = {go, level, STAGES, scan, phone, see, play: () => setPlay(true), pause, get stage() { return k; }, get playing() { return playing; }, get ready() { return ready; }, get moving() { return !!moving; }};
  boot().catch(e => { console.error('Demo Mode could not start:', e); note = L('The demo could not start. Exit and try again.', 'تعذّر بدء العرض. اخرج وحاول مرة أخرى.'); ready = true; draw(); });
})();
