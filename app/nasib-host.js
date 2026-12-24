// لك نصيب in the business app: the place joins Athar's shared data, then sees the requests that friends of its
// visitors send from shared moments, answers them (accept, decline, ready, done, paid), posts seasonal updates,
// and sees what Athar actually brought it. Uses the page's helpers ($, esc, toast, openSheet, closeSheet, lang, place).
(() => {
  const L = (en, ar) => (lang === 'ar' ? ar : en);
  const REGIONS = AREAS;                                  // defined once, in business.html
  const STATUS = {sent: ['New', 'جديد'], accepted: ['Accepted', 'مقبول'], declined: ['Declined', 'مرفوض'], ready: ['Ready', 'جاهز'], fulfilled: ['Done', 'تم'], received: ['Received', 'وصل']};
  const cfg = () => JSON.parse(localStorage.getItem('biz.nasib') || '{}'), saveCfg = c => localStorage.setItem('biz.nasib', JSON.stringify(c));
  let connected = false, timer = null, lastCount = -1;

  async function connect() {
    try { await NASIB.init(); } catch { return status(L('Offline: requests from Athar need a connection.', 'بدون إنترنت: طلبات أثر تحتاج اتصال.')); }
    const c = cfg();
    try {
      await NASIB.registerPlace({id: place.id, name: place.name, name_ar: c.name_ar, kind: c.kind || place.category, region: c.region || 'liwa', pub: place.pub, lat: place.lat, lon: place.lon, menu: c.menu || []});
      connected = true; status(); poll(); clearInterval(timer); timer = setInterval(poll, 15000);
    } catch (e) { status(e.message); }
  }
  // The owner's screen, after the Seal: one thing that needs them now, then four short groups by what they want to do.
  // Every tool is still here; long explanations became one line each.
  // your place's own stamp: visitors who scan your Seal can put it on their photograph and share it
  // the stamp drawer and Athar's fonts load only when asked for, so the Seal screen starts as fast as before
  const loadStamps = () => window.ATHAR_STAMPS ? Promise.resolve() : new Promise((ok, no) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '../assets/fonts/fonts.css'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = 'stamps.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  async function openStamp() {
    try { await loadStamps(); } catch { return toast(L('Could not load the stamp. Check the connection.', 'ما قدرنا نحمّل الختم. تأكد من الاتصال.')); }
    await ATHAR_STAMPS.fonts();
    const p = ATHAR_STAMPS.business(place.id, place.name, /farm|مزرع|نخل/i.test(place.name + ' ' + (place.type || '')) ? 'farm' : 'shop');
    openSheet(`<h1>${L('Your stamp', 'ختم مكانك')}</h1>
      <p class="small">${L('Visitors who scan your Seal find this stamp first in Athar’s camera, and put it on the photos they share. Athar draws it from your name; it is not a logo or an endorsement.', 'الزوار اللي يمسحون ختمك يلقون هذا الختم أول شي في كاميرا أثر، ويحطونه على الصور اللي يشاركونها. أثر يرسمه من اسم مكانك؛ مو شعار ولا اعتماد رسمي.')}</p>
      <div class="bz-stamps"><figure><canvas id="bs-a"></canvas><button class="btn soft" data-bs="a">${L('Save as PNG', 'احفظ PNG')}</button></figure><figure><canvas id="bs-b"></canvas><button class="btn soft" data-bs="b">${L('Save as PNG', 'احفظ PNG')}</button></figure></div>
      <button class="btn" onclick="closeSheet()">${L('Done', 'تم')}</button>`);
    for (const v of ['a', 'b']) { const st = ATHAR_STAMPS.draw(p.id, v, {ink: 'dark'}), c = document.getElementById('bs-' + v); c.width = st.width; c.height = st.height; c.getContext('2d').drawImage(st, 0, 0); }
    document.querySelectorAll('[data-bs]').forEach(b => b.onclick = () => document.getElementById('bs-' + b.dataset.bs).toBlob(bl => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = `athar-stamp-${b.dataset.bs}.png`; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000); }, 'image/png'));
  }
  function status(err) {
    const box = $('#nasib-host'); if (!box) return;
    if (!connected) { box.innerHTML = `<p class="small">${err ? esc(err) : L('Connecting to Athar…', 'نتصل بأثر…')}</p>`; return; }
    const grp = (id, title, line, buttons) => `<section class="bz-grp" id="${id}"><h2>${title}</h2><p class="small">${line}</p><div class="bz-btns">${buttons}</div></section>`;
    box.innerHTML = `<div class="bz-next" id="nh-next" hidden></div>
      ${window !== window.top ? '' : grp('bz-me', L('Your business', 'محلك في أثر'), L('Name, photos, hours, location and rewards.', 'الاسم والصور والأوقات والموقع والمكافآت.'), `<button class="btn soft" id="nh-me">${L('Edit your business', 'عدّل بيانات محلك')}</button>`)}
      ${grp('bz-offer', L('Requests and what you offer', 'الطلبات وما تعرضه'), L('Families of your visitors can ask you for something. You decide.', 'أهل زوارك يقدرون يطلبون منك شي. القرار لك.'),
        `<button class="btn soft" id="nh-req">${L('Requests', 'الطلبات')} <span id="nh-n"></span></button><button class="btn soft" id="nh-menu">${L('What people can ask for', 'شو يقدرون يطلبون')}</button><button class="btn soft" id="nh-up">${L('Post a season update', 'انشر خبر الموسم')}</button><span id="bz-drop-slot"></span>`)}
      ${grp('bz-story', L('The story at your place', 'القصة في مكانك'), L('Optional: let a chapter of Athar’s mystery end here, in your own words.', 'اختياري: خلّ فصل من لغز أثر ينتهي عندك، بكلماتك.'),
        `<button class="btn soft" id="nh-story">${L('The story at your place', 'القصة في مكانك')} <span id="nh-ston"></span></button><button class="btn soft" id="nh-stamp">${L('Your stamp', 'ختم مكانك')}</button>`)}
      ${grp('bz-safe', L('If something happens here', 'إذا صار شي هنا'), L('Write your way in once, so people can tell responders. Athar never calls 998 for anyone.', 'اكتب طريقك للمكان مرة، عشان الناس يقولونه للمسعفين. أثر ما يتصل على 998 عن أحد.'),
        `<button class="btn soft" id="nh-twin">${L('Emergency access', 'الطريق للمكان')}</button><button class="btn soft" id="nh-mem">${L('Place memory', 'ذاكرة المكان')} <span id="nh-memn"></span></button>`)}
      ${grp('bz-how', L('How it is going', 'كيف ماشية الأمور'), L('Counted from real visits and sales only.', 'محسوبة من زيارات ومبيعات حقيقية بس.'),
        `<button class="btn soft" id="nh-met">${L('What Athar brought you', 'شو جاب لك أثر')}</button><span id="bz-more-slot"></span>`)}`;
    // the Seal screen's own buttons move into their groups (same buttons, same handlers)
    const drop = document.getElementById('b-drop'); if (drop) $('#bz-drop-slot').replaceWith(drop);
    const more = $('#bz-more-slot'); ['b-log', 'b-card'].forEach(id => { const el = document.getElementById(id); if (el) more.before(el); }); more.replaceWith('');
    $$('#v-seal > .row').forEach(r => { if (!r.children.length) r.hidden = true; });
    $('#nh-req').onclick = openRequests; $('#nh-menu').onclick = openMenu; $('#nh-up').onclick = openUpdate; $('#nh-met').onclick = openMetrics;
    $('#nh-twin').onclick = openTwin; $('#nh-mem').onclick = openMemory; $('#nh-story').onclick = openStory; $('#nh-stamp').onclick = openStamp; if ($('#nh-me')) $('#nh-me').onclick = openProfile;
    nextStep();
  }
  // what needs the owner now: the first that applies, one button
  async function nextStep() {
    const el = $('#nh-next'); if (!el) return;
    try {
      // each count stands on its own: one slow or failed call never hides the others
      const got = await Promise.allSettled([NASIB.hostAsks(place.id), NASIB.memory(place.id), NASIB.storyHosts(), NASIB.myPlaces()]);
      const [asks, mem, hosts, mine] = got.map(r => (r.status === 'fulfilled' ? r.value : []));
      const me = mine.find(x => x.id === place.id) || {}, h = hosts.find(x => x.place_id === place.id), newN = asks.filter(r => r.status === 'sent').length, memN = mem.filter(x => !x.approved).length;
      const n = $('#nh-n'); if (n) n.textContent = newN ? `(${newN})` : '';
      const m = $('#nh-memn'); if (m) m.textContent = memN ? `(${memN})` : '';
      const st = $('#nh-ston'); if (st) st.textContent = h && h.on_air ? L('(on)', '(مفعّلة)') : '';
      const twinOk = me.twin && ((me.twin.access || []).length || (me.twin.landmarks || []).length);
      const step = newN ? [L(`${newN} new ${newN === 1 ? 'request' : 'requests'} from visitors’ families`, `${newN} طلب جديد من أهل زوارك`), L('Answer them', 'رد عليهم'), openRequests]
        : memN ? [L('A visitor suggested a lesson for your place', 'زائر اقترح درس لمكانك'), L('Review it', 'راجعه'), openMemory]
        : !(me.twin && me.twin.profile) && $('#nh-me') ? [L('Add your photos and opening hours', 'أضف صورك وأوقات العمل'), L('Edit your business', 'عدّل بيانات محلك'), openProfile]
        : !(me.menu || []).length ? [L('Tell families what they can ask you for', 'قول للأهالي شو يقدرون يطلبون منك'), L('Add what you offer', 'أضف اللي تعرضه'), openMenu]
        : !twinOk ? [L('Write down your way in, for emergencies', 'اكتب طريقك للمكان، للطوارئ'), L('Emergency access', 'الطريق للمكان'), openTwin]
        : !(h && h.on_air) ? [L('Optional: let a story chapter end at your place', 'اختياري: خلّ فصل من القصة ينتهي عندك'), L('See how', 'شوف كيف'), openStory]
        : null;
      el.hidden = false; el.className = 'bz-next' + (step ? '' : ' calm');
      el.innerHTML = step ? `<span class="small">${L('NEEDS YOU NOW', 'يحتاجك الحين')}</span><b>${step[0]}</b><button class="btn clay" id="nh-go">${step[1]}</button>`
        : `<span class="small">${L('ALL CAUGHT UP', 'كل شي تمام')}</span><b>${L('Keep the Seal on screen. Visitors scan it to check in.', 'خلّ الختم على الشاشة. الزوار يمسحونه عشان يسجلون.')}</b>`;
      if (step) $('#nh-go').onclick = step[2];
    } catch { /* the groups below still work */ }
  }
  async function poll() {
    try { const rows = await NASIB.hostAsks(place.id), n = rows.filter(r => r.status === 'sent').length; const el = $('#nh-n'); if (el) el.textContent = n ? `(${n})` : '';
      if (lastCount >= 0 && n !== lastCount) nextStep();
      if (lastCount >= 0 && n > lastCount) toast(L('New request from Athar', 'طلب جديد من أثر')); lastCount = n; } catch { /* next time */ }
  }

  async function openRequests() {
    const rows = await NASIB.hostAsks(place.id);
    openSheet(`<h1>${L('Requests', 'الطلبات')}</h1><p class="lead">${L('Each one comes from someone whose friend or family member was here. Answer, and they see it straight away.', 'كل طلب من شخص صاحبه أو أهله كانوا هنا. رد، ويشوفونه على طول.')}</p>
      <div class="list">${rows.map(r => `<div class="item" style="display:block" data-ask="${r.id}">
        <b dir="auto">${r.kind === 'request' && !r.item_name ? esc(r.text) : esc(r.item_name || '') + (r.qty ? ' × ' + r.qty : '')}</b>
        <div class="small">${esc(r.fromName)} ${L('for', 'لـ')} ${esc(r.forName)} · ${STATUS[r.status] ? L(...STATUS[r.status]) : r.status}${r.kind === 'adopt' ? ' · ' + L('adoption', 'تبنّي') : ''}${r.aed ? ' · AED ' + r.aed : ''}${r.sale_aed != null ? ' · ' + L('paid', 'مدفوع') + ' AED ' + r.sale_aed : ''}</div>
        ${(r.kind !== 'request' || r.item_name) && r.text ? `<div class="small" dir="auto">“${esc(r.text)}”</div>` : ''}${r.host_note ? `<div class="small">${L('Your note', 'ملاحظتك')}: ${esc(r.host_note)}</div>` : ''}
        <div class="choice" style="margin:10px 0 0">${r.status === 'sent' ? `<button data-st="accepted">${L('Accept', 'اقبل')}</button><button data-st="declined">${L('Decline', 'ارفض')}</button>` : ''}
          ${['accepted'].includes(r.status) ? `<button data-st="ready">${L('Ready to collect', 'جاهز للاستلام')}</button>` : ''}
          ${['accepted', 'ready'].includes(r.status) ? `<button data-st="fulfilled">${L('Handed over', 'تم التسليم')}</button>` : ''}</div></div>`).join('') || `<p class="empty">${L('No requests yet.', 'ما في طلبات للحين.')}</p>`}</div>
      <button class="btn soft" style="margin-top:14px" onclick="closeSheet()">${L('Close', 'سكّر')}</button>`);
    $$('[data-ask] [data-st]').forEach(b => b.onclick = async () => {
      const id = b.closest('[data-ask]').dataset.ask, st = b.dataset.st;
      let note = null, sale = null;
      if (st === 'fulfilled') { note = prompt(L('A note for them (optional)', 'ملاحظة لهم (اختياري)')) || null; const s = prompt(L('Paid in AED? Leave empty if not paid yet', 'المبلغ المدفوع بالدرهم؟ اتركه فاضي إذا ما انْدفع')); sale = s && !isNaN(+s) ? +s : null; }
      if (st === 'ready' || st === 'declined') note = prompt(L('A note for them (optional)', 'ملاحظة لهم (اختياري)')) || null;
      try { await NASIB.hostAnswer(id, st, note, sale); toast(L('Sent to them', 'انرسل لهم')); openRequests(); poll(); } catch (e) { toast(e.message); }
    });
  }
  function openMenu() {
    const c = cfg(), menu = c.menu || [];
    const row = (i = {}) => `<div class="row nh-item" style="margin-top:8px;flex-wrap:wrap"><input data-k="name" value="${esc(i.name || '')}" placeholder="${L('e.g. 1 kg Khalas dates', 'مثلاً: ١ كيلو خلاص')}" dir="auto" style="flex:2;min-width:150px">
      <input data-k="aed" value="${i.aed ?? ''}" inputmode="decimal" placeholder="AED" style="flex:1;min-width:70px"><input data-k="when" value="${esc(i.when || '')}" dir="auto" placeholder="${L('When? e.g. Fri–Sat, 7–10 am', 'متى؟ مثلاً: الجمعة–السبت، ٧–١٠ الصبح')}" style="flex:2;min-width:150px"><select data-k="kind" style="flex:1;min-width:110px"><option value="product" ${i.kind !== 'adopt' && i.kind !== 'experience' ? 'selected' : ''}>${L('Product', 'منتج')}</option><option value="experience" ${i.kind === 'experience' ? 'selected' : ''}>${L('Experience', 'تجربة')}</option><option value="adopt" ${i.kind === 'adopt' ? 'selected' : ''}>${L('Palm to adopt', 'نخلة للتبني')}</option></select></div>`;
    openSheet(`<h1>${L('What people can ask for', 'شو يقدرون يطلبون')}</h1><p class="lead">${L('Your visitors\' families pick from this. Nothing is paid in the app: you accept, then they pay you when it is handed over.', 'أهل زوارك يختارون من هذي. ما في دفع في التطبيق: توافق، وبعدين يدفعون لك عند التسليم.')}</p>
      <label class="field"><span>${L('Name in Arabic', 'الاسم بالعربي')}</span><input id="nh-ar" dir="rtl" value="${esc(c.name_ar || '')}"></label>
      <label class="field"><span>${L('Area', 'المنطقة')}</span><select id="nh-reg">${REGIONS.map(([k, e, a]) => `<option value="${k}" ${k === (c.region || 'liwa') ? 'selected' : ''}>${L(e, a)}</option>`).join('')}</select></label>
      <div id="nh-items">${(menu.length ? menu : [{}]).map(row).join('')}</div>
      <button class="btn soft" id="nh-add" style="margin-top:10px">${L('Add another', 'أضف واحد')}</button>
      <div class="row" style="margin-top:16px"><button class="btn soft" onclick="closeSheet()">${L('Cancel', 'إلغاء')}</button><button class="btn clay" id="nh-save">${L('Save', 'احفظ')}</button></div>`);
    $('#nh-add').onclick = () => $('#nh-items').insertAdjacentHTML('beforeend', row());
    $('#nh-save').onclick = async () => {
      const items = $$('.nh-item').map((r, k) => ({id: 'i' + (k + 1), name: r.querySelector('[data-k=name]').value.trim(), aed: +r.querySelector('[data-k=aed]').value || null, kind: r.querySelector('[data-k=kind]').value, when: r.querySelector('[data-k=when]').value.trim()})).filter(i => i.name);
      saveCfg({...cfg(), menu: items, name_ar: $('#nh-ar').value.trim(), region: $('#nh-reg').value});
      closeSheet(); await connect(); toast(L('Saved', 'انحفظ'));
    };
  }
  // ---------- your business: name, area, words, hours, location, photographs and rewards, changed by the owner only ----------
  // The words and photographs live in this place's own record (places.twin.profile): the server lets only its owner write it.
  const photo = file => new Promise((ok, no) => { const im = new Image(), u = URL.createObjectURL(file); im.onerror = () => no(new Error(L('This photo could not be opened. Try another.', 'ما قدرنا نفتح الصورة. جرّب غيرها.')));
    im.onload = () => { let side = 720, q = .75, out; do { const s = Math.min(1, side / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q); side *= .85; q -= .05; } while (out.length > 110000 && side > 250);
      URL.revokeObjectURL(u); ok(out); }; im.src = u; });
  async function openProfile() {
    if (!connected) return toast(L('This needs a connection. Try again in a moment.', 'هذا يحتاج اتصال. جرّب بعد لحظة.'));
    const c = cfg(), cur = (await NASIB.twinOf(place.id))?.twin || null, p = (cur || {}).profile || {}; let photos = [...(p.photos || [])], at = null;
    const all = [T.en.cats, T.ar.cats], k = Math.max(0, all[0].indexOf(place.category), all[1].indexOf(place.category));
    openSheet(`<h1>${L('Your business', 'محلك في أثر')}</h1><p class="lead">${L('People who scan your Seal see your photos, words and hours.', 'اللي يمسحون ختمك يشوفون صورك وكلامك وأوقاتك.')}</p>
      <label class="field"><span>${L('Name', 'الاسم')}</span><input id="pf-name" maxlength="40" dir="auto" value="${esc(place.name)}"></label>
      <label class="field"><span>${L('Name in Arabic', 'الاسم بالعربي')}</span><input id="pf-ar" maxlength="60" dir="rtl" value="${esc(c.name_ar || '')}"></label>
      <label class="field"><span>${L('Type', 'النوع')}</span><select id="pf-cat">${T[lang].cats.map((x, i) => `<option ${i === k ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="field"><span>${L('Area', 'المنطقة')}</span><select id="pf-area">${REGIONS.map(r => `<option value="${r[0]}" ${r[0] === (c.region || 'liwa') ? 'selected' : ''}>${L(r[1], r[2])}</option>`).join('')}</select></label>
      <label class="field"><span>${L('A few words about it', 'كلمات عن المحل')}</span><textarea id="pf-about" maxlength="240" rows="3" dir="auto">${esc(p.about || '')}</textarea></label>
      <label class="field"><span>${L('Opening hours', 'أوقات العمل')}</span><input id="pf-hours" maxlength="80" dir="auto" value="${esc(p.hours || '')}" placeholder="${L('e.g. every day, 8 am to 11 pm', 'مثلاً: كل يوم، ٨ الصبح إلى ١١ الليل')}"></label>
      <h2>${L('Photos (up to 3)', 'الصور (لحد ٣)')}</h2><p class="small">${L('Your own photos only, and no one’s face without asking them.', 'صورك أنت بس، وبدون وجوه أحد إلا بإذنه.')}</p>
      <div id="pf-ph" style="display:flex;gap:8px;margin-top:8px"></div>
      <label class="btn soft" id="pf-addl" style="margin-top:8px;display:flex;cursor:pointer">${L('Add a photo', 'أضف صورة')}<input type="file" accept="image/*" id="pf-file" style="position:absolute;opacity:0;width:1px;height:1px"></label>
      <h2>${L('Location', 'الموقع')}</h2><p class="small" id="pf-locn">${place.lat != null ? `${place.lat}, ${place.lon}` : L('Not set. Stand in your shop and press the button.', 'غير محدد. وقّف في محلك واضغط الزر.')}</p><button class="btn soft" type="button" id="pf-loc" style="margin-top:8px">${T[lang].useLoc}</button>
      <h2>${T[lang].rewardsTitle}</h2><div id="pf-rw"></div><button class="btn soft" type="button" id="pf-rwadd">${T[lang].addReward}</button>
      <p class="small" style="margin-top:16px">${L('Only this phone can change your business or show its Seal. Keep using this browser, and do not clear its data.', 'هذا الهاتف بس يقدر يغيّر محلك أو يعرض ختمه. استخدم نفس المتصفح ولا تمسح بياناته.')}</p>
      <div class="row" style="margin-top:12px"><button class="btn soft" onclick="closeSheet()">${L('Cancel', 'إلغاء')}</button><button class="btn clay" id="pf-save">${L('Save', 'احفظ')}</button></div>`);
    const paint = () => { $('#pf-ph').innerHTML = photos.map((u, i) => `<figure style="flex:1;max-width:33%;margin:0"><img src="${esc(u)}" alt="" style="width:100%;height:84px;object-fit:cover;border:2px solid var(--ink)"><button class="btn soft" data-rm="${i}" type="button" style="width:100%;height:40px;padding:0;margin-top:4px">${L('Remove', 'احذف')}</button></figure>`).join('');
      $('#pf-addl').style.display = photos.length < 3 ? 'flex' : 'none'; $$('[data-rm]').forEach(b => b.onclick = () => { photos.splice(+b.dataset.rm, 1); paint(); }); };
    paint(); (place.rewards.length ? place.rewards : []).forEach(r => rewardRow(r, null, '#pf-rw')); $('#pf-rwadd').onclick = () => rewardRow(undefined, null, '#pf-rw');
    $('#pf-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { photos.push(await photo(f)); paint(); } catch (x) { toast(x.message); } };
    $('#pf-loc').onclick = async () => { $('#pf-locn').textContent = T[lang].gettingLoc; at = await ATHAR.myLocation(12000); if (!$('#pf-locn')) return; if (at && areaNear(at)) $('#pf-area').value = areaNear(at);
      $('#pf-locn').textContent = at ? T[lang].locSaved(at.lat.toFixed(4), at.lon.toFixed(4), Math.round(at.acc)) : T[lang].locFail; };
    $('#pf-save').onclick = async () => {
      const name = $('#pf-name').value.trim(); if (!name) return toast(T[lang].nameFirst); $('#pf-save').disabled = true;
      let n = Math.max(0, ...place.rewards.map(r => +r.id.slice(1) || 0)); const i = $('#pf-cat').selectedIndex;
      const rewards = [...$('#pf-rw').children].map(d => ({id: d.dataset.id, name: d.querySelector('[data-k=name]').value.trim(), cost: Math.max(50, +d.querySelector('[data-k=cost]').value || 0)})).filter(r => r.name).map(r => ({...r, id: r.id || 'r' + (++n)}));
      const next = {...place, name, category: i === k ? place.category : T[lang].cats[i], rewards, ...(at ? {lat: +at.lat.toFixed(4), lon: +at.lon.toFixed(4)} : {})}, conf = {...c, name_ar: $('#pf-ar').value.trim(), region: $('#pf-area').value};
      if (i !== k) delete conf.kind;
      try {
        await NASIB.registerPlace({id: next.id, name, name_ar: conf.name_ar, kind: conf.kind || next.category, region: conf.region, pub: next.pub, lat: next.lat, lon: next.lon, menu: conf.menu || []});
        await NASIB.saveTwin(place.id, {...(cur || {landmarks: [], access: []}), name, profile: {about: $('#pf-about').value.trim(), hours: $('#pf-hours').value.trim(), photos}});
        place = next; saveCfg(conf); await ATHAR.kvSet('biz.place', place); $('#p-name').textContent = name; closeSheet(); toast(L('Saved', 'انحفظ')); nextStep();
      } catch (e) { toast(e.message); const b = $('#pf-save'); if (b) b.disabled = false; }
    };
  }
  function openUpdate() {
    openSheet(`<h1>${L('Post a season update', 'انشر خبر الموسم')}</h1><p class="lead">${L('Everyone who visited you, asked you for something, or got a moment from here sees it. It is how they know to come back.', 'كل اللي زارك أو طلب منك أو وصلته لحظة من هنا بيشوفه. كذا يعرفون متى يرجعون.')}</p>
      <div class="choice" id="nh-k">${[['season', L('Season', 'الموسم')], ['harvest', L('Harvest', 'الحصاد')], ['note', L('News', 'خبر')]].map(([k, l], i) => `<button data-k="${k}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</div>
      <label class="field"><span>${L('What is happening', 'شو صاير')}</span><textarea id="nh-t" maxlength="280" dir="auto" rows="3" placeholder="${L('Khalas harvest starts next week. Come at dawn.', 'حصاد الخلاص يبدأ الأسبوع الجاي. تعالوا الفجر.')}"></textarea></label>
      <div class="row"><button class="btn soft" onclick="closeSheet()">${L('Cancel', 'إلغاء')}</button><button class="btn clay" id="nh-post">${L('Post', 'انشر')}</button></div>`);
    $$('#nh-k button').forEach(b => b.onclick = () => { $$('#nh-k button').forEach(x => x.classList.remove('on')); b.classList.add('on'); });
    $('#nh-post').onclick = async () => { const tx = $('#nh-t').value.trim(); if (!tx) return;
      try { await NASIB.postUpdate(place.id, $('#nh-k .on').dataset.k, tx); closeSheet(); toast(L('Posted', 'انتشر')); } catch (e) { toast(e.message); } };
  }
  // week by week, from real records only: an editorial table, not a dashboard
  function weeklyHTML(ws) {
    const any = ws.some(w => w.visits || w.requests || +w.sales_aed);
    if (!any) return `<p class="small bz-wk-none">${L('No verified visits, requests or paid sales yet. They appear here, week by week, as they happen.', 'ما في زيارات موثّقة ولا طلبات ولا مبيعات مدفوعة لين الحين. بتطلع هني أسبوع بأسبوع أول ما تصير.')}</p>`;
    const max = Math.max(1, ...ws.map(w => w.visits));
    const wk = d => new Date(d + 'T00:00:00').toLocaleDateString(lang === 'ar' ? 'ar-AE' : 'en-GB', {day: 'numeric', month: 'short'});
    return `<div class="bz-wk"><div class="bz-wk-h"><span>${L('Week of', 'أسبوع')}</span><span>${L('Visits', 'زيارات')}</span><span>${L('Requests', 'طلبات')}</span><span>${L('Sales', 'مبيعات')}</span></div>
      ${ws.slice().reverse().map(w => `<div class="bz-wk-r${w.visits || w.requests || +w.sales_aed ? '' : ' zero'}"><span>${wk(w.week)}</span><span><i style="width:${Math.round(w.visits / max * 100)}%"></i><b>${w.visits}</b></span><span>${w.requests}</span><span>${+w.sales_aed ? `${+w.sales_aed} ${L('AED', 'درهم')}` : '–'}</span></div>`).join('')}</div>`;
  }
  async function openMetrics() {
    const [m, ws] = await Promise.all([NASIB.metrics(place.id), NASIB.hostWeekly(place.id, 8).catch(() => [])]);
    const line = (n, en, ar, hint) => `<div class="item" style="display:block"><b style="font-size:26px">${n}</b><div class="small">${L(en, ar)}${hint ? ' · ' + L(...hint) : ''}</div></div>`;
    openSheet(`<h1>${L('What Athar brought you', 'شو جاب لك أثر')}</h1>
      <h2>${L('The last eight weeks', 'آخر ثمانية أسابيع')}</h2>${weeklyHTML(ws)}<p class="lead">${L('Counted from real records only: verified Seal scans, requests, and sales you marked as paid.', 'محسوبة من سجلات حقيقية بس: مسح الختم الموثّق، والطلبات، والمبيعات اللي سجلتها مدفوعة.')}</p>
      <h2>${L('Visits', 'الزيارات')}</h2><div class="list">${line(m.visits, 'verified visits', 'زيارة موثّقة')}${line(m.visitors, 'different visitors', 'زائر مختلف')}${line(m.repeat_visitors, 'came back more than once', 'رجعوا أكثر من مرة')}${line(m.off_season_visits, 'visits outside winter', 'زيارات خارج الشتاء')}</div>
      <h2>${L('Interest', 'الاهتمام')}</h2><div class="list">${line(m.moments_shared, 'moments sent from here', 'لحظة انرسلت من هنا')}${line(m.people_reached, 'people who received them', 'شخص وصلته')}</div>
      <h2>${L('Requests and sales', 'الطلبات والمبيعات')}</h2><div class="list">${line(m.requests, 'requests received', 'طلب وصلك')}${line(m.fulfilled, 'handed over', 'تم تسليمها')}${line(m.confirmed_sales, 'confirmed sales', 'مبيعات مؤكدة', ['marked paid by you', 'سجلتها مدفوعة'])}${line('AED ' + m.sales_aed, 'confirmed sales value', 'قيمة المبيعات المؤكدة')}${line(m.new_customers, 'new customers', 'زبائن جدد', ['asked before ever visiting', 'طلبوا قبل ما يزورون'])}${line(m.remote_then_visited, 'asked from far away, then came', 'طلبوا من بعيد وبعدين جو')}</div>
      <button class="btn soft" style="margin-top:14px" onclick="closeSheet()">${L('Close', 'سكّر')}</button>`);
  }

  // ---------- النصف الآخر: say yes to the story, in your own words; see what it brought ----------
  async function openStory() {
    const [hosts, m] = await Promise.all([NASIB.storyHosts(), NASIB.hostStoryMetrics(place.id).catch(() => null)]);
    const h = hosts.find(x => x.place_id === place.id) || {on_air: false, per_day: 10};
    // for Al Khairat House the first words offered are the shop's own (19 December 2026); the owner can change them before saving
    if (!h.fragment && place.name === 'Al Khairat House') h.fragment = 'يسعدنا دعم المشروع لما فيه من فائدة للمحلات المحلية في منطقة الظفرة.';
    const line = (n, en, ar) => `<div class="item" style="display:block"><b style="font-size:26px">${n}</b><div class="small">${L(en, ar)}</div></div>`;
    openSheet(`<h1>${L('The story at your place', 'القصة في مكانك')}</h1>
      <p class="lead">${L('Nobody has the full story. Two people each hold half of an invented 1969 story; the chapter only goes on when both stand at your place and seal it.', 'ما أحد عنده القصة كاملة. شخصان كل واحد معه نصف قصة متخيَّلة من ١٩٦٩؛ والفصل لا يكمل إلا إذا وقف الاثنان في مكانك وختماه.')}</p>
      <label class="field" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="hs-on" ${h.on_air ? 'checked' : ''} style="width:22px;height:22px"><span style="margin:0;font-size:15px">${L('Yes, chapters can end at my place', 'نعم، الفصول تقدر تنتهي في مكاني')}</span></label>
      <label class="field"><span>${L('What you tell people who come in person (your own words, a story of the place, a welcome)', 'ماذا تقول لمن يأتي بنفسه (بكلماتك، حكاية عن المكان، ترحيب)')}</span><textarea id="hs-frag" maxlength="400" dir="auto" rows="3" placeholder="${L('My grandfather counted the rows from the well too. Ask me to show you.', 'جدي كان يعد الصفوف من البئر بعد. اسألوني أوريكم.')}">${esc(h.fragment || '')}</textarea></label>
      <label class="field"><span>${L('Something you offer them, if you want (optional; the story never needs it)', 'شي تعرضه عليهم إذا تبغى (اختياري؛ القصة ما تحتاجه)')}</span><input id="hs-prod" maxlength="80" dir="auto" value="${esc(h.product || '')}" placeholder="${L('A box of Khalas packed the old way', 'علبة خلاص مرصوصة على الطريقة القديمة')}"></label>
      <h2 style="margin-top:16px">${L('Your voice welcome', 'ترحيبك بصوتك')}</h2>
      <p class="small">${L('Up to a minute, in your own voice. Only people who come to your place in person can hear it.', 'لحد دقيقة، بصوتك. ما يسمعه إلا اللي يجي مكانك بنفسه.')}</p>
      <div class="row" style="margin-top:8px"><button class="btn soft" id="hv-rec" type="button">${L('Record', 'سجّل')}</button><button class="btn soft" id="hv-play" type="button" hidden>${L('Listen', 'اسمع')}</button><button class="btn soft" id="hv-del" type="button" hidden>${L('Remove', 'احذف')}</button></div>
      <p class="small" id="hv-st"></p>
      <h2 style="margin-top:16px">${L('Spring: التنبيت', 'الربيع: التنبيت')}</h2>
      <label class="field" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="hs-spring" ${h.spring_open ? 'checked' : ''} style="width:22px;height:22px"><span style="margin:0;font-size:15px">${L('Hand pollination has started here: people can come and watch', 'التنبيت بدأ عندنا: الناس يقدرون يجون يشوفون')}</span></label>
      <label class="field"><span>${L('What you tell people who come to watch (your own words)', 'شو تقول للي يجي يشوف (بكلماتك)')}</span><textarea id="hs-sw" maxlength="400" dir="auto" rows="2" placeholder="${L('We climb at 7 in the morning, before it gets hot. Ask for Saeed.', 'نطلع النخل الساعة ٧ الصبح قبل الحر. اسألوا عن سعيد.')}">${esc(h.spring_words || '')}</textarea></label>
      <div class="row"><label class="field" style="flex:1"><span>${L('Price, AED', 'السعر، درهم')}</span><input id="hs-aed" type="number" min="0" max="10000" value="${h.product_aed ?? ''}"></label>
        <label class="field" style="flex:1"><span>${L('Pairs per day, at most', 'عدد الأزواج في اليوم، كحد أقصى')}</span><input id="hs-per" type="number" min="1" max="200" value="${h.per_day || 10}"></label></div>
      <div class="row"><button class="btn soft" onclick="closeSheet()">${L('Close', 'سكّر')}</button><button class="btn clay" id="hs-save">${L('Save', 'احفظ')}</button></div>
      ${m ? `<h2 style="margin-top:20px">${L('What the story brought you', 'شو جابت لك القصة')}</h2><div class="list">${line(m.chapters, 'chapters set at your place', 'فصل عندك')}${line(m.people_in_person, 'people who came in person for it', 'شخص جاء بنفسه')}${line(m.spring_in_person || 0, 'came in spring to watch the pollination', 'جاءوا في الربيع يشوفون التنبيت')}${line(m.buried_here, 'halves buried here for the next visitor', 'نصف مدفون هنا للزائر القادم')}${line(m.product_requests, 'requests for what you offer', 'طلب لما تعرضه')}${line('AED ' + m.product_sales_aed, 'of those, marked paid by you', 'منها، سجلتها مدفوعة')}</div>` : ''}`);
    // the voice welcome: recorded here, kept on the server, played only to people who came in person
    let rec = null, chunks = [], audio = null;
    const vst = t => { const e = $('#hv-st'); if (e) e.textContent = t; };
    NASIB.hostHasVoice(place.id).then(has => { if (has) { vst(L('Your welcome is saved.', 'ترحيبك محفوظ.')); $('#hv-del').hidden = false; } }).catch(() => {});
    $('#hv-rec').onclick = async () => {
      if (rec && rec.state === 'recording') { rec.stop(); return; }
      try { const st = await navigator.mediaDevices.getUserMedia({audio: true}); chunks = []; rec = new MediaRecorder(st);
        rec.ondataavailable = e => chunks.push(e.data);
        rec.onstop = async () => { st.getTracks().forEach(t => t.stop()); const b = new Blob(chunks, {type: rec.mimeType || 'audio/webm'});
          audio = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
          $('#hv-rec').textContent = L('Record again', 'سجّل من جديد'); $('#hv-play').hidden = false; vst(L('Saving…', 'نحفظ…'));
          try { await NASIB.hostSetVoice(place.id, audio); vst(L('Saved. Visitors who come in person will hear it.', 'انحفظ. اللي يجون بنفسهم بيسمعونه.')); $('#hv-del').hidden = false; } catch (e) { vst(e.message); } };
        rec.start(); $('#hv-rec').textContent = L('Stop', 'وقّف'); vst(L('Recording… up to a minute', 'نسجّل… لحد دقيقة')); setTimeout(() => rec && rec.state === 'recording' && rec.stop(), 60000);
      } catch { vst(L('This device cannot record here. Allow the microphone and try again.', 'هذا الجهاز ما يقدر يسجّل. اسمح بالمايكروفون وحاول مرة ثانية.')); } };
    $('#hv-play').onclick = () => audio && new Audio(audio).play();
    $('#hv-del').onclick = async () => { await NASIB.hostSetVoice(place.id, ''); audio = null; $('#hv-del').hidden = true; $('#hv-play').hidden = true; vst(L('Removed.', 'انحذف.')); };
    $('#hs-save').onclick = async () => {
      const aed = $('#hs-aed').value === '' ? null : +$('#hs-aed').value;
      try { await NASIB.hostStory(place.id, {on_air: $('#hs-on').checked, spring_open: $('#hs-spring').checked, spring_words: $('#hs-sw').value.trim(), fragment: $('#hs-frag').value.trim(), product: $('#hs-prod').value.trim(), product_aed: aed, per_day: +$('#hs-per').value || 10});
        closeSheet(); toast(L('Saved', 'انحفظ')); status(); } catch (e) { toast(e.message); }
    };
  }

  // ---------- توأم المكان: the place's emergency access, in the owner's words, with what they checked in person ----------
  async function openTwin() {
    const cur = (await NASIB.twinOf(place.id))?.twin || {landmarks: [], access: []};
    const lmRow = (l = {names: []}) => `<div class="row nh-lm" style="margin-top:8px;flex-wrap:wrap"><input data-k="en" value="${esc(l.names.find(n => !/[؀-ۿ]/.test(n)) || '')}" placeholder="${L('e.g. water tank', 'مثلاً: water tank')}" style="flex:1;min-width:130px"><input data-k="ar" dir="rtl" value="${esc(l.names.find(n => /[؀-ۿ]/.test(n)) || '')}" placeholder="خزان الماي" style="flex:1;min-width:130px"></div>`;
    const acRow = (a = {}) => `<div class="nh-ac" style="margin-top:10px;padding:10px;border-radius:14px;background:#fff"><input data-k="en" value="${esc(a.en || '')}" placeholder="${L('e.g. North gate from the Liwa road, hard track to the shed', 'مثلاً: البوابة الشمالية من شارع ليوا')}" style="width:100%">
      <input data-k="ar" dir="rtl" value="${esc(a.ar || '')}" placeholder="البوابة الشمالية من شارع ليوا، طريق صلب" style="width:100%;margin-top:6px">
      <label class="small" style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" data-k="ok" ${a.verified ? 'checked' : ''}> ${L('I checked this way in myself', 'تأكدت من هالطريق بنفسي')}${a.verifiedOn ? ' · ' + esc(a.verifiedOn) : ''}</label></div>`;
    openSheet(`<h1>${L('Emergency access', 'الطريق للمكان')}</h1><p class="lead">${L('Shown to the people gathering what happened, with your name and the date. Only tick what you checked in person. Athar never says a route is safe.', 'يبان للي يجمعون شو صار، مع اسمك والتاريخ. لا تأشر إلا على اللي تأكدت منه بنفسك. أثر ما يقول إن الطريق آمن.')}</p>
      <h2>${L('Landmarks people will name', 'معالم بيذكرها الناس')}</h2><div id="nh-lms">${(cur.landmarks.length ? cur.landmarks : [{names: []}]).map(lmRow).join('')}</div><button class="btn soft" id="nh-lmadd" style="margin-top:8px">${L('Add a landmark', 'أضف معلم')}</button>
      <h2>${L('Ways in', 'طرق الدخول')}</h2><div id="nh-acs">${(cur.access.length ? cur.access : [{}]).map(acRow).join('')}</div><button class="btn soft" id="nh-acadd" style="margin-top:8px">${L('Add a way in', 'أضف طريق')}</button>
      <label class="field"><span>${L('Where to meet the ambulance', 'وين تلاقون الإسعاف')}</span><input id="nh-meet" value="${esc(cur.meet || '')}" dir="auto"></label>
      <label class="field"><span>${L('Phone signal', 'تغطية التلفون')}</span><input id="nh-sig" value="${esc(cur.signal || '')}" dir="auto" placeholder="${L('e.g. no signal past the third row', 'مثلاً: ما في تغطية بعد الصف الثالث')}"></label>
      <div class="row" style="margin-top:16px"><button class="btn soft" onclick="closeSheet()">${L('Cancel', 'إلغاء')}</button><button class="btn clay" id="nh-tsave">${L('Save', 'احفظ')}</button></div>`);
    $('#nh-lmadd').onclick = () => $('#nh-lms').insertAdjacentHTML('beforeend', lmRow());
    $('#nh-acadd').onclick = () => $('#nh-acs').insertAdjacentHTML('beforeend', acRow());
    $('#nh-tsave').onclick = async () => {
      const today = new Date().toISOString().slice(0, 10), who = place.name;
      const landmarks = $$('.nh-lm').map((r, i) => ({id: 'l' + (i + 1), names: [r.querySelector('[data-k=en]').value.trim(), r.querySelector('[data-k=ar]').value.trim()].filter(Boolean)})).filter(l => l.names.length);
      const access = $$('.nh-ac').map((r, i) => { const old = cur.access[i] || {}, ok = r.querySelector('[data-k=ok]').checked, en = r.querySelector('[data-k=en]').value.trim(), ar = r.querySelector('[data-k=ar]').value.trim();
        const changed = en !== (old.en || '') || ar !== (old.ar || '');
        return {id: 'a' + (i + 1), en, ar, verified: ok, verifiedBy: ok ? (changed || !old.verified ? who : old.verifiedBy) : null, verifiedOn: ok ? (changed || !old.verified ? today : old.verifiedOn) : null}; }).filter(a => a.en || a.ar);
      try { await NASIB.saveTwin(place.id, {...(cur.profile ? {profile: cur.profile} : {}), name: place.name, landmarks, access, meet: $('#nh-meet').value.trim(), signal: $('#nh-sig').value.trim(), updated: today}); closeSheet(); toast(L('Saved', 'انحفظ')); } catch (e) { toast(e.message); }
    };
  }
  // ---------- ذاكرة المكان: lessons proposed after rehearsals; public only once the owner approves ----------
  async function openMemory() {
    const list = await NASIB.memory(place.id), KIND = {hazard: L('Hazard', 'خطر'), access: L('Access', 'الوصول'), lesson: L('Lesson', 'درس')};
    const row = m => `<div class="item" style="display:block" data-mem="${m.id}"><b dir="auto">${esc(m.text)}</b><div class="small">${KIND[m.kind]}${m.season ? ' · ' + m.season : ''} · ${m.source === 'rehearsal' ? L('from a rehearsal', 'من تدريب') : m.source === 'owner' ? L('by you', 'منك') : L('from a review', 'من مراجعة')} · ${m.approved ? L('public', 'منشور') : L('waiting for you', 'ينتظرك')}</div>
      ${m.approved ? `<div class="choice" style="margin:8px 0 0"><button data-no>${L('Remove', 'احذف')}</button></div>` : `<div class="choice" style="margin:8px 0 0"><button data-ok>${L('Approve', 'وافق')}</button><button data-no>${L('Reject', 'ارفض')}</button></div>`}</div>`;
    openSheet(`<h1>${L('Place memory', 'ذاكرة المكان')}</h1><p class="lead">${L('What this place has learned: hazards, ways in, what worked in rehearsals. No names, no medical details. Nothing is public until you approve it.', 'اللي تعلّمه هالمكان: مخاطر، طرق دخول، شو نفع في التدريبات. بدون أسماء ولا تفاصيل طبية. ما ينشر شي لين توافق.')}</p>
      <div class="list">${list.map(row).join('') || `<p class="empty">${L('Nothing yet.', 'ما في شي للحين.')}</p>`}</div>
      <h2>${L('Add one yourself', 'أضف بنفسك')}</h2>
      <div class="choice" id="nh-mk">${['hazard', 'access', 'lesson'].map((k, i) => `<button data-k="${k}" class="${i ? '' : 'on'}">${KIND[k]}</button>`).join('')}</div>
      <label class="field"><span>${L('What should the next people know?', 'شو لازم يعرفون اللي بعدكم؟')}</span><textarea id="nh-mt" maxlength="400" rows="3" dir="auto" placeholder="${L('In summer the south track is soft after 11 am. Use the north gate.', 'في الصيف طريق الجنوب ناعم بعد الساعة ١١. استخدموا البوابة الشمالية.')}"></textarea></label>
      <div class="row" style="margin-top:12px"><button class="btn soft" onclick="closeSheet()">${L('Close', 'سكّر')}</button><button class="btn clay" id="nh-madd">${L('Add', 'أضف')}</button></div>`);
    $$('#nh-mk button').forEach(b => b.onclick = () => { $$('#nh-mk button').forEach(x => x.classList.remove('on')); b.classList.add('on'); });
    $$('[data-mem] [data-ok], [data-mem] [data-no]').forEach(b => b.onclick = async () => { try { await NASIB.approveMemory(b.closest('[data-mem]').dataset.mem, b.hasAttribute('data-ok')); openMemory(); status(); } catch (e) { toast(e.message); } });
    $('#nh-madd').onclick = async () => { const t = $('#nh-mt').value.trim(); if (t.length < 3) return;
      try { const r = await NASIB.proposeMemory(place.id, $('#nh-mk .on').dataset.k, t, null, 'owner'); await NASIB.approveMemory(r.id, true); openMemory(); } catch (e) { toast(e.message); } };
  }

  // a Golden Drop started on this phone is also announced to the people who know this place
  document.addEventListener('click', e => { if (e.target.id === 'go-drop' && connected) setTimeout(() => { const d = JSON.parse(localStorage.getItem('biz.drop') || 'null');
    if (d) NASIB.postUpdate(place.id, 'drop', L(`Golden Drop at ${place.name}: +${d.bonus} grains until ${new Date(d.end).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'})}. Come together.`, `الهبّة الذهبية في ${place.name}: +${d.bonus} حبة لين ${new Date(d.end).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'})}. تعالوا مع بعض.`), new Date(d.end).toISOString()).catch(() => {}); }, 50); });

  window.nasibHostStart = () => { if (!$('#nasib-host')) $('#v-seal').insertAdjacentHTML('beforeend', '<div id="nasib-host" style="margin-top:26px"></div>'); status(); connect(); };
  // the page may have started the Seal screen before this file arrived (a fast reload): then start here, once
  if (typeof place !== 'undefined' && place && typeof privateKey !== 'undefined' && privateKey && !$('#nasib-host')) window.nasibHostStart();
})();
