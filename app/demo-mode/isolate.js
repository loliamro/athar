// Demo Mode, part 1 of 4: isolation. This is the FIRST script on the page, so everything after it is already isolated.
//
// Demo Mode is on for ONE browser tab only (a flag in sessionStorage). While it is on, in that tab:
//   * localStorage and sessionStorage are replaced by a private store. The real localStorage is never read or written,
//     so your own Athar cannot be changed or lost, even if the tab crashes. Closing the tab ends the demo.
//   * the app's IndexedDB ('athar': photos, keys) is opened under a separate demo name and deleted on exit.
//   * requests to the Athar server are refused here, before they leave the phone (ATHAR_DM.blocked lists them).
// While it is off, this file only offers ATHAR_DM.start() and changes nothing else.
(() => {
  const FLAG = 'athar.demoMode', PRE = 'athar-dm::', DB = 'athar', DBPRE = 'athar.demo-mode.';
  let tab = null; try { tab = window.sessionStorage; } catch { /* storage switched off: no Demo Mode */ }
  const q = new URLSearchParams(location.search);
  const page = location.pathname;
  let flag = null; try { flag = JSON.parse(tab.getItem(FLAG)); } catch { /* not in Demo Mode */ }

  // remove every trace of a demo from this tab
  function wipe() {
    const ks = []; for (let i = 0; i < tab.length; i++) ks.push(tab.key(i));
    ks.filter(k => k.startsWith(PRE)).forEach(k => tab.removeItem(k));
  }
  function dropDb(name) { return new Promise(ok => { try { const r = realDelete(name); r.onsuccess = r.onerror = r.onblocked = () => ok(); setTimeout(ok, 1200); } catch { ok(); } }); }
  const realDelete = n => IDBFactory.prototype.deleteDatabase.call(indexedDB, n);
  // databases left by demo tabs that were closed without Exit
  async function sweep() { try { for (const d of await indexedDB.databases()) if (d.name && d.name.startsWith(DBPRE) && Date.now() - +d.name.slice(DBPRE.length).split('-')[0] > 12 * 3600e3) await dropDb(d.name); } catch { /* not supported: harmless */ } }

  const home = () => page.replace(/app\/business\.html$/, '');
  function start(kind, lang) {                                                  // there is one demonstration; old links to the two former kinds still open it
    let l = lang; try { l = l || localStorage.getItem('athar.lang') || 'en'; } catch { l = l || 'en'; }
    wipe();
    const f = {kind: 'guided', id: Date.now() + '-' + Math.random().toString(36).slice(2, 8)};
    tab.setItem(FLAG, JSON.stringify(f));
    const set = (k, v) => tab.setItem(PRE + 's:' + k, v);
    set('athar.demo', 'on'); set('athar.lang', l === 'ar' ? 'ar' : 'en'); set('biz.lang', l === 'ar' ? 'ar' : 'en');
    location.href = home() + '?nosplash';
  }
  async function exit() {
    wipe(); tab.removeItem(FLAG);
    if (flag) await dropDb(DBPRE + flag.id);
    location.href = home() + '?nosplash';
  }
  const DM = window.ATHAR_DM = {on: false, kind: null, start, exit, blocked: [], available: !!(tab && window.crypto && crypto.subtle && window.indexedDB)};

  if (!flag) {
    // a direct link: index.html?demomode=1, and &lang=ar
    if (q.has('demomode') && DM.available && window.top === window) start(q.get('demomode'), q.get('lang'));
    return;
  }

  // ---------- the private store ----------
  const mem = new Map();                                                       // used only if the tab's storage is full
  const SHARED = /^(athar\.(demo|lang$|registry$|localPlaces$)|biz\.|dm\.)/;      // everything else belongs to one player's phone
  const viewer = () => tab.getItem(PRE + 's:dm.viewer') === '2' ? '2' : '1';
  function store(ns) {
    const full = k => PRE + ns + (ns === 's:' && !SHARED.test(k) ? viewer() + ':' : '') + k;
    const keys = () => { const out = new Set(), all = [...mem.keys()]; for (let i = 0; i < tab.length; i++) all.push(tab.key(i));
      const own = ns === 's:' ? PRE + ns + viewer() + ':' : PRE + ns;
      all.forEach(k => { if (k.startsWith(own)) out.add(k.slice(own.length)); else if (ns === 's:' && k.startsWith(PRE + ns) && SHARED.test(k.slice((PRE + ns).length))) out.add(k.slice((PRE + ns).length)); });
      return [...out]; };
    const api = {
      getItem: k => { const f = full(String(k)); return mem.has(f) ? mem.get(f) : tab.getItem(f); },
      setItem: (k, v) => { const f = full(String(k)); try { tab.setItem(f, String(v)); mem.delete(f); } catch { mem.set(f, String(v)); } },
      removeItem: k => { const f = full(String(k)); mem.delete(f); tab.removeItem(f); },
      clear: () => keys().forEach(k => api.removeItem(k)),
      key: i => keys()[i] ?? null,
    };
    return new Proxy({}, {
      get: (t, k) => k in api ? api[k] : k === 'length' ? keys().length : typeof k === 'string' ? api.getItem(k) ?? undefined : undefined,
      set: (t, k, v) => { api.setItem(k, v); return true; },
      deleteProperty: (t, k) => { api.removeItem(k); return true; },
      has: (t, k) => k in api || api.getItem(k) !== null,
      ownKeys: () => keys(),
      getOwnPropertyDescriptor: (t, k) => { const v = typeof k === 'string' ? api.getItem(k) : null; return v === null ? undefined : {value: v, writable: true, enumerable: true, configurable: true}; },
    });
  }
  const local = store('s:'), session = store('t:');
  try {
    Object.defineProperty(window, 'localStorage', {value: local, configurable: true});
    Object.defineProperty(window, 'sessionStorage', {value: session, configurable: true});
  } catch { /* checked next */ }
  if (window.localStorage !== local || window.sessionStorage !== session) {     // this browser refuses: never run a demo on real data
    wipe(); tab.removeItem(FLAG); DM.available = false; return;
  }

  // ---------- the private database ----------
  const open = IDBFactory.prototype.open;
  IDBFactory.prototype.open = function (name, ...a) { return open.call(this, name === DB ? DBPRE + flag.id : name, ...a); };

  // ---------- the server is out of reach ----------
  const refuse = (url, method = 'GET') => {
    let u; try { u = new URL(url, location.href); } catch { return false; }
    const no = /(^|\.)supabase\.(co|in|net)$/.test(u.hostname) || (u.origin !== location.origin && !/^(GET|HEAD|OPTIONS)$/i.test(method) && /^http/.test(u.protocol));
    if (no) DM.blocked.push(method + ' ' + u.hostname + u.pathname);
    return no;
  };
  const f0 = window.fetch;
  window.fetch = function (r, o) { const url = r && r.url ? r.url : String(r), m = (o && o.method) || (r && r.method) || 'GET';
    return refuse(url, m) ? Promise.resolve(new Response('{"error":"demo mode"}', {status: 403, headers: {'content-type': 'application/json'}})) : f0.apply(window, arguments); };
  const x0 = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, url) { if (refuse(url, m)) throw new Error('Athar Demo Mode: the server is not used'); return x0.apply(this, arguments); };
  const W0 = window.WebSocket;
  if (W0) window.WebSocket = new Proxy(W0, {construct: (T, a) => { if (refuse(String(a[0]).replace(/^ws/, 'http'))) throw new Error('Athar Demo Mode: the server is not used'); return new T(...a); }});
  if (navigator.sendBeacon) { const b0 = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = (u, d) => refuse(u, 'POST') ? false : b0(u, d); }

  // the invitation link is not real here, so it is never put on the clipboard and no share sheet opens
  try { Object.defineProperty(navigator, 'clipboard', {value: {writeText: async () => {}, readText: async () => ''}, configurable: true}); } catch { /* the page falls back by itself */ }
  try { Object.defineProperty(navigator, 'share', {value: undefined, configurable: true}); } catch { /* same */ }

  Object.assign(DM, {on: true, kind: flag.kind, id: flag.id,
    setViewer: v => tab.setItem(PRE + 's:dm.viewer', v === '2' ? '2' : '1'),
    setKind(k) { flag.kind = DM.kind = k === 'free' ? 'free' : 'guided'; tab.setItem(FLAG, JSON.stringify(flag)); },
    clearPhones() { const ks = []; for (let i = 0; i < tab.length; i++) ks.push(tab.key(i)); ks.concat([...mem.keys()]).filter(k => /^athar-dm::(s:[12]:|t:)/.test(k)).forEach(k => { mem.delete(k); tab.removeItem(k); }); }});
  Object.defineProperty(DM, 'viewer', {get: viewer});
  local.setItem('athar.demo', 'on');                                            // even if something in the demo cleared its storage
  document.documentElement.classList.add('is-dm');
  sweep();
})();
