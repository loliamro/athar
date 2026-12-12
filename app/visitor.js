// Athar visitor experience: the Living Thread.
// The fabric is the only persistent object. Each horizontal thread is one encounter at one place:
// woven bands are finished stages (in the colours of the people who wove them), the loose ends are what is waiting.
// Pull a loose end (or press Enter, or "Open") and the thread unrolls into its letter; "Back" folds it in again.
(() => {
  const {t, ago, L, fmtDate} = I18N, D = AtharData;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let threads = [], openId = null, lastSeen = 0;

  // ---------- generative Sadu bands: every person weaves in their own colours and motif ----------
  const PAL = [['#ED432B', '#191919', '#F5EFE3'], ['#2538D9', '#F3C43D', '#F5EFE3'], ['#425D43', '#F3C43D', '#191919'], ['#191919', '#ED432B', '#F3C43D'], ['#F3C43D', '#191919', '#ED432B'], ['#F5EFE3', '#2538D9', '#191919'], ['#ED432B', '#F5EFE3', '#425D43']];
  const motif = (seed, h = 56, w = 38) => {
    const [a, b, c] = PAL[seed % PAL.length], m = Math.floor(seed / 7) % 5, k = w / 4;
    let g = `<rect width="${w}" height="${h}" fill="${a}"/>`;
    if (m === 0) for (let y = 4; y < h; y += 12) for (let x = 0; x < w; x += k) g += `<path d="M${x} ${y + 8}L${x + k / 2} ${y}L${x + k} ${y + 8}Z" fill="${b}"/>`; // horse teeth
    if (m === 1) for (let y = 0; y < h; y += 14) g += `<path d="M${w / 2} ${y}L${w} ${y + 7}L${w / 2} ${y + 14}L0 ${y + 7}Z" fill="${b}"/><rect x="${w / 2 - 2}" y="${y + 5}" width="4" height="4" fill="${c}"/>`; // diamond
    if (m === 2) for (let y = 0; y < h; y += 8) g += `<rect y="${y}" width="${w}" height="3" fill="${b}"/><rect y="${y + 3}" width="${w}" height="1.5" fill="${c}"/>`; // stripes
    if (m === 3) for (let y = 3; y < h; y += 7) for (let x = 3; x < w; x += 7) g += `<rect x="${x}" y="${y}" width="3" height="3" fill="${(x + y) % 2 ? b : c}"/>`; // grain
    if (m === 4) for (let y = 0; y < h; y += 10) g += `<path d="M0 ${y + 5}H${w}" stroke="${b}" stroke-width="3"/><path d="M${w / 4} ${y}V${y + 10}M${(3 * w) / 4} ${y}V${y + 10}" stroke="${c}" stroke-width="2"/>`; // chain
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${g}</svg>`;
  };
  // loose warp ends: one group of strands per stage still to come, frayed at the tips
  const looseSVG = (n) => {const k = Math.max(3, n * 3); return `<svg viewBox="0 0 300 56" preserveAspectRatio="none" aria-hidden="true">${Array.from({length: k}, (_, i) => {
    const y = (6 + (i * 44) / k).toFixed(1), end = 250 + ((i * 37) % 45); return `<path class="ls" d="M0 ${y} C 90 ${+y + 3}, 170 ${+y - 3}, ${end} ${y}" stroke="#191919" stroke-width="1.6" fill="none" vector-effect="non-scaling-stroke"/>`;}).join('')}</svg>`;};

  // ---------- what the fabric should say right now ----------
  const myThreads = () => threads.filter((th) => th.stages.some((s) => s.contributions.some((c) => c.mine)));
  const movedIds = () => !lastSeen ? new Set() : new Set(threads.filter((th) => th.stages.some((s) => s.contributions.some((c) => !c.mine && c.created_at > lastSeen)) || th.updates.some((u) => u.created_at > lastSeen)).map((th) => th.id));
  function voice() {
    const v = D.currentVisit(), first = !lastSeen && !myThreads().length;
    if (v) {
      const here = threads.filter((th) => th.place.id === v.place_id), open = here.filter((th) => th.stages.some((s) => s.status === 'open' && stageAvailable(s)));
      const place = L(here[0]?.place || {}, 'name') || v.place_id;
      return open.length ? t(open.length === 1 ? 'open_here_1' : 'open_here', {place: esc(place), n: open.length}) : t('open_here_none', {place: esc(place)});
    }
    const inv = threads.find((th) => th.invitation && th.invitation.status === 'sent');
    if (inv) return t('open_invited', {host: esc(inv.host.name), title: `<b>${esc(L(inv, 'title'))}</b>`});
    const cont = myThreads().find((th) => {const mine = th.stages.find((s) => s.contributions.some((c) => c.mine)); const next = th.stages.find((s) => s.idx === mine.idx + 1); return next && next.contributions.some((c) => !c.mine && c.created_at > lastSeen);});
    if (cont) return t('open_continued', {title: `<b>${esc(L(cont, 'title'))}</b>`});
    if (first) return t('open_first');
    const moved = movedIds().size;
    if (myThreads().length && !moved) return t('open_unfinished', {title: `<b>${esc(L(myThreads()[0], 'title'))}</b>`});
    return moved ? t('open_back_moved', {n: moved}) : t('open_back_quiet');
  }
  const today = () => (D.today ? D.today() : new Date());
  const stageAvailable = (s) => !s.available_from || new Date(s.available_from) <= today();

  // ---------- render the fabric ----------
  function render() {
    document.title = 'Athar · أثر';
    $('#sheet-root').setAttribute('lang', I18N.lang);
    $('#mode').className = 'mode' + (D.LIVE ? ' live' : ''); $('#mode').textContent = D.LIVE ? t('live_badge') : t('demo_badge');
    $('#lang').textContent = t('other'); $('#safety').textContent = t('safety'); $('#more').textContent = t('more');
    $('#scan').textContent = t('scan_cta');
    $('#voice').innerHTML = voice();
    const v = D.currentVisit(), moved = movedIds();
    $('#visit').innerHTML = v ? `<span>${esc(t('visit_ends', {m: Math.max(1, Math.round((v.at + 3600e3 - Date.now()) / 60e3))}))}</span><button id="endv">${t('end_visit')}</button>` : '';
    $('#visit').hidden = !v;
    if (v) $('#endv').onclick = () => {D.endVisit(); render();};
    const fab = $('#fabric'); fab.classList.toggle('here', !!v);
    // threads at the place you are in come first, then threads that moved, then yours, then the rest
    const order = [...threads].sort((a, b) => (v ? (b.place.id === v.place_id) - (a.place.id === v.place_id) : 0) || (moved.has(b.id) - moved.has(a.id)) || 0);
    fab.innerHTML = order.map((th, i) => {
      const done = th.stages.filter((s) => s.status === 'done'), cur = th.stages.find((s) => s.status === 'open');
      const bands = th.stages.flatMap((s) => s.contributions.map((c) => ({c, partial: s.status !== 'done'})));
      const left = th.stages.filter((s) => s.status !== 'done').length;
      const mine = bands.some((b) => b.c.mine), at = v && th.place.id === v.place_id;
      return `<li class="thread${moved.has(th.id) ? ' moved' : ''}${at ? ' at' : ''}${th.status === 'complete' ? ' complete' : ''}" data-id="${th.id}">
        <div class="head"><span class="kind">${t('k_' + th.kind)} · ${esc(L(th.place, 'name'))}</span>
          <span class="marks">${moved.has(th.id) ? `<i class="moved">${t('new_mark')}</i>` : ''}${mine ? `<i class="you">${t('you_mark')}</i>` : ''}${at ? `<i class="here">${t('here_mark')}</i>` : ''}</span></div>
        <h2 lang="${I18N.lang}">${esc(L(th, 'title'))}</h2>
        <div class="strand" role="button" tabindex="0" aria-label="${esc(L(th, 'title'))}. ${esc(t('stages_of', {done: done.length, all: th.stages.length}))}. ${esc(t('pull_hint'))}">
          <div class="woven">${bands.map((b) => `<div class="band${b.partial ? ' partial' : ''}${b.c.mine ? ' mine' : ''}">${motif(b.c.person.seed || 1)}</div>`).join('') || '<div class="band" style="width:6px;background:#191919"></div>'}</div>
          ${th.status === 'complete' ? '' : `<div class="loose">${looseSVG(left)}${i === 0 && !lastSeen ? `<span class="pulltag">${t('pull_hint')}</span>` : ''}</div>`}
        </div>
        <div class="row2"><span class="mono">${esc(t('stages_of', {done: done.length, all: th.stages.length}))}${cur && !stageAvailable(cur) ? ' · ' + esc(t('opens_on', {date: fmtDate(cur.available_from)})) : ''}</span><button class="open">${t('open_thread')}</button></div>
      </li>`;
    }).join('');
    $$('.thread', fab).forEach(bindThread);
    if (openId && !composing()) renderLetter(openId);
  }
  // never redraw a letter under someone who is writing in it or waiting to undo
  let stitchPending = false;
  const composing = () => stitchPending || ['#c-note', '#c-fwd'].some((s) => $(s)?.value.trim()) || !!$('#c-photo')?.files?.length || !!$('#reserve-box .do');

  // pulling the loose end: drag along the reading direction; past the threshold the thread unrolls
  function bindThread(li) {
    const id = li.dataset.id, strand = $('.strand', li), loose = $('.loose', li);
    $('.open', li).onclick = () => openLetter(id, li);
    strand.onkeydown = (e) => {if (e.key === 'Enter' || e.key === ' ') {e.preventDefault(); openLetter(id, li);}};
    strand.onclick = (e) => {if (!dragged) openLetter(id, li);};
    let x0 = null, dragged = false;
    const rtl = document.documentElement.dir === 'rtl';
    strand.onpointerdown = (e) => {x0 = e.clientX; dragged = false; strand.setPointerCapture(e.pointerId);};
    strand.onpointermove = (e) => {
      if (x0 == null || !loose) return;
      const d = (rtl ? x0 - e.clientX : e.clientX - x0);
      if (Math.abs(d) > 6) dragged = true;
      $$('.ls', loose).forEach((p, k) => p.setAttribute('transform', `translate(${(rtl ? -1 : 1) * Math.max(0, d) * (0.6 + (k % 3) * 0.2)} 0)`));
      if (d > 90) {x0 = null; openLetter(id, li);}
    };
    strand.onpointerup = strand.onpointercancel = () => {x0 = null; if (loose) $$('.ls', loose).forEach((p) => p.removeAttribute('transform')); setTimeout(() => (dragged = false), 0);};
  }

  // ---------- the letter ----------
  function openLetter(id, li) {
    openId = id;
    const el = $('#letter'), r = li ? li.getBoundingClientRect() : {top: innerHeight * 0.4};
    el.style.setProperty('--from', Math.max(0, r.top) + 'px');
    el.hidden = false; renderLetter(id);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    history.pushState({thread: id}, '', '#' + id);
    setTimeout(() => $('#letter h1')?.focus(), reduced ? 0 : 400);
  }
  function closeLetter(fromPop) {
    const el = $('#letter'); el.classList.remove('on');
    setTimeout(() => {el.hidden = true; el.innerHTML = '';}, reduced ? 0 : 450);
    const id = openId; openId = null;
    if (!fromPop && location.hash) history.back();
    setTimeout(() => $(`.thread[data-id="${id}"] .open`)?.focus(), 50);
  }
  addEventListener('popstate', () => {if (openId) closeLetter(true);});
  addEventListener('keydown', (e) => {if (e.key === 'Escape') {if (!$('.sheet.on') && openId) closeLetter(); else closeSheets();}});

  function renderLetter(id) {
    const th = threads.find((x) => x.id === id); if (!th) return;
    const v = D.currentVisit(), atPlace = v && v.place_id === th.place.id;
    const bands = th.stages.flatMap((s) => s.contributions);
    const parts = [];
    // the host's opening words
    parts.push(`<div class="quote"><span class="who">${esc(t('host_writes', {host: th.host.name}))}</span><span lang="${I18N.lang}">${esc(L(th, 'invitation'))}</span></div>`);
    if (th.invitation) parts.push(inviteHTML(th));
    if (th.status === 'complete') parts.push(artifactHTML(th));
    // stages, with the host's updates woven in where they happened
    const ups = [...th.updates].sort((a, b) => a.created_at - b.created_at);
    th.stages.forEach((s) => {
      const n = s.idx + 1, names = [...new Set(s.contributions.map((c) => (c.mine ? t('you_mark') : c.person.name)))].join(', ');
      const cls = s.status === 'done' ? 'done' : s.status === 'open' ? 'open' : 'later';
      const lab = s.status === 'done' ? t('stage_done_by', {n, names: esc(names)}) : s.status === 'open' ? t('stage_now', {n}) : t('stage_later', {n});
      let h = `<section class="stage ${cls}"><div class="lab">${lab}</div><h3>${esc(L(s, 'title'))}</h3>`;
      if (s.status !== 'done') {
        h += `<p class="meta"><b>${t('needs')}:</b> ${esc(L(s, 'needs'))}</p>`;
        if (L(s, 'depends')) h += `<p class="meta"><b>${t('depends')}:</b> ${esc(L(s, 'depends'))}</p>`;
        if (s.available_from && !stageAvailable(s)) h += `<p class="meta">${t('opens_on', {date: fmtDate(s.available_from)})}</p>`;
      }
      h += s.contributions.map((c) => contribHTML(c, th, s)).join('');
      if (s.status === 'open') h += actionHTML(th, s, atPlace);
      h += '</section>';
      parts.push(h);
      ups.filter((u) => u.stage_id === s.id).forEach((u) => parts.push(updateHTML(th, u)));
    });
    ups.filter((u) => !u.stage_id).forEach((u) => parts.push(updateHTML(th, u)));
    // what you can do from far away
    if (th.status !== 'complete') parts.push(`<div class="btnrow" style="margin-top:20px"><button class="btn soft" id="follow">${th.following ? t('following') : t('follow')}</button>
      <button class="btn soft" id="reserve-open">${t('reserve', {host: esc(th.host.name)})}</button></div><div id="reserve-box"></div>`);
    if (th.place.facilities?.length) parts.push(`<h4 style="margin-top:22px">${t('facilities')}</h4><div class="facil">${th.place.facilities.map((f) => `<span>${t('f_' + f.kind)}<small>${f.status === 'verified' ? t('f_verified') : t('f_self')}</small></span>`).join('')}</div>`);
    const el = $('#letter');
    el.innerHTML = `<div class="bar"><button id="lback">${I18N.lang === 'ar' ? '→' : '←'} ${t('back')}</button><button id="lsafety" class="tact safety">${t('safety')}</button></div>
      <article class="body" lang="${I18N.lang}">
        <div class="weavehead" aria-hidden="true">${bands.map((c) => `<div class="band${c.mine ? ' mine' : ''}">${motif(c.person.seed || 1, 64, 38)}</div>`).join('') || ''}<div class="band" style="background:var(--paper)"></div></div>
        <p class="mono">${t('k_' + th.kind)} · ${esc(t('stages_of', {done: th.stages.filter((s) => s.status === 'done').length, all: th.stages.length}))}</p>
        <h1 tabindex="-1" lang="ar" dir="rtl">${esc(th.title_ar || th.title_en)}</h1>
        <p class="h1en" lang="${I18N.lang}">${esc(I18N.lang === 'ar' ? th.title_en : th.title_en)}</p>
        <p class="where">${esc(L(th.place, 'name'))}</p>
        <span class="badge ${th.place.verified ? 'ok' : 'warn'}">${th.place.verified ? t('verified') : t('unverified')}</span>
        ${parts.join('')}
      </article>`;
    $('#lback').onclick = () => closeLetter();
    $('#lsafety').onclick = () => openSafety();
    bindLetter(th);
  }
  const contribHTML = (c, th, s) => `<div class="contrib"><div class="by"><span class="sw">${motif(c.person.seed || 1, 22, 22)}</span>${esc(c.mine ? t('you_mark') : c.person.name)} · ${esc(ago(c.created_at))}</div>
      ${c.note ? `<p dir="auto">${esc(c.note)}</p>` : ''}${c.media ? `<img src="${esc(c.media)}" alt="">` : ''}
      ${s.status === 'done' || c.forward_note || D.mode === 'live' ? slipHTML(c) : ''}
      <div class="tools">${c.mine && th.benefit_en ? `<button data-benefit="${c.id}">${t('show_code', {host: esc(th.host.name)})}</button>` : ''}${!c.mine ? `<button data-report="${c.id}">${t('report')}</button>` : ''}</div>
      <div id="b-${c.id}"></div></div>`;
  const slipHTML = (c) => `<div class="slip" data-slip="${c.id}"><div class="cover" role="button" tabindex="0" aria-label="${esc(t('read_message'))}"><span>${esc(t('message_for_next', {name: c.mine ? t('you_mark') : c.person.name}))}</span><span class="mono">${t('peel')}</span></div><p class="msg" dir="auto">&nbsp;</p></div>`;
  const updateHTML = (th, u) => `<div class="update"><div class="who">${esc(t('host_writes_ago', {host: th.host.name, ago: ago(u.created_at)}))}</div><p lang="${I18N.lang}">${esc(L(u, 'text'))}</p></div>`;
  function inviteHTML(th) {
    const i = th.invitation;
    return `<div class="invite"><b>${esc(t('invite_from', {host: th.host.name}))}${i.for_date ? ' ' + esc(t('invite_on', {date: fmtDate(i.for_date)})) : ''}</b><p style="margin:6px 0 10px">${esc(L(i, 'text'))}</p>
      ${i.status === 'sent' ? `<div class="btnrow"><button class="btn" data-inv="accepted" data-iid="${i.id}">${t('accept')}</button><button class="btn soft" data-inv="declined" data-iid="${i.id}">${t('decline')}</button></div>` : `<p class="mono">${t(i.status)}</p>`}</div>`;
  }
  function artifactHTML(th) {
    const all = th.stages.flatMap((s) => s.contributions), names = [...new Set(all.map((c) => (c.mine ? t('you_mark') : c.person.name)))];
    return `<div class="artifact"><div class="cloth" aria-hidden="true">${all.map((c) => `<div class="band">${motif(c.person.seed || 1, 120, 38)}</div>`).join('')}</div>
      <div class="names"><b>${t('complete_title')}</b><br>${t('complete_sub')}<br><span class="mono">${esc(names.join(' · '))}</span></div></div>`;
  }
  function actionHTML(th, s, atPlace) {
    const have = s.contributions.length, left = s.capacity - have, already = s.contributions.some((c) => c.mine);
    let h = `<p class="meta">${left === 1 ? t('place_left') : t('places_left', {n: left})}</p>`;
    if (th.outdoor) h += `<div class="heat">${t('outdoor_note')} <button class="linkbtn" data-safety>${t('safety')}</button></div>`;
    if (already) return h + `<p class="state">${t('already')}</p>`;
    if (!stageAvailable(s)) return h;
    if (!atPlace) return h + `<div class="do"><p>${t('at_place_needed', {place: esc(L(th.place, 'name'))})}</p><button class="btn wide" data-scan style="margin-top:10px">${t('scan_cta')}</button></div>`;
    return h + `<div class="do" id="stitch"><h4>${t('your_part')}</h4>
      <label class="field"><span>${t('your_note')}</span><textarea id="c-note" maxlength="500" dir="auto"></textarea></label>
      <label class="field"><span>${t('your_photo')}</span><input id="c-photo" type="file" accept="image/*" capture="environment"></label>
      <label class="field"><span>${t('your_forward')}</span><textarea id="c-fwd" maxlength="280" dir="auto" style="min-height:60px"></textarea></label>
      <button class="hold" id="hold" data-stage="${s.id}" aria-label="${esc(t('hold_stitch_aria'))}"><i class="fill"></i><span>${t('hold_stitch')}</span></button>
      <button class="linkbtn" id="tapstitch" style="margin-top:6px">${t('tap_instead')}</button>
      <div id="c-state" aria-live="polite"></div></div>`;
  }

  function bindLetter(th) {
    const el = $('#letter');
    $$('[data-scan]', el).forEach((b) => (b.onclick = openSeal));
    $$('[data-safety]', el).forEach((b) => (b.onclick = openSafety));
    const fol = $('#follow', el); if (fol) fol.onclick = async () => {await D.follow(th.id, !th.following); await refresh();};
    const ro = $('#reserve-open', el); if (ro) ro.onclick = () => {
      $('#reserve-box').innerHTML = `<div class="do"><label class="field"><span>${t('reserve_date')}</span><input type="date" id="r-date" min="${today().toISOString().slice(0, 10)}"></label>
        <label class="field"><span>${t('reserve_party')}</span><input type="number" id="r-party" min="1" max="20" value="2"></label><button class="btn wide" id="r-send">${t('reserve_send')}</button></div>`;
      $('#r-send').onclick = async () => {const d = $('#r-date').value; if (!d) return $('#r-date').focus(); await D.reserve(th.id, d, +$('#r-party').value || 1); toast(t('reserved', {date: fmtDate(d)})); await refresh();};
    };
    $$('[data-inv]', el).forEach((b) => (b.onclick = async () => {await D.answerInvitation(b.dataset.iid, b.dataset.inv); toast(t(b.dataset.inv)); await refresh();}));
    $$('[data-report]', el).forEach((b) => (b.onclick = async () => {const why = prompt(t('report_why')); if (why) {await D.report('contribution', b.dataset.report, why.slice(0, 300)); toast(t('report_sent'));}}));
    $$('[data-benefit]', el).forEach((b) => (b.onclick = async () => {
      try {const r = await D.claimBenefit(b.dataset.benefit); $('#b-' + b.dataset.benefit).innerHTML = `<p style="margin-top:8px">${t('benefit', {b: esc(L(th, 'benefit'))})}</p><div class="code">${esc(r.tx_id)}</div><p class="mono">${t('benefit_code', {place: esc(L(th.place, 'name'))})}</p>`;} catch (e) {toast(t(e.message) || e.message);}
    }));
    // peel the slip: drag its corner, or press Enter on it
    $$('[data-slip]', el).forEach((slip) => {
      const cover = $('.cover', slip);
      const reveal = async () => {const txt = await D.readForward(slip.dataset.slip); $('.msg', slip).textContent = txt || t('message_locked'); slip.classList.add('peeled'); cover.setAttribute('aria-hidden', 'true');};
      let y0 = null;
      cover.onpointerdown = (e) => {y0 = e.clientY; cover.setPointerCapture(e.pointerId);};
      cover.onpointermove = (e) => {if (y0 != null && y0 - e.clientY > 30) {y0 = null; reveal();}};
      cover.onpointerup = () => {if (y0 != null) reveal(); y0 = null;};
      cover.onkeydown = (e) => {if (e.key === 'Enter' || e.key === ' ') {e.preventDefault(); reveal();}};
    });
    const hold = $('#hold', el);
    if (hold) {bindHold(hold, () => stitch(th, hold.dataset.stage)); $('#tapstitch').onclick = () => stitch(th, hold.dataset.stage);}
  }

  // press and hold: the band fills; letting go early unwinds it
  function bindHold(btn, done) {
    let raf = 0, timer = 0, t0 = 0, on = false; const HOLD = 1000;
    const stop = () => {on = false; cancelAnimationFrame(raf); clearTimeout(timer); btn.style.setProperty('--p', 0);};
    const start = () => {stop(); on = true; t0 = performance.now(); timer = setTimeout(() => {if (on) {on = false; btn.style.setProperty('--p', 1); done();}}, HOLD);
      const step = (n) => {if (!on) return; btn.style.setProperty('--p', Math.min(1, (n - t0) / HOLD).toFixed(3)); raf = requestAnimationFrame(step);}; raf = requestAnimationFrame(step);};
    btn.onpointerdown = (e) => {e.preventDefault(); start();};
    btn.onpointerup = btn.onpointerleave = btn.onpointercancel = () => {if (on) stop();};
    btn.onkeydown = (e) => {if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {e.preventDefault(); start();}};
    btn.onkeyup = (e) => {if (on && (e.key === ' ' || e.key === 'Enter')) stop();};
    btn.onclick = (e) => e.preventDefault();
  }

  // a stitch waits five seconds so it can be undone, then it is sent
  async function stitch(th, stageId) {
    const note = $('#c-note').value.trim(), fwd = $('#c-fwd').value.trim(), file = $('#c-photo').files[0];
    const media = file ? await shrink(file) : null;
    let n = 5, cancelled = false;
    const box = $('#c-state');
    stitchPending = true;
    const tick = () => {box.innerHTML = `<div class="pending"><span>${t('stitching', {s: n})}</span><button class="c-undo">${t('undo')}</button></div>`; $('.c-undo', box).onclick = () => {cancelled = true; box.innerHTML = '';};};
    tick(); $('.c-undo', box).focus();
    while (n > 0) {await new Promise((r) => setTimeout(r, 1000)); if (cancelled) {stitchPending = false; return;} n--; if (n) tick();}
    stitchPending = false;
    try {
      const r = await D.contribute({stage_id: stageId, note, media, forward: fwd});
      box.innerHTML = `<p class="state ${r.state === 'failed' ? 'failed' : ''}">${r.state === 'failed' ? t('state_failed', {why: esc(r.error)}) : t('state_' + (r.state || 'verified'))}</p>`;
      toast(t('stitched'));
      ['#c-note', '#c-fwd'].forEach((s) => {const el = $(s); if (el) el.value = '';}); const ph = $('#c-photo'); if (ph) ph.value = '';
      await refresh();
    } catch (e) {box.innerHTML = `<p class="state failed">${esc(t(e.message) || e.message)}</p>`;}
  }
  const shrink = (file) => new Promise((ok) => {const img = new Image(); img.onload = () => {const s = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.8)); URL.revokeObjectURL(img.src);}; img.src = URL.createObjectURL(file);});

  // ---------- sheets: the Seal, safety, more ----------
  function sheet(id, title, html) {
    closeSheets();
    const s = $('#' + id); s.innerHTML = `<div class="in" role="dialog" aria-modal="true" aria-labelledby="${id}-h"><div class="bar"><h2 id="${id}-h">${title}</h2><button class="tact" data-close>${t('close')}</button></div>${html}</div>`;
    s.classList.add('on'); $('[data-close]', s).onclick = closeSheets; s.onclick = (e) => {if (e.target === s) closeSheets();};
    setTimeout(() => $('[data-close]', s).focus(), 30);
    return s;
  }
  function closeSheets() {$$('.sheet.on').forEach((s) => {s.classList.remove('on'); s.innerHTML = '';}); window.__stopScan && window.__stopScan();}

  async function openSeal() {
    const places = D.mode === 'demo' ? D.db.places : [];
    const s = sheet('seal', t('seal_title'), `<p>${t('seal_lead')}</p><div id="scanner" style="margin-top:12px"></div><div id="seal-res" aria-live="assertive" style="margin-top:10px"></div>
      ${places.length ? `<h3>${t('m_demo_arrive')}</h3><div class="btnrow">${places.map((p) => `<button class="btn soft" data-demo-seal="${p.id}">${esc(L(p, 'name'))}</button>`).join('')}</div>` : ''}
      <p class="honest">${t('seal_honest')}</p>`);
    window.__stopScan = ATHAR.scanner($('#scanner', s), onCode);
    $$('[data-demo-seal]', s).forEach((b) => (b.onclick = async () => onCode(await D.demoSeal(b.dataset.demoSeal))));
  }
  async function onCode(code) {
    try {
      const v = await D.validateSeal(code);
      const place = (D.mode === 'demo' ? D.db.places : threads.map((x) => x.place)).find((p) => p.id === v.place_id) || {name_en: v.place_id};
      closeSheets(); toast(v.verified ? t('seal_ok', {place: L(place, 'name')}) : t('seal_unverified_ok', {place: L(place, 'name')}));
      if (openId) closeLetter();
      await refresh(); window.scrollTo({top: 0, behavior: reduced ? 'auto' : 'smooth'});
    } catch (e) {const r = $('#seal-res'); if (r) r.innerHTML = `<p class="state failed">${esc(t(e.message) || e.message)}</p>`;}
  }

  function openSafety() {
    const j = JSON.parse(localStorage.getItem('athar.lt.journey') || 'null');
    const places = D.mode === 'demo' ? D.db.places : [...new Map(threads.map((x) => [x.place.id, x.place])).values()];
    const overdue = j && Date.now() > j.back;
    const s = sheet('safety-sheet', t('s_title'), `
      <h3>${t('s_emergency')}</h3><div class="call"><a href="tel:999"><b>999</b>${t('s_police')}</a><a class="amb" href="tel:998"><b>998</b>${t('s_ambulance')}</a></div>
      <h3>${t('s_journey')}</h3>
      ${j ? `<div class="do"><p><b>${esc(j.who)}</b> → ${esc(j.where)} · ${t('s_back')} ${new Date(j.back).toLocaleTimeString(I18N.lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB', {hour: '2-digit', minute: '2-digit'})}</p>
        ${overdue ? `<p class="heat">${t('s_overdue', {ago: ago(j.back)})}</p>` : ''}
        <label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" id="j-loc"> ${t('s_add_loc')}</label>
        <div class="btnrow"><button class="btn" id="j-share">${t('s_share')}</button><button class="btn soft" id="j-end">${t('s_back_safe')}</button></div></div>`
      : `<p>${t('s_journey_lead')}</p><label class="field"><span>${t('s_who')}</span><input id="j-who" maxlength="60"></label><label class="field"><span>${t('s_where')}</span><input id="j-where" maxlength="80"></label>
        <label class="field"><span>${t('s_back')}</span><input id="j-back" type="time"></label><button class="btn wide" id="j-save">${t('s_save')}</button>`}
      <h3>${t('s_heat')}</h3><ul><li>${t('s_heat_1')}</li><li>${t('s_heat_2')}</li><li>${t('s_heat_3')}</li><li><b>${t('s_heat_4')}</b></li></ul>
      <h3>${t('s_facilities')}</h3>${places.map((p) => `<p style="margin-top:8px"><b>${esc(L(p, 'name'))}</b></p><div class="facil">${(p.facilities || []).map((f) => `<span>${t('f_' + f.kind)}<small>${f.status === 'verified' ? t('f_verified') : t('f_self')}</small></span>`).join('')}</div>`).join('')}
      <p class="honest">${t('s_honest')}</p>`);
    const save = $('#j-save', s);
    if (save) save.onclick = () => {
      const tm = $('#j-back').value; if (!tm) return $('#j-back').focus();
      const [h, m] = tm.split(':').map(Number), back = new Date(); back.setHours(h, m, 0, 0); if (back < new Date()) back.setDate(back.getDate() + 1);
      localStorage.setItem('athar.lt.journey', JSON.stringify({who: $('#j-who').value.trim() || '-', where: $('#j-where').value.trim() || '-', back: +back})); openSafety();
    };
    const share = $('#j-share', s);
    if (share) share.onclick = async () => {
      let txt = `${j.who} → ${j.where}. ${t('s_back')} ${new Date(j.back).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}. (Athar)`;
      if ($('#j-loc').checked) {const me = await ATHAR.myLocation(8000); if (me) txt += ` https://maps.google.com/?q=${me.lat.toFixed(5)},${me.lon.toFixed(5)}`;}
      if (navigator.share) navigator.share({text: txt}).catch(() => {}); else {navigator.clipboard?.writeText(txt); toast(txt);}
    };
    const end = $('#j-end', s); if (end) end.onclick = () => {localStorage.removeItem('athar.lt.journey'); openSafety();};
  }

  function openMore() {
    const demo = D.mode === 'demo';
    const s = sheet('more-sheet', t('m_title'), `
      <h3>${t('m_lang')}</h3><div class="btnrow"><button class="btn ${I18N.lang === 'en' ? '' : 'soft'}" data-lang="en">English</button><button class="btn ${I18N.lang === 'ar' ? '' : 'soft'}" data-lang="ar">العربية</button></div>
      <h3>${t('m_data')}</h3><p>${demo ? t('m_demo') : t('m_live')}</p><p class="honest">${t('m_privacy')}</p>
      ${demo ? `<h3>${t('m_demo_tools')}</h3><p class="mono">${esc(D.me().name)} · ${t('m_today', {d: fmtDate(D.today())})}</p>
        <div class="btnrow" style="margin-top:8px"><button class="btn soft" data-as="visitor-a">${t('m_as_a')}</button><button class="btn soft" data-as="visitor-b">${t('m_as_b')}</button></div>
        <div class="btnrow" style="margin-top:8px"><button class="btn soft" data-days="30">${t('m_days', {n: 30})}</button><button class="btn soft" data-days="90">${t('m_days', {n: 90})}</button></div>
        <button class="linkbtn" id="d-reset" style="margin-top:8px">${t('m_reset')}</button>` : ''}
      <h3><a href="app/host.html">${t('m_host')}</a></h3>
      <p style="margin-top:12px"><a href="index.html">${t('m_older')}</a></p>`);
    $$('[data-lang]', s).forEach((b) => (b.onclick = () => {I18N.set(b.dataset.lang); closeSheets(); render();}));
    $$('[data-as]', s).forEach((b) => (b.onclick = async () => {D.switchParticipant(b.dataset.as); lastSeen = D.lastSeen(); closeSheets(); await refresh();}));
    $$('[data-days]', s).forEach((b) => (b.onclick = async () => {D.simulateDays(+b.dataset.days); closeSheets(); await refresh();}));
    const r = $('#d-reset', s); if (r) r.onclick = async () => {D.reset(); location.reload();};
  }

  let toastT = 0;
  function toast(m) {const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200);}

  async function refresh() {
    try {threads = await D.threads();} catch (e) {$('#voice').textContent = t('offline'); return;}
    if (threads.some((x) => x.offline)) toast(t('offline'));
    render();
  }

  // ---------- start ----------
  (async () => {
    await D.ready();
    lastSeen = D.lastSeen();
    $('#lang').onclick = () => {I18N.set(I18N.lang === 'ar' ? 'en' : 'ar'); render();};
    $('#safety').onclick = openSafety; $('#more').onclick = openMore; $('#scan').onclick = openSeal;
    D.onChange(() => refresh());
    await refresh();
    // what changed is shown once; after a little while here it counts as seen
    const viewer = D.me().id, seen = () => {if (D.me().id === viewer) D.markSeen();};
    setTimeout(seen, 8000);
    addEventListener('visibilitychange', () => {if (document.hidden) seen();});
    const deep = location.hash.slice(1); if (deep && threads.some((x) => x.id === deep)) openLetter(deep, $(`.thread[data-id="${deep}"]`));
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  })();
  window.AtharUI = {refresh, openSeal, openSafety, onCode};
})();
