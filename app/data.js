// Athar data layer: one interface, two implementations.
//   LIVE  - Supabase (when app/config.js has a URL and anon key). Shared across phones; the server validates Seals,
//           contributions, benefits and redemptions (supabase/schema.sql, supabase/functions/validate-seal).
//   DEMO  - this browser only, clearly labelled on screen. Seals are still verified with real ECDSA signatures.
//           For rehearsing the two-visitor story on one device, demo mode can switch between Visitor A and B and
//           simulate time passing; both are labelled as simulation.
(() => {
  const DAY = 864e5, VISIT_MS = 60 * 60e3;
  const cfg = window.ATHAR_CONFIG || {};
  const LIVE = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);
  const rid = () => crypto.randomUUID();
  const jget = (k, d) => {try {return JSON.parse(localStorage.getItem(k)) ?? d;} catch {return d;}};
  const jset = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const listeners = new Set();
  const emit = (src = 'remote') => listeners.forEach((f) => {try {f(src);} catch (e) {console.error(e);}});
  const chan = 'BroadcastChannel' in window ? new BroadcastChannel('athar-thread') : null;
  // another tab changed the shared demo data: reload it before anyone redraws, so tabs never overwrite each other
  const reloadDemo = () => {if (window.AtharData && AtharData.mode === 'demo' && AtharData.db) {const fresh = jget('athar.lt.demo', null); if (fresh) AtharData.db = fresh;}};
  if (chan) chan.onmessage = () => {reloadDemo(); emit();};
  addEventListener('storage', (e) => {if (e.key === 'athar.lt.demo') {reloadDemo(); emit();}});

  // a visit session lives on this device for an hour after a valid Seal
  const VKEY = 'athar.lt.visit';
  const currentVisit = () => {const v = jget(VKEY, null); return v && Date.now() - v.at < VISIT_MS ? v : null;};

  // ================= DEMO =================
  const DKEY = 'athar.lt.demo';
  const Demo = {
    mode: 'demo',
    db: null,
    async ready() {
      const S = window.ATHAR_SEED;
      let db = jget(DKEY, null);
      if (!db || db.version !== S.version) db = await Demo.build(S);
      Demo.db = db;
      // keys for the sample places live in IndexedDB (private keys are not exportable)
      for (const p of db.places) if (p.demoKey && !(await ATHAR.kvGet('demo.key.' + p.id))) {
        const kp = await ATHAR.newKeyPair(); await ATHAR.kvSet('demo.key.' + p.id, kp.privateKey); p.public_key = kp.pub;
      }
      Demo.save(false);
    },
    async build(S) {
      const now = Date.now();
      const db = {version: S.version, offsetDays: 0, current: 'visitor-a', participants: {'visitor-a': {name: 'Visitor A', seed: 5}, 'visitor-b': {name: 'Visitor B', seed: 61}},
        hosts: {}, places: [], encounters: [], contributions: [], visits: [], follows: [], invitations: [], reservations: [], redemptions: [], reports: [], lastSeen: {}};
      Object.entries(S.people).forEach(([id, p]) => db.participants[id] = {...p});
      Object.entries(S.hosts).forEach(([id, h]) => db.hosts[id] = {...h});
      for (const p of S.places) {
        const kp = await ATHAR.newKeyPair(); await ATHAR.kvSet('demo.key.' + p.id, kp.privateKey);
        db.places.push({id: p.id, name_en: p.name_en, name_ar: p.name_ar, verified: p.verified, host_id: p.host, public_key: kp.pub, facilities: p.facilities, demoKey: true});
      }
      for (const e of S.encounters) {
        const enc = {id: e.id, place_id: e.place, host_id: S.places.find((p) => p.id === e.place).host, kind: e.kind, outdoor: !!e.outdoor,
          title_en: e.title_en, title_ar: e.title_ar, invitation_en: e.invitation_en, invitation_ar: e.invitation_ar,
          benefit_en: e.benefit_en || null, benefit_ar: e.benefit_ar || null, status: 'open', created_at: now - 40 * DAY,
          stages: e.stages.map((s, i) => ({id: `${e.id}-s${i}`, idx: i, capacity: s.capacity || 1, status: s.status || 'waiting', available_from: s.available_from || null,
            title_en: s.title_en, title_ar: s.title_ar, needs_en: s.needs_en, needs_ar: s.needs_ar, depends_en: s.depends_en || null, depends_ar: s.depends_ar || null})),
          updates: (e.updates || []).map((u) => ({id: rid(), stage_id: null, text_en: u.en, text_ar: u.ar, created_at: now - u.days * DAY - 3600e3}))};
        db.encounters.push(enc);
        for (const [idx, who, note, fwd, days] of [...(e.done || []), ...(e.partial || [])]) {
          const pid = who.replace('*', '');
          if (!db.participants[pid]) db.participants[pid] = {name: S.hosts[pid]?.name || pid, seed: 3};
          db.contributions.push({id: rid(), encounter_id: e.id, stage_id: `${e.id}-s${idx}`, participant_id: pid, note, forward_note: fwd || null, media: null, created_at: now - days * DAY - 7200e3, hidden: false});
        }
      }
      return db;
    },
    fresh() {const f = jget(DKEY, null); if (f && Demo.db) Demo.db = f; return Demo.db;},
    save(broadcast = true) {if (!Demo.db) return; jset(DKEY, Demo.db); if (broadcast) {if (chan) chan.postMessage(1); emit('local');}},
    today() {return new Date(Date.now() + Demo.db.offsetDays * DAY);},
    me() {const id = Demo.db.current; return {id, ...Demo.db.participants[id]};},
    async threads() {
      const db = Demo.db, me = db.current;
      return db.encounters.filter((e) => e.status !== 'draft').map((e) => {
        const place = db.places.find((p) => p.id === e.place_id), host = db.hosts[e.host_id] || {name: '?'};
        return {...e, place, host,
          stages: e.stages.map((s) => ({...s, contributions: db.contributions.filter((c) => c.stage_id === s.id && !c.hidden)
            .map((c) => ({...c, mine: c.participant_id === me, person: db.participants[c.participant_id] || {name: '?', seed: 1}})).sort((a, b) => a.created_at - b.created_at)})),
          following: db.follows.some((f) => f.p === me && f.e === e.id),
          invitation: db.invitations.filter((i) => i.encounter_id === e.id && i.participant_id === me).pop() || null,
          reservation: db.reservations.filter((r) => r.encounter_id === e.id && r.participant_id === me && r.status !== 'cancelled').pop() || null};
      });
    },
    lastSeen() {return Demo.db.lastSeen[Demo.db.current] || 0;},
    markSeen() {if (!Demo.db) return; Demo.db.lastSeen[Demo.db.current] = Date.now(); Demo.save(false);},
    async validateSeal(code) { Demo.fresh();
      const s = ATHAR.parse(code);
      if (!s || s.kind !== 'seal') throw new Error('seal_not_athar');
      const place = Demo.db.places.find((p) => p.id === s.placeId);
      if (!place) throw new Error('seal_unknown_place');
      if (!(await ATHAR.verify(place.public_key, s.body, s.sig))) throw new Error('seal_bad_signature');
      if (Math.abs(ATHAR.windowNow() - s.win) > 1) throw new Error('seal_expired');
      const me = Demo.db.current;
      if (Demo.db.visits.some((v) => v.participant_id === me && v.place_id === place.id && v.seal_window === s.win)) throw new Error('seal_replayed');
      if (Demo.db.visits.filter((v) => v.participant_id === me && Date.now() - v.created_at < 10 * 60e3).length >= 12) throw new Error('seal_rate');
      const visit = {id: rid(), participant_id: me, place_id: place.id, seal_window: s.win, place_verified: place.verified, created_at: Date.now()};
      Demo.db.visits.push(visit); Demo.save();
      const v = {id: visit.id, place_id: place.id, verified: place.verified, at: Date.now(), participant: me}; jset(VKEY, v);
      return v;
    },
    async contribute({stage_id, note, media, forward}) { Demo.fresh();
      const db = Demo.db, me = db.current, v = currentVisit();
      if (!v || v.participant !== me) throw new Error('need_visit');
      const enc = db.encounters.find((e) => e.stages.some((s) => s.id === stage_id)), s = enc.stages.find((x) => x.id === stage_id);
      if (enc.place_id !== v.place_id) throw new Error('other_place');
      if (s.status !== 'open') throw new Error('stage_closed');
      if (s.available_from && new Date(s.available_from) > Demo.today()) throw new Error('stage_not_yet');
      if (db.contributions.some((c) => c.stage_id === s.id && c.participant_id === me)) throw new Error('already');
      const c = {id: rid(), encounter_id: enc.id, stage_id: s.id, participant_id: me, visit_id: v.id, note: (note || '').slice(0, 500), media: media || null, forward_note: (forward || '').slice(0, 280) || null, created_at: Date.now(), hidden: false};
      db.contributions.push(c);
      if (db.contributions.filter((x) => x.stage_id === s.id).length >= s.capacity) {
        s.status = 'done';
        const next = enc.stages.find((x) => x.idx === s.idx + 1);
        if (next) next.status = 'open'; else enc.status = 'complete';
      }
      if (!db.follows.some((f) => f.p === me && f.e === enc.id)) db.follows.push({p: me, e: enc.id});
      Demo.save();
      return {id: c.id, state: 'verified'};
    },
    async readForward(contribution_id) {
      const db = Demo.db, me = db.current, c = db.contributions.find((x) => x.id === contribution_id);
      if (!c) return null;
      const enc = db.encounters.find((e) => e.id === c.encounter_id), s = enc.stages.find((x) => x.id === c.stage_id);
      const next = enc.stages.find((x) => x.idx === s.idx + 1);
      const allowed = c.participant_id === me || (next && db.contributions.some((x) => x.stage_id === next.id && x.participant_id === me));
      return allowed ? c.forward_note : null;
    },
    async follow(e, on = true) { Demo.fresh();const db = Demo.db, me = db.current; db.follows = db.follows.filter((f) => !(f.p === me && f.e === e)); if (on) db.follows.push({p: me, e}); Demo.save();},
    async reserve(e, date, party) { Demo.fresh();Demo.db.reservations.push({id: rid(), encounter_id: e, participant_id: Demo.db.current, wanted_date: date, party, status: 'requested', created_at: Date.now()}); Demo.save();},
    async answerInvitation(id, status) { Demo.fresh();const i = Demo.db.invitations.find((x) => x.id === id); if (i) i.status = status; Demo.save();},
    async claimBenefit(contribution_id) { Demo.fresh();
      const db = Demo.db, c = db.contributions.find((x) => x.id === contribution_id && x.participant_id === db.current);
      if (!c) throw new Error('not_yours');
      const enc = db.encounters.find((e) => e.id === c.encounter_id);
      if (!enc.benefit_en) throw new Error('no_benefit');
      let r = db.redemptions.find((x) => x.contribution_id === c.id);
      if (!r) {r = {id: rid(), tx_id: Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join(''), contribution_id: c.id, participant_id: db.current, place_id: enc.place_id, status: 'issued', created_at: Date.now()}; db.redemptions.push(r); Demo.save();}
      return r;
    },
    async report(type, id, reason) { Demo.fresh();Demo.db.reports.push({id: rid(), target_type: type, target_id: id, reason, created_at: Date.now()}); Demo.save();},
    // ---- demo-only controls, labelled as simulation in the UI ----
    switchParticipant(id) {Demo.db.current = id; localStorage.removeItem(VKEY); Demo.save();},
    simulateDays(n) {Demo.db.offsetDays += n; Demo.save();},
    async demoSeal(placeId) {const key = await ATHAR.kvGet('demo.key.' + placeId); const p = Demo.db.places.find((x) => x.id === placeId); return ATHAR.makeSeal({id: p.id, lat: null, lon: null}, key);},
    reset() {Demo.db = null; localStorage.removeItem(DKEY); localStorage.removeItem(VKEY);},
    // ---- host side (demo) ----
    host: {
      me() {return Demo.db.hostSession ? {id: Demo.db.hostSession, ...Demo.db.hosts[Demo.db.hostSession]} : null;},
      signIn(id) { Demo.fresh();Demo.db.hostSession = id; Demo.save(false);},
      become(name, kind) { Demo.fresh();const id = 'host-' + rid().slice(0, 6); Demo.db.hosts[id] = {name, kind}; Demo.db.hostSession = id; Demo.save(); return id;},
      places() {return Demo.db.places.filter((p) => p.host_id === Demo.db.hostSession);},
      async registerPlace(p) { Demo.fresh();Demo.db.places.push({...p, host_id: Demo.db.hostSession, verified: false, facilities: p.facilities || []}); Demo.save();},
      async createEncounter(e, stages) { Demo.fresh();
        const id = 'enc-' + rid().slice(0, 8);
        Demo.db.encounters.push({id, ...e, host_id: Demo.db.hostSession, status: 'open', created_at: Date.now(), updates: [],
          stages: stages.map((s, i) => ({id: `${id}-s${i}`, idx: i, capacity: s.capacity || 1, status: i === 0 ? 'open' : 'waiting', available_from: s.available_from || null, ...s}))});
        Demo.save(); return id;
      },
      async publishUpdate(encId, text_en, text_ar, stage_id) { Demo.fresh();Demo.db.encounters.find((e) => e.id === encId).updates.push({id: rid(), stage_id: stage_id || null, text_en, text_ar, created_at: Date.now()}); Demo.save();},
      async invite(encId, text_en, text_ar, date) { Demo.fresh();
        const ids = [...new Set(Demo.db.contributions.filter((c) => c.encounter_id === encId).map((c) => c.participant_id))];
        ids.forEach((p) => Demo.db.invitations.push({id: rid(), encounter_id: encId, participant_id: p, host_id: Demo.db.hostSession, text_en, text_ar, for_date: date, status: 'sent', created_at: Date.now()}));
        Demo.save(); return ids.length;
      },
      reservations() {const mine = Demo.db.encounters.filter((e) => e.host_id === Demo.db.hostSession).map((e) => e.id); return Demo.db.reservations.filter((r) => mine.includes(r.encounter_id));},
      async setReservation(id, status) { Demo.fresh();const r = Demo.db.reservations.find((x) => x.id === id); if (r) r.status = status; Demo.save();},
      async redeem(tx) { Demo.fresh();
        const r = Demo.db.redemptions.find((x) => x.tx_id === tx.trim());
        if (!r) throw new Error('unknown code');
        if (!Demo.db.places.some((p) => p.id === r.place_id && p.host_id === Demo.db.hostSession)) throw new Error('not your place');
        if (r.status === 'redeemed') throw new Error('already redeemed');
        r.status = 'redeemed'; r.redeemed_at = Date.now(); Demo.save(); return 'redeemed';
      },
      encounters() {return Demo.db.encounters.filter((e) => e.host_id === Demo.db.hostSession);},
      impact() {
        const db = Demo.db, places = db.places.filter((p) => p.host_id === db.hostSession).map((p) => p.id), encs = db.encounters.filter((e) => e.host_id === db.hostSession);
        const visits = db.visits.filter((v) => places.includes(v.place_id));
        const byPerson = {}; visits.forEach((v) => {(byPerson[v.participant_id] ||= new Set()).add(new Date(v.created_at).toDateString());});
        return {verified_visits: visits.filter((v) => v.place_verified).length, all_visits: visits.length,
          contributions: db.contributions.filter((c) => encs.some((e) => e.id === c.encounter_id) && c.visit_id).length,
          completed_encounters: encs.filter((e) => e.status === 'complete').length,
          reservations: db.reservations.filter((r) => encs.some((e) => e.id === r.encounter_id) && r.status !== 'cancelled').length,
          return_visits: Object.values(byPerson).filter((s) => s.size > 1).length,
          redemptions: db.redemptions.filter((r) => places.includes(r.place_id) && r.status === 'redeemed').length};
      },
    },
  };

  // ================= LIVE (Supabase) =================
  const QKEY = 'athar.lt.queue';
  const Live = {
    mode: 'live', sb: null, user: null,
    async ready() {
      const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
      Live.sb = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {auth: {persistSession: true}});
      let {data} = await Live.sb.auth.getSession();
      if (!data.session && !location.pathname.endsWith('host.html')) {const r = await Live.sb.auth.signInAnonymously(); if (r.error) throw r.error; data = {session: r.data.session};}
      Live.user = data.session?.user || null;
      if (Live.user) await Live.sb.rpc('ensure_participant');
      Live.sb.channel('fabric').on('postgres_changes', {event: '*', schema: 'public', table: 'contributions'}, emit)
        .on('postgres_changes', {event: '*', schema: 'public', table: 'host_updates'}, emit).subscribe();
      window.addEventListener('online', () => Live.flush());
      Live.flush();
    },
    me() {return {id: Live.user?.id, name: 'You', seed: parseInt((Live.user?.id || '0').slice(0, 6), 16) % 97};},
    lastSeen() {return +localStorage.getItem('athar.lt.seen') || 0;},
    markSeen() {localStorage.setItem('athar.lt.seen', String(Date.now()));},
    async threads() {
      const me = Live.user?.id;
      try {
        const {data, error} = await Live.sb.from('encounters').select('*, place:places(id,name_en,name_ar,verified,facilities), host:hosts(display_name,kind), stages(*), updates:host_updates(id,stage_id,text_en,text_ar,media_path,created_at)').neq('status', 'draft');
        if (error) throw error;
        const ids = data.map((e) => e.id);
        const {data: contribs} = await Live.sb.from('contributions').select('id,encounter_id,stage_id,participant_id,note,media_path,created_at,person:participants(display_name,weave_seed)').in('encounter_id', ids);
        const {data: fol} = me ? await Live.sb.from('follows').select('encounter_id').eq('participant_id', me) : {data: []};
        const {data: inv} = me ? await Live.sb.from('invitations').select('*').eq('participant_id', me) : {data: []};
        const {data: res} = me ? await Live.sb.from('reservations').select('*').eq('participant_id', me).neq('status', 'cancelled') : {data: []};
        const out = data.map((e) => ({...e, host: {name: e.host?.display_name, kind: e.host?.kind},
          updates: (e.updates || []).map((u) => ({...u, created_at: Date.parse(u.created_at)})),
          stages: e.stages.sort((a, b) => a.idx - b.idx).map((s) => ({...s, contributions: (contribs || []).filter((c) => c.stage_id === s.id)
            .map((c) => ({...c, created_at: Date.parse(c.created_at), media: c.media_path ? Live.sb.storage.from('media').getPublicUrl(c.media_path).data.publicUrl : null, mine: c.participant_id === me,
              person: {name: c.person?.display_name || 'A visitor', seed: c.person?.weave_seed || 1}}))})),
          following: (fol || []).some((f) => f.encounter_id === e.id),
          invitation: (inv || []).filter((i) => i.encounter_id === e.id).pop() || null,
          reservation: (res || []).filter((r) => r.encounter_id === e.id).pop() || null}));
        jset('athar.lt.cache', out); // offline reading
        return out;
      } catch (err) {
        const cached = jget('athar.lt.cache', null);
        if (cached) return cached.map((x) => ({...x, offline: true}));
        throw err;
      }
    },
    async validateSeal(code) {
      const {data, error} = await Live.sb.functions.invoke('validate-seal', {body: {code}});
      if (error) {let msg = 'seal_failed'; try {msg = (await error.context.json()).error;} catch {} throw new Error(msg);}
      const v = {id: data.visit_id, place_id: data.place.id, verified: data.place.verified, at: Date.now(), participant: Live.user.id}; jset(VKEY, v);
      return v;
    },
    queue() {return jget(QKEY, []);},
    async contribute(item) {
      const q = Live.queue(), entry = {...item, local_id: rid(), visit_id: currentVisit()?.id, state: 'queued', at: Date.now()};
      if (!entry.visit_id) throw new Error('need_visit');
      q.push(entry); jset(QKEY, q); emit();
      await Live.flush();
      return Live.queue().find((x) => x.local_id === entry.local_id) || {state: 'synced'};
    },
    async flush() {
      if (!navigator.onLine || !Live.sb) return;
      const q = Live.queue();
      for (const it of q.filter((x) => x.state === 'queued')) {
        try {
          let media = null;
          if (it.media && it.media.startsWith('data:')) {
            const blob = await (await fetch(it.media)).blob(), path = `${Live.user.id}/${it.local_id}.jpg`;
            const up = await Live.sb.storage.from('media').upload(path, blob, {contentType: 'image/jpeg', upsert: true}); if (up.error) throw up.error; media = path;
          }
          const {error} = await Live.sb.rpc('contribute', {p_stage: it.stage_id, p_visit: it.visit_id, p_note: it.note || '', p_media: media, p_forward: it.forward || ''});
          if (error) {it.state = 'failed'; it.error = error.message;} else it.state = 'synced';
        } catch (e) {it.state = 'queued'; it.error = String(e.message || e);}
      }
      jset(QKEY, q.filter((x) => x.state !== 'synced' || Date.now() - x.at < 60e3)); emit();
    },
    async readForward(id) {const {data} = await Live.sb.rpc('read_forward', {p_contribution: id}); return data;},
    async follow(e, on = true) {const me = Live.user.id; if (on) await Live.sb.from('follows').upsert({participant_id: me, encounter_id: e}); else await Live.sb.from('follows').delete().eq('participant_id', me).eq('encounter_id', e); emit();},
    async reserve(e, date, party) {const {error} = await Live.sb.from('reservations').insert({encounter_id: e, participant_id: Live.user.id, wanted_date: date, party}); if (error) throw error; emit();},
    async answerInvitation(id, status) {await Live.sb.from('invitations').update({status}).eq('id', id); emit();},
    async claimBenefit(cid) {const {data, error} = await Live.sb.rpc('claim_benefit', {p_contribution: cid}); if (error) throw error; return {tx_id: data, status: 'issued'};},
    async report(type, id, reason) {await Live.sb.from('reports').insert({reporter_id: Live.user.id, target_type: type, target_id: id, reason});},
    host: {
      me() {return Live.hostRow || null;},
      async sendCode(email) {const {error} = await Live.sb.auth.signInWithOtp({email, options: {shouldCreateUser: true}}); if (error) throw error;},
      async verifyCode(email, token) {const {data, error} = await Live.sb.auth.verifyOtp({email, token, type: 'email'}); if (error) throw error; Live.user = data.user; await Live.host.load();},
      async load() {const {data} = await Live.sb.from('hosts').select('*').eq('id', Live.user.id).maybeSingle(); Live.hostRow = data ? {id: data.id, name: data.display_name, kind: data.kind} : null; return Live.hostRow;},
      async become(name, kind) {const {error} = await Live.sb.from('hosts').insert({id: Live.user.id, display_name: name, kind}); if (error) throw error; return (await Live.host.load()).id;},
      async places() {const {data} = await Live.sb.from('places').select('*').eq('host_id', Live.user.id); return data || [];},
      async registerPlace(p) {const {error} = await Live.sb.from('places').insert({...p, host_id: Live.user.id, verified: false}); if (error) throw error;},
      async createEncounter(e, stages) {
        const {data, error} = await Live.sb.from('encounters').insert({...e, host_id: Live.user.id}).select('id').single(); if (error) throw error;
        const rows = stages.map((s, i) => ({...s, encounter_id: data.id, idx: i, status: i === 0 ? 'open' : 'waiting'}));
        const r2 = await Live.sb.from('stages').insert(rows); if (r2.error) throw r2.error; return data.id;
      },
      async publishUpdate(encId, text_en, text_ar, stage_id) {const {error} = await Live.sb.from('host_updates').insert({encounter_id: encId, host_id: Live.user.id, text_en, text_ar, stage_id: stage_id || null}); if (error) throw error;},
      async invite(encId, en, ar, date) {const {data, error} = await Live.sb.rpc('invite_contributors', {p_encounter: encId, p_text_en: en, p_text_ar: ar, p_date: date || null}); if (error) throw error; return data;},
      async reservations() {const {data} = await Live.sb.from('reservations').select('*'); return data || [];},
      async setReservation(id, status) {await Live.sb.from('reservations').update({status}).eq('id', id);},
      async redeem(tx) {const {data, error} = await Live.sb.rpc('redeem', {p_tx: tx.trim()}); if (error) throw error; return data;},
      async encounters() {const {data} = await Live.sb.from('encounters').select('*, stages(*)').eq('host_id', Live.user.id); return data || [];},
      async impact() {const {data} = await Live.sb.rpc('host_impact'); return data;},
    },
  };

  window.AtharData = Object.assign(LIVE ? Live : Demo, {LIVE, currentVisit, endVisit: () => localStorage.removeItem(VKEY), onChange: (f) => listeners.add(f)});
})();
