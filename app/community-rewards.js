// Community rewards: every 25 eligible likes on a post earn its author 10 Grains, in the Grains balance Athar already has.
//
//   Grains earned = floor(eligible likes / 25) x 10        (both numbers are in CFG)
//
// WHAT IS REAL TODAY. Posts and likes in Athar are kept on one phone and the example accounts' likes are made up, so there
// is nothing a server could check. For that reason this file never pays Grains in normal Athar: there is no function that
// does it. The card explains the rule and says it starts with the pilot. The full loop runs only in Demo Mode, on that
// tab's private storage (app/demo-mode/isolate.js), and is labelled as simulated.
// What real payment needs is written in docs/COMMUNITY-REWARDS.md.
(() => {
  const CFG = Object.freeze({likes: 25, grains: 10, perDay: 100});                     // perDay: the most Grains one author can earn from likes in a day
  const DEMO = !!(window.ATHAR_DM && ATHAR_DM.on);
  const $ = s => document.querySelector(s);
  const AR = () => document.documentElement.lang === 'ar';
  const L = (en, ar) => AR() ? ar : en;

  // ---------- the rule, on its own (no screen, no storage) ----------
  const grainsFor = (likes, c = CFG) => Math.floor(Math.max(0, likes) / c.likes) * c.grains;
  function progress(likes, c = CFG) { const n = Math.max(0, Math.floor(likes)), into = n % c.likes; return {likes: n, into, of: c.likes, left: c.likes - into, earned: grainsFor(n, c)}; }

  // A book of likes. One active like per account per post, none from the author, none from example accounts (unless the whole
  // book is a simulation). A milestone is paid once: "paid" only ever goes up, so unlike and like again earns nothing more.
  // io = {load, save, pay(entry)}; pay must ignore an entry whose key it already has.
  function book(io, {simulated = false, cfg = CFG, day = () => new Date().toISOString().slice(0, 10)} = {}) {
    const open = () => Object.assign({posts: {}, days: {}}, io.load());
    const count = p => Object.keys(p.likes).length;
    function settle(b, id) {
      const p = b.posts[id], d = p.author + '|' + day(); let got = 0;
      while (!p.removed && p.paid < Math.floor(count(p) / cfg.likes) && (b.days[d] || 0) + cfg.grains <= cfg.perDay) {
        p.paid++; b.days[d] = (b.days[d] || 0) + cfg.grains; got += cfg.grains;
        io.pay({key: `community:${id}:${p.paid}`, author: p.author, pts: cfg.grains, post: id, milestone: p.paid, simulated});
      }
      return got;
    }
    return {
      add(id, author, {sample = false} = {}) { const b = open(); if (!b.posts[id]) { b.posts[id] = {author, sample, likes: {}, paid: 0}; io.save(b); } },
      like(id, who, {sample = false} = {}) {
        const b = open(), p = b.posts[id], no = why => ({ok: false, why, earned: 0});
        if (!p || p.removed) return no('no-post'); if (!who) return no('no-account'); if (who === p.author) return no('own-post');
        if ((sample || p.sample) && !simulated) return no('example-account'); if (p.likes[who]) return no('already-liked');
        p.likes[who] = 1; const earned = settle(b, id); io.save(b); return {ok: true, earned, likes: count(p)};
      },
      unlike(id, who) { const b = open(), p = b.posts[id]; if (!p || !p.likes[who]) return {ok: false}; delete p.likes[who]; io.save(b); return {ok: true, likes: count(p)}; },
      remove(id) { const b = open(); if (b.posts[id]) { b.posts[id].removed = true; io.save(b); } },
      post(id) { const p = open().posts[id]; return p && !p.removed ? {...progress(count(p), cfg), earned: p.paid * cfg.grains} : null; },
      totals(author) { const l = Object.entries(open().posts).filter(([, p]) => p.author === author && !p.removed).map(([id]) => this.post(id)); return {earned: Object.values(open().posts).filter(p => p.author === author).reduce((s, p) => s + p.paid * cfg.grains, 0), best: l.sort((a, b) => a.left - b.left)[0] || null}; },
    };
  }

  // ---------- Demo Mode only: the simulated book, on the demo tab's private storage ----------
  const KEY = 'athar.community', ME = 'me';
  const sim = DEMO ? book({
    load: () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, save: b => localStorage.setItem(KEY, JSON.stringify(b)),
    pay: e => { if (!ATHAR.ledger().some(x => x.key === e.key)) ATHAR.addEntry({type: 'community', key: e.key, pts: e.pts, simulated: true, note: L('25 likes on your post (simulated)', '٢٥ إعجابًا على منشورك (محاكاة)')}); },
  }, {simulated: true}) : null;
  const fromLikes = () => ATHAR.ledger().filter(e => e.type === 'community').reduce((s, e) => s + e.pts, 0);

  // ---------- words ----------
  const num = n => AR() ? String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n);
  const few = n => n % 100 >= 3 && n % 100 <= 10;
  const likesW = n => AR() ? (n === 1 ? 'إعجاب واحد' : n === 2 ? 'إعجابان' : `${num(n)} ${few(n) ? 'إعجابات' : n % 100 > 10 ? 'إعجابًا' : 'إعجاب'}`) : `${n} ${n === 1 ? 'like' : 'likes'}`;
  const grainsW = n => AR() ? `${num(n)} ${few(n) ? 'حبات' : 'حبة'}` : `${n} Grains`;
  const heart = '<svg class="i" aria-hidden="true"><use href="#i-heart"/></svg>';
  const bar = (p, full) => `<span class="cr-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${CFG.likes}" aria-valuenow="${full ? CFG.likes : p.into}" aria-label="${L('Likes to the next 10 Grains', 'الإعجابات حتى الحبات العشر التالية')}"><i style="--p:${(full ? 1 : p.into / p.of).toFixed(3)}"></i></span>`;
  const ofW = p => L(`${p.into}/${p.of} likes`, `${num(p.into)} من ${num(p.of)} إعجابًا`);

  // ---------- the card in Community ----------
  function cardHTML() {
    const t = sim ? sim.totals(ME) : {best: null}, p = t.best || progress(0);
    return `<section class="cr-card" id="cr-card" aria-label="${L('Community rewards', 'مكافآت المجتمع')}">
      <span class="cr-tag">${DEMO ? L('Simulated likes', 'إعجابات مُحاكاة') : L('Starts with the pilot', 'يبدأ مع المرحلة التجريبية')}</span>
      <h3>${L('Share your Athar. Earn rewards.', 'شارك أثرك، واكسب مكافآت.')}</h3>
      <p>${L('Every 25 likes earns you 10 Grains. Redeem them at participating local businesses.', 'كل ٢٥ إعجابًا تكسبك ١٠ حبات. استبدلها لدى المحلات المحلية المشاركة.')}</p>
      <div class="cr-nums"><span><b id="cr-bal">${ATHAR.balance()}</b> ${L('Grains', 'حبة')}</span><span><b id="cr-com">${fromLikes()}</b> ${L('from likes', 'من الإعجابات')}</span></div>
      ${DEMO ? `<div class="cr-row">${bar(p)}<small>${ofW(p)}</small></div>` : `<small class="cr-note">${L('Likes are not counted yet, so they do not give Grains today.', 'لا تُحتسب الإعجابات بعد، فلا تعطي حبات اليوم.')}</small>`}
      <div class="cr-acts"><button class="btn" type="button" data-cr="rewards">${L('Explore Rewards', 'استكشف المكافآت')}</button>${DEMO ? `<button class="cr-see" type="button" data-cr="see">${L('Watch the 25th like', 'شاهد الإعجاب ٢٥')}</button>` : ''}</div></section>`;
  }
  function paintCard() { const c = $('#cr-card'); if (c) c.outerHTML = cardHTML(); else { const at = $('#rw-home'); if (at) at.insertAdjacentHTML('afterend', cardHTML()); } }

  // ---------- the line under your own post ----------
  let hit = null;                                                                       // the post whose milestone has just been reached (Demo Mode)
  function lineHTML(id) {
    const p = sim && sim.post(id); if (!p) return '';
    const now = hit === id;
    return `<div class="cr-line${now ? ' hit' : ''}" data-cr-line="${id}"><div class="cr-top"><span class="cr-likes">${heart}<b>${likesW(p.likes)}</b></span><span class="cr-got">${p.earned ? L(`${p.earned} Grains earned`, `كسبت ${grainsW(p.earned)}`) : ''}</span></div>
      ${bar(p, now)}<small>${now ? L('25 likes reached!', 'وصلت إلى ٢٥ إعجابًا!') : L(`${ofW(p)} · ${p.left} more ${p.left === 1 ? 'like' : 'likes'} to earn 10 Grains`, `${ofW(p)} · ${p.left === 1 ? 'إعجاب واحد يكفي' : 'بقي ' + likesW(p.left)} لتكسب ١٠ حبات`)}</small>
      ${now ? `<div class="cr-win"><b>${L('+10 Grains', '<bdi dir="ltr">+١٠</bdi> حبات')}</b><span>${L('Your balance', 'رصيدك')} <b class="cr-now">${ATHAR.balance()}</b></span></div>` : ''}</div>`;
  }
  const wrap = (name, f) => { const was = window[name]; if (typeof was === 'function') window[name] = function () { return f(was, this, arguments); }; };
  wrap('renderFeed', (was, me, a) => { const r = was.apply(me, a); paintCard(); return r; });
  // in the demonstration both players have just sealed a visit at the shop, so their post says so
  const here = t => sim && sim.post(t.id) ? {...t, sealed: true} : t, named = (t, h) => sim && sim.post(t.id) ? h.replace('SEALED AT AL DHAFRA', 'SEALED AT ' + L('AL KHAIRAT HOUSE', 'بيت الخيرات')).replace('class="pimg"', `class="pimg" style="object-position:50% ${stampAt()}%"`) : h;
  let stampY = .5;                                                                      // where the stamp is in the 9:16 picture, so the feed's crop shows it
  const stampAt = () => { const w = ($('#v-feed') || {}).clientWidth || 390, h = w * 16 / 9; return Math.round(100 * Math.max(0, Math.min(1, (stampY * h - 150) / (h - 300)))); };
  wrap('myPostHTML', (was, me, a) => named(a[0], was.call(me, here(a[0]))).replace(/<\/article>\s*$/, () => lineHTML(a[0].id) + '</article>'));
  wrap('openMyPost', (was, me, a) => { const r = was.apply(me, a), row = $('#sheet-in .pview .row2'); if (row) row.insertAdjacentHTML('beforebegin', lineHTML(a[0])); return r; });
  wrap('renderPts', (was, me, a) => { const r = was.apply(me, a); paintCard(); return r; });
  // the existing rewards screen: one more line under "How you earn them"
  wrap('openPouch', (was, me, a) => { const r = was.apply(me, a), ul = $('#sheet-in .pouch-earn');
    if (ul) ul.insertAdjacentHTML('beforeend', `<li class="cr-li"><b>+${CFG.grains}</b> ${L('Every 25 likes on a post you share', 'كل ٢٥ إعجابًا على منشور تشاركه')} ${DEMO ? L('(simulated here)', '(محاكاة هنا)') : L('(starts with the pilot)', '(يبدأ مع المرحلة التجريبية)')}</li>`); return r; });

  // ---------- after a visit or an ending: an optional invitation to share ----------
  const cta = () => `<div class="cr-cta"><p>${DEMO ? L('Share your discovery with the community and earn Grains.', 'شارك اكتشافك مع المجتمع واكسب حبات.') : L('Share your discovery with the community.', 'شارك اكتشافك مع المجتمع.')}</p><button class="btn soft" type="button" data-cr="share">${L('Share Your Athar', 'شارك أثرك')}</button></div>`;

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cr]'); if (!b) return;
    if (b.dataset.cr === 'rewards') window.openPouch();
    if (b.dataset.cr === 'share') { window.closeSheet(); window.openCamera({mode: 'post'}); }        // the camera already knows the place you scanned, and its stamp
    if (b.dataset.cr === 'see' && window.ATHAR_DM_PANEL) ATHAR_DM_PANEL.go(4, {fresh: true, extra: true});
  });

  // ---------- what the demonstration presses (app/demo-mode/panel.js) ----------
  const demo = DEMO ? {
    // a shared post with 24 simulated likes, a simulated earlier balance, and a made-up shop with three made-up rewards
    async prepare(id, pub, y) {
      hit = null; stampY = y || .5; sim.add(id, ME); for (let i = 1; i < CFG.likes; i++) sim.like(id, 'sim-' + i, {sample: true});
      const k = 'community:earlier'; if (!ATHAR.ledger().some(e => e.key === k)) ATHAR.addEntry({type: 'community', key: k, pts: 60, simulated: true, note: L('Earlier posts (simulated)', 'منشورات سابقة (محاكاة)')});
      ATHAR.addLocalPlace({placeId: 'sample-shop', pub, name: L('Sample café (made up)', 'مقهى نموذجي (غير حقيقي)'), lat: '', lon: '', rewards: [
        {id: 's1', name: L('Karak tea (example reward)', 'شاي كرك (مكافأة للمثال)'), cost: 100}, {id: 's2', name: L('Box of dates (example reward)', 'علبة تمر (مكافأة للمثال)'), cost: 200}, {id: 's3', name: L('Family breakfast (example reward)', 'فطور عائلي (مكافأة للمثال)'), cost: 300}]});
      REG = await ATHAR.registry(); window.renderPts(); window.renderFeed();
    },
    like(id, who = 'sim-' + CFG.likes) {
      const from = ATHAR.balance(), r = sim.like(id, who, {sample: true}); if (!r.ok) return r;
      if (r.earned) hit = id; const el = document.querySelector(`[data-cr-line="${id}"]`); if (el) el.outerHTML = lineHTML(id); window.renderPts();
      if (r.earned) count(from, ATHAR.balance()); return r;
    },
    sim,
  } : null;
  function count(a, b) {                                                               // the balance climbs in front of the audience
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const t0 = performance.now();
    (function tick() { const p = Math.min(1, Math.max(0, (performance.now() - t0 - 500) / 700)), v = Math.round(a + (b - a) * p); document.querySelectorAll('.cr-now,#cr-bal').forEach(e => { e.textContent = v; }); if (p < 1) requestAnimationFrame(tick); })();
  }

  window.ATHAR_CR = {CFG, grainsFor, progress, book, cta, demo};
  if ($('#feed-list')) paintCard();
})();
