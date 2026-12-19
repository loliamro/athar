// Messages (Community): a small chat. Threads with the EXAMPLE accounts are kept on this phone and the replies are
// scripted, labelled as such. Moments sent by real friends (لك نصيب) stay under Friends. Nothing here is sent anywhere.
(function () {
  const $ = s => document.querySelector(s);
  const L = (en, ar) => (document.documentElement.lang === 'ar' ? ar : en);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const KEY = 'athar.chats';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
  const save = d => localStorage.setItem(KEY, JSON.stringify(d));
  // handle -> [opening line (en, ar), scripted replies (en, ar)...]
  const BOTS = {
    'faisal.delma': [['Marhaba! Thinking of Delma? Ask me about the ferry.', 'هلا! تفكر في دلما؟ اسألني عن العبّارة.'], [['Bring a jacket, the wind on deck is cold.', 'خذ جاكيت، هواء العبّارة بارد.'], ['The old port is best early, before the boats go out.', 'الميناء القديم أحلى بدري، قبل ما تطلع القوارب.'], ['Tell me when you are coming and I will tell you where to eat.', 'قل لي متى جاي وأقول لك وين تاكل.']]],
    'maitha.dhafra': [['Sadu class is on Thursday if you want to come.', 'درس السدو الخميس إذا تبي تجي.'], [['Bring patience. I will bring the thread.', 'جيب صبرك. وأنا أجيب الخيط.'], ['Everyone ruins the first band. That is how it works.', 'الكل يخرّب أول شريط. هذا هو الشغل.'], ['Come early, the tea is the best part.', 'تعال بدري، الشاهي أحلى شي.']]],
    'sara.lens': [['Golden hour at Moreeb tomorrow, 5:20. Join?', 'الساعة الذهبية في مريب بكرة، ٥:٢٠. تجي؟'], [['Bring a tripod if you have one.', 'جيب ترايبود إذا عندك.'], ['The ridge is empty before sunset. Wear closed shoes.', 'القمة فاضية قبل الغروب. البس جزمة مقفلة.'], ['I will wait ten minutes, no more!', 'أنتظر عشر دقايق، مو أكثر!']]],
    'obaid.camper': [['Camp is up past Moreeb. Dallah is on, come by.', 'نصبنا الخيمة بعد مريب. والدلّة على النار، مرّ علينا.'], [['No signal there, so tell me before you leave.', 'ما في شبكة هناك، قل لي قبل لا تطلع.'], ['Bring water. Extra. Trust me.', 'جيب موية. زيادة. صدّقني.'], ['We will keep a cup for you.', 'نخلّي لك فنجان.']]],
    'hind.sets': [['Did you get your half yet? No spoilers!', 'وصلك نصفك؟ بدون حرق!'], [['I keep getting the wrong half, it is a talent.', 'دايم يجيني النصف الغلط، موهبة.'], ['Compare photographs first, then argue.', 'قارنوا الصور أول، وبعدين تجادلون.'], ['Message me when you reach the farm.', 'راسلني إذا وصلت المزرعة.']]],
    'tariq.runs': [['Sand race Saturday. Family area is on the left side.', 'سباق الرمل السبت. منطقة العائلات على اليسار.'], [['Come at nine, it gets crowded after.', 'تعال التاسعة، بعدها يزدحم.'], ['Never stand near the track. Ridge is better.', 'لا تقف قرب المضمار. القمة أحسن.'], ['Bring ear protection for kids.', 'جيب سماعات للأطفال.']]]
  };
  const hhmm = t => new Date(t).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
  let open = null;

  function thread(h) {
    const d = load(); if (!d[h]) { const [ar0] = [BOTS[h][0]]; d[h] = [{from: 'them', en: ar0[0], ar: ar0[1], t: Date.now() - 36e5}]; save(d); }
    return d[h];
  }
  function list() {
    const rows = Object.keys(BOTS).map(h => {
      const a = (typeof ACC !== 'undefined' ? ACC : {})[h] || {name: h}, last = thread(h).slice(-1)[0], txt = last.from === 'me' ? last.text : L(last.en, last.ar);
      return `<button class="msg-row" data-msg-open="${h}">${window.avatar ? avatar(h, 44) : ''}<div><b>${esc(L(a.name, a.ar || a.name))}</b><span dir="auto">${last.from === 'me' ? L('You: ', 'أنت: ') : ''}${esc(txt)}</span></div><i class="mono">${hhmm(last.t)}</i></button>`;
    }).join('');
    $('#msgs').innerHTML = `<p class="fine msg-note">${L('EXAMPLE CHATS: these accounts are made up and their replies are scripted so you can see how messages work. Chats stay on this phone.', 'هذه محادثات تجريبية: الحسابات غير حقيقية وردودها مكتوبة مسبقًا، لتشوف كيف تعمل الرسائل. المحادثات تبقى على جوالك فقط.')}</p>
      <div class="msg-list">${rows}</div>
      <button class="msg-moments" data-view-go="people"><b>${L('Moments from your friends', 'لحظات من أصدقائك')}</b><span>${L('Things friends sent you from a real place (لك نصيب)', 'أشياء أرسلها لك أصدقاؤك من مكان حقيقي (لك نصيب)')}</span></button>`;
  }
  function chat(h) {
    open = h; const a = (typeof ACC !== 'undefined' ? ACC : {})[h] || {name: h};
    $('#msgs').innerHTML = `<div class="msg-top"><button class="msg-back" data-msg-back aria-label="${L('Back', 'رجوع')}">←</button>${window.avatar ? avatar(h, 36) : ''}<div><b>${esc(L(a.name, a.ar || a.name))}</b><span class="mono">${L('EXAMPLE ACCOUNT · SCRIPTED REPLIES', 'حساب تجريبي · الردود مكتوبة مسبقًا')}</span></div></div>
      <div class="msg-thread" id="msg-thread">${thread(h).map(m => `<p class="msg ${m.from}"><span dir="auto">${esc(m.from === 'me' ? m.text : L(m.en, m.ar))}</span><i class="mono">${hhmm(m.t)}${m.from === 'them' && m.scripted ? ' · ' + L('SCRIPTED', 'مكتوب مسبقًا') : ''}</i></p>`).join('')}</div>
      <form class="msg-form" id="msg-form"><input maxlength="300" placeholder="${L('Message…', 'رسالة…')}" aria-label="${L('Your message', 'رسالتك')}"><button class="btn clay" type="submit">${L('Send', 'أرسل')}</button></form>`;
    const t = $('#msg-thread'); t.scrollTop = t.scrollHeight;
  }
  function render() { if (!$('#msgs')) return; open ? chat(open) : list(); }
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-msg-open]'); if (o) return chat(o.dataset.msgOpen);
    if (e.target.closest('[data-msg-back]')) { open = null; list(); }
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'msg-form') return; e.preventDefault();
    const i = e.target.querySelector('input'), v = i.value.trim(); if (!v || !open) return;
    const h = open, d = load(); (d[h] = d[h] || thread(h)).push({from: 'me', text: v, t: Date.now()}); save(d); chat(h);
    setTimeout(() => {   // a scripted reply, labelled
      const dd = load(), n = dd[h].filter(m => m.from === 'them' && m.scripted).length, r = BOTS[h][1][n % BOTS[h][1].length];
      dd[h].push({from: 'them', en: r[0], ar: r[1], t: Date.now(), scripted: 1}); save(dd); if (open === h && $('#v-msgs').classList.contains('on')) chat(h);
    }, 1100);
  });
  window.msgsRender = () => { open = null; render(); };
  window.msgsRefresh = render;
  if ($('#msgs')) render();
})();
