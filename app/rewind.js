// ما يتذكّره الرمل · What the Sand Remembers. A short full-screen desert film of one person's real journey in Athar.
// Built only from their own activity (posts and photos on this phone, verified visits, mysteries, halves buried and
// found, requests to farms, grains). A scene with no real data is skipped; nothing is invented. The desert identity
// is chosen by rules from that activity and explained with the person's own facts. The music is synthesised here
// (no recordings) and starts only after a tap. Pause, skip, replay, mute and reduced motion are respected.
// Uses the page's helpers ($, esc, store, myPosts, PLACES, ATHAR, LANG, toast) and NASIB.
(() => {
  const L = (en, ar) => (LANG === 'ar' ? ar : en);
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IDS = {
    wanderer: {en: 'The Wanderer', ar: 'الرحّال', why: (f) => L(`You sealed ${f.places} different places. You go where the road goes.`, `ختمت ${f.places} أماكن مختلفة. تمضي حيث يمضي الطريق.`)},
    keeper: {en: 'The Keeper', ar: 'الحارس', why: (f) => L(`You buried ${f.buried} and kept what mattered. Stories are safe with you.`, `دفنت ${f.buried} واحتفظت بما يهم. القصص في أمان معك.`)},
    pathfinder: {en: 'The Pathfinder', ar: 'الدليل', why: (f) => L(`You opened ${f.chapters} ${f.chapters === 1 ? 'chapter' : 'chapters'} with your people. You bring others into the story.`, `فتحت ${f.chapters} من الفصول مع أهلك وأصحابك. تُدخل الآخرين إلى القصة.`)},
    falcon: {en: 'The Falcon', ar: 'الصقر', why: (f) => L(`You solved ${f.solved} ${f.solved === 1 ? 'mystery' : 'mysteries'}. You see what others miss.`, `حللت ${f.solved} من الألغاز. ترى ما يفوت الآخرين.`)},
    oasis: {en: 'The Oasis', ar: 'الواحة', why: (f) => L(`You shared ${f.moments} ${f.moments === 1 ? 'moment' : 'moments'} with your people. They gather around you.`, `شاركت ${f.moments} من اللحظات مع ناسك. يجتمعون حولك.`)},
    echo: {en: 'The Echo', ar: 'الصدى', why: (f) => L(`What you left behind changed ${f.changed} ${f.changed === 1 ? 'stranger’s story' : 'strangers’ stories'}. You are still being heard.`, `ما تركته غيّر قصة ${f.changed} من الغرباء. وما زال صوتك يُسمع.`)},
    mirage: {en: 'The Mirage', ar: 'السراب', why: (f) => L(`You found ${f.found} ${f.found === 1 ? 'half' : 'halves'} that others left. Your path is never the expected one.`, `وجدت ${f.found} من الأنصاف التي تركها غيرك. طريقك لا يكون المتوقع أبدًا.`)},
  };

  // ---------- the facts, from real activity only ----------
  async function facts() {
    const f = {name: (typeof NASIB !== 'undefined' && NASIB.profile && NASIB.profile.name) || L('Visitor', 'زائر'), photos: [], places: 0, fav: null, favN: 0,
      partner: null, solved: 0, chapters: 0, buried: 0, found: 0, changed: 0, moments: 0, requests: 0, grains: 0, spent: 0, seasons: new Set()};
    const posts = (() => { try { return myPosts(); } catch { return []; } })();
    for (const p of posts.filter(p => p.photo).slice(0, 6)) { const b = await ATHAR.kvGet('photo.' + p.id).catch(() => null); if (b) f.photos.push({url: URL.createObjectURL(b), text: p.text || ''}); }
    const count = {};
    posts.forEach(p => { if (p.sealed !== false && p.place !== 'dhafra') count[p.place] = (count[p.place] || 0) + 1; });
    try { Object.keys(store('sealed')).forEach(id => count[id] = (count[id] || 0) + 1); } catch {}
    const ledger = ATHAR.ledger();
    f.grains = ledger.filter(e => e.pts > 0).reduce((s, e) => s + e.pts, 0);
    f.spent = -ledger.filter(e => e.pts < 0).reduce((s, e) => s + e.pts, 0);
    try {
      await NASIB.init();
      if (NASIB.profile) {
        const [visits, me, moments, asks, places] = await Promise.all([NASIB.visits(), NASIB.storyMe(), NASIB.moments(), NASIB.asks(), NASIB.places()]);
        const vc = {}; visits.forEach(v => { vc[v.place_id] = (vc[v.place_id] || 0) + 1; f.seasons.add(v.season); });
        const top = Object.entries(vc).sort((a, b) => b[1] - a[1])[0];
        if (top) { const pl = places.find(x => x.id === top[0]); f.fav = {name: pl ? L(pl.name, pl.name_ar || pl.name) : top[0]}; f.favN = top[1]; }
        f.places = Object.keys(vc).length;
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

  // original music: a low drone, a frame-drum pulse, and a short phrase in a hijaz-like mode, all synthesised
  function music() {
    if (audio) return; const A = new (window.AudioContext || window.webkitAudioContext)(); const out = A.createGain(); out.gain.value = .0; out.connect(A.destination);
    out.gain.linearRampToValueAtTime(.55, A.currentTime + 2.5);
    const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.connect(out);
    [55, 55.4, 82.4].forEach(f => { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const gg = A.createGain(); gg.gain.value = .07; o.connect(gg).connect(lp); o.start(); });
    const drum = t => { const o = A.createOscillator(), gg = A.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + .25); gg.gain.setValueAtTime(.55, t); gg.gain.exponentialRampToValueAtTime(.001, t + .45); o.connect(gg).connect(out); o.start(t); o.stop(t + .5);
      const n = A.createBufferSource(), b = A.createBuffer(1, A.sampleRate * .08, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); n.buffer = b; const ng = A.createGain(); ng.gain.value = .12; n.connect(ng).connect(out); n.start(t); };
    const notes = [293.7, 311.1, 370, 392, 440, 466.2, 523.3];   // D, E♭, F♯, G, A, B♭, C
    const pluck = (f, t) => { const o = A.createOscillator(), gg = A.createGain(); o.type = 'triangle'; o.frequency.value = f; gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(.16, t + .01); gg.gain.exponentialRampToValueAtTime(.0001, t + 1.1); o.connect(gg).connect(out); o.start(t); o.stop(t + 1.2); };
    const phrase = [4, 3, 2, 1, 2, 3, 0, null, 4, 5, 4, 3, 2, null, 1, 0];
    let next = A.currentTime + .3, step = 0;
    const tick = () => { if (!audio) return; while (next < A.currentTime + .6) { if (step % 4 === 0) drum(next); if (step % 8 === 6) drum(next + .12); const p = phrase[step % phrase.length]; if (p != null && step > 15) pluck(notes[p], next); next += .42; step++; } audio.t = setTimeout(tick, 120); };
    audio = {A, out, t: null}; tick();
  }
  function stopMusic() { if (!audio) return; clearTimeout(audio.t); try { audio.out.gain.linearRampToValueAtTime(0, audio.A.currentTime + .6); setTimeout(() => audio && audio.A.close(), 700); } catch {} setTimeout(() => { audio = null; }, 720); }

  function build(f) {
    const S = [];
    S.push({d: 5200, wind: .9, html: `<p class="rw-k">${L('WHAT THE SAND REMEMBERS', 'ما يتذكّره الرمل')}</p><h1 class="rw-name" dir="auto">${esc(f.name)}</h1><p class="rw-sub">${L('This is what Al Dhafra kept of you.', 'هذا ما احتفظت به الظفرة منك.')}</p>`, burst: true});
    if (f.photos.length) S.push({d: 6500, wind: .3, cls: 'photos', html: `<div class="rw-montage">${f.photos.map((p, i) => `<figure style="--i:${i}"><img src="${p.url}" alt=""></figure>`).join('')}</div><p class="rw-cap">${L(`${f.photos.length} ${f.photos.length === 1 ? 'moment' : 'moments'} you kept.`, `${f.photos.length} من اللحظات احتفظت بها.`)}</p>`});
    if (f.fav) S.push({d: 6000, wind: .5, cls: 'place', bg: f.fav.img, html: `<p class="rw-k">${L('THE PLACE YOU KEPT RETURNING TO', 'المكان الذي عدت إليه')}</p><h2 class="rw-big" dir="auto">${esc(f.fav.name)}</h2><p class="rw-sub">${L(`${f.favN} ${f.favN === 1 ? 'visit' : 'visits'}${f.places > 1 ? `, out of ${f.places} places you sealed` : ''}.`, `${f.favN} من الزيارات${f.places > 1 ? `، من ${f.places} أماكن ختمتها` : ''}.`)}</p>`});
    if (f.partner) S.push({d: 6000, wind: .4, html: `<p class="rw-k">${L('THE OTHER HALF', 'النصف الآخر')}</p><h2 class="rw-big" dir="auto">${esc(f.partner)}</h2><p class="rw-sub">${L(`held the half you did not have.${f.solved ? ` ${f.solved} ${f.solved === 1 ? 'mystery' : 'mysteries'} solved.` : ''}`, `حمل النصف الذي لم يكن معك.${f.solved ? ` ${f.solved} من الألغاز حُلّت.` : ''}`)}</p><div class="rw-halves"><i></i><i></i></div>`});
    if (f.buried || f.found || f.changed) S.push({d: 6500, wind: 1, html: `<p class="rw-k">${L('YOUR TRACES', 'آثارك')}</p><div class="rw-trail"><span>${L('before you', 'قبلك')}</span><b>${f.found}</b><i></i><b class="me">${L('you', 'أنت')}</b><i></i><b>${f.buried}</b><span>${L('after you', 'بعدك')}</span></div>
      <p class="rw-sub">${f.changed ? L(`Something you left behind changed ${f.changed} ${f.changed === 1 ? 'stranger’s story' : 'strangers’ stories'}.`, `شيء تركته غيّر قصة ${f.changed} من الغرباء.`) : f.buried ? L('What you buried is still waiting for someone.', 'ما دفنته ما زال ينتظر أحدًا.') : L('You picked up what others left behind.', 'التقطت ما تركه الآخرون.')}</p>`, burst: true});
    if (f.requests || f.grains) S.push({d: 5500, wind: .4, html: `<p class="rw-k">${L('WHAT STAYED IN AL DHAFRA', 'ما بقي في الظفرة')}</p>${f.requests ? `<h2 class="rw-big">${f.requests}</h2><p class="rw-sub">${L(`${f.requests === 1 ? 'request' : 'requests'} sent to local farms and makers.`, 'طلبات أُرسلت إلى مزارع وحرفيين محليين.')}</p>` : ''}${f.grains ? `<p class="rw-sub"><b>${f.grains}</b> ${L('grains earned', 'حبة كسبتها')}${f.spent ? ` · <b>${f.spent}</b> ${L('spent at local places', 'صرفتها في أماكن محلية')}` : ''}</p>` : ''}`});
    const id = f.identity && IDS[f.identity];
    S.push({d: 7500, wind: 1.2, cls: 'identity', html: id ? `<p class="rw-k">${L('IN THE SAND, YOU ARE', 'في الرمل، أنت')}</p><h2 class="rw-giant" lang="ar">${id.ar}</h2><h3 class="rw-id">${id.en}</h3><p class="rw-sub">${esc(id.why(f))}</p>`
      : `<p class="rw-k">${L('IN THE SAND', 'في الرمل')}</p><h2 class="rw-giant" lang="ar">البداية</h2><h3 class="rw-id">${L('Your story has just begun', 'قصتك بدأت للتو')}</h3><p class="rw-sub">${L('Seal a place, solve a mystery with a friend, and the sand will have more to remember.', 'اختم مكانًا، وحلّ لغزًا مع صديق، وسيكون عند الرمل المزيد ليتذكّره.')}</p>`, burst: true});
    S.push({d: 0, cls: 'final', html: `<canvas class="rw-poster" id="rw-poster" width="1080" height="1350" aria-label="${L('Your poster', 'ملصقك')}"></canvas>
      <div class="rw-acts"><button class="btn clay" id="rw-share">${L('Share your poster', 'شارك ملصقك')}</button><button class="btn soft" id="rw-replay">${L('Watch again', 'شاهد مجددًا')}</button></div>`});
    return S;
  }

  function show(i) {
    at = i; clearTimeout(timer);
    const s = scenes[i]; if (!s) return;
    const st = box.querySelector('.rw-stage');
    st.className = 'rw-stage ' + (s.cls || ''); st.style.backgroundImage = s.bg ? `linear-gradient(rgba(25,25,25,.45),rgba(25,25,25,.85)),url(${s.bg})` : '';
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
    if (f.photos[0]) { const img = new Image(); img.src = f.photos[0].url; await img.decode().catch(() => {}); try { const sc = Math.max(W / img.width, 760 / img.height); x.globalAlpha = .9; x.drawImage(img, (W - img.width * sc) / 2, 0, img.width * sc, img.height * sc); x.globalAlpha = 1;
      const gr = x.createLinearGradient(0, 300, 0, 780); gr.addColorStop(0, 'rgba(25,25,25,0)'); gr.addColorStop(1, '#191919'); x.fillStyle = gr; x.fillRect(0, 300, W, 480); } catch {} }
    for (let i = 0; i < 1400; i++) { x.fillStyle = ['#F3C43D', '#ED432B', '#d9b25a'][i % 3]; x.globalAlpha = Math.random() * .5; x.fillRect(Math.random() * W, 780 + Math.random() * 570, 2, 2); } x.globalAlpha = 1;
    x.fillStyle = '#F3C43D'; x.font = '600 30px "IBM Plex Mono", monospace'; x.fillText(L('WHAT THE SAND REMEMBERS', 'ما يتذكّره الرمل'), 70, 840);
    x.fillStyle = '#F5EFE3'; x.font = '800 84px "Bricolage Grotesque", sans-serif'; x.fillText(f.name.slice(0, 18), 70, 940);
    x.fillStyle = '#ED432B'; x.font = '700 120px "Reem Kufi", sans-serif'; x.textAlign = 'right'; x.fillText(id ? id.ar : 'البداية', W - 70, 1090); x.textAlign = 'left';
    x.fillStyle = '#F5EFE3'; x.font = '700 46px "Bricolage Grotesque", sans-serif'; x.fillText(id ? id.en : L('Your story has just begun', 'قصتك بدأت للتو'), 70, 1090);
    const lines = [f.fav && L(`Kept returning to ${f.fav.name}`, `عاد إلى ${f.fav.name}`), f.solved && L(`${f.solved} mysteries solved`, `${f.solved} ألغاز حُلّت`), f.changed && L(`Changed ${f.changed} strangers’ stories`, `غيّر قصص ${f.changed} غرباء`), f.buried && L(`${f.buried} traces left behind`, `${f.buried} آثار تركها`)].filter(Boolean).slice(0, 3);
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
    box.innerHTML = `<canvas class="rw-sand" aria-hidden="true"></canvas><div class="rw-stage"><div class="rw-scene on"><p class="rw-k">${L('WHAT THE SAND REMEMBERS', 'ما يتذكّره الرمل')}</p><p class="rw-sub">${L('Gathering your traces…', 'نجمع آثارك…')}</p></div></div>
      <div class="rw-dots"></div><div class="rw-bar"><button id="rw-pause" aria-label="${L('Pause', 'إيقاف مؤقت')}">❚❚</button><button id="rw-mute" aria-label="${L('Sound', 'الصوت')}">${L('Sound off', 'بلا صوت')}</button><button id="rw-skip">${L('Skip', 'تخطَّ')}</button><button id="rw-x" aria-label="${L('Close', 'إغلاق')}">✕</button></div>`;
    $('#app').appendChild(box);
    cv = box.querySelector('.rw-sand'); const r = box.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr; g = cv.getContext('2d'); g.scale(dpr, dpr); grains = []; sandLoop();
    F = await facts(); scenes = build(F); paused = false; muted = true;
    // one tap starts the film and (if wanted) the music: nothing audible plays on its own
    box.querySelector('.rw-stage').innerHTML = `<div class="rw-scene on rw-start"><p class="rw-k">${L('WHAT THE SAND REMEMBERS', 'ما يتذكّره الرمل')}</p><h2 class="rw-giant" lang="ar">ما يتذكّره الرمل</h2>
      <button class="btn clay" id="rw-go">${L('Play with sound', 'شغّل مع الصوت')}</button><button class="btn soft" id="rw-quiet">${L('Play without sound', 'شغّل بلا صوت')}</button></div>`;
    box.querySelector('#rw-go').onclick = () => { muted = false; music(); box.querySelector('#rw-mute').textContent = L('Sound on', 'الصوت'); show(0); };
    box.querySelector('#rw-quiet').onclick = () => show(0);
    box.querySelector('#rw-pause').onclick = e => { paused = !paused; e.target.textContent = paused ? '▶' : '❚❚'; if (paused) clearTimeout(timer); else show(at); if (audio) audio.out.gain.value = paused ? 0 : .55; };
    box.querySelector('#rw-mute').onclick = e => { muted = !muted; if (!muted) music(); else stopMusic(); e.target.textContent = muted ? L('Sound off', 'بلا صوت') : L('Sound on', 'الصوت'); };
    box.querySelector('#rw-skip').onclick = () => show(Math.min(at + 1, scenes.length - 1));
    box.querySelector('#rw-x').onclick = close;
  }
  function close() { clearTimeout(timer); cancelAnimationFrame(raf); stopMusic(); if (box) { box.replaceWith(''); box = null; } }
  window.athaRewind = open;
})();
