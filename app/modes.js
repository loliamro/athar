// Investigation / Community. One app, two modes. The switch sits under every masthead; the bottom bar follows the mode.
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const L = (en, ar) => (document.documentElement.lang === 'ar' ? ar : en);
  const INV = ['walk', 'evidence', 'atlas'], COM = ['feed', 'msgs'];
  let mode = localStorage.getItem('athar.mode') === 'com' ? 'com' : 'inv';   // new people start in Investigation
  const last = {inv: 'walk', com: 'feed'}, scroll = {};
  let cur = 'walk';

  const NAV = {
    inv: [['walk', 'العب', 'Play'], ['atlas', 'الأماكن', 'Places'], ['me', 'الملف الشخصي', 'Profile']],
    com: [['feed', 'لك', 'For You'], ['people', 'الأصدقاء', 'Friends'], ['create', 'أنشئ', 'Create'], ['msgs', 'الرسائل', 'Messages']]
  };
  function bar() {
    return `<div class="modebar" role="group" aria-label="Mode">
      <button data-mode="inv" aria-pressed="${mode === 'inv'}"><b lang="ar">التحقيق</b><span class="en">INVESTIGATION</span></button>
      <button data-mode="com" aria-pressed="${mode === 'com'}"><b lang="ar">المجتمع</b><span class="en">COMMUNITY</span></button></div>`;
  }
  function injectBars() {
    $$('.view').forEach(v => { if (v.querySelector('.modebar')) return; const m = v.querySelector('.mast'); if (m) m.insertAdjacentHTML('afterend', bar()); });
  }
  function paintBars() { $$('.modebar button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode))); document.body.classList.toggle('mode-inv', mode === 'inv'); document.body.classList.toggle('mode-com', mode === 'com'); }
  function paintNav() {
    const nav = $('.nav'); nav.classList.toggle('m3', NAV[mode].length === 3); nav.classList.toggle('m4', NAV[mode].length === 4);
    const PARENT = {evidence: 'walk'};   // the journal belongs to Play
    nav.innerHTML = NAV[mode].map(([id, ar, en]) => {
      const on = id === (PARENT[cur] || cur);
      if (id === 'create') return `<button class="trace" data-go="post" aria-label="Create"><b lang="ar">+ ${ar}</b><i class="en">${en}</i></button>`;
      return `<button class="${on ? 'on' : ''}" data-view="${id}"><b lang="ar">${ar}</b><i class="en">${en}</i></button>`;
    }).join('');
    $$('.nav [data-view]').forEach(b => b.onclick = () => window.show(b.dataset.view));
  }
  const baseShow = window.show;
  window.show = function (v) {
    const prev = $('.view.on'); if (prev) scroll[prev.id] = prev.scrollTop;
    if (INV.includes(v)) mode = 'inv'; else if (COM.includes(v)) mode = 'com';
    baseShow(v); cur = v; if (v === 'msgs' && window.msgsRender) window.msgsRender();
    if (v !== 'me') last[mode] = v;
    localStorage.setItem('athar.mode', mode);
    paintBars(); paintNav();
    const el = $('#v-' + v); if (el && scroll[el.id]) el.scrollTop = scroll[el.id];
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-mode]'); if (!b || e.target.closest('.sheet')) return;
    const m = b.dataset.mode; if (m === mode && cur !== 'me' && cur !== 'people') return;
    mode = m; window.show(last[m]);
  });
  window.ATHAR_MODE = {get: () => mode, set: m => { mode = m; window.show(last[m]); }};
  // a language button in every header (it used to live only in Profile)
  function injectLang() {
    $$('.view .mast-r').forEach(r => { if (r.querySelector('#langbtn') || r.querySelector('.lang-quick')) return;
      const b = document.createElement('button'); b.className = 'chip-btn lang-quick'; b.type = 'button'; b.setAttribute('aria-label', 'Language'); r.insertBefore(b, r.firstChild); });
    paintLang();
  }
  const curLang = () => document.documentElement.lang === 'ar' ? 'ar' : 'en';
  function paintLang() { $$('.lang-quick').forEach(b => b.textContent = curLang() === 'ar' ? 'EN' : 'عربي'); }
  document.addEventListener('click', e => { const b = e.target.closest('.lang-quick'); if (b && window.setLang) { window.setLang(curLang() === 'ar' ? 'en' : 'ar'); paintLang(); tidy(); } });
  // in Arabic, an editorial pair's English half is hidden unless it was translated (so a screen never mixes the two)
  function tidy() {
    const ar = curLang() === 'ar';
    $$('.section-h .mono, .issue span:not([lang])').forEach(m => { const latin = /[A-Za-z]{3}/.test(m.textContent); m.classList.toggle('en-only', ar && latin); });
    paintLang();
  }
  let tt = 0; new MutationObserver(() => { clearTimeout(tt); tt = setTimeout(tidy, 120); }).observe($('#app'), {childList: true, subtree: true});
  injectBars(); injectLang(); paintBars(); paintNav(); tidy();
  if (mode === 'com') window.show('feed');
})();
