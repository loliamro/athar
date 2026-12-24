// Athar shared data: لك نصيب, verified visits, requests to the farm, نسيج الظفرة and ورّث أثرك.
// Talks to Supabase (app/nasib-config.js). Every phone signs in as a guest (anonymous auth) and gets its own id;
// row-level security on the server decides what each person can read and write. Nothing here is simulated:
// if the server cannot be reached, NASIB.ready is false and the app says so.
const NASIB = (() => {
  const cfg = window.ATHAR_NASIB || {};
  let sb = null, me = null, profile = null, readyP = null;
  const listeners = new Set();
  const emit = () => listeners.forEach(f => { try { f(); } catch (e) { console.warn(e); } });

  function init() {
    if (readyP) return readyP;
    readyP = (async () => {
      if (!cfg.url || !cfg.key) throw new Error('not configured');
      const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
      sb = createClient(cfg.url, cfg.key, {auth: {persistSession: true, storageKey: 'athar.nasib.auth', autoRefreshToken: true}});
      let {data: {session}} = await sb.auth.getSession();
      if (!session) { const r = await sb.auth.signInAnonymously(); if (r.error) throw r.error; session = r.data.session; }
      me = session.user.id;
      const {data} = await sb.from('profiles').select('*').eq('id', me).maybeSingle();
      profile = data || null;
      api.ready = true; emit();
      return api;
    })().catch(e => { console.warn('Athar shared data unavailable:', e.message || e); api.ready = false; readyP = null; throw e; });
    return readyP;
  }
  const must = r => { if (r.error) throw new Error(r.error.message); return r.data; };
  const names = async ids => {
    ids = [...new Set(ids.filter(Boolean))]; if (!ids.length) return {};
    const rows = must(await sb.from('profiles').select('id,name').in('id', ids));
    return Object.fromEntries(rows.map(r => [r.id, r.name]));
  };
  let placeCache = null;
  // Places our own automated tests left on the server (a random tag, then a fixed test name) are not offered to people.
  // Only after six hours, so that a running test still finds its own place. Real places never match these names.
  const offered = p => !(/^[A-Z][a-z0-9]{5} (Hamad palm farm|Saeed date farm|Mirfa corniche cafe|Test (farm|shop|bakery)( 2)?)$/.test(p.name) && Date.now() - Date.parse(p.created_at) > 216e5);
  async function places(force) {
    if (!placeCache || force) placeCache = must(await sb.from('places').select('id,name,name_ar,kind,region,menu,owner,lat,lon,pub,created_at'));
    return placeCache;
  }
  const placeOf = async id => (await places()).find(p => p.id === id) || (await places(true)).find(p => p.id === id);

  const api = {
    offered,
    ready: false,
    on(f) { listeners.add(f); return () => listeners.delete(f); },
    init, get me() { return me; }, get profile() { return profile; },
    async setName(name) {
      name = String(name || '').trim().slice(0, 30); if (!name) throw new Error('Add your name');
      profile = must(await sb.from('profiles').upsert({id: me, name}).select().single()); emit(); return profile;
    },
    async friends() {
      const rows = must(await sb.from('friendships').select('b,created_at').eq('a', me));
      const n = await names(rows.map(r => r.b));
      return rows.map(r => ({id: r.b, name: n[r.b] || '', since: r.created_at}));
    },
    async addFriend(code) { const r = must(await sb.rpc('add_friend', {friend_code: code})); emit(); return r; },

    // ---------- verified visits ----------
    async seal(code) {
      const {data, error} = await sb.functions.invoke('seal', {body: {code}});
      if (error) { let body = {}; try { body = await error.context.json(); } catch {} return {ok: false, error: body.error || 'network', why: body.why || 'Could not reach Athar. Check your connection.'}; }
      placeCache = null; emit(); return data;
    },
    async visits() { return must(await sb.from('visits').select('id,place_id,season,created_at').eq('user_id', me).order('created_at', {ascending: false}).limit(200)); },
    async hereAt() {                          // places where this person has a verified visit in the last 2 hours
      const since = new Date(Date.now() - 2 * 3600e3).toISOString();
      const v = must(await sb.from('visits').select('place_id,created_at').eq('user_id', me).gte('created_at', since));
      return [...new Set(v.map(x => x.place_id))];
    },
    places, placeOf,

    // ---------- لك نصيب: moments ----------
    async shareMoment({place_id, text, file, to}) {
      if (!to || !to.length) throw new Error('Choose at least one person');
      let photo = null;
      if (file) {
        photo = `${me}/${crypto.randomUUID()}.jpg`;
        must(await sb.storage.from('moments').upload(photo, file, {contentType: file.type || 'image/jpeg', upsert: false}));
      }
      const m = must(await sb.from('moments').insert({place_id, text: text || null, photo}).select().single());
      must(await sb.from('moment_to').insert(to.map(user_id => ({moment_id: m.id, user_id}))));
      emit(); return m;
    },
    async moments(limit = 30) {
      const ms = must(await sb.from('moments').select('*').order('created_at', {ascending: false}).limit(limit));
      if (!ms.length) return [];
      const ids = ms.map(m => m.id);
      const to = must(await sb.from('moment_to').select('moment_id,user_id').in('moment_id', ids));
      const n = await names([...ms.map(m => m.author), ...to.map(x => x.user_id)]);
      const ps = await places();
      const paths = ms.filter(m => m.photo).map(m => m.photo);
      const urls = paths.length ? must(await sb.storage.from('moments').createSignedUrls(paths, 3600)) : [];
      const urlOf = Object.fromEntries(urls.map(u => [u.path, u.signedUrl]));
      return ms.map(m => ({...m, mine: m.author === me, authorName: n[m.author] || '', place: ps.find(p => p.id === m.place_id) || {name: ''},
        url: m.photo ? urlOf[m.photo] : null, to: to.filter(x => x.moment_id === m.id).map(x => ({id: x.user_id, name: n[x.user_id] || ''}))}));
    },

    // ---------- نصيب: what friends do with it ----------
    async ask(a) {
      const row = {moment_id: a.moment_id || null, place_id: a.place_id, kind: a.kind, for_user: a.for_user || null,
        item_id: a.item_id || null, item_name: a.item_name || null, qty: a.qty || null, aed: a.aed ?? null, text: a.text || null, season: a.season || null};
      const r = must(await sb.from('asks').insert(row).select().single());
      if (a.kind === 'bury') must(await sb.from('buried').insert({ask_id: r.id, text: a.words}));
      emit(); return r;
    },
    async asks() {
      const rows = must(await sb.from('asks').select('*').order('created_at', {ascending: false}).limit(200));
      const n = await names([...rows.map(r => r.from_user), ...rows.map(r => r.for_user)]);
      const ps = await places();
      return rows.map(r => ({...r, fromName: n[r.from_user] || '', forName: n[r.for_user] || '', place: ps.find(p => p.id === r.place_id) || {name: ''}}));
    },
    async received(id) { const r = must(await sb.rpc('mark_received', {ask: id})); emit(); return r; },
    async openBuried(id) {
      must(await sb.rpc('mark_received', {ask: id}));
      const b = must(await sb.from('buried').select('text').eq('ask_id', id).maybeSingle()); emit(); return b && b.text;
    },
    async updates(placeIds) {
      if (!placeIds.length) return [];
      return must(await sb.from('updates').select('*').in('place_id', placeIds).order('created_at', {ascending: false}).limit(30));
    },

    // ---------- ورّث أثرك ----------
    async startRelay(at, title, words, next) { const id = must(await sb.rpc('start_relay', {at_place: at, title, words, next})); emit(); return id; },
    async passRelay(id, words, next) { const n = must(await sb.rpc('pass_relay', {relay: id, words, next})); emit(); return n; },
    async relaysWaitingAt(placeIds) { if (!placeIds.length) return []; return must(await sb.from('relays').select('*').in('next_place', placeIds).order('created_at', {ascending: false}).limit(20)); },
    async relays(ids) {
      const rs = must(await sb.from('relays').select('*').in('id', ids));
      const legs = ids.length ? must(await sb.from('relay_legs').select('*').in('relay_id', ids).order('n')) : [];
      const n = await names([...legs.map(l => l.user_id), ...rs.map(r => r.creator)]);
      const ps = await places();
      return rs.map(r => ({...r, creatorName: n[r.creator] || '', nextPlace: ps.find(p => p.id === r.next_place),
        legs: legs.filter(l => l.relay_id === r.id).map(l => ({...l, who: n[l.user_id] || '', place: ps.find(p => p.id === l.place_id) || {name: ''}}))}));
    },
    async myRelayIds() { return [...new Set(must(await sb.from('relay_legs').select('relay_id').eq('user_id', me)).map(r => r.relay_id))]; },

    // ---------- نسيج الظفرة ----------
    async tapestry() { return must(await sb.rpc('tapestry', {lim: 600})); },

    // ---------- the business side ----------
    async myPlaces() { return must(await sb.from('places').select('*').eq('owner', me)); },
    async registerPlace(p) {
      const row = {id: p.id, name: p.name, name_ar: p.name_ar || null, kind: p.kind || 'place', region: p.region || 'liwa', pub: p.pub, lat: p.lat ?? null, lon: p.lon ?? null, menu: p.menu || []};
      const ex = must(await sb.from('places').select('id,owner').eq('id', p.id).maybeSingle());
      if (ex && ex.owner !== me) throw new Error('This place is registered from another phone.');
      const r = ex ? must(await sb.from('places').update(row).eq('id', p.id).select().single()) : must(await sb.from('places').insert(row).select().single());
      placeCache = null; return r;
    },
    async hostAsks(placeId) {
      const rows = must(await sb.from('asks').select('*').eq('place_id', placeId).in('kind', ['pick', 'request', 'adopt']).order('created_at', {ascending: false}));
      const n = await names([...rows.map(r => r.from_user), ...rows.map(r => r.for_user)]);
      return rows.map(r => ({...r, fromName: n[r.from_user] || '', forName: n[r.for_user] || ''}));
    },
    async hostAnswer(id, status, note, sale) { const r = must(await sb.rpc('host_answer', {ask: id, new_status: status, note: note || null, sale: sale ?? null})); emit(); return r; },
    async postUpdate(place_id, kind, text, ends_at) { const r = must(await sb.from('updates').insert({place_id, kind, text, ends_at: ends_at || null}).select().single()); emit(); return r; },
    async metrics(placeId) { return must(await sb.rpc('host_metrics', {p: placeId})); },
    async hostWeekly(placeId, weeks) { return must(await sb.rpc('host_weekly', {p: placeId, weeks: weeks || 8})) || []; },

    // ---------- emergency coordination (statements are never public; see supabase/emergency.sql) ----------
    async openIncident(simulation, place_id) { return must(await sb.from('incidents').insert({simulation, place_id: place_id || null}).select().single()); },
    async addStatement(code, who, role, text) { return must(await sb.rpc('add_statement', {incident_code: code, who, role, words: text})); },
    async incidentInfo(code) { return must(await sb.rpc('incident_info', {incident_code: code})); },
    async statements(incidentId) { return must(await sb.from('incident_reports').select('*').eq('incident_id', incidentId).order('submitted_at')); },
    async closeIncident(id) { return must(await sb.from('incidents').update({closed_at: new Date().toISOString()}).eq('id', id)); },
    async twinOf(placeId) { const r = must(await sb.from('places').select('id,name,twin').eq('id', placeId).maybeSingle()); return r; },
    async twinPlaces() { return must(await sb.from('places').select('id,name,name_ar,twin,created_at')).filter(offered); },
    async memory(placeId) { return must(await sb.from('memory_notes').select('*').eq('place_id', placeId).order('created_at', {ascending: false})); },
    async proposeMemory(place_id, kind, text, season, source = 'rehearsal') { return must(await sb.from('memory_notes').insert({place_id, kind, text, season: season || null, source}).select().single()); },
    async approveMemory(id, ok) { return ok ? must(await sb.from('memory_notes').update({approved: true, approved_at: new Date().toISOString()}).eq('id', id).select().single()) : must(await sb.from('memory_notes').delete().eq('id', id)); },
    async saveTwin(placeId, twin) { return must(await sb.from('places').update({twin}).eq('id', placeId).select('twin').single()); },

    // ---------- النصف الآخر: the story (supabase/story.sql). The server decides who receives what. ----------
    async storyMe() {
      const player = must(await sb.from('story_players').select('*').eq('user_id', me).maybeSingle());
      const items = must(await sb.from('story_items').select('*').order('created_at').limit(300));
      const sessions = must(await sb.from('story_sessions').select('*').order('created_at', {ascending: false}).limit(20));
      const ids = sessions.map(s => s.id);
      const msgs = ids.length ? must(await sb.from('story_msgs').select('*').in('session_id', ids).order('created_at').limit(300)) : [];
      const choices = ids.length ? must(await sb.from('story_choices').select('*').in('session_id', ids)) : [];
      const n = await names([...sessions.flatMap(s => [s.a, s.b]), ...items.map(i => i.user_id)]);
      // a shop is not a farm: chapters that end at a shop say so (the server stores the category the owner chose)
      const ps = (await places()).map(p => /^(shop|محل)$/i.test(p.kind || '') ? {...p, kind: 'shop'} : p);
      const shopOf = i => { const s = sessions.find(x => x.id === i.session_id), p = s && ps.find(x => x.id === s.place_id); return p && p.kind === 'shop' && /^(case\.solved|reunion\.|after\.)/.test(i.key) ? p : null; };
      return {player, choices, msgs,
        items: items.map(i => { const p = shopOf(i); return p ? {...i, data: {...i.data, kind: 'shop', ...(i.key === 'case.solved' ? {place: p.name} : {})}} : i; }).map(i => ({...i, mine: i.user_id === me, fromName: n[i.user_id] || ''})),
        sessions: sessions.map(s => ({...s, meA: s.a === me, partner: s.a === me ? s.b : s.a, partnerName: n[s.a === me ? s.b : s.a] || '',
          myRole: s.a === me ? s.a_role : s.b_role, partnerRole: s.a === me ? s.b_role : s.a_role, place: ps.find(p => p.id === s.place_id) || null}))};
    },
    async storyJoin(role, why, how) { const r = must(await sb.rpc('story_join', {p_role: role, p_why: why || null, p_how: how || 'chosen'})); emit(); return r; },
    async storySettings(open, paused) { const r = must(await sb.rpc('story_settings', {p_open: open, p_paused: paused})); emit(); return r; },
    async storyPartners() { return must(await sb.rpc('story_partners')); },
    async storyInvite(friend, place) { const r = must(await sb.rpc('story_invite', {friend, at_place: place || null})); emit(); return r; },
    async storyAccept(s, yes) { const r = must(await sb.rpc('story_accept', {s, yes})); emit(); return r; },
    async storyShow(item) { const r = must(await sb.rpc('story_show', {item})); emit(); return r; },
    async storyAnswer(s, row, palm) { const r = must(await sb.rpc('story_answer', {s, p_row: row, p_palm: palm})); emit(); return r; },
    async storyChoose(s, key, choice) { const r = must(await sb.rpc('story_choose', {s, p_key: key, p_choice: choice})); emit(); return r; },
    async storyReunite(s, apart) { const r = must(await sb.rpc('story_reunite', {s, apart: !!apart})); emit(); return r; },
    async storyArchive(s) { const r = must(await sb.rpc('story_archive', {s})); emit(); return r; },
    async storyDig(place) { const r = must(await sb.rpc('story_dig', {at_place: place})); emit(); return r; },
    async storySay(session_id, text) { const r = must(await sb.from('story_msgs').insert({session_id, text}).select().single()); emit(); return r; },
    async hostSetVoice(p, audio) { return must(await sb.rpc('host_set_voice', {p, audio: audio || ''})); },
    async hostHasVoice(p) { return must(await sb.rpc('host_has_voice', {p})); },
    async storyVoice(p) { return must(await sb.rpc('story_voice', {p})); },
    async storyAccuse(s, who) { const r = must(await sb.rpc('story_accuse', {s, who})); emit(); return r; },
    async storyShowAll(s) { const r = must(await sb.rpc('story_show_all', {s})); emit(); return r; },
    // Fading Traces: 24 hours, enforced on the server (supabase/traces.sql)
    async tracePost(img, cap, tag, sess, who) { await init(); return must(await sb.rpc('trace_post', {img, cap, tag, sess: sess || null, who: who && who.length ? who : null})); },
    async traceList() { await init(); return must(await sb.rpc('trace_list')) || []; },
    async traceGet(tid) { return must(await sb.rpc('trace_get', {tid})); },
    async traceAdd(tid, img, cap) { return must(await sb.rpc('trace_add', {tid, img, cap})); },
    async traceKeep(aid) { return must(await sb.rpc('trace_keep', {aid})); },
    async traceDelete(id) { must(await sb.from('traces').delete().eq('id', id)); },
    async storyLooking() { return must(await sb.rpc('story_looking')); },
    async storyPlayWith(friend) { const r = must(await sb.rpc('story_play_with', {friend})); emit(); return r; },
    async storyHint(s) { const r = must(await sb.rpc('story_hint', {s})); emit(); return r; },
    async springReady() { return must(await sb.rpc('story_spring_ready')); },
    async springInvite(friend, cache) { const r = must(await sb.rpc('story_spring_invite', {friend: friend || null, via_cache: cache || null})); emit(); return r; },
    async springAnswer(s, palm) { const r = must(await sb.rpc('story_spring_answer', {s, palm})); emit(); return r; },
    async springEnd(s, apart) { const r = must(await sb.rpc('story_spring_end', {s, apart: !!apart})); emit(); return r; },
    async storyHosts() { return must(await sb.from('story_hosts').select('*')); },
    async storyOrder(place_id, product, aed) {   // optional: never needed to go on with the story
      return this.ask({place_id, kind: 'request', item_id: 'story', item_name: product, aed: aed ?? null, qty: 1, text: 'From النصف الآخر (The Other Half)'});
    },
    async hostStory(place_id, h) {
      const row = {place_id, on_air: !!h.on_air, spring_open: !!h.spring_open, spring_words: h.spring_words || null, fragment: h.fragment || null, product: h.product || null, product_aed: h.product_aed ?? null, per_day: h.per_day || 10, updated_at: new Date().toISOString()};
      return must(await sb.from('story_hosts').upsert(row).select().single());
    },
    async hostStoryMetrics(p) { return must(await sb.rpc('story_host_metrics', {p})); },
  };
  return api;
})();
