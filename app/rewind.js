// ما يتذكّره الرمل · What the Sand Remembers. A short full-screen desert film of one person's real journey in Athar.
// Built only from their own activity (posts and photos on this phone, verified visits, mysteries, halves buried and
// found, requests to farms, grains). A scene with no real data is skipped; nothing is invented. The desert identity
// is chosen by rules from that activity (not AI) and explained with the person's own facts. The music is a licensed
// recording (Ibn Al-Noor, Kevin MacLeod, CC BY 4.0) that starts only after a tap, timed so its lift meets the identity. Pause, skip, replay, mute and reduced motion are respected.
// Uses the page's helpers ($, esc, store, myPosts, PLACES, ATHAR, LANG, toast) and NASIB.
(() => {
  const L = (en, ar) => (LANG === 'ar' ? ar : en);
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IDS = {
    wanderer: {en: 'The Wanderer', ar: 'الرحّال', why: (f) => L(`You sealed ${f.places === 1 ? 'a place with your own hands' : `${f.places} different places`}. You go where the road goes.`, `ختمت ${f.places} أماكن مختلفة. تمضي حيث يمضي الطريق.`)},
    keeper: {en: 'The Keeper', ar: 'الحارس', why: (f) => L(`You buried ${f.buried} and kept what mattered. Stories are safe with you.`, `دفنت ${f.buried} واحتفظت بما يهم. القضايا في أمان معك.`)},
    pathfinder: {en: 'The Pathfinder', ar: 'الدليل', why: (f) => L(`You opened ${f.chapters} ${f.chapters === 1 ? 'chapter' : 'chapters'} with your people. You bring others into the case.`, `فتحت ${f.chapters} من الفصول مع أهلك وأصحابك. تُدخل الآخرين إلى القضية.`)},
    falcon: {en: 'The Falcon', ar: 'الصقر', why: (f) => L(`You solved ${f.solved} ${f.solved === 1 ? 'mystery' : 'mysteries'}. You see what others miss.`, `حللت ${f.solved} من الألغاز. ترى ما يفوت الآخرين.`)},
    oasis: {en: 'The Oasis', ar: 'الواحة', why: (f) => L(`You shared ${f.moments} ${f.moments === 1 ? 'moment' : 'moments'} with your people. They gather around you.`, `شاركت ${f.moments} من اللحظات مع ناسك. يجتمعون حولك.`)},
    echo: {en: 'The Echo', ar: 'الصدى', why: (f) => L(`What you left behind changed ${f.changed} ${f.changed === 1 ? 'stranger’s investigation' : 'strangers’ investigations'}. You are still being heard.`, `ما تركته غيّر قضية ${f.changed} من الغرباء. وما زال صوتك يُسمع.`)},
    mirage: {en: 'The Mirage', ar: 'السراب', why: (f) => L(`You found ${f.found} ${f.found === 1 ? 'half' : 'halves'} that others left. Your path is never the expected one.`, `وجدت ${f.found} من الأنصاف التي تركها غيرك. طريقك لا يكون المتوقع أبدًا.`)},
  };

  // ---------- the facts, from real activity only ----------
  async function facts() {
    const f = {name: (typeof NASIB !== 'undefined' && NASIB.profile && NASIB.profile.name) || L('Visitor', 'زائر'), photos: [], places: 0, fav: null, favN: 0,
      partner: null, solved: 0, chapters: 0, buried: 0, found: 0, changed: 0, moments: 0, requests: 0, grains: 0, spent: 0, seasons: new Set()};
    const posts = (() => { try { return myPosts(); } catch { return []; } })();
    for (const p of posts.filter(p => p.photo).slice(0, 6)) { const b = await ATHAR.kvGet('photo.' + p.id).catch(() => null); if (!b) continue;
      const url = URL.createObjectURL(b), img = new Image(); img.src = url; await img.decode().catch(() => {});
      const fo = window.ATHAR_FOCUS && img.naturalWidth ? ATHAR_FOCUS(img) : {fx: .5, fy: .5};
      f.photos.push({url, text: p.text || '', shape: img.naturalHeight > img.naturalWidth * 1.1 ? 'tall' : img.naturalWidth > img.naturalHeight * 1.1 ? 'wide' : 'square', pos: `${Math.round(fo.fx * 100)}% ${Math.round(fo.fy * 100)}%`}); }
    f.stamps = [];
    const count = {};
    posts.forEach(p => { if (p.sealed !== false && p.place !== 'dhafra') count[p.place] = (count[p.place] || 0) + 1; });
    try { Object.keys(store('sealed')).forEach(id => count[id] = (count[id] || 0) + 1); } catch {}
    const ledger = ATHAR.ledger();
    f.grains = ledger.filter(e => e.pts > 0).reduce((s, e) => s + e.pts, 0);
    f.spent = -ledger.filter(e => e.pts < 0).reduce((s, e) => s + e.pts, 0);
    try {
      await NASIB.init();
      if (NASIB.profile) {
        // your own stories are your photographs too
        try { for (const t of (await NASIB.traceList()).filter(t => t.mine).slice(0, Math.max(0, 6 - f.photos.length))) { const full = await NASIB.traceGet(t.id); if (!full || !full.image) continue;
          const img = new Image(); img.src = full.image; await img.decode().catch(() => {}); const fo = window.ATHAR_FOCUS && img.naturalWidth ? ATHAR_FOCUS(img) : {fx: .5, fy: .5};
          f.photos.push({url: full.image, text: full.caption || '', shape: img.naturalHeight > img.naturalWidth * 1.1 ? 'tall' : 'wide', pos: `${Math.round(fo.fx * 100)}% ${Math.round(fo.fy * 100)}%`}); } } catch {}
        const [visits, me, moments, asks, places] = await Promise.all([NASIB.visits(), NASIB.storyMe(), NASIB.moments(), NASIB.asks(), NASIB.places()]);
        const vc = {}; visits.forEach(v => { vc[v.place_id] = (vc[v.place_id] || 0) + 1; f.seasons.add(v.season); });
        const top = Object.entries(vc).sort((a, b) => b[1] - a[1])[0];
        if (top) { const pl = places.find(x => x.id === top[0]); f.fav = {name: pl ? L(pl.name, pl.name_ar || pl.name) : top[0]}; f.favN = top[1]; }
        f.places = Object.keys(vc).length;
        // a stamp for every place really sealed (verified visits only): Athar's own places, or the business's own stamp
        const OWN = {fort: 'liwa', moreeb: 'moreeb', farm: 'date-farms', falcon: 'madinat-zayed', mirfa: 'mirfa'};
        if (window.ATHAR_STAMPS) f.stamps = Object.keys(vc).slice(0, 8).map(id => { const pl = places.find(x => x.id === id);
          return OWN[id] || (ATHAR_STAMPS.byId[id] ? id : ATHAR_STAMPS.business(id, pl ? pl.name : id, pl && /farm|مزرع/i.test(pl.name) ? 'farm' : 'shop').id); });
        const ss = me.sessions.filter(s => s.status !== 'declined' && !s.anon);
        f.chapters = ss.length; f.solved = me.sessions.filter(s => ['solved', 'reunited', 'closed'].includes(s.status)).length;
        const pc = {}; ss.forEach(s => pc[s.partnerName] = (pc[s.partnerName] || 0) + 1);
        const tp = Object.entries(pc).sort((a, b) => b[1] - a[1])[0]; if (tp) f.partner = tp[0];
        f.buried = me.items.filter(i => i.mine && i.key === 'after.bury').length;
        f.found = me.items.filter(i => i.mine && i.key === 'found').length;
        f.changed = me.items.filter(i => i.mine && i.key === 'was_found').length;
        f.moments = moments.filter(m => m.mine).length;
        f.requests = asks.filter(a => a.from_user === NASIB.me && ['pick', 'request', 'adopt'].includes(a.kind)).length;
      }
    } catch { /* offline: the film uses what is on this phone */ }
    if (!f.fav) { const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0]; if (top) { const pl = PLACES.find(p => p.id === top[0]); f.fav = {name: pl ? L(pl.name, pl.ar) : top[0], img: pl && pl.hero}; f.favN = top[1]; f.places = Math.max(f.places, Object.keys(count).length); } }
    else { const pl = PLACES.find(p => (p.name || '').toLowerCase() === String(f.fav.name).toLowerCase()); if (pl) f.fav.img = pl.hero; }
    f.buried += (() => { try { return myBuried().length; } catch { return 0; } })();
    f.identity = identity(f);
    return f;
  }
  // the identity: the strongest real signal; ties go to the rarer identity
  function identity(f) {
    const score = {echo: f.changed * 5, mirage: f.found * 4, keeper: f.buried * 2, falcon: f.solved * 3, pathfinder: f.chapters * 2, oasis: f.moments * 1.5, wanderer: f.places * 1.2};
    const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
    return best && best[1] > 0 ? best[0] : null;
  }

  // ---------- the film ----------
  let box, cv, g, grains = [], wind = .5, raf, scenes = [], at = 0, timer, paused = false, audio = null, muted = false, F;
  function sandLoop() {
    const W = cv.width / (devicePixelRatio || 1), H = cv.height / (devicePixelRatio || 1);
    g.clearRect(0, 0, W, H);
    if (!REDUCE && !paused) for (let i = 0; i < 4 * wind; i++) grains.push({x: -4, y: Math.random() * H, vx: 1 + Math.random() * 3 * wind, vy: (Math.random() - .5) * .5, s: .6 + Math.random() * 1.8, c: ['#F3C43D', '#d9b25a', '#ED432B', '#F5EFE3'][Math.floor(Math.random() * 4)], l: 300});
    grains = grains.filter(q => q.l-- > 0 && q.x < W + 6);
    for (const q of grains) { if (!paused) { q.x += q.vx; q.y += q.vy; } g.globalAlpha = Math.min(1, q.l / 60) * .85; g.fillStyle = q.c; g.fillRect(q.x, q.y, q.s, q.s); }
    raf = requestAnimationFrame(sandLoop);
  }
  function burst(x, y, n = 260) { if (REDUCE) return; for (let i = 0; i < n; i++) grains.push({x, y, vx: (Math.random() - .5) * 8, vy: (Math.random() - .5) * 6, s: .8 + Math.random() * 2, c: ['#F3C43D', '#ED432B', '#F5EFE3'][i % 3], l: 60 + Math.random() * 60}); }

  // music: a licensed recording, faded in and out; its lift (about 36 s in) is timed to land on the identity
  const LIFT = 36;
  function music() {
    if (audio) return;
    const el = new Audio('assets/audio/ibn-al-noor.mp3'); el.preload = 'auto'; el.volume = 0;
    const before = scenes.slice(0, scenes.findIndex(x => x.cls === 'identity')).reduce((t, x) => t + x.d, 0) / 1000;
    el.currentTime = Math.max(0, LIFT - before - (at ? scenes.slice(0, at).reduce((t, x) => t + x.d, 0) / 1000 : 0));
    el.play().catch(() => {});
    audio = {el, fade: setInterval(() => { if (!audio) return; el.volume = Math.min(.8, el.volume + .04); if (el.volume >= .8) clearInterval(audio.fade); }, 100)};
  }
  function stopMusic() { if (!audio) return; const a = audio; audio = null; clearInterval(a.fade);
    const f = setInterval(() => { a.el.volume = Math.max(0, a.el.volume - .08); if (a.el.volume <= 0) { clearInterval(f); a.el.pause(); } }, 60); }
  // nothing may play over an emergency call
  document.addEventListener('click', e => { if (e.target.closest('a[href="tel:998"], a[href="emergency.html"]')) stopMusic(); }, true);

  // photographs placed by their shape, centred on their subject: one tall photo is a full-height portrait, wide ones
  // run as bands, several become an editorial page with one lead picture
  function montage(ph) {
    const im = (p, cls = '') => `<figure class="${cls}"><img src="${p.url}" alt="" style="object-position:${p.pos || '50% 50%'}"></figure>`;
    if (ph.length === 1) return `<div class="rw-m rw-m1 ${ph[0].shape}">${im(ph[0])}</div>`;
    if (ph.length === 2) return `<div class="rw-m rw-m2 ${ph.every(p => p.shape === 'tall') ? 'tall' : 'wide'}">${ph.map(p => im(p)).join('')}</div>`;
    const lead = ph.find(p => p.shape !== 'wide') || ph[0], rest = ph.filter(p => p !== lead).slice(0, 4);
    return `<div class="rw-m rw-mg">${im(lead, 'lead')}${rest.map(p => im(p)).join('')}</div>`;
  }
  function build(f) {
    const S = [];
    S.push({d: 5200, wind: .9, html: `<p class="rw-k">${L('WHAT THE SAND REMEMBERS', 'ما يتذكّره الرمل')}</p><h1 class="rw-name" dir="auto">${esc(f.name)}</h1><p class="rw-sub">${L('This is what Al Dhafra kept of you.', 'هذا ما احتفظت به الظفرة منك.')}</p>`, burst: true});
    if (f.photos.length) S.push({d: 7000, wind: .3, cls: 'photos', html: `${montage(f.photos)}<p class="rw-cap">${L(`Through your eyes: ${f.photos.length} ${f.photos.length === 1 ? 'moment' : 'moments'} you kept.`, `بعينيك: ${f.photos.length} من اللحظات احتفظت بها.`)}</p>`});
    if (f.fav) S.push({d: 6000, wind: .5, cls: 'place', bg: f.fav.img, html: `<p class="rw-k">${L('THE PLACE YOU KEPT RETURNING TO', 'المكان الذي عدت إليه')}</p><h2 class="rw-big" dir="auto">${esc(f.fav.name)}</h2><p class="rw-sub">${L(`${f.favN} ${f.favN === 1 ? 'visit' : 'visits'}${f.places > 1 ? `, out of ${f.places} places you sealed` : ''}.`, `${f.favN} من الزيارات${f.places > 1 ? `، من ${f.places} أماكن ختمتها` : ''}.`)}</p>`});
    if (f.stamps && f.stamps.length) S.push({d: 6500, wind: .2, cls: 'journal', html: `<p class="rw-k">${L('THE PLACES YOU LEFT YOUR MARK', 'الأماكن التي تركت فيها أثرك')}</p>
      <div class="rw-journal">${f.stamps.map((id, i) => `<img class="rw-stp" style="--i:${i};--r:${((i * 37) % 17) - 8}deg" src="${ATHAR_STAMPS.draw(id, i % 2 ? 'b' : 'a', {ink: 'dark'}).toDataURL('image/png')}" alt="">`).join('')}</div>
      <p class="rw-sub">${L(`${f.stamps.length} ${f.stamps.length === 1 ? 'stamp' : 'stamps'}, each from a Seal you really scanned.`, `${f.stamps.length} من الأختام، كلها من أختام مسحتها فعلًا.`)}</p>`});
    if (f.partner) S.push({d: 6000, wind: .4, html: `<p class="rw-k">${L('THE OTHER HALF', 'النصف الآخر')}</p><h2 class="rw-big" dir="auto">${esc(f.partner)}</h2><p class="rw-sub">${L(`held the half you did not have.${f.solved ? ` ${f.solved} ${f.solved === 1 ? 'mystery' : 'mysteries'} solved.` : ''}`, `حمل النصف الذي لم يكن معك.${f.solved ? ` ${f.solved} من الألغاز حُلّت.` : ''}`)}</p><div class="rw-halves"><i></i><i></i></div>`});
    if (f.buried || f.found || f.changed) S.push({d: 6500, wind: 1, html: `<p class="rw-k">${L('YOUR TRACES', 'آثارك')}</p><div class="rw-trail"><span>${L('before you', 'قبلك')}</span><b>${f.found}</b><i></i><b class="me">${L('you', 'أنت')}</b><i></i><b>${f.buried}</b><span>${L('after you', 'بعدك')}</span></div>
      <p class="rw-sub">${f.changed ? L(`Something you left behind changed ${f.changed} ${f.changed === 1 ? 'stranger’s investigation' : 'strangers’ investigations'}.`, `شيء تركته غيّر قضية ${f.changed} من الغرباء.`) : f.buried ? L('What you buried is still waiting for someone.', 'ما دفنته ما زال ينتظر أحدًا.') : L('You picked up what others left behind.', 'التقطت ما تركه الآخرون.')}</p>`, burst: true});
    if (f.requests || f.grains) S.push({d: 5500, wind: .4, html: `<p class="rw-k">${L('WHAT STAYED IN AL DHAFRA', 'ما بقي في الظفرة')}</p>${f.requests ? `<h2 class="rw-big">${f.requests}</h2><p class="rw-sub">${L(`${f.requests === 1 ? 'request' : 'requests'} sent to local farms and makers.`, 'طلبات أُرسلت إلى مزارع وحرفيين محليين.')}</p>` : ''}${f.grains ? `<p class="rw-sub"><b>${f.grains}</b> ${L('grains earned', 'حبة كسبتها')}${f.spent ? ` · <b>${f.spent}</b> ${L('spent at local places', 'صرفتها في أماكن محلية')}` : ''}</p>` : ''}`});
    const id = f.identity && IDS[f.identity];
    S.push({d: 8000, wind: 1.4, burst: true, cls: 'identity', html: id ? `<p class="rw-k">${L('IN THE SAND, YOU ARE', 'في الرمل، أنت')}</p><h2 class="rw-giant" lang="ar">${id.ar}</h2><h3 class="rw-id">${id.en}</h3><p class="rw-sub">${esc(id.why(f))}</p>`
      : `<p class="rw-k">${L('IN THE SAND', 'في الرمل')}</p><h2 class="rw-giant" lang="ar">البداية</h2><h3 class="rw-id">${L('Your investigation has just begun', 'قضيتك بدأت للتو')}</h3><p class="rw-sub">${L('Seal a place, solve a mystery with a friend, and the sand will have more to remember.', 'اختم مكانًا، وحلّ لغزًا مع صديق، وسيكون عند الرمل المزيد ليتذكّره.')}</p>`, burst: true});
    S.push({d: 0, cls: 'final', html: `<canvas class="rw-poster" id="rw-poster" width="1080" height="1350" aria-label="${L('Your poster', 'ملصقك')}"></canvas>
      <p class="rw-credit">${L('Music: “Ibn Al-Noor”, Kevin MacLeod (incompetech.com), CC BY 4.0', 'الموسيقى: «ابن النور»، كيفن ماكلاود (incompetech.com)، CC BY 4.0')}</p>
      <div class="rw-acts"><button class="btn clay" id="rw-share">${L('Share your poster', 'شارك ملصقك')}</button><button class="btn soft" id="rw-replay">${L('Watch again', 'شاهد مجددًا')}</button></div>`});
    return S;
  }

  function show(i) {
    at = i; clearTimeout(timer);
    const s = scenes[i]; if (!s) return;
    const st = box.querySelector('.rw-stage');
    st.className = 'rw-stage ' + (s.cls || ''); box.dataset.scene = s.cls || ('s' + i); st.style.backgroundImage = s.bg ? `linear-gradient(rgba(25,25,25,.45),rgba(25,25,25,.85)),url(${s.bg})` : '';
    st.innerHTML = `<div class="rw-scene">${s.html}</div>`; wind = s.wind || .5;
    requestAnimationFrame(() => st.querySelector('.rw-scene').classList.add('on'));
    if (s.burst) { const r = cv.getBoundingClientRect(); burst(r.width / 2, r.height * .45); if (navigator.vibrate) navigator.vibrate(18); }
    box.querySelector('.rw-dots').innerHTML = scenes.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('');
    if (s.cls === 'final') { poster(F); box.querySelector('#rw-share').onclick = sharePoster; box.querySelector('#rw-replay').onclick = () => show(0); return; }
    if (!paused) timer = setTimeout(() => show(i + 1), s.d);
  }
  async function poster(f) {
    const c = box.querySelector('#rw-poster'), x = c.getContext('2d'), W = 1080, H = 1350, id = f.identity && IDS[f.identity];
    x.fillStyle = '#191919'; x.fillRect(0, 0, W, H);
    if (f.photos[0]) { const img = new Image(); img.src = f.photos[0].url; await img.decode().catch(() => {}); try { const sc = Math.max(W / img.width, 760 / img.height); x.save(); x.beginPath(); x.rect(0, 0, W, 780); x.clip(); x.globalAlpha = .9; x.drawImage(img, (W - img.width * sc) / 2, (760 - img.height * sc) * .4, img.width * sc, img.height * sc); x.restore(); x.globalAlpha = 1;
      const gr = x.createLinearGradient(0, 300, 0, 780); gr.addColorStop(0, 'rgba(25,25,25,0)'); gr.addColorStop(1, '#191919'); x.fillStyle = gr; x.fillRect(0, 300, W, 480); } catch {} }
    for (let i = 0; i < 1400; i++) { x.fillStyle = ['#F3C43D', '#ED432B', '#d9b25a'][i % 3]; x.globalAlpha = Math.random() * .5; x.fillRect(Math.random() * W, 780 + Math.random() * 570, 2, 2); } x.globalAlpha = 1;
    x.fillStyle = '#F3C43D'; x.font = '600 30px "IBM Plex Mono", monospace'; x.fillText(L('WHAT THE SAND REMEMBERS', 'ما يتذكّره الرمل'), 70, 840);
    x.fillStyle = '#F5EFE3'; x.font = '800 84px "Bricolage Grotesque", sans-serif'; x.fillText(f.name.slice(0, 18), 70, 940);
    x.fillStyle = '#ED432B'; x.font = '700 120px "Reem Kufi", sans-serif'; x.textAlign = 'right'; x.fillText(id ? id.ar : 'البداية', W - 70, 1090); x.textAlign = 'left';
    x.fillStyle = '#F5EFE3'; x.font = '700 46px "Bricolage Grotesque", sans-serif'; x.fillText(id ? id.en : L('Your investigation has just begun', 'قضيتك بدأت للتو'), 70, 1090);
    const lines = [f.fav && L(`Kept returning to ${f.fav.name}`, `عاد إلى ${f.fav.name}`), f.solved && L(f.solved === 1 ? 'Solved a mystery with a friend' : `${f.solved} mysteries solved`, `${f.solved} ألغاز حُلّت`), f.changed && L(f.changed === 1 ? 'Changed a stranger’s investigation' : `Changed ${f.changed} strangers’ investigations`, `غيّر قصص ${f.changed} غرباء`), f.buried && L(`${f.buried} traces left behind`, `${f.buried} آثار تركها`)].filter(Boolean).slice(0, 3);
    x.font = '500 34px "IBM Plex Mono", monospace'; x.fillStyle = '#F5EFE3'; lines.forEach((t, i) => x.fillText('· ' + t, 70, 1170 + i * 50));
    x.fillStyle = '#F5EFE3'; x.font = '800 44px "Bricolage Grotesque", sans-serif'; x.fillText('athar', 70, 1310); x.fillStyle = '#ED432B'; x.font = '700 50px "Reem Kufi", sans-serif'; x.fillText('أثر', 205, 1310);
    x.fillStyle = 'rgba(245,239,227,.6)'; x.font = '400 24px "IBM Plex Mono", monospace'; x.textAlign = 'right'; x.fillText(L('Nobody has the full story.', 'ما أحد عنده القصة كاملة.'), W - 70, 1310); x.textAlign = 'left';
  }
  function sharePoster() {
    box.querySelector('#rw-poster').toBlob(async b => {
      const file = new File([b], 'athar-sand-remembers.png', {type: 'image/png'});
      if (navigator.canShare && navigator.canShare({files: [file]})) { try { await navigator.share({files: [file], title: 'Athar'}); return; } catch {} }
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = file.name; a.click();
    }, 'image/png');
  }

  async function open() {
    box = document.createElement('div'); box.className = 'rw'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', L('What the sand remembers', 'ما يتذكّره الرمل'));
    box.innerHTML = `<div class="rw-land" aria-hidden="true"><i class="rw-sun"></i><svg viewBox="0 0 400 300" preserveAspectRatio="none"><path class="d3" d="M0 190 C70 150 130 175 200 160 C270 145 330 170 400 150 V300 H0Z"/><path class="d2" d="M0 220 C80 190 160 230 240 205 C300 188 360 210 400 196 V300 H0Z"/><path class="d1" d="M0 252 C90 226 170 262 260 238 C320 222 370 240 400 232 V300 H0Z"/></svg></div><canvas class="rw-sand" aria-hidden="true"></canvas><div class="rw-stage"><div class="rw-scene on"><p class="rw-k">${L('WHAT THE SAND REMEMBERS', 'ما يتذكّره الرمل')}</p><p class="rw-sub">${L('Gathering your traces…', 'نجمع آثارك…')}</p></div></div>
      <div class="rw-dots"></div><div class="rw-bar"><button id="rw-pause" aria-label="${L('Pause', 'إيقاف مؤقت')}">❚❚</button><button id="rw-mute" aria-label="${L('Sound', 'الصوت')}">${L('Sound off', 'بلا صوت')}</button><button id="rw-skip">${L('Skip', 'تخطَّ')}</button><button id="rw-x" aria-label="${L('Close', 'إغلاق')}">✕</button></div>`;
    $('#app').appendChild(box);
    cv = box.querySelector('.rw-sand'); const r = box.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr; g = cv.getContext('2d'); g.scale(dpr, dpr); grains = []; sandLoop();
    F = await facts(); scenes = build(F); paused = false; muted = true;
    // one tap starts the film and (if wanted) the music: nothing audible plays on its own
    box.querySelector('.rw-stage').innerHTML = `<div class="rw-scene on rw-start"><p class="rw-k">${L('WHAT THE SAND REMEMBERS', 'ما يتذكّره الرمل')}</p><h2 class="rw-giant" lang="ar">ما يتذكّره الرمل</h2>
      <button class="btn clay" id="rw-go">${L('Play with sound', 'شغّل مع الصوت')}</button><button class="btn soft" id="rw-quiet">${L('Play without sound', 'شغّل بلا صوت')}</button></div>`;
    box.querySelector('#rw-go').onclick = () => { muted = false; localStorage.setItem('athar.rw.sound', '1'); show(0); music(); box.querySelector('#rw-mute').textContent = L('Sound on', 'الصوت'); };
    box.querySelector('#rw-quiet').onclick = () => { localStorage.setItem('athar.rw.sound', '0'); show(0); };
    if (localStorage.getItem('athar.rw.sound') === '0') { const q = box.querySelector('#rw-quiet'), g2 = box.querySelector('#rw-go'); q.parentNode.insertBefore(q, g2); q.className = 'btn clay'; g2.className = 'btn soft'; }
    box.querySelector('#rw-pause').onclick = e => { paused = !paused; e.target.textContent = paused ? '▶' : '❚❚'; if (paused) clearTimeout(timer); else show(at); if (audio) { paused ? audio.el.pause() : audio.el.play().catch(() => {}); } };
    box.querySelector('#rw-mute').onclick = e => { muted = !muted; localStorage.setItem('athar.rw.sound', muted ? '0' : '1'); if (!muted) music(); else stopMusic(); e.target.textContent = muted ? L('Sound off', 'بلا صوت') : L('Sound on', 'الصوت'); };
    box.querySelector('#rw-skip').onclick = () => show(Math.min(at + 1, scenes.length - 1));
    box.querySelector('#rw-x').onclick = close;
  }
  function close() { clearTimeout(timer); cancelAnimationFrame(raf); stopMusic(); if (box) { box.replaceWith(''); box = null; } }
  // ---------- your year in the sands: offered once a year when there is enough to remember ----------
  let elig = null;
  async function eligible() {
    if (elig && elig.ok && Date.now() - elig.t < 6e5) return true;   // only a yes is remembered: new activity can always make it a yes
    let ok = false; try { const f = await facts(); ok = [f.photos.length, f.places, f.solved, f.buried, f.found, f.moments, f.requests, f.stamps && f.stamps.length].filter(Boolean).length >= 2; } catch {}
    elig = {ok, t: Date.now()}; return ok;
  }
  const YEAR = new Date().getFullYear(), KEY = 'athar.rw.offer.' + YEAR;
  function calm() {   // never over a case, a sheet, the camera, a trace, a film, or the opening
    if ([...document.querySelectorAll('.sheet.on, .cm, .tr-view, .rw, .rw-offer, .intro, .splash')].some(e => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden')) return false;
    const v = document.querySelector('.view.on'); return !v || v.id === 'v-feed';
  }
  async function offer(force) {
    if (!force && (localStorage.getItem(KEY) || !calm())) return;
    if (!(await eligible()) || (!force && !calm())) return;
    localStorage.setItem(KEY, 'offered');
    const o = document.createElement('div'); o.className = 'rw-offer'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', L('Your year in the sands', 'عامك في الرمال'));
    o.innerHTML = `<div class="rw-offer-in"><span class="rw-o-ar" lang="ar">أثر</span><p class="rw-k">${L('YOUR YEAR IN THE SANDS', 'عامك في الرمال')}</p><b class="rw-o-y">${YEAR}</b>
      <p class="rw-sub">${L('The sand remembers where you’ve been.', 'الرمل يتذكّر أين كنت.')}</p>
      <button class="btn clay" data-rw-go>${L('Reveal my year', 'اكشف عامي')}</button><button class="rw-later" data-rw-later>${L('Maybe later', 'ربما لاحقًا')}</button></div>`;
    $('#app').appendChild(o);
    o.querySelector('[data-rw-go]').onclick = () => { o.remove(); open(); };
    o.querySelector('[data-rw-later]').onclick = () => { localStorage.setItem(KEY, 'later'); o.classList.add('out'); setTimeout(() => o.remove(), 400); home(); };
  }
  async function home() {
    const el = document.getElementById('rw-home'); if (!el) return;
    if (!(await eligible())) { el.innerHTML = ''; return; }
    el.innerHTML = `<button class="rw-entry" data-rewind><span class="rw-e-sun"></span><span class="mono">${L('YOUR YEAR IN THE SANDS', 'عامك في الرمال')} · ${YEAR}</span><b>${L('The sand remembers where you’ve been', 'الرمل يتذكّر أين كنت')}</b><i>${L('Watch', 'شاهد')}</i></button>`;
  }
  window.athaRewind = open;
  window.ATHAR_REWIND = {offer, home, eligible};
  setTimeout(() => { home(); offer(); }, 6000);
})();
