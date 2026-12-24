// لك نصيب (a piece of here) in the Athar visitor app: moments from a sealed place sent to your people, who act on them
// (pick something from the farm, ask the farmer, adopt a palm, bury a surprise, promise to come back together);
// نسيج الظفرة (every verified visit is a thread) and ورّث أثرك (an Athar that travels only through real visits).
// Uses the page's own helpers (openSheet, toast, esc, SEASONS...) and NASIB (app/nasib.js) for shared data.
(() => {
  const REGION = {liwa: ['#ED432B', 'Liwa', 'ليوا'], moreeb: ['#F3C43D', 'Moreeb', 'مريب'], mirfa: ['#2538D9', 'Mirfa', 'المرفأ'], madinat: ['#425D43', 'Madinat Zayed', 'مدينة زايد'],
    ruwais: ['#191919', 'Ruwais', 'الرويس'], ghayathi: ['#b0532a', 'Ghayathi', 'غياثي'], sila: ['#7fb6c9', 'Al Sila', 'السلع'], delma: ['#119fc7', 'Delma', 'دلما']};
  const ST = {sent: 'SENT · WAITING FOR THE PLACE', accepted: 'ACCEPTED BY THE PLACE', declined: 'THE PLACE CANNOT DO IT', ready: 'READY AT THE PLACE', fulfilled: 'DONE', received: 'RECEIVED', opened: 'OPENED THERE'};
  const KIND = {pick: 'picked', request: 'asked the place', adopt: 'adopted', together: 'wants to come back with you', bury: 'buried something for you'};
  const ago = t => { const m = Math.round((Date.now() - new Date(t)) / 60000); return m < 1 ? 'NOW' : m < 60 ? m + ' MIN' : m < 1440 ? Math.round(m / 60) + ' H' : Math.round(m / 1440) + ' D'; };
  let C = {moments: [], asks: [], friends: [], here: [], updates: [], relays: [], tap: [], at: 0, err: null};
  let started = false;

  // ---------- motifs: a region is a colour, a season is a pattern, a person is a small shift ----------
  function motif(season, x, y, s, col, hand) {
    const k = parseInt(hand || '0', 16) % 3, ink = '#F5EFE3';
    if (season === 'winter') return `<path d="M${x + s / 2} ${y + 2 + k}L${x + s - 2} ${y + s / 2}L${x + s / 2} ${y + s - 2}L${x + 2} ${y + s / 2}Z" fill="${ink}" opacity=".85"/>`;
    if (season === 'spring') return `<path d="M${x + 2} ${y + s - 2}L${x + s / 2} ${y + 2 + k}L${x + s - 2} ${y + s - 2}Z" fill="${ink}" opacity=".85"/>`;
    if (season === 'summer') return `<path d="M${x} ${y + s / 2 - 2 + k}h${s}v3h-${s}z M${x} ${y + 2}h${s}v2h-${s}z" fill="${ink}" opacity=".85"/>`;
    return `<circle cx="${x + s / 2}" cy="${y + s / 2}" r="${s / 5 + k / 2}" fill="${ink}" opacity=".85"/>`;
  }
  function tapestrySVG(rows, cols = 24) {
    const s = 14, n = Math.max(rows.length, cols * 4), h = Math.ceil(n / cols) * s;
    let out = '';
    for (let i = 0; i < n; i++) {
      const x = (i % cols) * s, y = Math.floor(i / cols) * s, r = rows[i];
      if (!r) { out += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="none" stroke="#191919" stroke-opacity=".12"/>`; continue; }
      const col = (REGION[r.region] || REGION.ruwais)[0];
      out += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${col}"/>` + motif(r.season, x, y, s, col, r.hand);
    }
    return `<svg viewBox="0 0 ${cols * s} ${h}" width="100%" role="img" aria-label="${rows.length} verified visits woven together" preserveAspectRatio="xMidYMin meet">${out}</svg>`;
  }
  function relayStrip(legs) {
    const s = 22; return `<svg viewBox="0 0 ${Math.max(1, legs.length) * s} ${s}" height="${s}" style="width:${Math.min(100, legs.length * 12)}%;min-width:60px" aria-hidden="true">${legs.map((l, i) =>
      `<rect x="${i * s}" y="0" width="${s}" height="${s}" fill="${(REGION[l.region] || REGION.ruwais)[0]}"/>` + motif(l.season, i * s, 0, s, '', (l.user_id || '').replace(/-/g, '').slice(0, 2))).join('')}</svg>`;
  }

  // ---------- data ----------
  // refreshes can overlap (a timer, a send, a Seal): only the newest one may replace what is on screen,
  // so an older one finishing late never hides something that was just sent
  let lastRun = 0;
  async function refresh() {
    const run = ++lastRun;
    try {
      await NASIB.init();
      const tap = NASIB.tapestry().catch(() => []);
      if (!NASIB.profile) { const t = await tap; if (run !== lastRun) return; C = {...C, tap: t, at: Date.now(), err: null}; return draw(); }
      const [moments, asks, friends, here, visits] = await Promise.all([NASIB.moments(), NASIB.asks(), NASIB.friends(), NASIB.hereAt(), NASIB.visits()]);
      const pids = [...new Set([...visits.map(v => v.place_id), ...asks.map(a => a.place_id), ...moments.map(m => m.place_id)])];
      const [updates, relays] = await Promise.all([NASIB.updates(pids), NASIB.relaysWaitingAt(here)]);
      const t = await tap; if (run !== lastRun) return;
      C = {moments, asks, friends, here, updates, relays, tap: t, visits, at: Date.now(), err: null};
    } catch (e) { if (run !== lastRun) return; C.err = e.message || String(e); }
    draw();
  }
  const draw = () => { if ($('#nasib-home')) home(); if ($('#v-me').classList.contains('on')) me(); const s = $('#sheet-in [data-moment-sheet]'); if (s) openMoment(s.dataset.momentSheet, true); };

  // ---------- home: your people's moments, what is waiting for you, the season, the tapestry ----------
  function home() {
    const el = $('#nasib-home'); if (!el) return;
    const head = `<div class="nb-h"><b lang="ar">لك نصيب</b><span class="mono">SEND IT TO YOUR PEOPLE · IT MAY BE THE PIECE THEY NEED</span></div>`;
    const tapBox = $('#nasib-tapestry');
    const tapHTML = `<div class="nb-tap"><div class="nb-sub"><b lang="ar">نسيج الظفرة</b><span class="mono">${C.tap.length} ${C.tap.length === 1 ? "THREAD" : "THREADS"} · EVERY ONE A VERIFIED VISIT</span></div>${tapestrySVG(C.tap.slice().reverse())}
      <p class="nb-legend">${Object.entries(REGION).slice(0, 4).map(([k, v]) => `<span><i style="background:${v[0]}"></i>${v[1]}</span>`).join('')}<span class="mono">◆ WINTER ▲ SPRING ═ SUMMER ● AUTUMN</span></p></div>`;
    // the tapestry lives lower on the page when the page has a place for it
    const tap = tapBox ? '' : tapHTML;
    if (tapBox) tapBox.innerHTML = `<section class="nb" style="margin-top:26px">${tapHTML.replace('nb-tap', 'nb-tap nb-tap-solo')}</section>`;
    if (!NASIB.ready) { el.innerHTML = `<section class="nb">${head}<p class="nb-p">${C.err ? 'لك نصيب needs a connection. Your traces and buried notes still work offline.' : 'Connecting to Athar…'}</p></section>`; return; }
    if (!NASIB.profile) {
      const typed = $('#nb-name'), was = typed ? typed.value : '', focused = typed && document.activeElement === typed;   // a redraw never wipes what someone is typing
      el.innerHTML = `<section class="nb">${head}<p class="nb-big">When you stand somewhere in Al Dhafra, send that moment to your people. <b>They don't just see it: they choose something from the farm, ask the farmer, bury a surprise for you, or promise to come back with you.</b></p>
        <div class="nb-join"><input id="nb-name" maxlength="30" dir="auto" placeholder="Your first name" aria-label="Your first name"><button class="btn clay" id="nb-go">Start</button></div>
        <p class="fine">Only your first name is shared, and only with people you add.</p>${tap}</section>`;
      if (was) $('#nb-name').value = was; if (focused) $('#nb-name').focus();
      $('#nb-go').onclick = async () => { try { await NASIB.setName($('#nb-name').value); await joinFromLink(); refresh(); } catch (e) { toast(e.message); } };
      return;
    }
    const meId = NASIB.me;
    const waiting = C.asks.filter(a => a.kind === 'bury' && a.for_user === meId && a.status === 'sent');
    const news = C.asks.filter(a => a.kind !== 'bury' && (a.from_user === meId || a.for_user === meId) && ['accepted', 'ready', 'fulfilled', 'declined'].includes(a.status)).slice(0, 4);
    const promises = C.asks.filter(a => a.kind === 'together' && (a.from_user === meId || a.for_user === meId));
    const ups = C.updates.filter(u => !u.ends_at || new Date(u.ends_at) > new Date()).slice(0, 3);
    el.innerHTML = `<section class="nb">${head}
      <div class="nb-strip">${C.moments.length ? C.moments.slice(0, 12).map(m => { const n = C.asks.filter(a => a.moment_id === m.id).length;
        return `<button class="nb-m" data-moment="${m.id}">${m.url ? `<img src="${esc(m.url)}" alt="">` : `<div class="nb-w" style="background-image:url(${weaveOf('m:' + m.id)})"></div>`}
          <span class="nb-who">${m.mine ? 'YOU' : esc(m.authorName.toUpperCase())} · ${ago(m.created_at)}</span><b>${esc(m.place.name)}</b>${n ? `<i class="nb-n">${n}</i>` : ''}</button>`; }).join('')
        : `<div class="nb-empty">No moments yet. At a place, scan its Seal and send the moment to your people.</div>`}</div>
      ${waiting.map(a => `<button class="nb-row nb-gold" data-buried="${a.id}"><span><b>${esc(a.fromName)} buried something for you</b><span class="mono">AT ${esc(a.place.name.toUpperCase())} · OPENS ONLY THERE</span></span><span class="mono">${C.here.includes(a.place_id) ? 'OPEN IT' : 'GO THERE'}</span></button>`).join('')}
      ${news.map(a => `<button class="nb-row" data-moment="${a.moment_id || ''}"><span><b>${esc(a.place.name)}: ${esc(a.item_name || a.text || '')}</b><span class="mono">${ST[a.status]}${a.host_note ? ' · ' + esc(a.host_note.toUpperCase()) : ''}</span></span></button>`).join('')}
      ${promises.map(a => { const other = a.from_user === meId ? a.forName : a.fromName, now = a.season === NOWS;
        return `<div class="nb-row ${now ? 'nb-gold' : ''}"><span><b>${now ? `It is ${SEASONS[a.season].name.toLowerCase()}: you and ${esc(other)} said you would come back to ${esc(a.place.name)}` : `You and ${esc(other)}: ${esc(a.place.name)} in ${SEASONS[a.season]?.name || a.season}`}</b><span class="mono">COME BACK TOGETHER${a.text ? ' · ' + esc(a.text.toUpperCase()) : ''}</span></span></div>`; }).join('')}
      ${ups.map(u => { const p = C.asks.find(a => a.place_id === u.place_id)?.place || C.moments.find(m => m.place_id === u.place_id)?.place || {name: ''};
        return `<div class="nb-row nb-up nb-${u.kind}"><span><b>${esc(u.text)}</b><span class="mono">${u.kind === 'drop' ? 'GOLDEN DROP' : u.kind === 'harvest' ? 'HARVEST' : 'FROM THE PLACE'} · ${esc((p.name || '').toUpperCase())}${u.ends_at ? ' · UNTIL ' + new Date(u.ends_at).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}) : ''}</span></span></div>`; }).join('')}
      <div class="nb-acts"><button class="act" data-people="">Your people (${C.friends.length}) →</button><button class="act" data-surprise="">Bury a surprise for someone →</button></div>
      ${tap}</section>`;
  }

  // ---------- a moment: see it, then take your piece of it ----------
  function openMoment(id, keepTab) {
    const m = C.moments.find(x => x.id === id); if (!m) return;
    const meId = NASIB.me, asks = C.asks.filter(a => a.moment_id === id), menu = (m.place.menu || []);
    const prev = keepTab && $('#nb-tabs .on') ? $('#nb-tabs .on').dataset.nt : null;
    openSheet(`<div data-moment-sheet="${id}"></div><div class="kicker" style="padding:0">لك نصيب · ${esc(m.place.name.toUpperCase())}</div>
      ${m.url ? `<img class="nb-photo" src="${esc(m.url)}" alt="The moment at ${esc(m.place.name)}">` : `<div class="nb-photo nb-w" style="background-image:url(${weaveOf('m:' + id)})"></div>`}
      <p class="nb-cap"><b>${m.mine ? 'You' : esc(m.authorName)}</b> at ${esc(m.place.name)} · ${ago(m.created_at)}${m.text ? `<br><span dir="auto">${esc(m.text)}</span>` : ''}</p>
      <p class="mono" style="font-size:10.5px">SENT TO ${m.to.map(x => esc(x.name.toUpperCase())).join(', ')}</p>
      <div class="nb-thread">${asks.map(a => `<div class="nb-ask"><b>${a.from_user === meId ? 'You' : esc(a.fromName)}</b> ${KIND[a.kind]}${a.item_name ? ': ' + esc(a.item_name) + (a.qty ? ' × ' + a.qty : '') : ''}${a.season ? ' in ' + (SEASONS[a.season]?.name || a.season).toLowerCase() : ''}
        ${a.text ? `<p dir="auto">“${esc(a.text)}”</p>` : ''}<span class="mono">${a.kind === 'bury' ? (a.status === 'opened' ? 'OPENED THERE' : 'WAITING UNDER THE SAND') : a.kind === 'together' ? 'A PROMISE' : ST[a.status]}${a.host_note ? ' · ' + esc(a.host_note) : ''}</span>
        ${a.kind === 'bury' && a.for_user === meId && a.status === 'sent' ? `<button class="act" data-buried="${a.id}">Open it →</button>` : ''}
        ${['pick', 'request', 'adopt'].includes(a.kind) && ['ready', 'fulfilled'].includes(a.status) && (a.from_user === meId || a.for_user === meId) ? `<button class="act" data-got="${a.id}">It reached us →</button>` : ''}</div>`).join('') || '<p class="fine">Nothing yet. Your people can take their piece of this moment.</p>'}</div>
      ${m.mine ? `<p class="fine">You are the one standing there. What your people choose appears here, and the place sees the requests in its Athar app.</p>` : `
      <h4>Your piece of it</h4>
      <div class="chips" id="nb-tabs">${[menu.some(i => i.kind !== 'adopt') && ['pick', 'Choose from here'], ['request', 'Ask the place'], menu.some(i => i.kind === 'adopt') && ['adopt', 'Adopt a palm'], ['bury', 'Bury a surprise'], ['together', 'Come back together']].filter(Boolean).map(([k, l], i) => `<button data-nt="${k}" class="${(prev ? prev === k : !i) ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div id="nb-pane"></div>`}`);
    if (m.mine) return;
    const pane = k => {
      $$('#nb-tabs [data-nt]').forEach(b => b.classList.toggle('on', b.dataset.nt === k));
      const items = menu.filter(i => k === 'adopt' ? i.kind === 'adopt' : i.kind !== 'adopt');
      const P = $('#nb-pane');
      if (k === 'pick' || k === 'adopt') P.innerHTML = `<div class="giftmenu">${items.map((i, n) => `<button data-item="${esc(i.id)}" class="${n ? '' : 'on'}"><b>${esc(i.name)}</b><small>${i.kind === 'adopt' ? 'For the season, with updates from the farmer' : 'Packed by the place'}</small><span class="mono">${i.aed ? 'AED ' + i.aed : ''}</span></button>`).join('')}</div>
        ${k === 'pick' ? `<label class="field"><span>How many</span><select id="nb-qty">${[1, 2, 3, 5].map(q => `<option>${q}</option>`).join('')}</select></label>` : ''}
        <label class="field"><span>A word for ${esc(m.authorName)} and the place (optional)</span><input id="nb-text" maxlength="200" dir="auto"></label>
        <button class="btn clay" style="width:100%" id="nb-send">${k === 'adopt' ? 'Ask to adopt it' : `Ask the place to pack it for ${esc(m.authorName)}`}</button>
        <p class="fine">This is a request, not a payment. The place accepts or declines, and you pay the place directly when it is handed over. The place records the sale when it is paid.</p>`;
      if (k === 'request') P.innerHTML = `<label class="field"><span>What should ${esc(m.authorName)} or the place do?</span><textarea id="nb-text" maxlength="240" dir="auto" placeholder="Ask the farmer which palm is the oldest, and bring me two of its dates"></textarea></label><button class="btn clay" style="width:100%" id="nb-send">Send to the place</button>`;
      if (k === 'bury') P.innerHTML = `<label class="field"><span>Words for ${esc(m.authorName)}, opened only at ${esc(m.place.name)}</span><textarea id="nb-text" maxlength="400" dir="auto" placeholder="Walk to the third row and look up."></textarea></label><button class="btn clay" style="width:100%" id="nb-send">Bury it there</button><p class="fine">The place never sees it. ${esc(m.authorName)} can open it only while their visit there is verified.</p>`;
      if (k === 'together') P.innerHTML = `<div class="chips" id="nb-season">${ORDER.map((s, i) => `<button data-s="${s}" class="${s === (ORDER[(ORDER.indexOf(NOWS) + 2) % 4]) ? 'on' : ''}">${SEASONS[s].name}<small>${esc(m.place.name.toUpperCase())}</small></button>`).join('')}</div>
        <label class="field"><span>What you will do there together (optional)</span><input id="nb-text" maxlength="200" dir="auto" placeholder="Rutab picking at dawn"></label><button class="btn clay" style="width:100%" id="nb-send">Promise it</button>`;
      $$('#nb-pane [data-item]').forEach(b => b.onclick = () => { $$('#nb-pane [data-item]').forEach(x => x.classList.remove('on')); b.classList.add('on'); });
      $$('#nb-season [data-s]').forEach(b => b.onclick = () => { $$('#nb-season [data-s]').forEach(x => x.classList.remove('on')); b.classList.add('on'); });
      $('#nb-send').onclick = async () => {
        const text = ($('#nb-text') || {}).value?.trim() || '', it = items.find(i => i.id === $('#nb-pane [data-item].on')?.dataset.item);
        const a = {moment_id: id, place_id: m.place_id, for_user: m.author, kind: k};
        if (k === 'pick' || k === 'adopt') { if (!it) return toast('Choose one'); Object.assign(a, {item_id: it.id, item_name: it.name, aed: it.aed || null, qty: k === 'pick' ? +$('#nb-qty').value : 1, text}); }
        else if (k === 'bury') { if (!text) return toast('Write something to bury'); a.words = text; }
        else if (k === 'together') { a.season = $('#nb-season [data-s].on').dataset.s; a.text = text; }
        else { if (!text) return toast('Write your request'); a.text = text; }
        $('#nb-send').disabled = true;
        try { await NASIB.ask(a); toast(k === 'bury' ? `Buried at ${m.place.name}` : k === 'together' ? 'Promised' : 'Sent to the place'); await refresh(); openMoment(id); }
        catch (e) { toast(e.message); $('#nb-send').disabled = false; }
      };
    };
    $$('#nb-tabs [data-nt]').forEach(b => b.onclick = () => pane(b.dataset.nt));
    pane((prev && $(`#nb-tabs [data-nt="${prev}"]`)) ? prev : $('#nb-tabs [data-nt]').dataset.nt);
  }

  // ---------- after sealing a place: send the moment, or pass an Athar ----------
  window.nasibPane = async (el, sealed) => {
    if (!NASIB.ready || !sealed) { el.innerHTML = '<p class="fine">لك نصيب needs a connection and a Seal checked by Athar.</p>'; return; }
    if (!NASIB.profile) { el.innerHTML = `<label class="field"><span>Your first name, so your people know it's you</span><input id="nb-n2" maxlength="30" dir="auto"></label><button class="btn clay" id="nb-n2go" style="width:100%">Continue</button>`;
      $('#nb-n2go').onclick = async () => { try { await NASIB.setName($('#nb-n2').value); nasibPane(el, sealed); } catch (e) { toast(e.message); } }; return; }
    const fr = await NASIB.friends();
    if (el.dataset.kind && el.dataset.kind !== 'nasib') return;   // another tab was chosen while this loaded
    if (!fr.length) { el.innerHTML = `<p class="lead">Add your people first: share your code <b class="mono">${esc(NASIB.profile.code)}</b> or open Your people.</p><button class="btn soft" style="width:100%" data-people="">Your people</button>`; return; }
    el.innerHTML = `<label class="field"><span>The moment</span><input type="file" accept="image/*" capture="environment" id="nb-photo"></label>
      <label class="field"><span>A few words</span><input id="nb-mtext" maxlength="200" dir="auto" placeholder="I'm at ${esc(sealed.name)}. What should I bring you?"></label>
      <span class="mono" style="font-size:11px;display:block;margin-bottom:6px">ONLY THESE PEOPLE SEE IT</span>
      <div class="chips" id="nb-to">${fr.map(f => `<button data-to="${f.id}" class="on">${esc(f.name)}<small>WILL GET IT</small></button>`).join('')}</div>
      <button class="btn clay" style="width:100%" id="nb-share">Send the moment</button>
      <p class="fine">They can choose something from ${esc(sealed.name)}, ask the place, bury a surprise for you here, or promise to come back with you.</p>`;
    $$('#nb-to [data-to]').forEach(b => b.onclick = () => b.classList.toggle('on'));
    $('#nb-share').onclick = async () => {
      const to = $$('#nb-to [data-to].on').map(b => b.dataset.to); if (!to.length) return toast('Choose at least one person');
      const f = $('#nb-photo').files[0]; $('#nb-share').disabled = true;
      try { await NASIB.shareMoment({place_id: sealed.id, text: $('#nb-mtext').value.trim(), file: f ? await shrink(f) : null, to}); closeSheet(); toast('Sent to your people'); refresh(); }
      catch (e) { toast(e.message); $('#nb-share').disabled = false; }
    };
  };
  window.relayPane = async (el, sealed) => {
    if (!NASIB.ready || !sealed) { el.innerHTML = '<p class="fine">ورّث أثرك needs a connection and a Seal checked by Athar.</p>'; return; }
    if (!NASIB.profile) { el.innerHTML = '<p class="fine">Choose your name in لك نصيب first.</p>'; return; }
    const [waiting, ps] = await Promise.all([NASIB.relaysWaitingAt([sealed.id]), NASIB.places()]);
    const full = waiting.length ? await NASIB.relays(waiting.map(r => r.id)) : [];
    if (el.dataset.kind && el.dataset.kind !== 'relay') return;
    const opts = ps.filter(p => p.id !== sealed.id && (!NASIB.offered || NASIB.offered(p))).map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
    el.innerHTML = `${full.map(r => `<div class="nb-relay"><div class="nb-sub"><b>${esc(r.title)}</b><span class="mono">${r.legs.length} ${r.legs.length === 1 ? 'STOP' : 'STOPS'} · STARTED BY ${esc(r.creatorName.toUpperCase())}</span></div>${relayStrip(r.legs)}
        <label class="field"><span>Your mark on it</span><input data-rw="${r.id}" maxlength="200" dir="auto" placeholder="What this place gave you"></label>
        <label class="field"><span>Where it goes next</span><select data-rn="${r.id}">${opts}</select></label><button class="btn gold" style="width:100%" data-pass="${r.id}">Take it and pass it on</button></div>`).join('')}
      <div class="nb-relay"><div class="nb-sub"><b>Start an Athar here</b><span class="mono">IT MOVES ONLY WHEN SOMEONE REALLY GOES</span></div>
      <label class="field"><span>Its name</span><input id="nb-rt" maxlength="60" dir="auto" placeholder="From Liwa to the sea"></label>
      <label class="field"><span>Your words</span><input id="nb-rw" maxlength="200" dir="auto"></label>
      <label class="field"><span>Where it must go next</span><select id="nb-rn">${opts}</select></label><button class="btn clay" style="width:100%" id="nb-rgo" ${opts ? '' : 'disabled'}>Start it</button></div>`;
    $$('[data-pass]').forEach(b => b.onclick = async () => { try { const n = await NASIB.passRelay(b.dataset.pass, $(`[data-rw="${b.dataset.pass}"]`).value.trim(), $(`[data-rn="${b.dataset.pass}"]`).value); toast(`You are stop ${n}. It travels on`); openRelay(b.dataset.pass); } catch (e) { toast(e.message); } });
    $('#nb-rgo').onclick = async () => { const tt = $('#nb-rt').value.trim(); if (!tt) return toast('Give it a name');
      try { const id = await NASIB.startRelay(sealed.id, tt, $('#nb-rw').value.trim(), $('#nb-rn').value); toast('Your Athar has started'); openRelay(id); } catch (e) { toast(e.message); } };
  };
  async function openRelay(id) {
    const [r] = await NASIB.relays([id]); if (!r) return;
    openSheet(`<div class="kicker" style="padding:0">ورّث أثرك · PASS THE ATHAR</div><h3 style="margin-top:8px">${esc(r.title)}</h3>${relayStrip(r.legs)}
      <p class="lead">${r.legs.length} ${r.legs.length === 1 ? 'stop' : 'stops'}, ${new Set(r.legs.map(l => l.user_id)).size} people, ${new Set(r.legs.map(l => l.place_id)).size} places. ${r.nextPlace ? `It waits at <b>${esc(r.nextPlace.name)}</b> for whoever goes there next.` : ''}</p>
      <div class="nb-thread">${r.legs.map(l => `<div class="nb-ask"><b>${l.n}. ${esc(l.who)}</b> at ${esc(l.place.name)} · ${SEASONS[l.season]?.name || l.season}${l.text ? `<p dir="auto">“${esc(l.text)}”</p>` : ''}<span class="mono">${new Date(l.created_at).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'})}</span></div>`).join('')}</div>`);
  }

  // ---------- your people ----------
  async function openPeople() {
    if (!NASIB.ready) return toast('لك نصيب needs a connection');
    if (!NASIB.profile) { openSheet(`<h3>Your people</h3><label class="field"><span>Your first name</span><input id="pp-n" maxlength="30" dir="auto"></label><button class="btn clay" style="width:100%" id="pp-go">Continue</button>`);
      $('#pp-go').onclick = async () => { try { await NASIB.setName($('#pp-n').value); await joinFromLink(); openPeople(); refresh(); } catch (e) { toast(e.message); } }; return; }
    const fr = await NASIB.friends(), link = location.origin + location.pathname + '?join=' + NASIB.profile.code;
    openSheet(`<h3>Your people</h3><p class="lead">Only people you add see your moments. Nobody follows you, and there are no public counts.</p>
      <div class="nb-code"><span class="mono">YOUR CODE</span><b class="mono">${esc(NASIB.profile.code)}</b></div>
      <div class="row2"><button class="btn soft" id="pp-copy">Copy invite link</button><button class="btn clay" id="pp-share">Send invite</button></div>
      <div class="nb-join" style="margin-top:14px"><input id="pp-code" maxlength="8" placeholder="Their code" aria-label="Their code" style="text-transform:uppercase"><button class="btn" id="pp-add">Add</button></div>
      <div class="nb-thread">${fr.map(f => `<div class="nb-ask"><b>${esc(f.name)}</b><span class="mono">SINCE ${new Date(f.since).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'})}</span></div>`).join('') || '<p class="fine">No one yet.</p>'}</div>`);
    $('#pp-copy').onclick = () => navigator.clipboard.writeText(link).then(() => toast('Invite link copied'));
    $('#pp-share').onclick = () => navigator.share ? navigator.share({text: `${NASIB.profile.name} wants you in their Athar: moments from Al Dhafra you can take a piece of.`, url: link}).catch(() => {}) : navigator.clipboard.writeText(link).then(() => toast('Invite link copied'));
    $('#pp-add').onclick = async () => { try { const f = await NASIB.addFriend($('#pp-code').value); toast(`${f.name} is one of your people`); openPeople(); refresh(); } catch (e) { toast(e.message); } };
  }
  async function joinFromLink() {
    const code = new URLSearchParams(location.search).get('join'); if (!code || !NASIB.profile) return;
    try { const f = await NASIB.addFriend(code); toast(`${f.name} is one of your people`); } catch (e) { if (!/own code/.test(e.message)) toast(e.message); }
    history.replaceState(null, '', location.pathname + location.hash);
  }
  async function openSurprise() {
    if (!NASIB.profile) return openPeople();
    const [fr, ps] = await Promise.all([NASIB.friends(), NASIB.places()]);
    if (!fr.length) return openPeople();
    openSheet(`<div class="kicker" style="padding:0">BURY A SURPRISE · FROM ANYWHERE</div><h3 style="margin-top:8px">It opens only when they scan the place’s Seal</h3>
      <label class="field"><span>For</span><select id="sp-to">${fr.map(f => `<option value="${f.id}">${esc(f.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Where</span><select id="sp-at">${ps.filter(p => !NASIB.offered || NASIB.offered(p)).map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Your words</span><textarea id="sp-w" maxlength="400" dir="auto" placeholder="Ask Saeed for the khalas from the third row. I already told him."></textarea></label>
      <button class="btn clay" style="width:100%" id="sp-go">Bury it there</button><p class="fine">They see that something is waiting and who it is from. The words open only while their visit there is verified by the Seal.</p>`);
    $('#sp-go').onclick = async () => { const w = $('#sp-w').value.trim(); if (!w) return toast('Write something to bury');
      try { await NASIB.ask({kind: 'bury', place_id: $('#sp-at').value, for_user: $('#sp-to').value, words: w}); closeSheet(); toast('Buried. They will see it is waiting'); refresh(); } catch (e) { toast(e.message); } };
  }
  async function openBuried(id) {
    const a = C.asks.find(x => x.id === id); if (!a) return;
    if (!C.here.includes(a.place_id)) return openScan(`${a.fromName} buried something for you at ${a.place.name}. Scan its Seal to open it.`);
    try { const words = await NASIB.openBuried(id);
      openSheet(`<div class="kicker" style="padding:0">FROM ${esc(a.fromName.toUpperCase())} · ${esc(a.place.name.toUpperCase())}</div><div class="nb-open"><p dir="auto">${esc(words || '')}</p></div><button class="btn soft" style="width:100%" onclick="closeSheet()">Close</button>`); refresh(); }
    catch (e) { toast(e.message); }
  }

  // ---------- Me: your people and the Athars you are part of ----------
  async function me() {
    const box = $('#me-nasib'); if (!box) return;
    if (!NASIB.ready || !NASIB.profile) { box.innerHTML = `<div class="empty">${NASIB.ready ? 'Choose your name on the home screen to start لك نصيب.' : 'لك نصيب needs a connection.'}</div>`; return; }
    const ids = await NASIB.myRelayIds().catch(() => []), rs = ids.length ? await NASIB.relays(ids) : [];
    box.innerHTML = `<button class="mybury" data-people="" style="width:100%;text-align:start"><span><b>Your people: ${C.friends.length}</b><span>CODE ${esc(NASIB.profile.code)}</span></span></button>
      ${rs.map(r => `<button class="mybury" data-relay="${r.id}" style="width:100%;text-align:start">${relayStrip(r.legs)}<span><b>${esc(r.title)}</b><span>${r.legs.length} STOPS${r.nextPlace ? ' · NOW WAITING AT ' + esc(r.nextPlace.name.toUpperCase()) : ''}</span></span></button>`).join('')}`;
  }

  document.addEventListener('click', e => {
    const m = e.target.closest('[data-moment]'); if (m && m.dataset.moment) { e.stopPropagation(); return openMoment(m.dataset.moment); }
    if (e.target.closest('[data-people]')) return openPeople();
    if (e.target.closest('[data-surprise]')) return openSurprise();
    const b = e.target.closest('[data-buried]'); if (b) return openBuried(b.dataset.buried);
    const g = e.target.closest('[data-got]'); if (g) return NASIB.received(g.dataset.got).then(refresh).catch(x => toast(x.message));
    const r = e.target.closest('[data-relay]'); if (r) return openRelay(r.dataset.relay);
  }, true);

  window.nasibHome = () => { home(); if (!started) { started = true; refresh().then(joinFromLink); setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 15000); addEventListener('online', refresh); } };
  window.nasibMe = me;
  window.nasibRefresh = refresh;
  window.nasibOpenMoment = openMoment;
})();
