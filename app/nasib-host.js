// لك نصيب in the business app: the place joins Athar's shared data, then sees the requests that friends of its
// visitors send from shared moments, answers them (accept, decline, ready, done, paid), posts seasonal updates,
// and sees what Athar actually brought it. Uses the page's helpers ($, esc, toast, openSheet, closeSheet, lang, place).
(() => {
  const L = (en, ar) => (lang === 'ar' ? ar : en);
  const REGIONS = [['liwa', 'Liwa', 'ليوا'], ['moreeb', 'Tal Moreeb', 'تل مريب'], ['mirfa', 'Mirfa', 'المرفأ'], ['madinat', 'Madinat Zayed', 'مدينة زايد'], ['ruwais', 'Ruwais', 'الرويس'], ['ghayathi', 'Ghayathi', 'غياثي'], ['sila', 'Al Sila', 'السلع'], ['delma', 'Delma', 'دلما']];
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
  function status(err) {
    const box = $('#nasib-host'); if (!box) return;
    box.innerHTML = `<h2>${L('لك نصيب · requests from Athar', 'لك نصيب · طلبات من أثر')}</h2>
      <p class="small">${err ? esc(err) : L('When a visitor here sends a moment to their family, those people can ask you for something: a box of dates, a palm to adopt, a question. You decide.', 'لما زائر هنا يرسل لحظة لأهله، يقدرون يطلبون منك شي: علبة تمر، نخلة يتبنونها، سؤال. القرار لك.')}</p>
      ${connected ? `<div class="row" style="margin-top:10px"><button class="btn clay" id="nh-req">${L('Requests', 'الطلبات')} <span id="nh-n"></span></button><button class="btn soft" id="nh-menu">${L('What people can ask for', 'شو يقدرون يطلبون')}</button></div>
      <div class="row" style="margin-top:10px"><button class="btn soft" id="nh-up">${L('Post a season update', 'انشر خبر الموسم')}</button><button class="btn soft" id="nh-met">${L('What Athar brought you', 'شو جاب لك أثر')}</button></div>` : ''}`;
    if (!connected) return;
    $('#nh-req').onclick = openRequests; $('#nh-menu').onclick = openMenu; $('#nh-up').onclick = openUpdate; $('#nh-met').onclick = openMetrics;
  }
  async function poll() {
    try { const rows = await NASIB.hostAsks(place.id), n = rows.filter(r => r.status === 'sent').length; const el = $('#nh-n'); if (el) el.textContent = n ? `(${n})` : '';
      if (lastCount >= 0 && n > lastCount) toast(L('New request from Athar', 'طلب جديد من أثر')); lastCount = n; } catch { /* next time */ }
  }

  async function openRequests() {
    const rows = await NASIB.hostAsks(place.id);
    openSheet(`<h1>${L('Requests', 'الطلبات')}</h1><p class="lead">${L('Each one comes from someone whose friend or family member was here. Answer, and they see it straight away.', 'كل طلب من شخص صاحبه أو أهله كانوا هنا. رد، ويشوفونه على طول.')}</p>
      <div class="list">${rows.map(r => `<div class="item" style="display:block" data-ask="${r.id}">
        <b dir="auto">${r.kind === 'request' ? esc(r.text) : esc(r.item_name || '') + (r.qty ? ' × ' + r.qty : '')}</b>
        <div class="small">${esc(r.fromName)} ${L('for', 'لـ')} ${esc(r.forName)} · ${STATUS[r.status] ? L(...STATUS[r.status]) : r.status}${r.kind === 'adopt' ? ' · ' + L('adoption', 'تبنّي') : ''}${r.aed ? ' · AED ' + r.aed : ''}${r.sale_aed != null ? ' · ' + L('paid', 'مدفوع') + ' AED ' + r.sale_aed : ''}</div>
        ${r.kind !== 'request' && r.text ? `<div class="small" dir="auto">“${esc(r.text)}”</div>` : ''}${r.host_note ? `<div class="small">${L('Your note', 'ملاحظتك')}: ${esc(r.host_note)}</div>` : ''}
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
      <input data-k="aed" value="${i.aed ?? ''}" inputmode="decimal" placeholder="AED" style="flex:1;min-width:70px"><select data-k="kind" style="flex:1;min-width:110px"><option value="product" ${i.kind !== 'adopt' && i.kind !== 'experience' ? 'selected' : ''}>${L('Product', 'منتج')}</option><option value="experience" ${i.kind === 'experience' ? 'selected' : ''}>${L('Experience', 'تجربة')}</option><option value="adopt" ${i.kind === 'adopt' ? 'selected' : ''}>${L('Palm to adopt', 'نخلة للتبني')}</option></select></div>`;
    openSheet(`<h1>${L('What people can ask for', 'شو يقدرون يطلبون')}</h1><p class="lead">${L('Your visitors\' families pick from this. Nothing is paid in the app: you accept, then they pay you when it is handed over.', 'أهل زوارك يختارون من هذي. ما في دفع في التطبيق: توافق، وبعدين يدفعون لك عند التسليم.')}</p>
      <label class="field"><span>${L('Name in Arabic', 'الاسم بالعربي')}</span><input id="nh-ar" dir="rtl" value="${esc(c.name_ar || '')}"></label>
      <label class="field"><span>${L('Area', 'المنطقة')}</span><select id="nh-reg">${REGIONS.map(([k, e, a]) => `<option value="${k}" ${k === (c.region || 'liwa') ? 'selected' : ''}>${L(e, a)}</option>`).join('')}</select></label>
      <div id="nh-items">${(menu.length ? menu : [{}]).map(row).join('')}</div>
      <button class="btn soft" id="nh-add" style="margin-top:10px">${L('Add another', 'أضف واحد')}</button>
      <div class="row" style="margin-top:16px"><button class="btn soft" onclick="closeSheet()">${L('Cancel', 'إلغاء')}</button><button class="btn clay" id="nh-save">${L('Save', 'احفظ')}</button></div>`);
    $('#nh-add').onclick = () => $('#nh-items').insertAdjacentHTML('beforeend', row());
    $('#nh-save').onclick = async () => {
      const items = $$('.nh-item').map((r, k) => ({id: 'i' + (k + 1), name: r.querySelector('[data-k=name]').value.trim(), aed: +r.querySelector('[data-k=aed]').value || null, kind: r.querySelector('[data-k=kind]').value})).filter(i => i.name);
      saveCfg({...cfg(), menu: items, name_ar: $('#nh-ar').value.trim(), region: $('#nh-reg').value});
      closeSheet(); await connect(); toast(L('Saved', 'انحفظ'));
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
  async function openMetrics() {
    const m = await NASIB.metrics(place.id);
    const line = (n, en, ar, hint) => `<div class="item" style="display:block"><b style="font-size:26px">${n}</b><div class="small">${L(en, ar)}${hint ? ' · ' + L(...hint) : ''}</div></div>`;
    openSheet(`<h1>${L('What Athar brought you', 'شو جاب لك أثر')}</h1><p class="lead">${L('Counted from real records only: verified Seal scans, requests, and sales you marked as paid.', 'محسوبة من سجلات حقيقية بس: مسح الختم الموثّق، والطلبات، والمبيعات اللي سجلتها مدفوعة.')}</p>
      <h2>${L('Visits', 'الزيارات')}</h2><div class="list">${line(m.visits, 'verified visits', 'زيارة موثّقة')}${line(m.visitors, 'different visitors', 'زائر مختلف')}${line(m.repeat_visitors, 'came back more than once', 'رجعوا أكثر من مرة')}${line(m.off_season_visits, 'visits outside winter', 'زيارات خارج الشتاء')}</div>
      <h2>${L('Interest', 'الاهتمام')}</h2><div class="list">${line(m.moments_shared, 'moments sent from here', 'لحظة انرسلت من هنا')}${line(m.people_reached, 'people who received them', 'شخص وصلته')}</div>
      <h2>${L('Requests and sales', 'الطلبات والمبيعات')}</h2><div class="list">${line(m.requests, 'requests received', 'طلب وصلك')}${line(m.fulfilled, 'handed over', 'تم تسليمها')}${line(m.confirmed_sales, 'confirmed sales', 'مبيعات مؤكدة', ['marked paid by you', 'سجلتها مدفوعة'])}${line('AED ' + m.sales_aed, 'confirmed sales value', 'قيمة المبيعات المؤكدة')}${line(m.new_customers, 'new customers', 'زبائن جدد', ['asked before ever visiting', 'طلبوا قبل ما يزورون'])}${line(m.remote_then_visited, 'asked from far away, then came', 'طلبوا من بعيد وبعدين جو')}</div>
      <button class="btn soft" style="margin-top:14px" onclick="closeSheet()">${L('Close', 'سكّر')}</button>`);
  }

  // a Golden Drop started on this phone is also announced to the people who know this place
  document.addEventListener('click', e => { if (e.target.id === 'go-drop' && connected) setTimeout(() => { const d = JSON.parse(localStorage.getItem('biz.drop') || 'null');
    if (d) NASIB.postUpdate(place.id, 'drop', L(`Golden Drop at ${place.name}: +${d.bonus} grains until ${new Date(d.end).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'})}. Come together.`, `الهبّة الذهبية في ${place.name}: +${d.bonus} حبة لين ${new Date(d.end).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'})}. تعالوا مع بعض.`), new Date(d.end).toISOString()).catch(() => {}); }, 50); });

  window.nasibHostStart = () => { if (!$('#nasib-host')) $('#v-seal').insertAdjacentHTML('beforeend', '<div id="nasib-host" style="margin-top:26px"></div>'); status(); connect(); };
})();
