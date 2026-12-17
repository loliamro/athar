// The demo guide: a small bar that walks a judge through the whole of Athar in the real screens.
// Each step says one thing and, where the real world would need another person or a trip, offers one action that
// stands in for it (a scripted friend, travelling to the farm, the farmer, the Seal scan). Everything else the judge
// does with their own hands. Only loaded in demo mode (app/demo.js).
(() => {
  if (!window.ATHAR_DEMO || !ATHAR_DEMO.on) return;
  const AR = () => typeof LANG !== 'undefined' && LANG === 'ar';
  const L = (en, ar) => AR() ? ar : en;
  const $ = s => document.querySelector(s);
  const DS = window.ATHAR_DEMO_STATE;
  const sid = () => { const s = DS.get().sessions[0]; return s && s.id; };
  const refresh = async () => { if (window.storyRefresh) await storyRefresh(); };
  const toStory = async () => { closeSheet(); show('walk'); $('#v-walk').scrollTop = 0; await refresh(); };
  const openCase = async () => { await toStory(); if (window.storyOpen) storyOpen(); };

  const STEPS = [
    {t: L('Welcome to the demo', 'أهلًا في التجربة'), g: L('This is the real app. Nothing you do here reaches real people, farms or rewards. Salem, the farmer and the companion are scripted.', 'هذا التطبيق الحقيقي. لا شيء تفعله هنا يصل لأشخاص أو مزارع أو مكافآت حقيقية. سالم والمزارع والرفيق مُعدّون مسبقًا.')},
    {t: L('The community', 'المجتمع'), g: L('Scroll to شو صاير؟ and open a story: tap to go on, hold to pause, swipe to the next person.', 'انزل إلى «شو صاير؟» وافتح قصة: اضغط للتقدّم، اضغط مطوّلًا للإيقاف، اسحب للشخص التالي.'),
      a: [L('Show me', 'أرني'), () => { closeSheet(); show('walk'); const s = $('#tr-strip'); if (s) s.scrollIntoView({behavior: 'smooth'}); }]},
    {t: L('Your story', 'قصتك'), g: L('Use a demo photo, choose a place, a filter and a stamp, then Leave the trace. It appears in your own circle.', 'استخدم صورة تجريبية، اختر مكانًا وفلترًا وختمًا، ثم اترك الأثر. ستظهر في دائرتك.'),
      a: [L('Open the camera', 'افتح الكاميرا'), () => { closeSheet(); openCamera({trace: true}); }]},
    {t: L('The mystery', 'اللغز'), g: L('Who took the star charts? You hold half the evidence. Tap Invite a friend: Salem (demo) will open your link.', 'من أخذ خرائط النجوم؟ معك نصف الأدلة. اضغط «ادعُ صديقًا»: سالم (تجريبي) سيفتح رابطك.'),
      a: [L('Go to the story', 'اذهب للقصة'), toStory]},
    {t: L('Your half', 'نصفك'), g: L('Open the case. Your two papers clear two suspects. Salem holds the other two.', 'افتح القضية. ورقتاك تبرّئان اثنين. ومع سالم الاثنان الآخران.'),
      a: [L('Open the case', 'افتح القضية'), openCase]},
    {t: L('Connect', 'تواصل'), g: L('Show Salem your evidence. He answers and shows his. Watch the line-up cross people out.', 'أطلع سالم على أدلتك. سيرد ويطلعك على أدلته. راقب الصف وهو يشطب الأسماء.'),
      a: [L('Open the case', 'افتح القضية'), openCase]},
    {t: L('Investigate', 'حقّق'), g: L('Ask for a hint (they get more helpful each time). Try accusing the wrong person first, then the one left.', 'اطلب تلميحًا (يصبح أوضح كل مرة). جرّب اتهام الشخص الخطأ أولًا، ثم الباقي.'),
      a: [L('Another hint', 'تلميح آخر'), async () => { if (!sid()) return toast(L('Start the case first.', 'ابدأ القضية أولًا.')); await NASIB.storyHint(sid()); await openCase(); }]},
    {t: L('The place', 'المكان'), g: L('The ending waits at a farm in Liwa: only people who go there receive it.', 'النهاية تنتظر في مزرعة بليوا: لا يستلمها إلا من يذهب.'),
      a: [L('Travel to the farm', 'سافر للمزرعة'), async () => { await openCase(); toast(L('Simulated: you are at Demo farm · Liwa.', 'محاكاة: أنت في المزرعة التجريبية · ليوا.')); }]},
    {t: L('The farmer', 'المزارع'), g: L('Abu Saeed (demo) has something from 1970, and a box of dates if you want one.', 'أبو سعيد (تجريبي) عنده شي من ١٩٧٠، وصندوق رطب لو تبي.'),
      a: [L('Talk to the farmer', 'كلّم المزارع'), farmer]},
    {t: L('The Athar Seal', 'ختم أثر'), g: L('Open the scanner and tap Simulate successful scan. The real check runs on this phone.', 'افتح الماسح واضغط «محاكاة مسح ناجح». التحقق الحقيقي يعمل على هذا الجوال.'),
      a: [L('Open the scanner', 'افتح الماسح'), () => { closeSheet(); openScan(); }]},
    {t: L('Your ending', 'نهايتك'), g: L('Read your ending and the owner’s words. Then choose: keep, give or bury your half. Try Bury.', 'اقرأ نهايتك وكلمات صاحب المزرعة. ثم اختر: احتفظ، أعطِ، أو ادفن نصفك. جرّب الدفن.'),
      a: [L('Open the chapter', 'افتح الفصل'), openCase]},
    {t: L('Someone before you', 'أحد قبلك'), g: L('Dig here: a previous visitor buried a half at this farm. Your story now starts from theirs. If you buried yours, a stranger finds it in a moment.', 'احفر هنا: زائر سابق دفن نصفًا في هذه المزرعة. قصتك الآن تبدأ من قصته. وإن دفنت نصفك، سيجده غريب بعد لحظات.'),
      a: [L('Dig here', 'احفر هنا'), async () => { await NASIB.storyDig(DS.FARM); await toStory(); toast(L('You found someone’s half (simulated visitor).', 'وجدت نصف أحدهم (زائر مُحاكى).')); }]},
    {t: L('Rewards', 'المكافآت'), g: L('Your grains came from the Seal. They are spent only at local places. Story progress is not grains.', 'حباتك جاءت من الختم. تُصرف فقط في الأماكن المحلية. تقدّم القصة ليس حبات.'),
      a: [L('Open my grains', 'افتح حباتي'), () => { closeSheet(); const g = $('#grains'); if (g) g.click(); }]},
    {t: L('The farm’s side', 'جهة المزرعة'), g: L('See the same visit from the owner’s phone: the Seal, your request, the story played there, a sale.', 'شوف نفس الزيارة من جوال صاحب المزرعة: الختم، طلبك، القصة التي لُعبت هناك، والبيع.'),
      a: [L('Switch to the owner', 'انتقل لصاحب المزرعة'), owner]},
    {t: L('Your year in the sands', 'عامك في الرمال'), g: L('The film of your journey: your photo, your stamp, your partner, your traces, your desert identity.', 'فيلم رحلتك: صورتك، ختمك، شريكك، آثارك، وهويتك الصحراوية.'),
      a: [L('Play the film', 'شغّل الفيلم'), () => { closeSheet(); athaRewind(); }]},
    {t: L('If something happens', 'إن حدث شيء'), g: L('The Missing Minutes is separate from the game. Its rehearsal is labelled SIMULATION and never calls anyone. 998 is always first.', '«الدقائق المفقودة» منفصلة عن اللعبة. التمرين فيها موسوم «محاكاة» ولا يتصل بأحد. ٩٩٨ دائمًا أولًا.'),
      a: [L('Open the rehearsal', 'افتح التمرين'), () => { location.href = 'emergency.html'; }]},
  ];
  let at = +(localStorage.getItem('athar.demo.step') || 0), open = localStorage.getItem('athar.demo.bar') !== 'closed', peek = false, over = false;
  // the guide never covers what it points at: gone over full-screen layers, a small pill over sheets
  setInterval(() => { const full = !!document.querySelector('.cm, .sv, .rw, .tr-view, .rw-offer'), sh = !!document.querySelector('.sheet.on');
    bar.style.display = full ? 'none' : ''; if (!sh) over = false; const pk = sh && !over; if (pk !== peek) { peek = pk; if (bar.parentNode) draw(); } }, 350);
  const bar = document.createElement('div'); bar.className = 'dg'; bar.setAttribute('translate', 'no'); bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', L('Demo guide', 'دليل التجربة'));
  function draw() {
    at = Math.max(0, Math.min(STEPS.length - 1, at)); localStorage.setItem('athar.demo.step', at);
    const s = STEPS[at];
    const show = open && !peek;
    bar.classList.toggle('shut', !show);
    bar.innerHTML = show ? `<div class="dg-top"><span class="mono">${L('DEMO', 'تجربة')} · ${at + 1}/${STEPS.length}</span>
        <select id="dg-jump" aria-label="${L('Jump to a step', 'انتقل لخطوة')}">${STEPS.map((x, k) => `<option value="${k}" ${k === at ? 'selected' : ''}>${k + 1}. ${x.t}</option>`).join('')}</select>
        <button id="dg-min" aria-label="${L('Hide the guide', 'أخفِ الدليل')}">–</button></div>
      <b class="dg-t">${s.t}</b><p class="dg-g">${s.g}</p>
      <div class="dg-acts">${s.a ? `<button class="dg-do" id="dg-do">${s.a[0]}</button>` : ''}
        <button id="dg-prev" ${at ? '' : 'disabled'}>${L('Back', 'السابق')}</button><button class="dg-next" id="dg-next">${at < STEPS.length - 1 ? L('Next', 'التالي') : L('Done', 'انتهى')}</button></div>
      <div class="dg-foot"><button id="dg-restart">${L('Restart the demo', 'أعد التجربة')}</button><button id="dg-exit">${L('Leave the demo', 'اخرج من التجربة')}</button></div>`
      : `<button class="dg-pill" id="dg-open"><span class="mono">${L('DEMO', 'تجربة')} ${at + 1}/${STEPS.length}</span> ${s.t}</button>`;
    const q = x => bar.querySelector(x);
    if (!show) { q('#dg-open').onclick = () => { if (peek) over = true; open = true; peek = false; localStorage.setItem('athar.demo.bar', 'open'); draw(); }; return; }
    q('#dg-min').onclick = () => { open = false; localStorage.setItem('athar.demo.bar', 'closed'); draw(); };
    q('#dg-jump').onchange = e => { at = +e.target.value; draw(); };
    q('#dg-prev').onclick = () => { at--; draw(); };
    q('#dg-next').onclick = () => { if (at < STEPS.length - 1) { at++; draw(); } else { open = false; draw(); toast(L('That is all of Athar. The demo stays open for you to explore.', 'هذا كل أثر. التجربة تبقى مفتوحة لتستكشف.')); } };
    if (q('#dg-do')) q('#dg-do').onclick = () => { over = false; s.a[1](); };   // after acting, the guide steps back
    q('#dg-restart').onclick = () => { if (confirm(L('Start the demo again from the beginning?', 'تبدأ التجربة من جديد؟'))) ATHAR_DEMO.restart(); };
    q('#dg-exit').onclick = () => { if (confirm(L('Leave the demo? Your own Athar comes back as it was.', 'تخرج من التجربة؟ يرجع أثر الخاص بك كما كان.'))) ATHAR_DEMO.leave(); };
  }
  // the guide waits until the opening is done
  const mount = () => { if (!document.querySelector('.intro') || document.querySelector('.intro').offsetParent === null) { document.querySelector('.app').appendChild(bar); draw(); } else setTimeout(mount, 800); };
  setTimeout(mount, 600);
  window.ATHAR_GUIDE = {go: k => { at = k; open = true; draw(); }, get step() { return at; }, STEPS};

  // ---------- the farmer, Abu Saeed (scripted) ----------
  function farmer() {
    const D = DS.get(), sId = sid();
    openSheet(`<h3>${L('Abu Saeed · Demo farm · Liwa', 'أبو سعيد · مزرعة تجريبية · ليوا')}</h3><p class="fine">${L('A scripted farmer for the demo. In real use, the owner writes their own words in the farm app.', 'مزارع مُعدّ للتجربة. في الاستخدام الحقيقي، صاحب المزرعة يكتب كلماته في تطبيق المزرعة.')}</p>
      <div class="dg-talk" id="dg-talk"><p class="dg-f">${L('Welcome. People who come for the old story always ask about the well. Ask me.', 'هلا والله. اللي يجون عشان القصة القديمة دايمًا يسألون عن البير. اسألني.')}</p></div>
      <div class="dg-asks"><button data-q="1">${L('Do you have anything from 1970?', 'عندك شي من سنة ١٩٧٠؟')}</button><button data-q="2">${L('How do you count the rows?', 'كيف تعدّون الصفوف؟')}</button><button data-q="3">${L('Can I take some dates home?', 'أقدر آخذ رطب معي؟')}</button></div>`);
    const talk = $('#dg-talk'), add = (me, t) => { talk.insertAdjacentHTML('beforeend', `<p class="${me ? 'dg-me' : 'dg-f'}">${t}</p>`); talk.scrollTop = 1e6; };
    document.querySelectorAll('.dg-asks [data-q]').forEach(b => b.onclick = async () => {
      add(true, b.textContent);
      if (b.dataset.q === '1') {
        add(false, L('My father took this photo by the well that winter. Look at the man in the foreign coat. I give it only to people who come.', 'أبوي صوّر هالصورة عند البير ذاك الشتا. شوف الرجّال اللي لابس معطف أجنبي. ما أعطيها إلا للي يجي.'));
        if (!D.items.some(i => i.key === 'demo.photo')) { DS.give('demo-you', sId, 2, 'demo.photo', {}); D.farmerTalked = true; DS.emit(); }
        toast(L('New evidence: Abu Saeed’s photograph (in your Evidence).', 'دليل جديد: صورة أبو سعيد (في أدلتك).'));
      } else if (b.dataset.q === '2') add(false, L('From the well, always. Twelve rows to the old palm. Liwa farms have counted like that for a hundred years.', 'من البير دايمًا. ١٢ صف لين النخلة القديمة. عزب ليوا تعدّ جذي من مية سنة.'));
      else { add(false, L('A box of Khalas, 60 dirhams, packed the old way. I will put it aside for you.', 'صندوق خلاص بـ٦٠ درهم، معبّى على الطريقة القديمة. بخليه لك على صوب.'));
        await NASIB.ask({place_id: DS.FARM, kind: 'request', item_id: 'm1', item_name: L('A box of Khalas (demo)', 'صندوق خلاص (تجريبي)'), aed: 60, qty: 1, text: 'Demo request'});
        toast(L('Request sent to the farm (demo). See it from the owner’s side.', 'أُرسل الطلب للمزرعة (تجريبي). شوفه من جهة صاحبها.')); }
      b.disabled = true;
    });
  }
  // ---------- the owner's side of the same visit (simulated, inside the demo) ----------
  async function owner() {
    const D = DS.get(), code = await DS.sealCode(), qr = ATHAR.qrSvg ? ATHAR.qrSvg(code) : '';
    const s = D.sessions[0], sales = D.sold * 60;
    openSheet(`<div class="dg-owner"><p class="mono">${L('THE OWNER’S PHONE · SIMULATED', 'جوال صاحب المزرعة · محاكاة')}</p><h3>${L('Demo farm · Liwa', 'مزرعة تجريبية · ليوا')}</h3>
      <div class="dg-seal">${qr}<p>${L('The live Athar Seal: a signed code that changes every 30 seconds. Visitors scan it to prove they came.', 'ختم أثر الحي: رمز موقّع يتغير كل ٣٠ ثانية. الزوار يمسحونه ليثبتوا أنهم جاؤوا.')}</p></div>
      <h4>${L('Requests', 'الطلبات')}</h4>${D.asks.length ? D.asks.map((a, k) => `<div class="dg-req"><b>${a.item_name}</b><span>${D.name || L('A visitor', 'زائر')} · AED ${a.aed}</span>${k < D.sold ? `<em>${L('Paid · counted', 'مدفوع · محسوب')}</em>` : `<button data-sell="${k}">${L('Mark as paid', 'سجّل كمدفوع')}</button>`}</div>`).join('') : `<p class="fine">${L('No requests yet. Ask the farmer for dates in step 9.', 'لا طلبات بعد. اطلب رطبًا من المزارع في الخطوة ٩.')}</p>`}
      <h4>${L('The story at your place', 'القصة في مكانك')}</h4>
      <p>${s ? L(`1 chapter played here by ${D.name || 'a visitor'} and Salem; ${D.visits.length} verified ${D.visits.length === 1 ? 'visit' : 'visits'}. Your words were read in person. Your photograph was handed out ${D.farmerTalked ? 'once' : 'not yet'}.`, `فصل واحد لُعب هنا؛ ${D.visits.length} زيارات موثّقة. كلماتك قُرئت حضوريًا. صورتك ${D.farmerTalked ? 'أُعطيت مرة' : 'لم تُعطَ بعد'}.`) : L('No chapter yet.', 'لا فصل بعد.')}</p>
      <h4>${L('How it is going', 'كيف ماشية الأمور')}</h4>
      <div class="dg-stats"><span><b>${D.visits.length}</b>${L('verified visits', 'زيارات موثّقة')}</span><span><b>${D.asks.length}</b>${L('requests', 'طلبات')}</span><span><b>AED ${sales}</b>${L('sales marked paid', 'مبيعات مدفوعة')}</span></div>
      <p class="fine">${L('All of this is demo data on this phone. Real farms see only their real records.', 'كل هذا بيانات تجريبية على هذا الجوال. المزارع الحقيقية ترى سجلاتها الحقيقية فقط.')}</p>
      <button class="btn clay" onclick="closeSheet()">${L('Back to the visitor', 'ارجع للزائر')}</button></div>`);
    document.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => { D.sold = Math.max(D.sold, +b.dataset.sell + 1); DS.emit(); toast(L('Marked as paid: it counts in How it is going.', 'سُجّل كمدفوع: يُحسب في «كيف ماشية الأمور».')); owner(); });
  }
  // ---------- the scanner: a demo-only button that brings the demo farm's Seal to the camera ----------
  const realScan = window.openScan;
  window.openScan = function (lead) {
    realScan(lead);
    const sc = document.getElementById('sc'); if (!sc) return;
    sc.insertAdjacentHTML('afterend', `<button class="btn clay dg-sim" id="dg-sim">${L('Simulate successful scan (demo)', 'محاكاة مسح ناجح (تجريبي)')}</button>`);
    document.getElementById('dg-sim').onclick = async () => {
      sc.classList.add('dg-flying'); const code = await DS.sealCode();
      setTimeout(async () => { openSheet('<div></div>'); await handleCode(code); }, 900);
    };
  };
})();
