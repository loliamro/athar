// "What did you think?": anonymous feedback for the Tatweer Hackathon (supabase/feedback.sql).
// Six 1-5 ratings (enjoyment, clarity, collaboration, navigation, wish to visit Al Dhafra, wish to return), optional difficulties, suggestions and a sentence, which parts were tried. No name, email, phone or id is sent: the row goes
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
  const QS = [['enjoyment', 'How much did you enjoy the game?', 'قد إيش استمتعت باللعبة؟'], ['clarity', 'How easy was it to understand?', 'قد إيش كانت سهلة الفهم؟'],
    ['collaboration', 'How well did playing with a friend work?', 'قد إيش نجح اللعب مع صديق؟'], ['navigation', 'How easy was it to find your way around?', 'قد إيش كان التنقل سهلًا؟'],
    ['visit_likelihood', 'How likely are you to visit Al Dhafra?', 'قد إيش ممكن تزور الظفرة؟'], ['return_interest', 'How likely are you to come back to Athar?', 'قد إيش ممكن ترجع لأثر؟']];
  function open(source = 'app') {
    if (typeof openSheet !== 'function') return;
    localStorage.setItem('athar.fb.asked', '1');
    openSheet(`<div class="fb" translate="no"><h3>${L('What did you think?', 'وش رأيك؟')}</h3>
      <p class="fine">${L('Anonymous: no name, email or phone. Answer what you like; 1 is low, 5 is high. It helps us improve Athar for the Tatweer Hackathon.', 'بدون اسم أو إيميل أو رقم. جاوب على ما تحب؛ ١ قليل و٥ كثير. يساعدنا نطوّر أثر لهاكاثون تطوير.')}</p>
      ${QS.map(([k, en, ar]) => `<p class="fb-q">${L(en, ar)}</p><div class="fb-rate" role="radiogroup" data-q="${k}" aria-label="${L(en, ar)}">${[1, 2, 3, 4, 5].map(n => `<button role="radio" aria-checked="false" data-fb-r="${n}">${AR() ? '١٢٣٤٥'[n - 1] : n}</button>`).join('')}</div>`).join('')}
      <div class="fb-ends"><span>${L('Low', 'قليل')}</span><span>${L('High', 'كثير')}</span></div>
      <p class="fb-q">${L('Was anything difficult? (optional)', 'هل كان شيء صعبًا؟ (اختياري)')}</p>
      <textarea id="fb-diff" maxlength="400" rows="2" dir="auto"></textarea>
      <p class="fb-q">${L('What should we change? (optional)', 'وش نغيّر؟ (اختياري)')}</p>
      <textarea id="fb-sugg" maxlength="400" rows="2" dir="auto"></textarea>
      <p class="fb-q">${L('Anything else? (optional)', 'أي شيء ثاني؟ (اختياري)')}</p>
      <textarea id="fb-note" maxlength="280" rows="2" dir="auto"></textarea>
      <p class="fb-q">${L('Which part did you try? (optional)', 'أي جزء جرّبت؟ (اختياري)')}</p>
      <div class="fb-parts">${PARTS.map(([k, en, ar]) => `<label><input type="checkbox" value="${k}"> ${L(en, ar)}</label>`).join('')}</div>
      <button class="btn clay" id="fb-send" disabled style="width:100%">${L('Send', 'أرسل')}</button>
      <button class="fb-later" onclick="closeSheet()">${L('Not now', 'ليس الآن')}</button></div>`);
    const q = s => document.querySelector(s), got = {};
    document.querySelectorAll('.fb-rate [data-fb-r]').forEach(b => b.onclick = () => { const g = b.closest('.fb-rate'), n = +b.dataset.fbR; got[g.dataset.q] = n;
      g.querySelectorAll('[data-fb-r]').forEach(x => { x.classList.toggle('on', +x.dataset.fbR <= n); x.setAttribute('aria-checked', x === b); }); q('#fb-send').disabled = false; });
    q('#fb-send').onclick = async () => {
      const b = q('#fb-send'); b.disabled = true;
      try {
        await send({...got, difficulties: q('#fb-diff').value.trim() || null, suggestions: q('#fb-sugg').value.trim() || null, note: q('#fb-note').value.trim() || null,
          parts: [...document.querySelectorAll('.fb-parts input:checked')].map(i => i.value),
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
