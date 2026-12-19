// WHAT CHANGED? (ما الذي تغيّر؟): a quick spot-the-difference inside Investigation, not a new destination.
// Two copies of one real photograph of Al Dhafra. In the second one the Athar team ADDED a single drawn object.
// Tap where you think it is. One answer per tap, a hint after two misses. Example rounds, kept on this phone, no grains.
(function () {
  const $ = s => document.querySelector(s);
  const L = (en, ar) => (document.documentElement.lang === 'ar' ? ar : en);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const D = 'assets/photo-plain/dhafra/';
  const ROUNDS = [
    {img: D + 'liwa-fort-road.jpg', x: .31, y: .9, obj: 'dallah', name: ['a coffee pot (dallah)', 'دلّة قهوة'], hint: ['Look at the edge of the road.', 'شوف حافة الطريق.']},
    {img: D + 'dune-sunset-walker.jpg', x: .27, y: .56, obj: 'walker', name: ['a second walker', 'ماشٍ ثانٍ'], hint: ['Follow the line of the ridge.', 'تتبّع خط القمة.']},
    {img: D + 'date-grove-aerial.jpg', x: .72, y: .38, obj: 'flag', name: ['a red flag', 'علم أحمر'], hint: ['Between the rows of palms.', 'بين صفوف النخيل.']}
  ];
  function drawObj(g, o, cx, cy, u) {   // u = unit size in pixels
    g.save(); g.translate(cx, cy); g.fillStyle = '#191919'; g.strokeStyle = '#F5EFE3'; g.lineWidth = u * .08; g.lineJoin = 'round';
    if (o === 'dallah') { g.beginPath(); g.moveTo(-u * .5, u * .5); g.lineTo(-u * .35, -u * .1); g.lineTo(u * .35, -u * .1); g.lineTo(u * .5, u * .5); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-u * .2, -u * .1); g.lineTo(0, -u * .5); g.lineTo(u * .2, -u * .1); g.fill(); g.stroke(); g.beginPath(); g.moveTo(u * .35, u * .05); g.quadraticCurveTo(u * .75, u * .1, u * .5, u * .5); g.stroke(); }
    else if (o === 'walker') { g.beginPath(); g.arc(0, -u * .5, u * .16, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-u * .2, u * .6); g.lineTo(-u * .12, -u * .3); g.lineTo(u * .12, -u * .3); g.lineTo(u * .2, u * .6); g.closePath(); g.fill(); g.stroke(); }
    else { g.beginPath(); g.moveTo(0, u * .6); g.lineTo(0, -u * .6); g.stroke(); g.fillStyle = '#ED432B'; g.beginPath(); g.moveTo(0, -u * .6); g.lineTo(u * .6, -u * .38); g.lineTo(0, -u * .16); g.closePath(); g.fill(); g.stroke(); }
    g.restore();
  }
  // second hint: a wide dashed circle around the area, not on the object itself
  function ring(cv, x, y) { const g = cv.getContext('2d'); g.save(); g.strokeStyle = '#F3C43D'; g.lineWidth = cv.width * .008; g.setLineDash([cv.width * .03, cv.width * .02]); g.beginPath(); g.arc(x * cv.width, y * cv.height, cv.width * .2, 0, 7); g.stroke(); g.restore(); }
  let at = 0, misses = 0, found = 0, done = false;
  function round() {
    const r = ROUNDS[at]; misses = 0; done = false;
    window.openSheet(`<div class="wc"><span class="mono">${L('EXAMPLE ROUND', 'جولة تجريبية')} ${at + 1}/${ROUNDS.length} · ${L('ONE THING WAS ADDED', 'أُضيف شيء واحد')}</span>
      <h3 dir="auto">${L('What changed?', 'ما الذي تغيّر؟')}</h3>
      <div class="pic"><span>${L('BEFORE', 'قبل')}</span><img src="${r.img}" alt="${L('The photograph as it was', 'الصورة كما كانت')}"></div>
      <div class="pic"><span>${L('NOW · TAP IT', 'الآن · المس التغيير')}</span><canvas id="wc-c" aria-label="${L('The same photograph. Tap the change.', 'الصورة نفسها. المس التغيير.')}"></canvas></div>
      <p class="fb" id="wc-fb">${L('Compare the two photographs. The second one has one new thing in it. Tap where it is. Stuck? Tap Hint, twice for more.', 'قارن بين الصورتين. في الثانية شيء جديد واحد. المس مكانه. علقت؟ اضغط «تلميح»، ومرتين لتلميح أوضح.')}</p>
      <p class="fine">${L('The Athar team added the object to the second copy. The photograph itself is a licensed photograph of Al Dhafra.', 'أضاف فريق أثر هذا الشيء إلى النسخة الثانية. أما الصورة نفسها فمرخّصة وهي من الظفرة.')}</p>
      <div class="row"><button class="btn soft" id="wc-hint">${L('Hint', 'تلميح')}</button><button class="btn soft" id="wc-close">${L('Close', 'إغلاق')}</button></div></div>`);
    const cv = $('#wc-c'), im = new Image(); im.onload = () => {
      cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
      drawObj(g, r.obj, r.x * cv.width, r.y * cv.height, cv.width * .075); cv._base = g.getImageData(0, 0, cv.width, cv.height);
    }; im.src = r.img;
    cv.addEventListener('click', e => {
      if (done) return; const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      const hit = Math.hypot((x - r.x) * cv.width, (y - r.y) * cv.height) < cv.width * .08;
      const fb = $('#wc-fb'), g = cv.getContext('2d');
      if (hit) { done = true; found++; g.strokeStyle = '#ED432B'; g.lineWidth = cv.width * .01; g.beginPath(); g.arc(r.x * cv.width, r.y * cv.height, cv.width * .08, 0, 7); g.stroke();
        fb.textContent = L(`Found it: ${r.name[0]} was added.`, `لقيتها: أُضيفت ${r.name[1]}.`);
        const next = document.createElement('button'); next.className = 'btn clay'; next.id = 'wc-next';
        next.textContent = at + 1 < ROUNDS.length ? L('Next photograph →', 'الصورة التالية ←') : L('Finish', 'إنهاء'); fb.after(next);
        next.onclick = () => { if (at + 1 < ROUNDS.length) { at++; round(); } else { $('#sheet-in .wc').innerHTML = `<h3>${L(`${found} of ${ROUNDS.length} found`, `لقيت ${found} من ${ROUNDS.length}`)}</h3><p class="fb">${L('Good eyes. Back to the case when you are ready.', 'عيونك حلوة. ارجع للقضية متى ما جهزت.')}</p><button class="btn clay" id="wc-close">${L('Back to the case', 'ارجع للقضية')}</button>`; at = 0; found = 0; $('#wc-close').onclick = () => window.closeSheet(); } };
      } else { misses++; fb.textContent = misses >= 2 ? L('Not there. Try the hint.', 'مو هنا. جرّب التلميح.') : L('Not there. Look again.', 'مو هنا. دقّق مرة ثانية.'); }
    });
    let hn = 0;
    $('#wc-hint').onclick = () => { hn++; $('#wc-fb').textContent = hn < 2 ? L(r.hint[0], r.hint[1]) : L('Look inside the dashed circle.', 'دقّق داخل الدائرة المتقطعة.');
      if (hn >= 2) ring(cv, r.x, r.y); };
    $('#wc-close').onclick = () => window.closeSheet();
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-wc-open]') && !e.target.closest('.sheet')) { at = 0; found = 0; round(); } });
  window.openWhatChanged = () => { at = 0; found = 0; round(); };
  // ---- inside the case: look closer at the scene. One thing was added to the second photograph; it belongs to the trade of
  // the one suspect nobody vouches for. Finding it is the last step before the accusation.
  const TRADE = {
    1: {en: 'a brass compass', ar: 'بوصلة نحاسية', who: ['the navigator', 'الملّاح']},
    2: {en: 'a spool of red thread', ar: 'بكرة خيط أحمر', who: ['the weaver', 'الحائكة']},
    3: {en: 'a palm-pruning knife', ar: 'سكين تقليم النخل', who: ['the farmer', 'المزارع']},
    4: {en: 'a falconer’s glove', ar: 'قفاز صقّار', who: ['the falconer', 'الصقّار']},
    5: {en: 'a boat ticket', ar: 'تذكرة مركب', who: ['the buyer from the boat', 'المشتري من المركب']}
  };
  function glyph(g, n, cx, cy, u) {
    g.save(); g.translate(cx, cy); g.fillStyle = '#191919'; g.strokeStyle = '#F5EFE3'; g.lineWidth = u * .08; g.lineJoin = 'round';
    if (n === 1) { g.beginPath(); g.arc(0, 0, u * .5, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ED432B'; g.beginPath(); g.moveTo(0, -u * .38); g.lineTo(u * .12, 0); g.lineTo(-u * .12, 0); g.fill(); }
    else if (n === 2) { g.fillRect(-u * .3, -u * .5, u * .6, u); g.strokeRect(-u * .3, -u * .5, u * .6, u); g.fillStyle = '#ED432B'; g.fillRect(-u * .3, -u * .2, u * .6, u * .4); }
    else if (n === 3) { g.beginPath(); g.moveTo(-u * .5, u * .5); g.quadraticCurveTo(-u * .4, -u * .5, u * .5, -u * .4); g.quadraticCurveTo(0, -u * .1, -u * .3, u * .5); g.closePath(); g.fill(); g.stroke(); }
    else if (n === 4) { g.beginPath(); g.moveTo(-u * .35, u * .5); g.lineTo(-u * .35, -u * .1); g.lineTo(-u * .2, -u * .5); g.lineTo(0, -u * .1); g.lineTo(u * .2, -u * .5); g.lineTo(u * .35, -u * .1); g.lineTo(u * .35, u * .5); g.closePath(); g.fill(); g.stroke(); }
    else { g.beginPath(); g.moveTo(-u * .6, -u * .3); g.lineTo(u * .6, -u * .3); g.lineTo(u * .6, u * .3); g.lineTo(-u * .6, u * .3); g.closePath(); g.fillStyle = '#F3C43D'; g.fill(); g.strokeStyle = '#191919'; g.stroke(); g.fillStyle = '#191919'; g.fillRect(-u * .4, -u * .08, u * .8, u * .06); }
    g.restore();
  }
  window.openScene = (n, onDone) => {
    const t = TRADE[n] || TRADE[3], px = [.22, .7, .45, .78, .3][(n - 1) % 5], py = [.74, .66, .8, .72, .62][(n - 1) % 5], img = D + 'liwa-oasis-palms-view.jpg';
    let miss = 0, done = false;
    window.openSheet(`<div class="wc"><span class="mono">${L('THE SCENE · ONE THING WAS ADDED', 'المشهد · أُضيف شيء واحد')}</span>
      <h3 dir="auto">${L('The empty box under the palms', 'الصندوق الفارغ تحت النخيل')}</h3>
      <div class="pic"><span>${L('BEFORE', 'قبل')}</span><img src="${img}" alt=""></div>
      <div class="pic"><span>${L('AFTER · TAP WHAT IS NEW', 'بعد · المس الجديد')}</span><canvas id="wc-c" aria-label="${L('The same scene. Tap the new object.', 'المشهد نفسه. المس الشيء الجديد.')}"></canvas></div>
      <p class="fb" id="wc-fb">${L('Something was left behind at the scene. Tap it.', 'تُرك شيء في المشهد. المسه.')}</p>
      <p class="fine">${L('Fiction: the Athar team added the object to the second copy of a licensed photograph of the Liwa oasis.', 'من الخيال: أضاف فريق أثر الشيء إلى النسخة الثانية من صورة مرخّصة لواحة ليوا.')}</p>
      <div class="row"><button class="btn soft" id="wc-hint">${L('Hint', 'تلميح')}</button><button class="btn soft" id="wc-close">${L('Not now', 'ليس الآن')}</button></div></div>`);
    const cv = $('#wc-c'), im = new Image(); im.onload = () => { cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); glyph(g, n, px * cv.width, py * cv.height, cv.width * .06); }; im.src = img;
    cv.addEventListener('click', e => { if (done) return; const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      const fb = $('#wc-fb');
      if (Math.hypot((x - px) * cv.width, (y - py) * cv.height) < cv.width * .08) { done = true; const g = cv.getContext('2d'); g.strokeStyle = '#ED432B'; g.lineWidth = cv.width * .01; g.beginPath(); g.arc(px * cv.width, py * cv.height, cv.width * .075, 0, 7); g.stroke();
        fb.textContent = L(`${t.en[0].toUpperCase() + t.en.slice(1)}. It belongs to ${t.who[0]}’s trade.`, `${t.ar}. من أدوات مهنة ${t.who[1]}.`);
        const nx = document.createElement('button'); nx.className = 'btn clay'; nx.textContent = L('Back to the case →', 'ارجع للقضية ←'); fb.after(nx); nx.onclick = () => { window.closeSheet(); onDone && onDone(); }; }
      else { miss++; fb.textContent = miss >= 2 ? L('Not there. Try the hint.', 'مو هنا. جرّب التلميح.') : L('Not there. Look again.', 'مو هنا. دقّق مرة ثانية.'); } });
    let hn = 0;
    $('#wc-hint').onclick = () => { hn++; $('#wc-fb').textContent = hn < 2 ? L('Look among the palm trunks, low in the picture.', 'دقّق بين جذوع النخل، في أسفل الصورة.') : L('Look inside the dashed circle.', 'دقّق داخل الدائرة المتقطعة.');
      if (hn >= 2) ring(cv, px, py); };
    $('#wc-close').onclick = () => { window.closeSheet(); window.storyOpen && storyOpen(); };
  };

})();
