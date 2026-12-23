// The demo guide: a small bar that walks a judge through the whole of Athar in the real screens.
// Each step says one thing and, where the real world would need another person or a trip, offers one action that
// stands in for it (a scripted friend, travelling to the farm, the farmer, the Seal scan). Everything else the judge
// does with their own hands. Only loaded in demo mode (app/demo.js).
(() => {
  if (!window.ATHAR_DEMO || !ATHAR_DEMO.on || (window.ATHAR_DM && ATHAR_DM.on)) return;   // Demo Mode has its own controls (app/demo-mode)
  const AR = () => typeof LANG !== 'undefined' && LANG === 'ar';
  const L = (en, ar) => AR() ? ar : en;
  const $ = s => document.querySelector(s);
  const DS = window.ATHAR_DEMO_STATE;
  const sid = () => { const s = DS.get().sessions[0]; return s && s.id; };
  const refresh = async () => { if (window.storyRefresh) await storyRefresh(); };
  const toStory = async () => { closeSheet(); show('walk'); $('#v-walk').scrollTop = 0; await refresh(); };
  const openCase = async () => { await toStory(); if (window.storyOpen) storyOpen(); };

  const STEPS = [
    {t: L('Welcome', 'أهلًا'), g: L('This is the real app. Nothing here reaches real people, farms or rewards.', 'هذا التطبيق الحقيقي. لا شيء هنا يصل لأشخاص أو مزارع أو مكافآت حقيقية.')},
    {t: L('Your half of the mystery', 'نصفك من اللغز'), g: L('Who took the star charts? Tap Invite a friend: Salem (demo) opens your link.', 'من أخذ خرائط النجوم؟ اضغط «ادعُ صديقًا»: سالم (تجريبي) يفتح رابطك.'),
      a: [L('Go to the mystery', 'اذهب للغز'), toStory]},
    {t: L('Join the halves', 'اجمع النصفين'), g: L('Open the case and show Salem your evidence. His half comes back: slide the two halves together and the names appear.', 'افتح القضية وأطلع سالم على أدلتك. يرجع نصفه: حرّك النصفين ليلتقيا وتظهر الأسماء.'),
      a: [L('Open the case', 'افتح القضية'), openCase]},
    {t: L('Look closer, then solve it', 'دقّق ثم حلّها'), g: L('One name is left. Look closer at the scene (what changed?), ask for a hint (prepared, not AI), then accuse.', 'بقي اسم واحد. دقّق في المشهد (ما الذي تغيّر؟)، واطلب تلميحًا (مُعدّ، ليس ذكاءً اصطناعيًا)، ثم اتّهم.'),
      a: [L('Another hint', 'تلميح آخر'), async () => { if (!sid()) return toast(L('Start the case first.', 'ابدأ القضية أولًا.')); await NASIB.storyHint(sid()); await openCase(); }]},
    {t: L('At the farm', 'في المزرعة'), g: L('You are now at a farm in Liwa. Talk to the farmer, then scan his Athar Seal.', 'أنت الآن في مزرعة بليوا. كلّم المزارع، ثم امسح ختم أثر عنده.'),
      a: [L('Talk to the farmer', 'كلّم المزارع'), farmer]},
    {t: L('Your ending', 'نهايتك'), g: L('Read what happened. Bury your half for a stranger, or keep it.', 'اقرأ ما حدث. ادفن نصفك لغريب، أو احتفظ به.'),
      a: [L('Open the ending', 'افتح النهاية'), openCase]},
    {t: L('Someone before you', 'أحد قبلك'), g: L('Dig up a half a past visitor buried here. In a moment, a stranger finds yours.', 'انبش نصفًا دفنه زائر سابق هنا. وبعد لحظة، يجد غريب نصفك.'),
      a: [L('Dig here', 'احفر هنا'), async () => { await NASIB.storyDig(DS.FARM); await toStory(); toast(L('You found someone’s half (simulated visitor).', 'وجدت نصف أحدهم (زائر مُحاكى).')); }]},
    {t: L('What the farm gains', 'ما تكسبه المزرعة'), g: L('The same visit on the owner’s phone: your request, a reward redeemed, the sale.', 'نفس الزيارة على جوال صاحب المزرعة: طلبك، مكافأة مُستبدلة، والبيع.'),
      a: [L('See the owner’s side', 'شوف جهة صاحب المزرعة'), owner]},
    {t: L('Switch to Community', 'انتقل إلى المجتمع'), g: L('The investigation is done. Community is where people share Al Dhafra: make a 24-hour story with a demo photo, a filter and the place’s stamp.', 'انتهى التحقيق. المجتمع هو مكان مشاركة الظفرة: اصنع قصتك لـ٢٤ ساعة بصورة تجريبية وفلتر وختم المكان.'),
      a: [L('Make a story', 'اصنع قصة'), () => { closeSheet(); ATHAR_MODE.set('com'); openCamera({mode: 'story'}); }]},
    {t: L('Your year in the sands', 'عامك في الرمال'), g: L('A film made only from what you just did.', 'فيلم من صنع ما فعلته للتو فقط.'),
      a: [L('Play the film', 'شغّل الفيلم'), () => { closeSheet(); athaRewind(); }]},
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
    bar.classList.toggle('shut', !show); bar.classList.toggle('peek', peek && !show);
    bar.innerHTML = show ? `<div class="dg-top"><span class="mono">${L('DEMO', 'تجربة')} ${at + 1}/${STEPS.length}</span><b class="dg-t">${s.t}</b>
        <button id="dg-menu" aria-label="${L('Demo menu', 'قائمة التجربة')}">≡</button><button id="dg-min" aria-label="${L('Hide the guide', 'أخفِ الدليل')}">–</button></div>
      <p class="dg-g">${s.g}</p>
      <div class="dg-acts">${s.a ? `<button class="dg-do" id="dg-do">${s.a[0]}</button>` : ''}<button class="dg-next" id="dg-next">${at < STEPS.length - 1 ? L('Next', 'التالي') : L('Done', 'انتهى')}</button></div>
      <div class="dg-menu" id="dg-m" hidden>${STEPS.map((x, k) => `<button data-dg-go="${k}" class="${k === at ? 'on' : ''}">${k + 1}. ${x.t}</button>`).join('')}
        <a href="emergency.html" class="dg-em">${L('Emergency rehearsal (separate, SIMULATION)', 'تمرين الطوارئ (منفصل، محاكاة)')}</a>
        <div class="dg-foot"><button id="dg-restart">${L('Restart', 'ابدأ من جديد')}</button><button id="dg-exit">${L('Leave the demo', 'اخرج من التجربة')}</button></div></div>`
      : `<button class="dg-pill" id="dg-open"><span class="mono">${L('DEMO', 'تجربة')} ${at + 1}/${STEPS.length}</span> ${s.t}</button>`;
    const q = x => bar.querySelector(x);
    if (!show) { q('#dg-open').onclick = () => { if (peek) over = true; open = true; peek = false; localStorage.setItem('athar.demo.bar', 'open'); draw(); }; return; }
    q('#dg-min').onclick = () => { open = false; localStorage.setItem('athar.demo.bar', 'closed'); draw(); };
    q('#dg-menu').onclick = () => { q('#dg-m').hidden = !q('#dg-m').hidden; };
    bar.querySelectorAll('[data-dg-go]').forEach(b => b.onclick = () => { at = +b.dataset.dgGo; draw(); });
    q('#dg-next').onclick = () => { if (at < STEPS.length - 1) { at++; draw(); } else { open = false; draw(); toast(L('That is all of Athar. The demo stays open for you to explore.', 'هذا كل أثر. التجربة تبقى مفتوحة لتستكشف.')); if (window.ATHAR_FB) setTimeout(() => ATHAR_FB.open('demo'), 1200); } };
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
      else { add(false, L('A kilo of Khalas, 45 dirhams, from this morning. I will put it aside for you.', 'كيلو خلاص بـ٤٥ درهم، من الصبح. بخليه لك على صوب.'));
        await NASIB.ask({place_id: DS.FARM, kind: 'request', item_id: 'm1', item_name: L('(Demo) 1 kg Khalas dates', '(تجريبي) ١ كغ رطب خلاص'), aed: 45, qty: 1, text: 'Demo request'});
        toast(L('Request sent to the farm (demo). See it from the owner’s side.', 'أُرسل الطلب للمزرعة (تجريبي). شوفه من جهة صاحبها.')); }
      b.disabled = true;
    });
    document.querySelector('.dg-asks').insertAdjacentHTML('afterend', `<button class="btn clay dg-seal-go" id="dg-seal-go">${L('Scan the farm’s Athar Seal', 'امسح ختم أثر في المزرعة')}</button>`);
    document.getElementById('dg-seal-go').onclick = () => { closeSheet(); openScan(); };
  }
  // ---------- the owner's side of the same visit (simulated, inside the demo) ----------
  async function owner() {
    const D = DS.get(), code = await DS.sealCode(), qr = ATHAR.qrSvg ? ATHAR.qrSvg(code) : '';
    const s = D.sessions[0], sales = D.asks.slice(0, D.sold).reduce((t, a) => t + (a.aed || 0), 0);
    openSheet(`<div class="dg-owner"><p class="mono">${L('THE OWNER’S PHONE · SIMULATED', 'جوال صاحب المزرعة · محاكاة')}</p><h3>${L('Demo farm · Liwa', 'مزرعة تجريبية · ليوا')}</h3>
      <div class="dg-seal">${qr}<p>${L('The live Athar Seal: a signed code that changes every 30 seconds. Visitors scan it to check in.', 'ختم أثر الحي: رمز موقّع يتغير كل ٣٠ ثانية. الزوار يمسحونه لتسجيل زيارتهم.')}</p></div>
      <h4>${L('Requests', 'الطلبات')}</h4>${D.asks.length ? D.asks.map((a, k) => `<div class="dg-req"><b>${a.item_name}</b><span>${D.name || L('A visitor', 'زائر')} · AED ${a.aed}</span>${k < D.sold ? `<em>${L('Paid · counted', 'مدفوع · محسوب')}</em>` : `<button data-sell="${k}">${L('Mark as paid', 'سجّل كمدفوع')}</button>`}</div>`).join('') : `<p class="fine">${L('No requests yet. Ask the farmer for dates in step 9.', 'لا طلبات بعد. اطلب رطبًا من المزارع في الخطوة ٩.')}</p>`}
      <h4>${L('A reward at the counter', 'مكافأة عند الكاونتر')}</h4>
      <div class="dg-req"><b>${L('Karak and luqaimat (demo reward)', 'كرك ولقيمات (مكافأة تجريبية)')}</b><span>${L('30 grains, earned by scanning your Seal', '٣٠ حبة، كُسبت بمسح ختمك')}</span>${D.redeemed ? `<em>${L('Confirmed', 'مؤكّدة')}</em>` : `<button id="dg-redeem">${L('Confirm it', 'أكّدها')}</button>`}</div>
      <h4>${L('The case at your place', 'القضية في مكانك')}</h4>
      <p>${s ? L(`1 chapter played here by ${D.name || 'a visitor'} and Salem; ${D.visits.length} verified ${D.visits.length === 1 ? 'visit' : 'visits'}. Your words were read in person. Your photograph was handed out ${D.farmerTalked ? 'once' : 'not yet'}.`, `فصل واحد لُعب هنا؛ ${D.visits.length} زيارات موثّقة. كلماتك قُرئت حضوريًا. صورتك ${D.farmerTalked ? 'أُعطيت مرة' : 'لم تُعطَ بعد'}.`) : L('No chapter yet.', 'لا فصل بعد.')}</p>
      <h4>${L('How it is going', 'كيف ماشية الأمور')}</h4>
      <div class="dg-stats"><span><b>${D.visits.length}</b>${L('verified visits', 'زيارات موثّقة')}</span><span><b>${D.asks.length}</b>${L('requests', 'طلبات')}</span><span><b>AED ${sales}</b>${L('sales marked paid', 'مبيعات مدفوعة')}</span></div>
      <p class="fine">${L('All of this is demo data on this phone. Real farms see only their real records.', 'كل هذا بيانات تجريبية على هذا الجوال. المزارع الحقيقية ترى سجلاتها الحقيقية فقط.')}</p>
      <button class="btn clay" onclick="closeSheet()">${L('Back to the visitor', 'ارجع للزائر')}</button></div>`);
    const rd = document.getElementById('dg-redeem'); if (rd) rd.onclick = () => { D.redeemed = true; DS.emit(); toast(L('Reward confirmed: the visitor’s grains were spent at your farm (demo).', 'أُكّدت المكافأة: صُرفت حبات الزائر في مزرعتك (تجريبي).')); owner(); };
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
