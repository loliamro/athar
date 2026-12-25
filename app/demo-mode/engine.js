// Demo Mode, part 2 of 4: the two-player stand-in for the server.
//
// app/demo.js already answers the app's shared-data calls on this phone. This file replaces its one-sided story with a
// two-player one that follows the server's own rules (supabase/story.sql, story-play.sql, story-case.sql): the culprit is
// dealt per pair, each player holds two alibis and sees only what is theirs or shown to them, an ending needs a checked
// Seal from both, and a half can only be buried where you scanned. The real screens run on top, unchanged.
//
// Two people and one later visitor act besides the presenter, and all are labelled as simulated on screen.
(() => {
  const DM = window.ATHAR_DM, DS = window.ATHAR_DEMO_STATE;
  if (!DM || !DM.on || !DS || typeof NASIB === 'undefined') return;
  const AR = () => localStorage.getItem('athar.lang') === 'ar';
  const L = (en, ar) => AR() ? ar : en;
  const P1 = 'demo-you', P2 = DS.SALEM, FARM = DS.FARM, D = DS.get();
  const ROLES = ['navigator', 'weaver', 'farmer', 'falconer'];
  const me = () => DM.viewer === '2' ? P2 : P1, other = u => u === P1 ? P2 : P1;
  const now = () => new Date().toISOString(), nid = p => `${p}-${D.seq++}`;
  // The place in the demonstration is Al Khairat House, the real partner (docs/partnerships/khairat-house). A real Seal can
  // come only from the shop's own phone, so the code here is a sample: its key exists only in this tab, and the screen says so.
  // No product, price, reward or visit is shown for the shop, and its words are its representative's own.
  const place = () => ({...DS.FARM_PLACE(), name: L('Al Khairat House', 'بيت الخيرات'), name_ar: 'بيت الخيرات', kind: 'shop', region: 'madinat-zayed', menu: []});
  const WORDS = () => L('We are pleased to support the project because of its benefit to local businesses in Al Dhafra. (19 December 2026, our translation)', 'يسعدنا دعم المشروع لما فيه من فائدة للمحلات المحلية في منطقة الظفرة. (١٩ ديسمبر ٢٠٢٦)');
  const name = u => u === P1 ? (D.name || L('Player 1', 'اللاعب ١')) : L('Salem (simulated)', 'سالم (مُحاكى)');
  const need = (ok, en, ar) => { if (!ok) throw new Error(L(en, ar)); };

  // ---------- state ----------
  function fresh() {
    return {name: '', code: 'DEMO01', player: null, players: {}, friends: [], sessions: [], items: [], msgs: [], choices: [], visits: [], asks: [], traces: [], adds: [], moments: [], updates: [], memory: [],
      looking: false, hints: 0, sold: 0, farmerTalked: false, redeemed: false, secrets: null, story: null, twin: null, voice: '',
      // one half left at the farm by an earlier (simulated) visitor, so there is something to dig up
      caches: [{id: 'c-0', from: 'demo-earlier-visitor', role: 'falconer', found_by: null, season: 'winter'}]};
  }
  function reset() { cancel(); const keep = {pub: D.pub, seq: (D.seq || 1), cfg: D.cfg}; Object.keys(D).forEach(k => delete D[k]); Object.assign(D, fresh(), keep, {me: P1, dm: true}); DS.emit(); }
  const cfg = () => D.cfg = D.cfg || {auto: true, delay: 1500};

  // ---------- timers: every delayed act of a simulated person can be cancelled, and none survives a restart ----------
  const timers = new Set(); let quiet = 0;
  function cancel() { timers.forEach(clearTimeout); timers.clear(); }
  function soon(f, ms = cfg().delay) { if (quiet) return; const t = setTimeout(async () => { timers.delete(t); try { await f(); } catch (e) { console.warn('Demo Mode:', e.message); } await repaint(); }, ms); timers.add(t); }
  const repaint = async () => { DS.emit(); if (!quiet && window.storyRefresh) await window.storyRefresh(); };
  const say = t => { if (!quiet && window.toast) window.toast(t); };

  if (!D.dm) reset();
  cfg();

  // ---------- small server helpers ----------
  const give = (u, s, chapter, key, data = {}) => { const i = {id: nid('i'), user_id: u, session_id: s, chapter, key, data, shared_to: null, created_at: now()}; D.items.push(i); return i; };
  const msg = (s, u, text) => D.msgs.push({id: nid('m'), session_id: s, from_user: u, user_id: u, text, created_at: now()});
  const sess = id => { const s = D.sessions.find(x => x.id === id); need(s, 'not your story', 'ليست قضيتك'); return s; };
  const cur = () => D.sessions[0] || null;
  const role = (s, u) => u === s.a ? s.a_role : s.b_role;
  const hasEv = (s, u, shared) => D.items.some(i => i.session_id === s.id && i.user_id === u && i.key.startsWith('ev.') && (!shared || i.shared_to));
  const visitOf = (u, within = 3 * 3600e3) => D.visits.filter(v => v.user_id === u && Date.now() - Date.parse(v.created_at) < within).slice(-1)[0];
  const chose = (s, u, key) => D.choices.find(c => c.session_id === s.id && c.user_id === u && c.key === key);
  const host = () => D.story || {place_id: FARM, on_air: true, spring_open: false, per_day: 10,
    fragment: WORDS(), product: null, product_aed: null};

  function deal(s) {                                                    // story_case_deal
    const r = Math.floor(Math.random() * 5) + 1, c = DM.kind === 'free' && !quiet ? r : 5;
    const inn = [1, 2, 3, 4, 5].filter(n => n !== c);
    if (DM.kind === 'free' && !quiet) inn.sort(() => Math.random() - .5); else inn.splice(0, 4, 2, 4, 1, 3);
    D.secrets = {culprit: c, clears: inn}; D.culprit = c;
    [s.a, s.b].forEach(u => give(u, s.id, 1, 'case.brief', {place: place().name}));
    inn.forEach((n, k) => give(k < 2 ? s.a : s.b, s.id, 1, 'ev.' + n, {suspect: n}));
  }

  // ---------- rules, each written for "who is acting" so both players and the simulated one use the same code ----------
  const act = {
    join(u, r) {
      need(ROLES.includes(r), 'unknown piece', 'نصف غير معروف');
      const p = D.players[u]; need(!p || p.role === r || !D.sessions.some(s => ['active', 'solved'].includes(s.status)), 'finish or leave your shared chapter before changing your piece', 'أنهِ فصلك المشترك قبل أن تغيّر نصفك');
      D.players[u] = {user_id: u, role: r, how: 'auto', open_to_friends: true, paused: false, ...(p || {}), role: r};
      if (!D.items.some(i => i.user_id === u && i.key === 'prologue.' + r)) give(u, null, 0, 'prologue.' + r, {role: r});
      return D.players[u];
    },
    playWith(u, f) {                                                      // story_play_with + story_accept
      const mine = D.players[u], theirs = D.players[f]; need(mine && theirs, 'take your piece first', 'خذ نصفك أولًا');
      need(mine.role !== theirs.role, 'you both carry the same piece', 'معكما النصف نفسه');
      const ex = D.sessions.find(s => s.status !== 'declined' && s.status !== 'closed'); if (ex) return ex.id;
      const s = {id: nid('s'), a: f, b: u, a_role: theirs.role, b_role: mine.role, status: 'active', chapter: 1, place_id: FARM, reunion: null, tries: 0, created_at: now(), a_last: now(), b_last: now()};
      D.sessions.unshift(s); D.looking = false; deal(s); give(f, s.id, 1, 'joined', {name: name(u), role: mine.role}); return s.id;
    },
    showAll(u, id) { const s = sess(id); let n = 0; D.items.forEach(i => { if (i.session_id === s.id && i.user_id === u && i.key.startsWith('ev.') && !i.shared_to) { i.shared_to = other(u); n++; } }); return n; },
    accuse(u, id, who) {
      const s = sess(id); if (s.status !== 'active') return {ok: ['solved', 'reunited', 'closed'].includes(s.status), status: s.status};
      if (who === D.secrets.culprit) {
        s.status = 'solved';
        [s.a, s.b].forEach(x => { give(x, id, 1, 'case.solved', {culprit: who, role: role(s, x), kind: 'shop', place: place().name}); give(x, id, 2, 'second.' + role(s, x), {partner_role: role(s, other(x))}); });
        return {ok: true, status: 'solved'};
      }
      s.tries++; const c = D.secrets.clears, k = u === s.a ? c.slice(0, 2) : c.slice(2);
      return {ok: false, tries: s.tries, cleared_by: k.includes(who) ? 'you' : 'partner'};
    },
    choose(u, id, key, choice) {
      const s = sess(id);
      if (chose(s, u, key)) return {ok: true, again: true};
      if (key === 'second') {
        need(['solved', 'reunited'].includes(s.status), 'not now', 'ليس الآن'); D.choices.push({session_id: id, user_id: u, key, choice});
        const i = D.items.find(x => x.session_id === id && x.user_id === u && x.key.startsWith('second.')); if (i && choice === 'share') i.shared_to = other(u);
        return {ok: true};
      }
      need(key === 'leave' && ['reunited', 'closed'].includes(s.status), 'not now', 'ليس الآن');
      need(choice !== 'bury' || visitOf(u), 'stand at the place and seal it to bury your half there', 'اختم المكان أولًا لتدفن نصفك فيه');
      D.choices.push({session_id: id, user_id: u, key, choice});
      if (choice === 'bury') D.caches.push({id: nid('c'), from: u, role: role(s, u), found_by: null, season: 'winter'});
      if (choice === 'give') give(other(u), id, 3, 'given', {name: name(u), role: role(s, u)});
      const kept = x => (chose(s, x, 'second') || {}).choice === 'keep';
      give(u, id, 3, 'after.' + choice, {kind: 'shop', role: role(s, u), kept_from_me: kept(other(u)), i_kept: kept(u), together: s.reunion === 'together'});
      if (chose(s, s.a, 'leave') && chose(s, s.b, 'leave')) s.status = 'closed';
      return {ok: true};
    },
    reunite(u, id, apart) {
      const s = sess(id); if (['reunited', 'closed'].includes(s.status)) return {ok: true, status: s.status, reunion: s.reunion};
      need(s.status === 'solved', 'find who did it first', 'اعرفا الفاعل أولًا');
      if (!apart) { const a = visitOf(s.a), b = visitOf(s.b); if (!a || !b) return {ok: false, waiting: !a && !b ? 'both' : !a ? 'a' : 'b', me_a: u === s.a}; }
      s.status = 'reunited'; s.reunion = apart ? 'apart' : 'together';
      const h = host(), kept = x => (chose(s, x, 'second') || {}).choice === 'keep', sh = x => (chose(s, x, 'second') || {}).choice === 'share';
      [s.a, s.b].forEach(x => give(x, id, 2, apart ? 'reunion.apart' : 'reunion.' + role(s, x), {kind: 'shop', novoice: true, place: place().name, place_id: FARM, partner_role: role(s, other(x)), fragment: apart ? null : h.fragment, product: h.product, aed: h.product_aed,
        both_shared: sh(s.a) && sh(s.b), i_kept: kept(x), they_kept: kept(other(x)), missing: ROLES.filter(r => r !== s.a_role && r !== s.b_role).sort()[0]}));
      return {ok: true, status: 'reunited', reunion: s.reunion};
    },
    dig(u, at) {
      need(at === FARM && visitOf(u), 'seal the place first', 'اختم المكان أولًا');
      const c = D.caches.find(x => !x.found_by && x.from !== u); if (!c) return {found: false};
      c.found_by = u; give(u, null, 0, 'found', {role: c.role, place: place().name, season: c.season});
      if (c.from === P1 || c.from === P2) give(c.from, null, 3, 'was_found', {place: place().name, season: 'winter'});
      return {found: true, role: c.role};
    },
    visit(u, win) { D.visits.push({id: nid('v'), user_id: u, place_id: FARM, season: 'winter', win, created_at: now()}); },
  };

  // The server's check of a Seal, done here with the same test: a known place, a true signature, a code from the last
  // minute or so, and one visit per person per code. The demo farm's key exists only in this tab's demo database, so a
  // demo Seal is refused by normal Athar, and any other place's Seal is refused here.
  async function checkSeal(u, text) {
    const no = (error, en, ar) => ({ok: false, error, why: L(en, ar)});
    const p = ATHAR.parse(text);
    if (!p || p.kind !== 'seal') return no('format', 'This is not an Athar Seal code.', 'هذا ليس رمز ختم أثر.');
    if (p.placeId !== FARM) return no('demo', 'Demo Mode accepts only its own sample Seal. Exit Demo Mode to scan real places.', 'الوضع التجريبي يقبل ختمه النموذجي فقط. اخرج منه لتمسح أماكن حقيقية.');
    if (!(await ATHAR.verify(D.pub, p.body, p.sig))) return no('signature', 'The code signature is not valid. It did not come from this place.', 'توقيع الرمز غير صحيح. لم يصدر من هذا المكان.');
    if (Math.abs(ATHAR.windowNow() - p.win) > 1) return no('expired', 'This code has expired. Scan the live code on their screen.', 'انتهت صلاحية هذا الرمز. امسح الرمز الحي على شاشتهم.');
    if (D.visits.some(v => v.user_id === u && v.win === p.win)) return no('used', 'You already used this code. Wait for the next one (30 seconds).', 'استخدمت هذا الرمز. انتظر الرمز التالي (٣٠ ثانية).');
    act.visit(u, p.win);
    return {ok: true, place: {id: FARM, name: place().name, pub: D.pub}};
  }

  // ---------- the simulated partner: whoever is not on screen ----------
  // what they would do next, given where the case is; null when it is the presenter's turn
  function partnerNext() {
    const u = me(), o = other(u), s = cur(), n = name(o);
    if (!s) return D.players[P1] && !D.players[P2] ? {key: 'join', label: L(`${name(P2)} opens the invitation`, `${name(P2)} يفتح الدعوة`)} : null;
    if (s.status === 'active' && !hasEv(s, o, true)) return {key: 'show', label: L(`${n} shows their evidence`, `${n} يعرض أدلته`)};
    if (s.status === 'solved' && !visitOf(o)) return {key: 'visit', label: L(`${n} scans the shop’s sample Seal`, `${n} يمسح ختم المحل النموذجي`)};
    if (s.status === 'solved' && visitOf(u)) return {key: 'meet', label: L('Both arrived: open the ending', 'وصل الاثنان: افتح النهاية')};
    if (s.status === 'reunited' && chose(s, u, 'leave') && !chose(s, o, 'leave')) return {key: 'keep', label: L(`${n} keeps their half`, `${n} يحتفظ بنصفه`)};
    if (D.caches.some(c => c.from === u && !c.found_by)) return {key: 'stranger', label: L('A later visitor digs up your half', 'زائر لاحق ينبش نصفك')};
    return null;
  }
  async function partnerAct(key, atSeal) {
    const u = me(), o = other(u), s = cur();
    if (key === 'join') {
      if (s || !D.players[P1]) return false;
      D.friends = [P1, P2]; act.join(P2, ROLES.find(r => r !== D.players[P1].role)); act.playWith(P2, P1);
      msg(cur().id, P2, L('Got your link. I have two alibis on my side. Show me yours and I will show you mine.', 'وصلني رابطك. عندي عذران. وريني أدلتك وأوريك أدلتي.'));
      say(L('Salem (simulated) opened your link. Your case has started.', 'سالم (مُحاكى) فتح رابطك. بدأت قضيتكما.'));
    } else if (key === 'show') {
      if (!s || s.status !== 'active' || !act.showAll(o, s.id)) return false;
      msg(s.id, o, L('Here are mine. Who is left with no alibi?', 'هذي أدلتي. منو بقى بدون عذر؟')); say(L(`${name(o)} showed you their evidence.`, `${name(o)} أطلعك على أدلته.`));
    } else if (key === 'visit') {
      if (!s || s.status !== 'solved' || visitOf(o)) return false;
      const r = await checkSeal(o, await DS.sealCode()); if (!r.ok) return false;              // the partner's scan is checked too
      say(L(`${name(o)} scanned the sample Seal.`, `${name(o)} مسح الختم النموذجي.`)); if (visitOf(u) && !atSeal) act.reunite(o, s.id, false);   // during the presenter's own scan, the app itself opens the ending
    } else if (key === 'meet') { if (!s || !act.reunite(o, s.id, false).ok) return false;
    } else if (key === 'keep') { if (!s || s.status !== 'reunited' || chose(s, o, 'leave')) return false; act.choose(o, s.id, 'leave', 'keep');
    } else if (key === 'stranger') {
      const c = D.caches.find(x => x.from === u && !x.found_by); if (!c) return false;
      c.found_by = 'demo-later-visitor'; give(u, null, 3, 'was_found', {place: place().name, season: 'winter'});
      say(L('Something you left behind has changed someone’s investigation (simulated visitor).', 'شيء تركته خلفك غيّر قضية أحدهم (زائر مُحاكى).'));
    } else return false;
    return true;
  }
  let stepping = false;                                                     // rapid taps: one act at a time
  async function step() { if (stepping) return false; const n = partnerNext(); if (!n) return false; stepping = true; try { const r = await partnerAct(n.key); await repaint(); return r ? n.key : false; } finally { stepping = false; } }
  const auto = (key, k = 1) => { if (cfg().auto) soon(async () => { const n = partnerNext(); if (n && n.key === key) await partnerAct(key); }, cfg().delay * k); };

  // ---------- the app's shared-data calls ----------
  const api = {
    async init() { await prepare(); this.ready = true; return this; },
    async setName(n) { const v = String(n || '').trim().slice(0, 30); need(v, 'Add your name', 'أضف اسمك'); if (me() === P1) D.name = v; DS.emit(); return NASIB.profile; },
    async friends() { return D.friends.filter(f => f !== me()).map(f => ({id: f, name: name(f), since: now()})); },
    async addFriend() { throw new Error(L('In Demo Mode your friend is simulated: use the presenter controls.', 'في الوضع التجريبي صديقك مُحاكى: استخدم أدوات العرض.')); },
    async visits() { return D.visits.filter(v => v.user_id === me()).slice().reverse(); },
    async hereAt() { return visitOf(me(), 2 * 3600e3) ? [FARM] : []; },
    async places() { return [place()]; },
    async placeOf(id) { return id === FARM ? place() : undefined; },
    async seal(text) { const u = me(), r = await checkSeal(u, text); if (r.ok) { const n = partnerNext(); if (cfg().auto && n && n.key === 'visit') await partnerAct('visit', true); } DS.emit(); return r; },
    // moments and requests, in the shapes the app and the business portal use
    async shareMoment({text, file, to}) { need(to && to.length, 'Choose at least one person', 'اختر شخصًا واحدًا على الأقل'); const url = file ? await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(file); }) : null;
      const m = {id: nid('mo'), place_id: FARM, text: text || null, url, author: me(), to, created_at: now()}; D.moments.unshift(m); DS.emit(); return m; },
    async moments() { return D.moments.map(m => ({...m, mine: m.author === me(), authorName: name(m.author), place: place(), to: m.to.map(id => ({id, name: name(id)}))})); },
    async ask(a) { const r = {moment_id: null, for_user: null, item_id: null, item_name: null, qty: null, aed: null, text: null, ...a, place_id: FARM, id: nid('a'), from_user: me(), status: 'sent', host_note: null, sale_aed: null, created_at: now()}; D.asks.unshift(r); DS.emit(); return r; },
    async asks() { return D.asks.filter(a => a.from_user === me() || a.for_user === me()).map(a => ({...a, fromName: name(a.from_user), forName: a.for_user ? name(a.for_user) : '', place: place()})); },
    async received(id) { const a = D.asks.find(x => x.id === id); if (a) a.status = 'received'; DS.emit(); return a; },
    async updates() { return D.updates; },
    async tapestry() { return []; },
    // the story
    async storyMe() {
      const u = me();
      return {player: D.players[u] || null, choices: D.choices.filter(c => c.user_id === u), msgs: D.msgs.slice(),
        items: D.items.filter(i => i.user_id === u || i.shared_to === u).map(i => ({...i, mine: i.user_id === u, fromName: name(i.user_id)})),
        sessions: D.sessions.map(s => ({...s, meA: s.a === u, partner: other(u), partnerName: name(other(u)), myRole: role(s, u), partnerRole: role(s, other(u)), place: place()}))};
    },
    async storyJoin(r, why, how) { need(NASIB.profile, 'add your name first', 'أضف اسمك أولًا'); const p = act.join(me(), r); p.how = ['ai', 'chosen', 'auto'].includes(how) ? how : 'chosen'; p.why = why || null; DS.emit(); return p; },
    async storySettings(open, paused) { const p = D.players[me()]; if (p) { p.open_to_friends = !!open; p.paused = !!paused; } DS.emit(); return p; },
    async storyPartners() { const o = other(me()), p = D.players[o]; return p && D.friends.includes(o) ? [{id: o, name: name(o), role: p.role, busy: D.sessions.some(s => ['active', 'solved', 'reunited'].includes(s.status))}] : []; },
    async storyLooking() { need(D.players[me()], 'take your piece first', 'خذ نصفك أولًا'); D.looking = true; if (!cur()) auto('join'); DS.emit(); return now(); },
    async storyInvite(f) { return act.playWith(me(), f || other(me())); },
    async storyPlayWith(f) { const r = act.playWith(me(), f); DS.emit(); return r; },
    async storyAccept(id) { return sess(id); },
    async storyShow(id) { const i = D.items.find(x => x.id === id && x.user_id === me()); need(i, 'not yours', 'ليس لك'); i.shared_to = other(me()); DS.emit(); return true; },
    async storyShowAll(id) { const n = act.showAll(me(), id); auto('show'); DS.emit(); return n; },
    async storySay(id, text) { const s = sess(id), o = other(me()); msg(id, me(), text); if (cfg().auto && !quiet && s.status === 'active') soon(async () => msg(id, o, L('Agreed. Let us look at who has no paper speaking for them.', 'متفق. خلنا نشوف منو ما عنده ورقة تشهد له.'))); DS.emit(); return true; },
    async storyHint(id) { const s = sess(id); if (s.status !== 'active') return {ok: false}; if (!D.items.some(i => i.session_id === id && i.user_id === me() && i.key === 'hint')) give(me(), id, 1, 'hint', {case: true}); DS.emit(); return {ok: true}; },
    async storyAccuse(id, who) { const r = act.accuse(me(), id, +who); if (r.ok) { const o = other(me()); if (!chose(sess(id), o, 'second')) act.choose(o, id, 'second', 'share'); msg(id, o, L('We got it! The next part is at the shop. See you there?', 'حلّيناها! الجزء الجاي في المحل. نتلاقى هناك؟')); } DS.emit(); return r; },
    async storyChoose(id, key, choice) { const r = act.choose(me(), id, key, choice); if (key === 'leave') { auto('keep'); if (choice === 'bury') { auto('stranger', 2); } } DS.emit(); return r; },
    async storyReunite(id, apart) { const r = act.reunite(me(), id, !!apart); DS.emit(); return r; },
    async storyDig(at) { const r = act.dig(me(), at); DS.emit(); return r; },
    async storyArchive() { throw new Error(L('they were here in the last two days; give them time', 'كانا هنا في آخر يومين؛ أعطهما وقتًا')); },
    async storyOrder(place_id, product, aed) { return api.ask({place_id, kind: 'request', item_id: 'story', item_name: product, aed: aed ?? null, qty: 1, text: 'Demo request from the case'}); },
    async storyHosts() { return host().on_air ? [host()] : []; },
    async storyVoice() { return D.voice || null; },
    async springReady() { return null; },
    // 24-hour stories, seen from either phone
    async tracePost(image, caption, tag) { const t = {id: nid('t'), user_id: me(), tag, caption, image, created_at: now(), expires_at: new Date(Date.now() + 864e5).toISOString(), kept_with: null}; D.traces.push(t); DS.emit(); return t; },
    async traceList() { return D.traces.filter(t => Date.parse(t.expires_at) > Date.now()).map(({image, ...t}) => ({...t, mine: t.user_id === me(), name: name(t.user_id), adds: 0})); },
    async traceGet(id) { const t = D.traces.find(x => x.id === id); return t ? {...t, mine: t.user_id === me(), name: name(t.user_id), adds: []} : null; },
    async traceDelete(id) { D.traces = D.traces.filter(t => t.id !== id || t.user_id !== me()); DS.emit(); },
  };
  for (const [k, v] of Object.entries(api)) Object.defineProperty(NASIB, k, {value: v, writable: true, configurable: true});
  Object.defineProperty(NASIB, 'me', {get: me, configurable: true});
  Object.defineProperty(NASIB, 'profile', {get: () => me() === P2 ? (D.players[P2] ? {id: P2, name: L('Salem', 'سالم'), code: 'DEMO02'} : null) : D.name ? {id: P1, name: D.name, code: 'DEMO01'} : null, configurable: true});

  // ---------- the shop's phone: the business portal opens in this tab with the sample Seal ----------
  // once, however many parts of the page ask at the same time: two keys would mean Seals that do not verify
  let prepared = null;
  const prepare = () => prepared || (prepared = DS.sealCode().then(seedPortal));
  async function seedPortal() {
    const key = await ATHAR.kvGet('demo.farm.key'), p = place();
    await ATHAR.kvSet('biz.place', {id: FARM, name: p.name, category: 'Shop', pub: D.pub, lat: null, lon: null, rewards: []});
    await ATHAR.kvSet('biz.key', key);
    localStorage.setItem('biz.nasib', JSON.stringify({menu: p.menu, name_ar: p.name_ar, kind: 'shop', region: 'madinat-zayed'}));
  }

  // ---------- checkpoints: a stage is reached by playing the game's own rules up to it, never by drawing a finished screen ----------
  // level: 0 nothing · 1 first half · 2 a friend joined · 3 both showed · 4 halves joined · 5 scene searched · 6 accused · 7 both sealed · 8 half buried
  async function build(level) {
    quiet++;
    try {
      const nm = D.name || L('Guest', 'ضيف');
      DM.setViewer('1'); reset(); DM.clearPhones(); if (window.closeSheet) window.closeSheet();
      ['2', '1'].forEach(v => { DM.setViewer(v); if (level > 0 || v === '2') localStorage.setItem('athar.onboarded', '1'); localStorage.setItem('athar.fb.asked', '1'); localStorage.setItem('athar.rw.offer.' + new Date().getFullYear(), 'offered'); localStorage.setItem('athar.si.name', nm); });
      sessionStorage.setItem('athar.notif', '1');
      await api.init.call(NASIB); ATHAR.addLocalPlace({placeId: FARM, pub: D.pub, name: place().name, lat: '', lon: '', rewards: []});
      if (level >= 1) { await NASIB.setName(nm); await NASIB.storyJoin('farmer', null, 'auto'); }
      if (level >= 2) await partnerAct('join');
      const s = cur(), both = (k, v) => ['2', '1'].forEach(x => { DM.setViewer(x); localStorage.setItem(k, v); });
      if (level >= 3) { await NASIB.storyShowAll(s.id); await partnerAct('show'); }
      if (level >= 4) both('athar.join.' + s.id, '1');
      if (level >= 5) both('athar.scene.' + s.id, '1');
      if (level >= 6) { await NASIB.storyAccuse(s.id, D.secrets.culprit); await NASIB.storyChoose(s.id, 'second', 'share'); }
      if (level >= 7) { const code = await DS.sealCode(), r = await checkSeal(P1, code); need(r.ok, 'seal', 'ختم'); await ATHAR.checkIn(code); act.dig(P1, FARM); await partnerAct('visit'); }
      if (level >= 8) { await NASIB.storyChoose(s.id, 'leave', 'bury'); await partnerAct('keep'); await partnerAct('stranger'); }
      D.level = level; DS.emit();
    } finally { quiet--; }
    if (window.storyRefresh) await window.storyRefresh();
  }

  async function switchTo(v) {
    if (v === '2' && !D.players[P2]) return false;                              // nobody has joined yet
    DM.setViewer(v); DS.emit();
    if (window.storyRefresh) await window.storyRefresh();
    return true;
  }
  // a code signed by the demo farm five minutes ago: a true signature, too old to be accepted
  async function oldCode() { const b = ['ATHAR1', FARM, ATHAR.windowNow() - 10, '', ''].join('|'); return b + '|' + await ATHAR.sign(await ATHAR.kvGet('demo.farm.key'), b); }

  window.ATHAR_DM_ENGINE = {P1, P2, state: D, name, me, cur, build, reset, cancel, step, partnerNext, switchTo, oldCode, checkSeal, visitOf, chose,
    get auto() { return cfg().auto; }, set auto(v) { cfg().auto = !!v; if (!v) cancel(); DS.emit(); },
    get delay() { return cfg().delay; }, set delay(v) { cfg().delay = Math.max(200, Math.min(6000, +v || 1500)); DS.emit(); },
    shared: () => { const s = cur(); return !!s && hasEv(s, other(me()), true); }};
})();
