// Stories: a row of circles at the top of the community (yours first), and a full-screen viewer.
// Your own story and your friends' are real Fading Traces (supabase/traces.sql: 24 hours, enforced on the server).
// The other circles are EXAMPLE accounts written by the team so the app is not empty: fictional people, illustrated
// avatars, licensed photographs (assets/photo-plain/CREDITS.md and assets/dune), labelled "Example" in the viewer and
// never counted anywhere.
//   ATHAR_STORIES.row(el, traces, pics)   .open(userKey)
(() => {
  const AR = () => typeof LANG !== 'undefined' && LANG === 'ar';
  const L = (en, ar) => AR() ? ar : en;
  const $ = s => document.querySelector(s);
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const D = 'assets/dune/photo/', P = 'assets/photo-plain/', DH = 'assets/photo-plain/dhafra/';
  const MIN = 6e4, T0 = Date.now();
  // [handle, name, name in Arabic, frame colour, segments: [photo or null (stamp card), caption en, caption ar, minutes ago, stamp place, stamp design]]
  const EX = [
    ['hamdan.liwa', 'Hamdan', 'حمدان', 'v', [[D + 'liwa-sunset-riso-vermilion.webp', 'Liwa doing that thing again', 'ليوا كالعادة تذبحنا بالغروب', 38, 'liwa', 'a'], [D + 'oasis-road-halftone-ultramarine.webp', 'Road to the farm, windows down', 'الطريق للعزبة والدريشة مفتوحة', 31]]],
    ['noura.fest', 'Noura', 'نورة', 's', [[D + 'sand-race-duotone-ink.webp', 'Hill climb day. My heart.', 'يوم التحدي. قلبي طاح', 95], [P + 'moreeb.jpg', 'Tal Moreeb from the top', 'تل مرعب من فوق', 88, 'liwa-festival', 'b']]],
    ['salem.lens', 'Salem', 'سالم', 'u', [[D + 'empty-quarter-riso-vermilion.webp', 'Five in the morning, worth it', 'الساعة خمس الفجر، يسوى', 260], [D + 'liwa-sunset-duotone-ink.webp', 'Same dunes, twelve hours later', 'نفس الطعوس بعد ١٢ ساعة', 140], [D + 'liwa-modis-duotone-ultramarine.webp', 'Liwa from space looks like a fingerprint', 'ليوا من الفضاء كأنها بصمة', 120]]],
    ['aysha.co', 'Aysha & co', 'عائشة والربع', 'd', [[D + 'road-to-moreeb-threshold-ultramarine.webp', 'Convoy of three cars, zero plan', 'ثلاث سيارات وبدون خطة', 300], [P + 'moreeb.jpg', 'We made it', 'وصلنا', 280, 'moreeb', 'a']]],
    ['khalid.halves', 'Khalid', 'خالد', 'v', [[D + 'sadu-majlis-threshold-ink.webp', 'Found the weaving from my clue in a majlis. Need the other half…', 'لقيت النسيج اللي في دليلي في مجلس. أبي النص الثاني…', 70]]],
    ['abusaeed.farm', 'Abu Saeed (farm)', 'أبو سعيد (عزبة)', 'd', [[P + 'palm-grove.jpg', 'First rutab of the season', 'أول رطب الموسم', 180], [D + 'dates-festival-duotone-vermilion.webp', 'Khalas, packed the old way', 'خلاص، معبّى على الطريقة القديمة', 175, 'date-farms', 'b'], [D + 'palm-grove-b-halftone-date.webp', 'Come at seven, before the heat', 'تعالوا الساعة سبع قبل الحر', 170]]],
    ['fatima.souq', 'Fatima', 'فاطمة', 's', [[D + 'dates-festival-halftone-vermilion.webp', 'Souq morning, everyone selling dates', 'صباح السوق والكل يبيع رطب', 420], [D + 'camel-race-liwa-riso-ultramarine.webp', 'Then the camels came through', 'وبعدين مرّت البوش', 410]]],
    ['rashid.mirfa', 'Rashid', 'راشد', 'u', [[null, 'Mirfa this evening. Sea, finally.', 'المرفأ هالمسا. البحر أخيرًا', 560, 'mirfa', 'b']]],
    ['joy.stamps', 'Joy', 'جوي', 'v', [[null, 'Three stamps this week', 'ثلاث أختام هالأسبوع', 640, 'sila', 'a'], [null, 'Delma next', 'الجاية دلما', 630, 'delma', 'b']]],
    ['liwa.karak', 'Liwa Karak (café)', 'كرك ليوا (مقهى)', 's', [[D + 'sadu-majlis-duotone-vermilion.webp', 'Karak after the dunes. Show your stamp, get a luqaimat.', 'كرك بعد الطعوس. ورّنا ختمك وخذ لقيمات', 200, 'liwa', 'a']]],
    ['lena.v', 'Lena', 'لينا', 'u', [[D + 'liwa-fort-night-duotone-ink.webp', 'Dug up a half someone buried at the fort. It changed my whole story.', 'نبشت نص دفنه أحد عند الحصن. غيّر قصتي كلها', 900]]],
    ['mariam.k', 'Mariam', 'مريم', 'd', [[D + 'camel-race-liwa-halftone-ink.webp', 'Solved it with Hessa. It was NOT who we thought.', 'حلّيناه أنا وحصة. ما كان اللي توقعناه أبد', 1100], [D + 'oasis-palms-duotone-date.webp', 'Going back in spring for the next part', 'بنرجع في الربيع للجزء الثاني', 1090, 'date-farms', 'a']]],
    ['faisal.delma', 'Faisal', 'فيصل', 'u', [[DH + 'delma-sunrise.jpg', 'Delma, 5:40 am. Sea like glass.', 'دلما، الفجر. البحر مثل الزجاج', 55, 'delma', 'a'], [DH + 'delma-port-dhows.jpg', 'The old boats, still asleep', 'القوارب القديمة، للحين نايمة', 50]]],
    ['sara.lens', 'Sara', 'سارة', 'v', [[DH + 'tal-moreeb-dunes.jpg', 'Waiting for the light at Moreeb', 'أنتظر الضو في مريب', 140, 'moreeb', 'b'], [DH + 'liwa-fort-night.jpg', 'Fort at night, cold hands', 'الحصن بالليل، إيدي مجمّدة', 120]]],
    ['obaid.camper', 'Obaid', 'عبيد', 'd', [[DH + 'rub-al-khali-dunes.jpg', 'Camp is up. Dallah is on.', 'نصبنا الخيمة. والدلّة على النار', 130, 'moreeb', 'a'], [null, 'No signal. No problem.', 'ما في شبكة. وما في مشكلة', 118, 'liwa-festival', 'b']]],
    ['maitha.dhafra', 'Maitha', 'ميثاء', 's', [[DH + 'sadu-weaving-women.jpg', 'Learning from the masters', 'نتعلم من الأستاذات', 210], [null, 'Sadu class, Thursday', 'درس السدو، الخميس', 205, 'madinat-zayed', 'a']]],
    ['juma.farm', 'Juma', 'جمعة', 'd', [[DH + 'date-grove-aerial.jpg', 'Irrigation morning', 'سقي الصباح', 240], [DH + 'dhafeer-palms.jpg', 'Palms by the old tower', 'نخل عند البرج القديم', 232, 'date-farms', 'b']]],
    ['reem.family', 'Reem and the kids', 'ريم والعيال', 'u', [[DH + 'delma-camel.jpg', 'Camel versus sandwich', 'الجمل ضد الساندويتش', 330, 'delma', 'a']]],
    ['yusuf.mirfa', 'Yusuf', 'يوسف', 'u', [[DH + 'mirfa-shore-pier.jpg', 'Mirfa pier, 6 am', 'رصيف المرفأ، ستة الصبح', 400, 'mirfa', 'a']]],
    ['omar.trail', 'Omar', 'عمر', 'd', [[DH + 'arabian-gazelle.jpg', 'We froze for ten minutes', 'تجمّدنا عشر دقايق', 500]]],
  ];
  const COL = {v: '#ED432B', u: '#2538D9', s: '#F3C43D', d: '#425D43'};
  const AV = {'hamdan.liwa': D + 'liwa-sunset-riso-vermilion.webp', 'noura.fest': D + 'sand-race-duotone-ink.webp', 'salem.lens': D + 'empty-quarter-riso-vermilion.webp',
    'aysha.co': D + 'road-to-moreeb-threshold-ultramarine.webp', 'khalid.halves': D + 'sadu-majlis-threshold-ink.webp', 'abusaeed.farm': P + 'palm-grove.jpg',
    'fatima.souq': D + 'dates-festival-halftone-vermilion.webp', 'rashid.mirfa': D + 'liwa-modis-duotone-ultramarine.webp', 'joy.stamps': D + 'oasis-palms-duotone-date.webp',
    'liwa.karak': D + 'sadu-majlis-duotone-vermilion.webp', 'lena.v': D + 'liwa-fort-night-duotone-ink.webp', 'mariam.k': D + 'camel-race-liwa-riso-ultramarine.webp'};
  const avOf = h => AV[h] ? `assets/avatars/${h}.jpg` : weave(h);   // 136 px cuts of the same photographs (assets/avatars)
  const weave = h => typeof weaveOf === 'function' ? weaveOf(h) : '';
  const ago = m => m < 60 ? L(`${m} min`, `${m} د`) : L(`${Math.floor(m / 60)} h`, `${Math.floor(m / 60)} س`);
  const seenKey = 'athar.sv.seen', seen = () => { try { return JSON.parse(localStorage.getItem(seenKey) || '{}'); } catch { return {}; } };
  const markSeen = id => { const s = seen(); s[id] = 1; localStorage.setItem(seenKey, JSON.stringify(s)); };
  const stampCache = {};
  const stampURL = (id, v) => stampCache[id + v] || (stampCache[id + v] = window.ATHAR_STAMPS ? ATHAR_STAMPS.draw(id, v || 'a', {ink: 'light'}).toDataURL('image/png') : '');

  // every circle is a list of segments; built fresh from the traces and the examples
  let USERS = [];
  function build(traces, pics) {
    const meName = (typeof NASIB !== 'undefined' && NASIB.profile && NASIB.profile.name) || L('You', 'أنت');
    const live = (traces || []).filter(t => new Date(t.expires_at) > Date.now());
    const seg = t => ({id: 'tr:' + t.id, trace: t.id, exp: t.expires_at, img: pics[t.id] || null, cap: t.caption || '', min: Math.max(1, Math.round((Date.now() - new Date(t.created_at)) / MIN)), tag: t.tag, mine: t.mine, adds: t.adds});
    const users = [{key: 'me', me: true, name: meName, segs: live.filter(t => t.mine).map(seg).reverse()}];
    const byFriend = {};
    live.filter(t => !t.mine).forEach(t => { (byFriend[t.user_id] = byFriend[t.user_id] || {key: 'u:' + t.user_id, name: t.name || L('A friend', 'صديق'), friend: true, segs: []}).segs.unshift(seg(t)); });
    users.push(...Object.values(byFriend));
    EX.forEach(([h, en, ar, c, segs]) => users.push({key: 'ex:' + h, handle: h, name: AR() ? ar : en, col: c, example: true,
      segs: segs.map(([img, cen, car, m, st, v], i) => ({id: `ex:${h}:${i}`, img, cap: AR() ? car : cen, min: m, tag: st, stamp: st, v}))}));
    USERS = users;
    return users;
  }
  function row(el, traces, pics) {
    const users = build(traces, pics), s = seen();
    const avatar = u => u.me ? `<span class="sr-me me-av"><i></i></span>` : `<span class="sr-av" style="background-image:url(${avOf(u.handle || u.key)})"></span>`;
    el.innerHTML = `<div class="sr" role="list">${users.map(u => { const unseen = u.segs.some(g => !s[g.id]), has = u.segs.length;
      return `<button class="sr-c${has ? (unseen ? ' new' : ' seen') : ' sr-none'}${u.me ? ' mine' : ''}" data-sr="${esc(u.key)}" role="listitem" style="--c:${COL[u.col] || COL.v}">
        <span class="sr-ring">${avatar(u)}</span>${u.me ? `<i class="sr-plus" data-sr-add aria-label="${L('Add to your story', 'أضف لقصتك')}">+</i>` : ''}
        <b>${esc(u.me ? L('Your story', 'قصتك') : u.name)}</b></button>`; }).join('')}</div>`;
    if (window.paintMe) paintMe();
  }
  // ---------- the viewer ----------
  let V = null;
  function open(key) {
    const ui = USERS.findIndex(u => u.key === key); if (ui < 0) return;
    if (!USERS[ui].segs.length) { if (USERS[ui].me && window.openCamera) openCamera({trace: true}); return; }
    close(); V = {ui, si: 0, t: 0, paused: false, raf: 0, last: 0};
    V.el = document.createElement('div'); V.el.className = 'sv'; V.el.setAttribute('role', 'dialog'); V.el.setAttribute('translate', 'no');
    $('.app').appendChild(V.el); show();
    let down = null, held = false, hold = 0;
    V.el.addEventListener('dragstart', e => e.preventDefault());
    V.el.addEventListener('pointercancel', () => { clearTimeout(hold); held = false; down = null; if (V) { V.paused = false; V.el.classList.remove('held'); } });
    V.el.addEventListener('pointerdown', e => { if (e.target.closest('button,input,a')) return; try { V.el.setPointerCapture(e.pointerId); } catch {} down = {x: e.clientX, y: e.clientY, t: Date.now()}; hold = setTimeout(() => { held = true; V.paused = true; V.el.classList.add('held'); }, 220); });
    V.el.addEventListener('pointerup', e => {
      if (!down) return; clearTimeout(hold); const dx = e.clientX - down.x, dy = e.clientY - down.y; const wasHeld = held; held = false; V.paused = false; V.el.classList.remove('held');
      if (dy > 90 && Math.abs(dy) > Math.abs(dx)) { close(); down = null; return; }
      if (Math.abs(dx) > 70) { user(dx < 0 ? 1 : -1); down = null; return; }
      if (!wasHeld && Math.abs(dx) < 10 && Math.abs(dy) < 10) { const r = V.el.getBoundingClientRect(); step(e.clientX - r.left < r.width / 3 === !AR() ? -1 : 1); }
      down = null;
    });
    document.addEventListener('keydown', key2);
    tick(performance.now());
  }
  function key2(e) { if (!V) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') step(AR() ? -1 : 1); if (e.key === 'ArrowLeft') step(AR() ? 1 : -1); }
  const DUR = 5200;
  function tick(now) {
    if (!V) return; if (V.last && !V.paused && !V.reply) V.t += now - V.last; V.last = now;
    const bar = V.el.querySelector('.sv-bars i.now b'); if (bar) bar.style.width = Math.min(100, V.t / DUR * 100) + '%';
    if (V.t >= DUR) step(1);
    V.raf = requestAnimationFrame(tick);
  }
  function step(d) { const u = USERS[V.ui]; V.t = 0; V.si += d; if (V.si >= u.segs.length) return user(1); if (V.si < 0) { if (V.ui > 0 && USERS[V.ui - 1].segs.length) { user(-1, true); return; } V.si = 0; } show(); }
  function user(d, last) {
    let i = V.ui + d; while (USERS[i] && !USERS[i].segs.length) i += d;
    if (!USERS[i]) return close();
    V.ui = i; V.si = last ? USERS[i].segs.length - 1 : 0; V.t = 0; show();
  }
  async function show() {
    const u = USERS[V.ui], g = u.segs[V.si]; markSeen(g.id);
    if (g.trace && !g.img) { try { const full = await NASIB.traceGet(g.trace); g.img = full && full.image; } catch {} }
    const place = g.tag && window.ATHAR_STAMPS && ATHAR_STAMPS.byId[g.tag] ? (AR() ? ATHAR_STAMPS.byId[g.tag].ar : ATHAR_STAMPS.byId[g.tag].en) : '';
    const av = u.me ? `<span class="sv-av me-av"><i></i></span>` : `<span class="sv-av" style="background-image:url(${avOf(u.handle || u.key)})"></span>`;
    const stage = g.img ? `<img class="sv-img" src="${g.img}" alt="" draggable="false">` : `<div class="sv-card" style="--c:${COL[u.col] || COL.v}"></div>`;
    V.el.innerHTML = `<div class="sv-bars">${u.segs.map((_, k) => `<i class="${k < V.si ? 'done' : k === V.si ? 'now' : ''}"><b></b></i>`).join('')}</div>
      <div class="sv-stage">${stage}${g.stamp ? `<img class="sv-stamp ${g.img ? '' : 'big'}" draggable="false" src="${stampURL(g.stamp, g.v)}" alt="">` : ''}${g.trace && g.exp ? '<canvas class="sv-sand"></canvas>' : ''}<div class="sv-shade"></div></div>
      <div class="sv-top">${av}<div class="sv-who"><b>${esc(u.me ? L('Your story', 'قصتك') : u.name)}</b><span class="mono">${esc([ago(g.min), place, u.example ? L('EXAMPLE', 'مثال') : ''].filter(Boolean).join(' · '))}</span></div>
        <a class="sv-998" href="tel:998">998</a><button class="sv-x" data-sv-x aria-label="${L('Close', 'إغلاق')}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      ${g.cap ? `<p class="sv-cap" dir="auto">${esc(g.cap)}</p>` : ''}
      <div class="sv-foot">${u.me ? `<button data-sv-del>${L('Delete', 'احذف')}</button><button data-sv-more>${L('Add another', 'أضف أخرى')}</button>${g.adds ? `<button data-sv-open>${L(`${g.adds} added their side`, `${g.adds} أضاف زاويته`)}</button>` : ''}`
        : `<input id="sv-reply" dir="auto" maxlength="140" placeholder="${u.example ? L('Reply (example account: nothing is sent)', 'رد (حساب مثال: لا يُرسل شيء)') : L('Reply with your side…', 'رد بزاويتك…')}">
           <button class="sv-heart" data-sv-like aria-label="${L('Like', 'أعجبني')}"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button>
           ${u.friend ? (g.adds ? `<button data-sv-open>${L('Both sides', 'الزاويتان')}</button>` : `<button data-sv-side>${L('Add your side', 'أضف زاويتك')}</button>`) : ''}`}</div>`;
    V.el.querySelector('[data-sv-x]').onclick = close;
    // a trace fades: sand by its age; holding to pause blows it away so you can look
    const sc = V.el.querySelector('.sv-sand'); if (sc && window.ATHAR_TRACES) { const r = sc.getBoundingClientRect(); sc.width = r.width; sc.height = r.height;
      const age = Math.max(0, Math.min(1, 1 - (new Date(g.exp) - Date.now()) / 864e5)); sc.getContext('2d').drawImage(ATHAR_TRACES.sand(sc.width, sc.height, age, 7), 0, 0); }
    const inp = V.el.querySelector('#sv-reply');
    if (inp) { inp.onfocus = () => V.reply = true; inp.onblur = () => V.reply = false;
      inp.onkeydown = e => { if (e.key === 'Enter' && inp.value.trim()) { toast(u.example ? L('This is an example account: the reply stays on your phone.', 'هذا حساب مثال: الرد يبقى في جوالك.') : L('Sent', 'أُرسل')); inp.value = ''; inp.blur(); } }; }
    const like = V.el.querySelector('[data-sv-like]'); if (like) like.onclick = () => { like.classList.toggle('on'); };
    const side = V.el.querySelector('[data-sv-side]'); if (side) side.onclick = () => { const id = g.trace; close(); openCamera({addTo: id}); };
    const del = V.el.querySelector('[data-sv-del]'); if (del) del.onclick = async () => { V.paused = true; try { await NASIB.traceDelete(g.trace); toast(L('Deleted', 'حُذفت')); } catch (e) { toast(e.message); } u.segs.splice(V.si, 1); if (!u.segs.length) { close(); } else { V.si = Math.min(V.si, u.segs.length - 1); V.paused = false; show(); } if (window.ATHAR_TRACES) ATHAR_TRACES.refresh(); };
    const more = V.el.querySelector('[data-sv-more]'); if (more) more.onclick = () => { close(); openCamera({trace: true}); };
    const op = V.el.querySelector('[data-sv-open]'); if (op) op.onclick = () => { const id = g.trace; close(); ATHAR_TRACES.open(id); };
    if (window.paintMe) paintMe();
  }
  function close() { if (!V) return; cancelAnimationFrame(V.raf); document.removeEventListener('keydown', key2); V.el.remove(); V = null; const el = $('#tr-strip'); if (el && window.ATHAR_TRACES) ATHAR_TRACES.paint(); }
  // one handler for the row: the circle opens the story, the small plus opens the camera
  document.addEventListener('click', e => {
    const add = e.target.closest('#tr-strip [data-sr-add]'); if (add) { e.stopPropagation(); if (window.openCamera) openCamera({trace: true}); return; }
    const c = e.target.closest('#tr-strip [data-sr]'); if (c) open(c.dataset.sr);
  });
  window.ATHAR_STORIES = {row, open, close, build, EXAMPLES: EX, get users() { return USERS; }};
})();
