// "What did you think?": anonymous feedback for the Tatweer Hackathon (supabase/feedback.sql).
// A 1-5 rating, an optional sentence, which parts were tried. No name, email, phone or id is sent: the row goes
// straight to the database with the public key, not through a signed-in session, so it works the same in the demo.
// Automated test browsers and local test servers mark their rows as test data.
//   ATHAR_FB.open(source)   ATHAR_FB.maybe(source)  (asks once, after a natural moment)
(() => {
  const AR = () => typeof LANG !== 'undefined' ? LANG === 'ar' : (localStorage.getItem('athar.lang') === 'ar');
  const L = (en, ar) => AR() ? ar : en;
  const PARTS = [['game', 'The mystery', 'اللغز'], ['camera', 'The camera', 'الكاميرا'], ['stories', 'Stories', 'القصص'], ['business', 'The farm app', 'تطبيق المزرعة'], ['emergency', 'Emergency', 'الطوارئ']];
  const testRun = () => navigator.webdriver === true || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  async function send(row) {
    const c = window.ATHAR_NASIB || {};
    const r = await fetch(c.url + '/rest/v1/feedback', {method: 'POST', headers: {apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json', Prefer: 'return=minimal'},
      body: JSON.stringify({...row, is_test: testRun()})});
    if (!r.ok) throw new Error(L('Could not send. Check the connection.', 'تعذّر الإرسال. تأكد من الاتصال.'));
  }
  function open(source = 'app') {
    if (typeof openSheet !== 'function') return;
    localStorage.setItem('athar.fb.asked', '1');
    openSheet(`<div class="fb" translate="no"><h3>${L('What did you think?', 'وش رأيك؟')}</h3>
      <p class="fine">${L('Anonymous: no name, email or phone. It helps us improve Athar for the Tatweer Hackathon.', 'بدون اسم أو إيميل أو رقم. يساعدنا نطوّر أثر لهاكاثون تطوير.')}</p>
      <div class="fb-rate" role="radiogroup" aria-label="${L('Your rating, 1 to 5', 'تقييمك من ١ إلى ٥')}">${[1, 2, 3, 4, 5].map(n => `<button role="radio" aria-checked="false" data-fb-r="${n}">${AR() ? '١٢٣٤٥'[n - 1] : n}</button>`).join('')}</div>
      <div class="fb-ends"><span>${L('Not for me', 'ما عجبني')}</span><span>${L('Loved it', 'حبيته')}</span></div>
      <textarea id="fb-note" maxlength="280" rows="3" dir="auto" placeholder="${L('One sentence, if you like (optional)', 'جملة واحدة إن حبيت (اختياري)')}"></textarea>
      <p class="fb-q">${L('Which part did you try? (optional)', 'أي جزء جرّبت؟ (اختياري)')}</p>
      <div class="fb-parts">${PARTS.map(([k, en, ar]) => `<label><input type="checkbox" value="${k}"> ${L(en, ar)}</label>`).join('')}</div>
      <button class="btn clay" id="fb-send" disabled style="width:100%">${L('Send', 'أرسل')}</button>
      <button class="fb-later" onclick="closeSheet()">${L('Not now', 'ليس الآن')}</button></div>`);
    let rating = 0; const q = s => document.querySelector(s);
    document.querySelectorAll('[data-fb-r]').forEach(b => b.onclick = () => { rating = +b.dataset.fbR;
      document.querySelectorAll('[data-fb-r]').forEach(x => { const on = +x.dataset.fbR <= rating; x.classList.toggle('on', on); x.setAttribute('aria-checked', x === b); }); q('#fb-send').disabled = false; });
    q('#fb-send').onclick = async () => {
      const b = q('#fb-send'); b.disabled = true;
      try {
        await send({rating, note: q('#fb-note').value.trim() || null, parts: [...document.querySelectorAll('.fb-parts input:checked')].map(i => i.value),
          lang: AR() ? 'ar' : 'en', source: window.ATHAR_DEMO && ATHAR_DEMO.on ? 'demo' : source === 'profile' ? 'profile' : 'app'});
        closeSheet(); if (window.toast) toast(L('Thank you. It goes straight to the team.', 'شكرًا. يوصل للفريق مباشرة.'));
      } catch (e) { b.disabled = false; if (window.toast) toast(e.message); }
    };
  }
  // asked once, a moment after something worth reacting to (a demo finished, a case solved, a story shared)
  // never pops up inside automated tests (they open it from the profile instead)
  function maybe(source) { if (localStorage.getItem('athar.fb.asked') || navigator.webdriver) return; setTimeout(() => { if (!document.querySelector('.sheet.on, .cm, .sv, .rw')) open(source); }, 2200); }
  window.ATHAR_FB = {open, maybe, send};
})();
