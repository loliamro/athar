// Athar interactive demo (for judges): the real app, with an on-device stand-in for the server.
// * Nothing reaches the server: every NASIB method is answered here from a small state kept in localStorage
//   ('athar.demo.state'), so production users, farms, analytics, rewards and verified visits are never touched.
// * Your own data on this device is set aside when the demo starts and put back when you leave it.
// * The friend (Salem), the farmer (Abu Saeed) and the companion are scripted and labelled as such. The Seal is real
//   cryptography: the demo farm's key is made on this device, so the scanner's own check runs, but the farm exists
//   only here. Emergency: the demo only opens The Missing Minutes in its SIMULATION mode; it never calls anyone.
(() => {
  const ON = localStorage.getItem('athar.demo') === 'on';
  const AR = () => (localStorage.getItem('athar.lang') || 'en') === 'ar';
  const L = (en, ar) => AR() ? ar : en;
  const KEEP = k => k.startsWith('athar.demo');
  // ---------- entering and leaving ----------
  async function enter(lang) {
    const bak = {}; Object.keys(localStorage).filter(k => (k.startsWith('athar') || k.startsWith('sb-')) && !KEEP(k)).forEach(k => { bak[k] = localStorage.getItem(k); localStorage.removeItem(k); });
    localStorage.setItem('athar.demo.backup', JSON.stringify(bak));
    try { const av = await ATHAR.kvGet('me.avatar'); if (av) { await ATHAR.kvSet('demo.bak.avatar', av); await ATHAR.kvSet('me.avatar', null); } } catch {}
    localStorage.removeItem('athar.demo.state'); localStorage.setItem('athar.demo', 'on'); localStorage.setItem('athar.demo.step', '0');
    localStorage.setItem('athar.si.name', lang === 'ar' ? 'ضيف التحكيم' : 'Guest judge');   // a prepared identity; it can be changed
    if (lang) localStorage.setItem('athar.lang', lang);
    location.href = location.pathname + '?nosplash';
  }
  async function leave() {
    const bak = JSON.parse(localStorage.getItem('athar.demo.backup') || '{}');
    Object.keys(localStorage).filter(k => k.startsWith('athar') || k.startsWith('sb-')).forEach(k => localStorage.removeItem(k));
    Object.entries(bak).forEach(([k, v]) => localStorage.setItem(k, v));
    try { await ATHAR.kvSet('me.avatar', await ATHAR.kvGet('demo.bak.avatar')); await ATHAR.kvSet('demo.bak.avatar', null); } catch {}
    location.href = location.pathname + '?nosplash';
  }
  async function restart() { localStorage.removeItem('athar.demo.state'); Object.keys(localStorage).filter(k => k.startsWith('athar') && !KEEP(k) && k !== 'athar.lang').forEach(k => localStorage.removeItem(k)); localStorage.setItem('athar.demo.step', '0'); try { await ATHAR.kvSet('me.avatar', null); } catch {} location.href = location.pathname + '?nosplash'; }
  window.ATHAR_DEMO = {on: ON, enter, leave, restart};
  // demo-only papers: the farmer's photograph (STORY loads after this file)
  if (ON) addEventListener('DOMContentLoaded', () => { if (!window.STORY) return; const orig = STORY.render; STORY.render = it => it.key === 'demo.photo' ? {kind: 'evidence', key: it.key,
    title: {en: 'Abu Saeed’s photograph, 1970 (demo)', ar: 'صورة أبو سعيد، ١٩٧٠ (تجريبي)'}, body: {en: 'A man in a foreign coat by the well, the night the charts went missing. On the back, in pencil: “He came back for what he paid for.”', ar: 'رجل بمعطف أجنبي عند البئر، ليلة اختفاء الخرائط. وعلى ظهرها بالرصاص: «رجع ياخذ اللي دفع ثمنه».'}} : orig(it); });
  // a direct link for judges: index.html?demo=1 (or ?demo=ar) starts the demo
  const q = new URLSearchParams(location.search);
  if (!ON && q.has('demo') && typeof ATHAR !== 'undefined') { enter(q.get('demo') === 'ar' ? 'ar' : (localStorage.getItem('athar.lang') || 'en')); return; }
  if (!ON || typeof NASIB === 'undefined') return;

  // ---------- the on-device stand-in ----------
  const ME = 'demo-you', SALEM = 'demo-salem', FARM = 'demo-farm-liwa', COMP = 'demo-companion';
  const fresh = () => ({me: ME, name: '', code: 'DEMO01', player: null, friends: [], sessions: [], items: [], msgs: [], choices: [], visits: [], asks: [], traces: [], adds: [],
    seq: 1, culprit: 5, mine: [2, 4], his: [1, 3], hints: 0, pub: null, priv: null, sold: 0, farmerTalked: false});
  let D; try { D = JSON.parse(localStorage.getItem('athar.demo.state')) || fresh(); } catch { D = fresh(); }
  const save = () => localStorage.setItem('athar.demo.state', JSON.stringify(D));
  const listeners = new Set(); const emit = () => { save(); listeners.forEach(f => { try { f(); } catch {} }); };
  const id = p => `${p}-${D.seq++}`;
  const now = () => new Date().toISOString();
  const later = (ms, f) => setTimeout(() => { f(); emit(); if (window.storyRefresh) storyRefresh(); }, ms);
  const NAMES = {[ME]: () => D.name || L('You', 'أنت'), [SALEM]: () => L('Salem (demo friend)', 'سالم (صديق تجريبي)'), [COMP]: () => L('The companion · prepared answers', 'الرفيق · إجابات مُعدّة')};
  const nm = u => (NAMES[u] ? NAMES[u]() : '');
  const ROLES = ['navigator', 'weaver', 'farmer', 'falconer'];
  // the same products and prices as the labelled Demo farm on the live site: one source, everywhere in the demo
  const DEMO_MENU = () => [{id: 'm1', name: L('(Demo) 1 kg Khalas dates', '(تجريبي) ١ كغ رطب خلاص'), aed: 45, kind: 'product'},
    {id: 'm2', name: L('(Demo) Morning at the palms with the farmer', '(تجريبي) صباح بين النخيل مع المزارع'), aed: 60, kind: 'experience', when: 'Fri–Sat, 7–10 am'},
    {id: 'm3', name: L('(Demo) Adopt palm #12 for a season', '(تجريبي) تبنَّ النخلة رقم ١٢ لموسم'), aed: 150, kind: 'product'}];
  const FARM_PLACE = () => ({id: FARM, name: L('Demo farm · Liwa', 'مزرعة تجريبية · ليوا'), name_ar: 'مزرعة تجريبية · ليوا', pub: D.pub, lat: null, lon: null, kind: 'farm',
    menu: DEMO_MENU()});
  const give = (user, sess, chapter, key, data, shared_to) => { const it = {id: id('i'), user_id: user, session_id: sess, chapter, key, data: data || {}, shared_to: shared_to || null, created_at: now()}; D.items.push(it); return it; };
  const say = (sess, user, text) => D.msgs.push({id: id('m'), session_id: sess, user_id: user, text, created_at: now()});
  const sess = sid => D.sessions.find(s => s.id === sid);
  const ensureKey = async () => { if (D.pub && await ATHAR.kvGet('demo.farm.key').catch(() => null)) return; const kp = await ATHAR.newKeyPair(); D.pub = kp.pub; await ATHAR.kvSet('demo.farm.key', kp.privateKey); save();
    ATHAR.addLocalPlace({placeId: FARM, pub: D.pub, name: FARM_PLACE().name, lat: '', lon: '', rewards: [
      {name: L('Karak and luqaimat (demo reward)', 'كرك ولقيمات (مكافأة تجريبية)'), cost: 30}, {name: L('1 kg Khalas dates (demo reward)', '١ كغ رطب خلاص (مكافأة تجريبية)'), cost: 150},
      {name: L('Farm breakfast under the palms (demo reward)', 'فطور المزرعة بين النخيل (مكافأة تجريبية)'), cost: 300}]}); };   // the demo farm's key stays on this device, unexportable

  const api = {
    async init() { await ensureKey(); this.ready = true; return true; },
    ready: true,
    on(f) { listeners.add(f); return () => listeners.delete(f); },
    async setName(n) { D.name = n; emit(); return this.profile; },
    async friends() { return D.friends.map(f => ({id: f, name: nm(f), since: now()})); },
    async addFriend() { if (!D.friends.includes(SALEM)) D.friends.push(SALEM); emit(); return {id: SALEM, name: nm(SALEM)}; },
    async places() { return [FARM_PLACE()]; },
    async myPlaces() { return []; },
    async visits() { return D.visits; },
    async moments() { return []; }, async received() { return []; }, async updates() { return []; }, async tapestry() { return []; },
    async relays() { return []; }, async myRelayIds() { return []; }, async relaysWaitingAt() { return []; },
    async asks() { return D.asks; },
    async ask(a) { D.asks.push({...a, id: id('a'), created_at: now(), status: 'new'}); emit(); return true; },
    async hereAt() { return null; },
    async seal(text) { await ensureKey(); D.visits.push({place_id: FARM, created_at: now(), season: 'winter', win: Date.now()}); emit(); return {ok: true, place: {id: FARM, name: FARM_PLACE().name, pub: D.pub}}; },
    // ---------- the story ----------
    async storyMe() {
      const sessions = D.sessions.map(s => ({...s, meA: s.a === ME, partner: s.a === ME ? s.b : s.a, partnerName: nm(s.a === ME ? s.b : s.a), myRole: s.a === ME ? s.a_role : s.b_role,
        partnerRole: s.a === ME ? s.b_role : s.a_role, place: s.place_id ? FARM_PLACE() : null}));
      const items = D.items.filter(i => i.user_id === ME || i.shared_to === ME).map(i => ({...i, mine: i.user_id === ME, fromName: nm(i.user_id)}));
      return {player: D.player, choices: D.choices, msgs: D.msgs.map(m => ({...m, mine: m.user_id === ME, name: nm(m.user_id)})), items, sessions};
    },
    async storyJoin(role) { D.player = {user_id: ME, role, open: true}; if (!D.items.some(i => i.key.startsWith('prologue.'))) give(ME, null, 0, 'prologue.' + role, {role}); emit(); return D.player; },
    async storySettings() { return D.player; },
    async storyPartners() { return D.friends.map(f => ({id: f, name: nm(f), role: ROLES.find(r => r !== (D.player || {}).role)})); },
    async storyHosts() { return [{place_id: FARM, on_air: true, fragment: L('My grandfather counted the rows from the well too. Ask me and I will show you.', 'جدي بعد كان يعدّ الصفوف من البئر. اسألني وأوريك.'), product: DEMO_MENU()[0].name, product_aed: DEMO_MENU()[0].aed, spring_open: false}]; },
    async springReady() { return null; },
    async storyLooking() {   // the invite link was shared: Salem opens it a moment later
      if (D.sessions.length) return true;
      if (!D.friends.includes(SALEM)) D.friends.push(SALEM);
      later(2600, () => {
        const myRole = (D.player || {}).role || 'farmer', his = ROLES.find(r => r !== myRole);
        const s = {id: id('s'), a: ME, b: SALEM, a_role: myRole, b_role: his, status: 'active', chapter: 1, place_id: FARM, reunion: null, tries: 0, created_at: now(), a_last: now(), b_last: now()};
        D.sessions.push(s);
        give(ME, s.id, 1, 'joined', {name: nm(SALEM)});
        give(ME, s.id, 1, 'case.brief', {place: FARM_PLACE().name}); give(SALEM, s.id, 1, 'case.brief', {place: FARM_PLACE().name});
        D.mine.forEach(n => give(ME, s.id, 1, 'ev.' + n, {suspect: n})); D.his.forEach(n => give(SALEM, s.id, 1, 'ev.' + n, {suspect: n}));
        say(s.id, SALEM, L('Got your link. I have two alibis on my side. Show me yours and I will show you mine.', 'وصلني رابطك. عندي عذرين. وريني أدلتك وأوريك أدلتي.'));
        if (window.toast) toast(L('Salem (demo friend) opened your link. Your case has started.', 'سالم (صديق تجريبي) فتح رابطك. بدأت قضيتكما.'));
      });
      return true;
    },
    async storyPlayWith() { return true; },
    async storyInvite() { return this.storyLooking(); },
    async storyAccept() { return true; },
    async storyShow(item) { const i = D.items.find(x => x.id === item); if (i) i.shared_to = SALEM; emit(); return true; },
    async storyShowAll(sid) {
      D.items.filter(i => i.session_id === sid && i.user_id === ME && i.key.startsWith('ev.')).forEach(i => i.shared_to = SALEM);
      later(2200, () => { D.items.filter(i => i.session_id === sid && i.user_id === SALEM && i.key.startsWith('ev.')).forEach(i => i.shared_to = ME);
        say(sid, SALEM, L('Here are mine. Cross them out: who is left with no alibi?', 'هذي أدلتي. اشطب اللي عندهم عذر: منو بقى بدون عذر؟'));
        if (window.toast) toast(L('Salem showed you his evidence.', 'سالم أطلعك على أدلته.')); });
      emit(); return 2;
    },
    async storySay(sid, text) { say(sid, ME, text); later(1800, () => say(sid, SALEM, L('Agreed. Let us look at who has no paper speaking for them.', 'متفق. خلنا نشوف منو ما عنده ورقة تشهد له.'))); emit(); return true; },
    async storyHint(sid) {   // hints get more helpful each time, and never give the name away until the very end
      D.hints++;
      if (D.hints === 1) give(ME, sid, 1, 'hint', {case: true});
      else if (D.hints === 2) say(sid, COMP, L('Look at the line-up: a stamp across a face means someone’s paper speaks for them. Who has no paper at all?', 'شوف الصف: الختم على الوجه يعني ورقة تشهد له. منو ما عنده ورقة أبد؟'));
      else say(sid, COMP, L('Your two papers clear two people. Salem’s clear two more. Five minus four: one person is left.', 'ورقتينك تبرّي اثنين. وأوراق سالم تبرّي اثنين. خمسة ناقص أربعة: يبقى واحد.'));
      emit(); return {ok: true};
    },
    async storyAccuse(sid, who) {
      const s = sess(sid);
      if (who === D.culprit) {
        s.status = 'solved';
        give(ME, sid, 1, 'case.solved', {culprit: D.culprit, role: s.a_role}); give(SALEM, sid, 1, 'case.solved', {culprit: D.culprit, role: s.b_role});
        give(ME, sid, 2, 'second.' + s.a_role, {partner_role: s.b_role});
        say(sid, SALEM, L('We got it! The next part is at the farm. See you there?', 'حلّيناها! الجزء الجاي في المزرعة. نتلاقى هناك؟'));
        emit(); return {ok: true, status: 'solved'};
      }
      s.tries++; emit();
      return {ok: false, tries: s.tries, cleared_by: D.mine.includes(who) ? 'you' : 'partner'};
    },
    async storyChoose(sid, key, choice) {
      const s = sess(sid); D.choices.push({session_id: sid, user_id: ME, key, choice});
      if (key === 'second') { D.choices.push({session_id: sid, user_id: SALEM, key, choice: 'share'}); }
      if (key === 'after' || ['keep', 'give', 'bury'].includes(choice) && key !== 'second') {
        give(ME, sid, 3, 'after.' + choice, {place: FARM_PLACE().name}); s.status = 'closed';
        if (choice === 'bury') later(15000, () => { give(ME, null, 3, 'was_found', {place: FARM_PLACE().name, season: 'winter'}); if (window.toast) toast(L('Something you left behind has changed someone’s investigation (simulated visitor).', 'شيء تركته خلفك غيّر قضية أحدهم (زائر مُحاكى).')); });
      }
      emit(); return true;
    },
    async storyReunite(sid, apart) {
      const s = sess(sid); if (!s) return {ok: false};
      if (s.status === 'reunited' || s.status === 'closed') return {ok: true, status: s.status};
      if (!apart && !D.visits.length) return {ok: false, waiting: 'both', me_a: true};
      s.status = 'reunited'; s.reunion = apart ? 'apart' : 'together';
      const h = (await this.storyHosts())[0];
      give(ME, sid, 2, apart ? 'reunion.apart' : 'reunion.' + s.a_role, {place: FARM_PLACE().name, place_id: FARM, partner_role: s.b_role, fragment: apart ? null : h.fragment, product: h.product, aed: h.product_aed, both_shared: true, missing: ROLES.find(r => r !== s.a_role && r !== s.b_role), together: !apart, i_kept: false, they_kept: false});
      if (!apart) say(sid, SALEM, L('I am here too, by the well. Different ending on my side!', 'أنا هني بعد، عند البئر. النهاية عندي غير!'));
      emit(); return {ok: true, status: 'reunited'};
    },
    async storyArchive() { return {ok: true}; },
    async storyDig() { if (!D.items.some(i => i.key === 'found')) give(ME, null, 0, 'found', {role: 'falconer', place: FARM_PLACE().name, season: 'winter'}); emit(); return {ok: true}; },
    async storyVoice() { return null; }, async hostHasVoice() { return false; },
    async springInvite() { return null; }, async springAnswer() { return {ok: false}; }, async springEnd() { return null; },
    // ---------- stories (Fading Traces), kept here for 24 hours ----------
    async tracePost(img, cap, tag) { const t = {id: id('t'), user_id: ME, name: D.name, tag, caption: cap, image: img, created_at: now(), expires_at: new Date(Date.now() + 864e5).toISOString(), kept_with: null, adds: 0, mine: true}; D.traces.push(t); emit(); return t; },
    async traceList() { D.traces = D.traces.filter(t => new Date(t.expires_at) > Date.now()); return D.traces.map(({image, ...t}) => t); },
    async traceGet(tid) { const t = D.traces.find(x => x.id === tid); return t ? {...t, mine: true, adds: []} : null; },
    async traceAdd() { return null; }, async traceKeep() { return {kept: false}; },
    async traceDelete(tid) { D.traces = D.traces.filter(t => t.id !== tid); emit(); },
  };
  // every other method answers quietly with nothing, so no demo action can reach the server
  for (const k of Object.keys(NASIB)) if (typeof NASIB[k] === 'function' && !(k in api)) api[k] = async () => (/s$/.test(k) ? [] : null);
  for (const [k, v] of Object.entries(api)) { try { Object.defineProperty(NASIB, k, {value: v, writable: true, configurable: true}); } catch {} }
  Object.defineProperty(NASIB, 'me', {get: () => ME, configurable: true});
  Object.defineProperty(NASIB, 'profile', {get: () => D.name ? {id: ME, name: D.name, code: D.code} : null, configurable: true});
  NASIB.ready = true;


  window.ATHAR_DEMO_STATE = {get: () => D, emit, FARM, SALEM, FARM_PLACE, give, say, sess,
    async sealCode() { await ensureKey(); return ATHAR.makeSeal({id: FARM, name: FARM_PLACE().name, pub: D.pub, lat: null, lon: null, rewards: []}, await ATHAR.kvGet('demo.farm.key')); }};
  // the invite link: no share sheet in a demo; the friend is scripted
  try { Object.defineProperty(navigator, 'share', {value: undefined, configurable: true}); } catch {}
  document.documentElement.classList.add('is-demo');
})();
