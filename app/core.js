// Athar core: shared by the visitor app (index.html) and the business app (business.html).
// No server: business phones sign codes with a private key that never leaves the device;
// visitor phones verify with the public key from places.json (the team-approved registry).

const ATHAR = (() => {
  const WINDOW_MS = 30000;          // a Seal code changes every 30 seconds
  const MAX_SKEW = 1;               // accept the current window and one either side (about 60 s)
  const COOLDOWN_MS = 4 * 3600e3;   // one check-in per place every 4 hours
  const MAX_DISTANCE_M = 600;       // if both sides know their location, visitor must be this close
  const PTS = { checkin: 30, helmet: 40, rideOnTime: 20 };
  const MAX_DROP_BONUS = 500;

  // ---------- base64url ----------
  const b64u = {
    enc(buf) { let s = ''; new Uint8Array(buf).forEach(b => s += String.fromCharCode(b));
      return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    dec(str) { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '=';
      const s = atob(str); return Uint8Array.from(s, c => c.charCodeAt(0)); }
  };
  const te = new TextEncoder();
  const rid = (n = 8) => b64u.enc(crypto.getRandomValues(new Uint8Array(n))).slice(0, n);
  const windowNow = () => Math.floor(Date.now() / WINDOW_MS);

  // ---------- tiny IndexedDB store (CryptoKeys and photos can be stored here) ----------
  function idb() {
    return new Promise((ok, no) => {
      const r = indexedDB.open('athar', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
  }
  async function kvGet(k) { const db = await idb(); return new Promise((ok, no) => {
    const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => { const v = q.result; ok(v && v.isBytes ? new Blob([v.bytes], {type: v.type}) : v); }; q.onerror = () => no(q.error); }); }
  // Safari in private browsing refuses to store a picture file as it is; then its bytes are stored, and kvGet gives the picture back
  async function kvSet(k, v) {
    try { return await kvPut(k, v); }
    catch (e) { if (!(v instanceof Blob)) throw e; return kvPut(k, {isBytes: true, type: v.type, bytes: await v.arrayBuffer()}); }
  }
  async function kvPut(k, v) { const db = await idb(); return new Promise((ok, no) => {
    const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error || new Error('not stored')); }); }

  // ---------- keys and signatures (ECDSA P-256, Web Crypto) ----------
  const ALG = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
  async function newKeyPair() {
    const kp = await crypto.subtle.generateKey(ALG, false, ['sign', 'verify']); // private key not extractable
    const pub = b64u.enc(await crypto.subtle.exportKey('raw', kp.publicKey));
    return { privateKey: kp.privateKey, pub };
  }
  async function sign(privateKey, text) {
    return b64u.enc(await crypto.subtle.sign(SIG, privateKey, te.encode(text)));
  }
  async function verify(pubB64u, text, sigB64u) {
    try {
      const key = await crypto.subtle.importKey('raw', b64u.dec(pubB64u), ALG, false, ['verify']);
      return await crypto.subtle.verify(SIG, key, b64u.dec(sigB64u), te.encode(text));
    } catch { return false; }
  }

  // ---------- payloads ----------
  // Seal (check-in):   ATHAR1|placeId|window|lat|lon|sig       sig over everything before it
  //   with a Golden Drop: ATHAR1|placeId|window|lat|lon|bonus|dropEndMinute|sig
  //   The business signs its own Drop and funds the bonus; visitors cap it at MAX_DROP_BONUS.
  // Place card:        ATHARP|placeId|pub|name|lat|lon|rewards   rewards = id~name~cost;...
  // Redeem request:    ATHARR|placeId|rewardId|nonce
  // Redeem receipt:    ATHARC|placeId|rewardId|nonce|sig       sig over everything before it
  const fmt = n => (n == null || n === '' ? '' : Number(n).toFixed(4));
  async function makeSeal(place, privateKey, drop) {
    const parts = ['ATHAR1', place.id, windowNow(), fmt(place.lat), fmt(place.lon)];
    if (drop && drop.end > Date.now()) parts.push(Math.min(MAX_DROP_BONUS, drop.bonus | 0), Math.floor(drop.end / 60000));
    const body = parts.join('|');
    return body + '|' + await sign(privateKey, body);
  }
  async function makeReceipt(placeId, rewardId, nonce, privateKey) {
    const body = ['ATHARC', placeId, rewardId, nonce].join('|');
    return body + '|' + await sign(privateKey, body);
  }
  function parse(text) {
    const p = String(text || '').trim().split('|');
    const kind = p[0];
    if (kind === 'ATHAR1' && p.length === 6) return { kind: 'seal', placeId: p[1], win: +p[2], lat: p[3], lon: p[4], sig: p[5], body: p.slice(0, 5).join('|') };
    if (kind === 'ATHAR1' && p.length === 8) return { kind: 'seal', placeId: p[1], win: +p[2], lat: p[3], lon: p[4], bonus: +p[5], dropEnd: +p[6] * 60000, sig: p[7], body: p.slice(0, 7).join('|') };
    if (kind === 'ATHARP' && p.length >= 6) return { kind: 'card', placeId: p[1], pub: p[2], name: decodeURIComponent(p[3]), lat: p[4], lon: p[5],
      rewards: (p[6] ? decodeURIComponent(p[6]).split(';').filter(Boolean).map(x => { const [id, name, cost] = x.split('~'); return { id, name, cost: +cost }; }) : []) };
    if (kind === 'ATHARR' && p.length === 4) return { kind: 'redeem', placeId: p[1], rewardId: p[2], nonce: p[3] };
    if (kind === 'ATHARC' && p.length === 5) return { kind: 'receipt', placeId: p[1], rewardId: p[2], nonce: p[3], sig: p[4], body: p.slice(0, 4).join('|') };
    return null;
  }

  // ---------- registry (team-approved places) + places added by card (unverified) ----------
  async function registry() {
    let reg = { places: [], drops: [] };
    try {
      const r = await fetch(window.ATHAR_REGISTRY || 'places.json', { cache: 'no-store' });
      if (r.ok) { reg = await r.json(); localStorage.setItem('athar.registry', JSON.stringify(reg)); }
    } catch {
      reg = JSON.parse(localStorage.getItem('athar.registry') || '{"places":[],"drops":[]}');
    }
    reg.places.forEach(p => p.verified = true);
    const local = JSON.parse(localStorage.getItem('athar.localPlaces') || '[]');
    local.forEach(p => { if (!reg.places.some(q => q.id === p.id)) reg.places.push({ ...p, verified: false }); });
    return reg;
  }
  function addLocalPlace(card) {
    const local = JSON.parse(localStorage.getItem('athar.localPlaces') || '[]').filter(p => p.id !== card.placeId);
    local.push({ id: card.placeId, pub: card.pub, name: card.name, lat: card.lat ? +card.lat : null, lon: card.lon ? +card.lon : null,
      category: 'Added by place card', rewards: card.rewards || [] });
    localStorage.setItem('athar.localPlaces', JSON.stringify(local));
  }

  // ---------- points ledger (this device) ----------
  const ledger = () => JSON.parse(localStorage.getItem('athar.ledger') || '[]');
  const balance = () => ledger().reduce((s, e) => s + e.pts, 0);
  function addEntry(e) { const l = ledger(); l.push({ t: Date.now(), ...e }); localStorage.setItem('athar.ledger', JSON.stringify(l)); }

  // ---------- distance ----------
  function metersBetween(a, b) {
    const R = 6371e3, r = x => x * Math.PI / 180;
    const dLat = r(b.lat - a.lat), dLon = r(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function myLocation(timeout = 8000) {
    return new Promise(ok => {
      if (!navigator.geolocation) return ok(null);
      navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }),
        () => ok(null), { enableHighAccuracy: true, timeout, maximumAge: 30000 });
    });
  }

  // ---------- verify a scanned Seal and award points ----------
  async function checkIn(text) {
    const s = parse(text);
    if (!s || s.kind !== 'seal') return { ok: false, why: 'This is not an Athar Seal code.' };
    const reg = await registry();
    const place = reg.places.find(p => p.id === s.placeId);
    if (!place) return { ok: false, why: 'This place is not on Athar yet. Ask them for their place card first.' };
    if (!(await verify(place.pub, s.body, s.sig))) return { ok: false, why: 'The code signature is not valid. It did not come from this place.' };
    if (Math.abs(windowNow() - s.win) > MAX_SKEW) return { ok: false, why: 'This code has expired. Scan the live code on their screen.' };
    const last = ledger().filter(e => e.type === 'checkin' && e.place === place.id).pop();
    if (last && Date.now() - last.t < COOLDOWN_MS) return { ok: false, why: `You already checked in at ${place.name}. Come back in a few hours.` };
    let gps = 'unknown';
    if (s.lat && s.lon) {
      const me = await myLocation();
      if (me) {
        const d = metersBetween(me, { lat: +s.lat, lon: +s.lon });
        if (d > MAX_DISTANCE_M + (me.acc || 0)) return { ok: false, why: `You seem to be ${Math.round(d / 1000 * 10) / 10} km away from ${place.name}.` };
        gps = 'near';
      }
    }
    const now = Date.now();
    let drop = (reg.drops || []).find(d => d.placeId === place.id && Date.parse(d.start) <= now && now <= Date.parse(d.end));
    if (s.bonus > 0 && now <= s.dropEnd) {           // Drop signed by the business itself
      const b = Math.min(MAX_DROP_BONUS, s.bonus);
      if (!drop || b > drop.bonus) drop = { title: 'Golden Drop at ' + place.name, bonus: b, end: s.dropEnd };
    }
    const pts = PTS.checkin + (drop ? drop.bonus : 0);
    addEntry({ type: 'checkin', place: place.id, placeName: place.name, pts, verified: place.verified, gps, drop: drop ? drop.title : null });
    return { ok: true, place, pts, drop, gps };
  }

  // ---------- QR drawing (qrcode-generator, MIT) ----------
  function qrSvg(text, px = 280) {
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(), cell = px / (n + 8);
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${(c + 4) * cell},${(r + 4) * cell}h${cell}v${cell}h-${cell}z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" role="img" aria-label="QR code"><rect width="${px}" height="${px}" rx="${cell * 2}" fill="#fff"/><path d="${d}" fill="#2a1708"/></svg>`;
  }

  // ---------- camera scanner (jsQR, Apache-2.0) with paste fallback ----------
  let jsqrP = null;   // the QR reader (251 KB) is fetched the first time a scanner opens, not on every visit
  const HERE = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : 'app/';
  const loadJsQR = () => window.jsQR ? Promise.resolve() : jsqrP || (jsqrP = new Promise(ok => { const t = document.createElement('script'); t.src = HERE + 'vendor/jsQR.js'; t.onload = t.onerror = ok; document.head.appendChild(t); }));
  function scanner(container, onResult) {
    loadJsQR();
    container.innerHTML = `<div class="scan"><video playsinline muted></video><div class="scan-frame"></div>
      <p class="scan-hint">Point at the Athar code</p></div>
      <details class="paste"><summary>Camera not working? Paste the code</summary>
      <textarea rows="3" placeholder="ATHAR..."></textarea><button class="btn">Use this code</button></details>`;
    const video = container.querySelector('video'), canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
    let stream, stopped = false, busy = false;
    const stop = () => { stopped = true; stream && stream.getTracks().forEach(t => t.stop()); };
    container.querySelector('.paste button').onclick = () => { const v = container.querySelector('textarea').value; if (v.trim()) { stop(); onResult(v.trim()); } };
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment' } }).then(s => {
      stream = s; video.srcObject = s; video.play(); tick();
    }).catch(() => { container.querySelector('.scan-hint').textContent = 'Camera is not available. Paste the code below.'; container.querySelector('details').open = true; });
    function tick() {
      if (stopped) return;
      if (video.readyState >= 2 && !busy) {
        canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = window.jsQR && jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
        if (code && code.data.startsWith('ATHAR')) { busy = true; stop(); onResult(code.data); return; }
      }
      requestAnimationFrame(tick);
    }
    return stop;
  }

  return { WINDOW_MS, PTS, MAX_DROP_BONUS, b64u, rid, windowNow, kvGet, kvSet, newKeyPair, sign, verify, makeSeal, makeReceipt, parse,
    registry, addLocalPlace, ledger, balance, addEntry, metersBetween, myLocation, checkIn, qrSvg, scanner };
})();
