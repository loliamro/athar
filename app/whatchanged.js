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
  let at = 0, misses = 0, found = 0, done = false;
  function round() {
    const r = ROUNDS[at]; misses = 0; done = false;
    window.openSheet(`<div class="wc"><span class="mono">${L('EXAMPLE ROUND', 'جولة مثال')} ${at + 1}/${ROUNDS.length} · ${L('ONE THING WAS ADDED', 'أُضيف شيء واحد')}</span>
      <h3 dir="auto">${L('What changed?', 'ما الذي تغيّر؟')}</h3>
      <div class="pic"><span>${L('BEFORE', 'قبل')}</span><img src="${r.img}" alt="${L('The photograph as it was', 'الصورة كما كانت')}"></div>
      <div class="pic"><span>${L('NOW · TAP IT', 'الآن · المس التغيير')}</span><canvas id="wc-c" aria-label="${L('The same photograph. Tap the change.', 'الصورة نفسها. المس التغيير.')}"></canvas></div>
      <p class="fb" id="wc-fb">${L('The second photograph has one new thing in it. Tap where it is.', 'في الصورة الثانية شيء جديد. المس مكانه.')}</p>
      <p class="fine">${L('The Athar team added the object to the second copy. The photograph itself is a licensed photograph of Al Dhafra.', 'فريق أثر أضاف الشيء إلى النسخة الثانية. والصورة نفسها صورة مرخّصة للظفرة.')}</p>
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
    $('#wc-hint').onclick = () => { $('#wc-fb').textContent = L(r.hint[0], r.hint[1]); };
    $('#wc-close').onclick = () => window.closeSheet();
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-wc-open]') && !e.target.closest('.sheet')) { at = 0; found = 0; round(); } });
  window.openWhatChanged = () => { at = 0; found = 0; round(); };
})();
