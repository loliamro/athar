// Demo Mode, part 4 of 4: the business portal (app/business.html), unchanged, on demonstration data.
// The Seal on this screen is the portal's own rotating code, signed with a sample key that exists only in this tab: a real Seal
// can come only from the shop's own phone. No number here is the shop's.
// Requests and visits come from what was just done in the demo. The seven earlier weeks are sample numbers, and the page says so.
(() => {
  const DM = window.ATHAR_DM; if (!DM || !DM.on || typeof NASIB === 'undefined') return;
  const AR = () => (typeof lang !== 'undefined' ? lang : localStorage.getItem('biz.lang')) === 'ar';
  const L = (en, ar) => AR() ? ar : en;
  let up = null; try { up = window.parent !== window && window.parent.ATHAR_DEMO_STATE ? window.parent : null; } catch { /* opened on its own */ }
  const own = (() => { try { return JSON.parse(localStorage.getItem('athar.demo.state')) || {}; } catch { return {}; } })();
  const D = () => up ? up.ATHAR_DEMO_STATE.get() : own;
  const save = () => up ? up.ATHAR_DEMO_STATE.emit() : localStorage.setItem('athar.demo.state', JSON.stringify(own));
  const FARM = 'demo-farm-liwa', now = () => new Date().toISOString();
  const who = u => up && up.ATHAR_DM_ENGINE ? up.ATHAR_DM_ENGINE.name(u) : L('A visitor', 'زائر');
  const visits = () => D().visits || [], asks = () => D().asks || [];
  const cfg = () => JSON.parse(localStorage.getItem('biz.nasib') || '{}');
  // sample weeks before today: visits, requests, AED marked paid. Demonstration numbers, not any real farm's.
  const SAMPLE = [[3, 1, 45], [5, 2, 90], [4, 1, 0], [8, 3, 165], [6, 2, 60], [9, 4, 210], [11, 5, 255]];
  const sum = k => SAMPLE.reduce((t, r) => t + r[k], 0), sales = () => asks().reduce((t, a) => t + (+a.sale_aed || 0), 0);
  const api = {
    async init() { this.ready = true; return this; },
    async registerPlace(p) { return p; },
    async myPlaces() { return [{id: FARM, menu: cfg().menu || [], twin: D().twin || null}]; },
    async hostAsks() { return asks().map(a => ({...a, fromName: who(a.from_user), forName: a.for_user ? who(a.for_user) : who(a.from_user)})); },
    async hostAnswer(id, status, note, sale) { const a = asks().find(x => x.id === id); if (a) { a.status = status; if (note) a.host_note = note; if (sale != null) a.sale_aed = sale; } save(); return a; },
    async postUpdate(place_id, kind, text, ends_at) { const u = {id: 'u' + Date.now(), place_id: FARM, kind, text, ends_at: ends_at || null, created_at: now()}; (D().updates = D().updates || []).unshift(u); save(); return u; },
    async metrics() { const v = visits(), n = new Set(v.map(x => x.user_id)).size, m = (D().moments || []);
      return {visits: sum(0) + v.length, visitors: 31 + n, repeat_visitors: 6, off_season_visits: 9, moments_shared: m.length, people_reached: m.length, requests: sum(1) + asks().length, fulfilled: 14 + asks().filter(a => a.status === 'fulfilled').length, confirmed_sales: 13 + asks().filter(a => a.sale_aed != null).length, sales_aed: sum(2) + sales(), new_customers: 4}; },
    async hostWeekly() { const mon = new Date(); mon.setHours(12, 0, 0, 0); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7);
      const wk = k => { const d = new Date(mon); d.setDate(d.getDate() - 7 * k); return d.toISOString().slice(0, 10); };
      return [...SAMPLE.map((r, i) => ({week: wk(SAMPLE.length - i), visits: r[0], requests: r[1], sales_aed: r[2]})), {week: wk(0), visits: visits().length, requests: asks().length, sales_aed: sales()}]; },
    async storyHosts() { const s = D().story; return [s || {place_id: FARM, on_air: true, spring_open: false, per_day: 10, fragment: L('We are pleased to support the project because of its benefit to local businesses in Al Dhafra. (19 December 2026, our translation)', 'يسعدنا دعم المشروع لما فيه من فائدة للمحلات المحلية في منطقة الظفرة. (١٩ ديسمبر ٢٠٢٦)'), product: null, product_aed: null}]; },
    async hostStory(place_id, h) { D().story = {...h, place_id: FARM}; save(); return D().story; },
    async hostStoryMetrics() { const s = (D().sessions || []); return {chapters: s.length, people_in_person: s.some(x => x.reunion === 'together') ? 2 : 0, spring_in_person: 0, buried_here: (D().caches || []).length, found_here: (D().caches || []).filter(c => c.found_by).length, product_requests: asks().filter(a => a.item_id === 'story').length, product_sales: 0, product_sales_aed: 0}; },
    async hostHasVoice() { return !!D().voice; }, async hostSetVoice(p, a) { D().voice = a || ''; save(); },
    async memory() { return D().memory || []; },
    async proposeMemory(place_id, kind, text, season) { const m = {id: 'm' + Date.now(), place_id: FARM, kind, text, season: season || null, approved: true, created_at: now()}; (D().memory = D().memory || []).unshift(m); save(); return m; },
    async approveMemory(id, ok) { const l = D().memory || [], m = l.find(x => x.id === id); if (ok && m) m.approved = true; else D().memory = l.filter(x => x.id !== id); save(); return m; },
    async twinOf() { return {id: FARM, name: 'Al Khairat House', twin: D().twin || null}; },
    async saveTwin(id, twin) { D().twin = twin; save(); return {twin}; },
  };
  // nothing else may reach for the server
  for (const k of Object.keys(NASIB)) if (typeof NASIB[k] === 'function' && !(k in api) && k !== 'on') NASIB[k] = async () => (/s$/.test(k) ? [] : null);
  for (const [k, v] of Object.entries(api)) Object.defineProperty(NASIB, k, {value: v, writable: true, configurable: true});

  // the label, always on screen, and the one sentence that would not be true here
  addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('div'); b.className = 'dm-host'; b.setAttribute('role', 'note'); document.body.prepend(b);
    const st = document.createElement('style');
    st.textContent = '.dm-host{position:sticky;top:0;z-index:70;background:#F3C43D;color:#191919;font-weight:700;font-size:12.5px;line-height:1.35;padding:7px 14px;text-align:center}.dm-host+*{position:relative}.dm-host a{color:inherit;margin-inline-start:8px}#sheet{top:0}#sheet .in{max-height:calc(100% - 46px)}';
    document.head.append(st);
    const paint = () => { const t = L('SAMPLE CODE · A real Seal can only come from the shop’s own phone. All numbers here are samples.', 'رمز نموذجي · الختم الحقيقي لا يصدر إلا من هاتف المحل نفسه. وكل الأرقام هنا للمثال.');
      if (b.dataset.t !== t) { b.dataset.t = t; b.textContent = t; if (!up) { const a = document.createElement('a'); a.href = '../index.html?nosplash'; a.textContent = L('Back to Athar', 'ارجع لأثر'); b.append(a); } }
      document.querySelectorAll('#sheet-in p, #nasib-host p').forEach(p => { if (/^(Counted from real|محسوبة من)/.test(p.textContent.trim())) p.textContent = L('In real use these are counted only from verified Seal scans, requests and sales the owner marked paid. Here they are demonstration data.', 'في الاستخدام الحقيقي تُحسب فقط من مسح الختم الموثّق والطلبات والمبيعات المدفوعة. وهنا هي بيانات للعرض.'); }); };
    paint(); new MutationObserver(paint).observe(document.querySelector('.wrap').parentNode, {childList: true, subtree: true});
  });
})();
