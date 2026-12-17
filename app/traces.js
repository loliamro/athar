// Fading Traces (أثر عابر): a picture for your friends that the sand takes back in 24 hours (supabase/traces.sql).
// As it ages, sand gathers in from the edges; a finger can brush it away for a moment. A friend can add their side
// before it fades; if both choose Keep, the two pictures stay as a private memory for the two of them.
//   ATHAR_TRACES.refresh()   .open(id)   .post(canvas, {tag, cap, who, mystery})   .addSide(id, canvas, cap)
(() => {
  const AR = () => typeof LANG !== 'undefined' && LANG === 'ar';
  const L = (en, ar) => AR() ? ar : en;
  const $ = s => document.querySelector(s);
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const DAY = 864e5;
  let list = [], pics = {}, busy = false;
  const ready = () => typeof NASIB !== 'undefined';

  // ---------- sand: grows in from the edges as the day passes ----------
  function sand(w, h, age, seed = 7) {
    const k = 4, sw = Math.ceil(w / k), sh = Math.ceil(h / k), c = document.createElement('canvas'); c.width = sw; c.height = sh;
    const g = c.getContext('2d'), d = g.createImageData(sw, sh), p = d.data; let s = seed;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const reach = Math.min(.5, .04 + age * .42);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const e = Math.min(x / sw, (sw - x) / sw, y / sh * (sh / sw), (sh - y) / sh * (sh / sw)) * 2;      // 0 at the edge, 1 in the middle
      const wobble = Math.sin(x * .21 + y * .05) * .03 + Math.sin(y * .17) * .025 + (r() - .5) * .05;
      const a = Math.max(0, Math.min(1, (reach - e + wobble) * 9)), i = (y * sw + x) * 4, t = r();
      p[i] = 214 + t * 26; p[i + 1] = 178 + t * 22; p[i + 2] = 128 + t * 18; p[i + 3] = a * 245;
    }
    g.putImageData(d, 0, 0);
    const out = document.createElement('canvas'); out.width = w; out.height = h; const o = out.getContext('2d');
    o.imageSmoothingEnabled = true; o.drawImage(c, 0, 0, w, h);
    o.globalCompositeOperation = 'source-atop';                      // grains, only where there is sand
    for (let i = 0; i < w * h / 160; i++) { o.fillStyle = r() < .5 ? 'rgba(120,84,52,.35)' : 'rgba(255,240,210,.4)'; o.fillRect(r() * w, r() * h, 1.4, 1.4); }
    return out;
  }
  const ageOf = t => Math.max(0, Math.min(1, 1 - (new Date(t.expires_at) - Date.now()) / DAY));
  const left = t => { const ms = new Date(t.expires_at) - Date.now(), h = Math.floor(ms / 36e5); return ms <= 0 ? L('faded', 'تلاشى') : h >= 1 ? L(`${h} h left`, `باقي ${h} س`) : L(`${Math.max(1, Math.floor(ms / 6e4))} min left`, `باقي ${Math.max(1, Math.floor(ms / 6e4))} د`); };
  const placeName = id => { const p = window.ATHAR_STAMPS && ATHAR_STAMPS.byId[id]; return p ? (AR() ? p.ar : p.en) : ''; };

  // ---------- the strip on the home: your own first, then your friends' ----------
  async function refresh() {
    const el = $('#tr-strip'); if (!el || !ready() || busy) return; busy = true;
    try { await NASIB.init(); list = await NASIB.traceList(); } catch { list = list || []; } finally { busy = false; }
    render();
    for (const t of list.slice(0, 12)) if (!pics[t.id]) NASIB.traceGet(t.id).then(full => { if (full) { pics[t.id] = full.image; render(); } }).catch(() => {});
  }
  function render() {
    const el = $('#tr-strip'); if (!el) return;
    const live = list.filter(t => new Date(t.expires_at) > Date.now()), kept = list.filter(t => t.kept_with);
    el.innerHTML = `<div class="tr-head"><span class="mono">${L('FADING TRACES · 24 H', 'آثار عابرة · ٢٤ ساعة')}</span><span lang="ar">أثر عابر</span></div>
      <div class="tr-row">
        <button class="tr-tile tr-new" data-tr-new><span class="tr-plus">+</span><b>${L('Your trace', 'أثرك')}</b><small>${L('fades in a day', 'يتلاشى في يوم')}</small></button>
        ${live.map(t => `<button class="tr-tile${t.mine ? ' mine' : ''}" data-tr-open="${t.id}" style="--age:${ageOf(t).toFixed(2)}">
          <span class="tr-pic">${pics[t.id] ? `<img src="${pics[t.id]}" alt="">` : ''}<i class="tr-sand"></i>${t.adds ? `<em>${t.mine ? L(`+${t.adds} side`, `+${t.adds} زاوية`) : L('2 sides', 'زاويتان')}</em>` : ''}</span>
          <b>${esc(t.mine ? L('You', 'أنت') : (t.name || L('A friend', 'صديق')))}</b><small>${esc(left(t))}</small></button>`).join('')}
        ${kept.map(t => `<button class="tr-tile kept" data-tr-open="${t.id}"><span class="tr-pic">${pics[t.id] ? `<img src="${pics[t.id]}" alt="">` : ''}</span><b>${L('Kept', 'محفوظ')}</b><small>${L('for you two', 'لكما')}</small></button>`).join('')}
      </div>
      ${live.length ? '' : `<p class="tr-none">${L('Nothing here yet. A trace is a picture for your friends that the sand takes back tomorrow.', 'لا شيء بعد. الأثر صورة لأصحابك يستعيدها الرمل غدًا.')}</p>`}`;
  }
  // one handler for the strip, so a redraw of the home never loses it
  document.addEventListener('click', e => {
    const n = e.target.closest('#tr-strip [data-tr-new]'), o = e.target.closest('#tr-strip [data-tr-open]');
    if (n && window.openCamera) openCamera({trace: true}); else if (o) open(o.dataset.trOpen);
  });

  // ---------- the viewer ----------
  async function open(id) {
    const t = list.find(x => x.id === id) || {}, full = await NASIB.traceGet(id).catch(() => null);
    if (!full) { toast(L('This trace has faded.', 'هذا الأثر تلاشى.')); refresh(); return; }
    pics[id] = full.image;
    const el = document.createElement('div'); el.className = 'tr-view'; el.setAttribute('translate', 'no'); el.setAttribute('role', 'dialog');
    const twin = full.adds.length ? full.adds[0] : null, mineAdd = full.adds.find(a => a.mine), kept = !!full.kept_with;
    el.innerHTML = `<div class="tr-stage ${twin ? 'two' : ''}"><img src="${full.image}" alt="">${twin ? `<img src="${twin.image}" alt="">` : ''}<canvas class="tr-cover"></canvas></div>
      <div class="tr-top"><button class="cm-x" data-tr-close aria-label="${L('Close', 'إغلاق')}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <div class="tr-who"><b>${esc(full.mine ? L('Your trace', 'أثرك') : (t.name || L('A friend', 'صديق')))}${twin ? ` · ${esc(twin.mine ? L('you', 'أنت') : twin.name || '')}` : ''}</b>
        <span class="mono">${esc([t.tag ? placeName(t.tag) : '', t.verified_place ? L('SEALED VISIT', 'زيارة مختومة') : '', kept ? L('KEPT FOR YOU TWO', 'محفوظ لكما') : left({expires_at: full.expires_at})].filter(Boolean).join(' · '))}</span></div>
        <a class="cm-998" href="tel:998">998</a></div>
      <div class="tr-foot">${full.caption ? `<p dir="auto">${esc(full.caption)}</p>` : ''}${twin && twin.caption ? `<p dir="auto" class="tr-2">${esc(twin.caption)}</p>` : ''}
        <div class="tr-acts">
          ${!kept ? `<button class="tr-clear" data-tr-clear>${L('Clear the sand', 'أزح الرمل')}</button>` : ''}
          ${!full.mine && !mineAdd && !kept ? `<button class="tr-main" data-tr-side>${L('Add your side', 'أضف زاويتك')}</button>` : ''}
          ${twin && !kept && (full.mine || twin.mine) ? ((full.mine ? twin.keep_owner : twin.keep_adder) ? `<span class="tr-wait">${L('You chose Keep. Waiting for them.', 'اخترت الحفظ. بانتظاره.')}</span>` : `<button class="tr-main" data-tr-keep="${twin.id}">${L('Keep this memory', 'احفظ هذه الذكرى')}</button>`) : ''}
          ${full.mine ? `<button class="tr-del" data-tr-del>${L('Remove', 'احذف')}</button>` : ''}
        </div>
        ${twin && !kept ? `<p class="tr-note">${L('If you both choose Keep, the two pictures stay, for the two of you only. Otherwise they fade with the trace.', 'إن اخترتما الحفظ، تبقى الصورتان لكما فقط. وإلا تتلاشيان مع الأثر.')}</p>` : ''}</div>`;
    $('.app').appendChild(el);
    // the sand over it, and a finger that brushes it away
    const cv = el.querySelector('.tr-cover'), st = el.querySelector('.tr-stage'), w = st.clientWidth, h = st.clientHeight;
    cv.width = w; cv.height = h;
    if (!kept) { cv.getContext('2d').drawImage(sand(w, h, ageOf({expires_at: full.expires_at}), id.charCodeAt(0) * 97), 0, 0); }
    const g = cv.getContext('2d'); let down = false;
    const brush = e => { const r = cv.getBoundingClientRect(); g.save(); g.globalCompositeOperation = 'destination-out'; const gr = g.createRadialGradient(e.clientX - r.left, e.clientY - r.top, 4, e.clientX - r.left, e.clientY - r.top, 46);
      gr.addColorStop(0, 'rgba(0,0,0,.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(e.clientX - r.left - 46, e.clientY - r.top - 46, 92, 92); g.restore(); };
    cv.onpointerdown = e => { down = true; cv.setPointerCapture(e.pointerId); brush(e); };
    cv.onpointermove = e => { if (down) brush(e); };
    cv.onpointerup = cv.onpointercancel = () => down = false;
    const close = () => el.parentNode && el.parentNode.removeChild(el);
    el.querySelector('[data-tr-close]').onclick = close;
    const clr = el.querySelector('[data-tr-clear]'); if (clr) clr.onclick = () => { cv.style.transition = 'opacity .8s'; cv.style.opacity = 0; };
    const side = el.querySelector('[data-tr-side]'); if (side) side.onclick = () => { close(); openCamera({addTo: id}); };
    const keep = el.querySelector('[data-tr-keep]'); if (keep) keep.onclick = async () => { try { const r = await NASIB.traceKeep(keep.dataset.trKeep); toast(r.kept ? L('Kept for the two of you.', 'محفوظة لكما.') : L('Kept on your side. If they keep it too, it stays.', 'حفظتها من جهتك. إن حفظها هو أيضًا، تبقى.')); close(); refresh(); } catch (e) { toast(e.message); } };
    const del = el.querySelector('[data-tr-del]'); if (del) del.onclick = async () => { await NASIB.traceDelete(id); delete pics[id]; close(); toast(L('Removed', 'حُذف')); refresh(); };
  }

  // ---------- publishing from the camera ----------
  function small(canvas) { const c = document.createElement('canvas'); c.width = 720; c.height = 1280; c.getContext('2d').drawImage(canvas, 0, 0, 720, 1280); return c.toDataURL('image/jpeg', .78); }
  async function post(canvas, o = {}) {
    let sess = null;
    if (o.mystery) { try { const m = await NASIB.storyMe(); const s = (m.sessions || []).find(x => ['active', 'solved', 'reunited'].includes(x.status)); sess = s ? s.id : null; } catch {} }
    const r = await NASIB.tracePost(small(canvas), o.cap || '', o.tag || null, sess, o.who || null);
    pics[r.id] = null; await refresh(); return r;
  }
  async function addSide(id, canvas, cap) { await NASIB.traceAdd(id, small(canvas), cap || ''); await refresh(); }
  async function friends() { try { await NASIB.init(); return await NASIB.friends(); } catch { return []; } }

  window.ATHAR_TRACES = {refresh, open, post, addSide, friends, sand, get list() { return list; }};
  // keep the strip fresh: on start, when the server is ready, and as the sand moves
  if (ready()) { NASIB.on(() => { if ($('#tr-strip') && !$('#tr-strip').children.length) refresh(); }); }
  setTimeout(refresh, 1500); setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 120000);
})();
