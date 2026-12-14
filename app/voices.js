// Athar voices: shared by the visitor app (index.html) and the keeper app (app/business.html).
// Needs app/core.js (ATHAR: keys, signatures, IndexedDB, location).
// Data on this phone: localStorage 'athar.v.*' for records, IndexedDB 'vox.<id>' for audio.
// Data on every phone: voices/voices.json, published by the team after checking consent.

const VOX = (() => {
  const HERE_MS = 4 * 3600e3;   // standing at a place keeps it clear for 4 hours
  const PREVIEW_S = 12;         // from far away you hear 12 seconds, muffled
  const NEAR_M = 250;           // location unlock radius (plus GPS accuracy, capped)
  const FAR_HZ = 380;           // low-pass cut-off for "through the sand"
  const root = new URL('..', document.currentScript.src).href;

  const L = (k, d) => { try { return JSON.parse(localStorage.getItem('athar.v.' + k)) ?? d; } catch { return d; } };
  const S = (k, v) => localStorage.setItem('athar.v.' + k, JSON.stringify(v));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- seasons (a voice can open only in one) ----------
  const SEASONS = ['winter', 'spring', 'summer', 'autumn'];
  const seasonOf = (d = new Date()) => { const m = d.getMonth(); return m === 11 || m < 2 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'; };
  const isOpen = v => !v.opens || v.opens === 'any' || v.opens === seasonOf();

  // ---------- published registry ----------
  let PUB = { places: [], voices: [] };
  async function load() {
    try { const r = await fetch(root + 'voices/voices.json', { cache: 'no-cache' }); if (r.ok) { const j = await r.json(); PUB = { places: j.places || [], voices: j.voices || [] }; } } catch { /* offline: local only */ }
  }

  // ---------- places, voices, answers ----------
  function places() {
    const m = new Map();
    PUB.places.forEach(p => m.set(p.id, { ...p, source: 'published' }));
    L('places', []).forEach(p => m.has(p.id) || m.set(p.id, { ...p, source: 'local' }));
    L('cards', []).forEach(p => m.has(p.id) || m.set(p.id, { ...p, source: 'card' }));
    return [...m.values()];
  }
  const place = id => places().find(p => p.id === id);
  function savePlace(p) { const l = L('places', []).filter(x => x.id !== p.id); l.push(p); S('places', l); }
  function voices(pid) {
    const all = [...PUB.voices.map(v => ({ ...v, source: 'published' })), ...L('voices', [])];
    return all.filter(v => !pid || v.place === pid).sort((a, b) => b.t - a.t);
  }
  const voice = id => voices().find(v => v.id === id);
  async function addVoice(v, blob) {
    if (blob) await ATHAR.kvSet('vox.' + v.id, blob);
    const l = L('voices', []); l.push(v); S('voices', l); return v;
  }
  function removeVoice(id) { S('voices', L('voices', []).filter(v => v.id !== id)); S('answers', L('answers', []).filter(a => a.voice !== id)); }
  const answers = vid => L('answers', []).filter(a => !vid || a.voice === vid).sort((a, b) => a.t - b.t);
  async function addAnswer(a, blob) {
    if (blob) await ATHAR.kvSet('vox.' + a.id, blob);
    const l = L('answers', []); l.push(a); S('answers', l); return a;
  }
  // answers left from this phone as a visitor, and keeper replies to them
  const mine = () => answers().filter(a => a.from === 'visitor' && a.device === deviceId());
  const repliesTo = a => answers().filter(x => x.to === a.id);
  function unreadReplies() {
    const seen = L('seen', {}), ids = new Set(mine().map(a => a.id));
    return answers().filter(x => x.from === 'keeper' && ids.has(x.to) && !seen[x.id]);
  }
  function markSeen(list) { const s = L('seen', {}); list.forEach(x => s[x.id] = 1); S('seen', s); }
  function deviceId() { let d = localStorage.getItem('athar.v.device'); if (!d) { d = ATHAR.rid(10); localStorage.setItem('athar.v.device', d); } return d; }

  // ---------- being there ----------
  const hereUntil = pid => L('here', {})[pid] || 0;
  const isHere = pid => hereUntil(pid) > Date.now();
  function setHere(pid, how) {
    const h = L('here', {}); h[pid] = Date.now() + HERE_MS; S('here', h);
    const v = L('visits', {}); (v[pid] = v[pid] || []).push({ t: Date.now(), how }); S('visits', v);
  }
  const visits = pid => (L('visits', {})[pid] || []);
  // voices added at a place after your previous visit there
  function newSince(pid) {
    const vs = visits(pid); if (!vs.length) return [];
    const last = vs[vs.length - 1].t; return voices(pid).filter(v => v.t > last);
  }

  // Seal for voices: ATHARV|placeId|window|pub|name|sig, signed by the keeper's phone.
  // The public key travels in the code; the first scan pins it, later scans must match.
  async function makeCode(p, key) {
    const body = ['ATHARV', p.id, ATHAR.windowNow(), p.pub, encodeURIComponent(p.name)].join('|');
    return body + '|' + await ATHAR.sign(key, body);
  }
  async function useCode(text) {
    const p = String(text || '').trim().split('|');
    if (p[0] !== 'ATHARV' || p.length !== 6) return { ok: false, why: 'notcode' };
    const [, id, win, pub, nameEnc, sig] = p, body = p.slice(0, 5).join('|');
    if (!(await ATHAR.verify(pub, body, sig))) return { ok: false, why: 'badsig' };
    if (Math.abs(ATHAR.windowNow() - +win) > 1) return { ok: false, why: 'expired' };
    let pl = place(id);
    if (pl && pl.pub && pl.pub !== pub) return { ok: false, why: 'mismatch' };
    if (!pl) { let name = id; try { name = decodeURIComponent(nameEnc); } catch {} pl = { id, pub, name, kind: 'place', t: Date.now() }; S('cards', [...L('cards', []), pl]); }
    setHere(id, 'seal');
    return { ok: true, place: pl };
  }
  async function useLocation(pl) {
    if (pl.lat == null || pl.lon == null) return { ok: false, why: 'noloc' };
    // a fresh position every time: someone walking closer must not get the old one back
    const me = await new Promise(ok => navigator.geolocation ? navigator.geolocation.getCurrentPosition(
      q => ok({ lat: q.coords.latitude, lon: q.coords.longitude, acc: q.coords.accuracy }), () => ok(null), { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }) : ok(null));
    if (!me) return { ok: false, why: 'nogps' };
    const d = ATHAR.metersBetween(me, pl);
    if (d > NEAR_M + Math.min(me.acc || 0, 150)) return { ok: false, why: 'far', d };
    setHere(pl.id, 'location'); return { ok: true, d };
  }

  // ---------- audio ----------
  let AC = null;
  const ctx = () => (AC = AC || new (window.AudioContext || window.webkitAudioContext)());
  async function audioURL(item) {
    if (item.audio && item.source === 'published') return root + item.audio;
    if (!item.hasAudio) return null;
    const b = await ATHAR.kvGet('vox.' + item.id); return b ? URL.createObjectURL(b) : null;
  }
  async function analyse(blob, n = 72) {
    try {
      const b = await ctx().decodeAudioData(await blob.arrayBuffer());
      const ch = b.getChannelData(0), step = Math.max(1, Math.floor(ch.length / n)), peaks = [];
      for (let i = 0; i < n; i++) { let m = 0; for (let j = i * step; j < Math.min(ch.length, (i + 1) * step); j += 8) m = Math.max(m, Math.abs(ch[j])); peaks.push(m); }
      const mx = Math.max(...peaks) || 1;
      return { dur: Math.round(b.duration * 10) / 10, peaks: peaks.map(p => Math.round(p / mx * 100) / 100) };
    } catch { return { dur: 0, peaks: [] }; }
  }
  // Record from the microphone. onLevel(level 0..1, seconds) for the live meter.
  async function record(onLevel, maxS = 180) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
    const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined), chunks = [];
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    const ac = ctx(); await ac.resume();
    const src = ac.createMediaStreamSource(stream), an = ac.createAnalyser(); an.fftSize = 512; src.connect(an);
    const buf = new Uint8Array(an.fftSize), t0 = Date.now(); let raf, done;
    const finish = () => new Promise(ok => {
      if (done) return ok(done);
      mr.onstop = () => { cancelAnimationFrame(raf); stream.getTracks().forEach(t => t.stop()); src.disconnect();
        done = new Blob(chunks, { type: mr.mimeType || type || 'audio/webm' }); ok(done); };
      mr.state !== 'inactive' ? mr.stop() : mr.onstop();
    });
    const tick = () => { an.getByteTimeDomainData(buf); let m = 0; for (const b of buf) m = Math.max(m, Math.abs(b - 128));
      const s = (Date.now() - t0) / 1000; onLevel && onLevel(m / 128, s); if (s >= maxS) { finish(); return; } raf = requestAnimationFrame(tick); };
    mr.start(250); tick();
    return { stop: finish };
  }
  // Play a voice. clear=false: low-passed, quieter, and it fades out after PREVIEW_S seconds.
  let cur = null;
  async function play(item, { clear = true, onTick, onEnd } = {}) {
    stop();
    const url = await audioURL(item); if (!url) return false;
    const ac = ctx(); await ac.resume();
    const a = new Audio(); a.src = url; a.preload = 'auto';
    const src = ac.createMediaElementSource(a), lp = ac.createBiquadFilter(), g = ac.createGain();
    lp.type = 'lowpass'; lp.frequency.value = clear ? 20000 : FAR_HZ; lp.Q.value = 0.7; g.gain.value = clear ? 1 : 0.85;
    src.connect(lp).connect(g).connect(ac.destination);
    const me = { a, item, clear, end: null }; cur = me;
    let fading = false;
    const end = why => { if (me.ended) return; me.ended = true; a.pause(); if (cur === me) cur = null; onEnd && onEnd(why); };
    me.end = end;
    a.ontimeupdate = () => {
      onTick && onTick(a.currentTime);
      if (!clear && !fading && a.currentTime >= PREVIEW_S) { fading = true; g.gain.setTargetAtTime(0, ac.currentTime, 0.35); setTimeout(() => end('kept'), 1400); }
    };
    a.onended = () => end('done');
    await a.play();
    return true;
  }
  function stop() { if (cur) cur.end('stopped'); }
  const playing = () => cur;

  // ---------- drawing ----------
  function wave(peaks, { bars = 56, cls = '' } = {}) {
    const p = peaks && peaks.length ? peaks : Array.from({ length: bars }, () => 0.06);
    const n = Math.min(bars, p.length), step = p.length / n, w = 100 / n;
    let r = '';
    for (let i = 0; i < n; i++) { const v = Math.max(0.06, p[Math.floor(i * step)] || 0), h = v * 92; r += `<rect x="${(i * w + w * 0.18).toFixed(2)}" y="${(50 - h / 2).toFixed(2)}" width="${(w * 0.64).toFixed(2)}" height="${h.toFixed(2)}"/>`; }
    return `<svg class="wv ${cls}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${r}</svg>`;
  }
  const mmss = s => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function ago(t, lang) {
    const m = Math.round((Date.now() - t) / 60000), ar = lang === 'ar';
    if (m < 1) return ar ? 'الحين' : 'just now';
    if (m < 60) return ar ? `قبل ${m} د` : `${m} min ago`;
    const h = Math.round(m / 60); if (h < 24) return ar ? `قبل ${h} س` : `${h} h ago`;
    const d = Math.round(h / 24); return ar ? `قبل ${d} يوم` : `${d} day${d > 1 ? 's' : ''} ago`;
  }

  // ---------- export for publishing (team checks consent, then runs scripts/publish-voice.mjs) ----------
  async function exportVoice(id) {
    const v = voice(id), p = place(v.place), b = v.hasAudio ? await ATHAR.kvGet('vox.' + id) : null;
    let data = null;
    if (b) data = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
    const { pub, ...pl } = p;
    return { kind: 'athar-voice', v: 1, place: { ...pl, pub }, voice: { ...v, source: undefined }, audio: data };
  }

  return { HERE_MS, PREVIEW_S, NEAR_M, SEASONS, root, L, S, esc, seasonOf, isOpen, load, places, place, savePlace, voices, voice, addVoice, removeVoice,
    answers, addAnswer, mine, repliesTo, unreadReplies, markSeen, deviceId, hereUntil, isHere, setHere, visits, newSince, makeCode, useCode, useLocation,
    ctx, audioURL, analyse, record, play, stop, playing, wave, mmss, ago, exportVoice };
})();
