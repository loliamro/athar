// The opening, after the splash. Three screens and about thirty seconds to the first clue:
//   1. Nobody has the full story (one sentence)   2. Your name   3. Your first clue, and what to do with it.
// A piece is given automatically (different from the friend's, if they came by a friend's link); choosing one is optional.
// The rules are learned by playing; "How to play" is one tap away in the case.
// Uses the page's helpers ($, esc, toast, setLang, LANG) and NASIB, drawn in the existing .intro style.
(() => {
  const L = (en, ar) => (LANG === 'ar' ? ar : en);
  const R = STORY.ROLE;
  const EMBLEM = {navigator: 'dhow', weaver: 'sadu', farmer: 'farms', falconer: 'falcon'};   // Athar's own stamps
  const Q = new URLSearchParams(location.search), viaFriend = Q.has('play') && Q.get('join');
  let i = 0, box = null, role = null, friend = null, picking = false;
  const t = o => L(o.en, o.ar);

  const head = `<div class="logo"><b>athar</b><span>أثر</span></div>`;
  const steps = [
    // 1 · curiosity
    () => `<div>${head}${window.ATHAR_DM && !ATHAR_DM.on ? '<button class="dm-open" data-dm-open translate="no"><span>Demo Mode</span><span lang="ar">الوضع التجريبي</span></button>' : ''}<span class="st-fic" style="margin-top:22px">${L('A MYSTERY GAME · AL DHAFRA', 'لعبة لغز · الظفرة')}</span>
        <div class="giant" lang="ar" style="margin-top:6px">النصف</div><div class="wv" style="background-image:url(assets/dune/weave/weave-caravan.svg)"></div></div>
      <div><p class="ar-t" lang="ar">ما أحد عنده القصة كاملة.</p><h3>Nobody has the full story.</h3>
        <p class="t" dir="auto" style="font-size:18px">${viaFriend ? L('A friend sent you half of a mystery. Your half is waiting.', 'صديق أرسل لك نصف لغز. ونصفك ينتظرك.')
          : L('Everyone gets a different half of the same mystery. Your friends hold the rest, and real places in Al Dhafra unlock what comes next.', 'كل واحد يحصل على نصيب مختلف من اللغز نفسه. أصحابك يحملون البقية، وأماكن حقيقية في الظفرة تفتح ما بعدها.')}</p></div>`,
    // 2 · name
    () => `<div>${head}<h3 style="margin-top:26px">${L('What should your friends call you?', 'بماذا يناديك أصحابك؟')}</h3>
        <p class="t">${L('Only the people you play with see it. No phone number, no email.', 'لا يراه إلا من تلعب معهم. بلا رقم هاتف، بلا بريد.')}</p></div>
      <div><input id="si-name" class="si-input" maxlength="30" dir="auto" autocomplete="nickname" aria-label="${L('Your name', 'اسمك')}" value="${esc((typeof NASIB !== 'undefined' && NASIB.profile && NASIB.profile.name) || localStorage.getItem('athar.si.name') || '')}">
        <p class="fine" id="si-name-note"></p></div>`,
    // 3 · the first clue, and the one thing to do with it
    () => { const r = R[role], pr = STORY.T['prologue.' + role]();
      return `<div>${head}
        <article class="st-doc st-letter si-clue"><header><span class="mono">${L('YOUR FIRST CLUE', 'أول دليل لك')}</span><span class="si-em si-small" data-stamp="${EMBLEM[role]}" aria-hidden="true"></span></header>
          <h4>${L(`Your half: ${r.who.en}’s testimony`, `نصفك: شهادة ${r.who.ar}`)}</h4><p dir="auto">${esc(t(pr.body))}</p></article>
        <p class="si-missing"><b>${L('Your friend holds the other half.', 'النصف الآخر مع صديقك.')}</b> ${friend ? L(`${friend.name} has it, and your chapter has started.`, `هي مع ${friend.name}، وفصلكما بدأ.`) : L('Send a friend the other half. They get a different clue, and you solve it together.', 'أرسل لصديق النصف الآخر. يحصل على دليل مختلف، وتحلّانه معًا.')}</p>
        ${picking ? `<div class="si-pick">${Object.keys(R).map(k => `<button class="${k === role ? 'on' : ''}" data-si-role="${k}"><span class="si-em" data-stamp="${EMBLEM[k]}" aria-hidden="true"></span>${t(R[k].who)}<small>${t(R[k].knows)}</small></button>`).join('')}</div>`
          : ''}</div>
      <div class="si-moves">${friend ? `<button class="btn clay" data-si-go="story">${L(`Compare clues with ${friend.name}`, `قارن الأدلة مع ${friend.name}`)}</button>`
          : `<button class="btn clay" data-si-go="invite">${L('Send the other half to a friend', 'أرسل النصف الآخر لصديق')}</button><button class="btn soft" data-si-go="look">${L('Look around first', 'تجوّل أولًا')}</button>`}</div>`; },
  ];

  function draw() {
    box.innerHTML = `${steps[i]()}
      <div class="si-foot">${i < 2 ? `<div class="dots">${[0, 1, 2].map(k => `<span class="${k <= i ? 'on' : ''}"></span>`).join('')}</div>
        <button class="btn clay si-next" id="si-next">${i === 0 ? L('Start', 'ابدأ') : L('Get my half', 'أعطني نصفي')}</button>
        ${i === 0 && !(window.ATHAR_DEMO && ATHAR_DEMO.on) ? `<button class="btn soft si-demo" id="si-demo">${L('Try the interactive demo', 'جرّب التجربة التفاعلية')}</button>` : ''}
        ${i === 0 ? `<button class="si-skip" id="si-skip">${L('Just look around', 'تجوّل فقط')}</button>` : ''}` : ''}
      <button class="lang" id="si-lang">${LANG === 'ar' ? 'English' : 'عربي'}</button></div>`;
    box.scrollTop = 0; if (typeof fillStamps === 'function') fillStamps(box);
    const nx = $('#si-next'), sk = $('#si-skip'), ch = $('#si-change');
    const dm = $('#si-demo'); if (dm) dm.onclick = () => ATHAR_DEMO.enter(LANG);
    if (nx) nx.onclick = next; if (sk) sk.onclick = () => done('look'); if (ch) ch.onclick = () => { picking = true; draw(); };
    $('#si-lang').onclick = () => { setLang(LANG === 'ar' ? 'en' : 'ar'); draw(); };
    box.querySelectorAll('[data-si-role]').forEach(b => b.onclick = () => changeRole(b.dataset.siRole));
    box.querySelectorAll('[data-si-go]').forEach(b => b.onclick = () => done(b.dataset.siGo));
    const n = $('#si-name'); if (n) { n.onkeydown = e => { if (e.key === 'Enter') next(); }; setTimeout(() => n.focus(), 50); }
  }

  async function next() {
    if (i === 0) { i = 1; return draw(); }
    const v = ($('#si-name').value || '').trim(); if (!v) return toast(L('Add your name', 'أضف اسمك'));
    localStorage.setItem('athar.si.name', v);
    const nx = $('#si-next'); nx.disabled = true; nx.textContent = L('Getting your half…', 'نجهّز نصفك…');
    try {
      await NASIB.init();
      if (!NASIB.profile || NASIB.profile.name !== v) await NASIB.setName(v);
      // through a friend's link: become friends, take a different piece from theirs, and start together
      if (viaFriend) { try { friend = await NASIB.addFriend(Q.get('join')); } catch { friend = null; } }
      const me = await NASIB.storyMe();
      if (me.player) role = me.player.role;
      else { const others = Object.keys(R).filter(k => !viaFriend || k !== Q.get('with')); role = others[Math.floor(Math.random() * others.length)]; await NASIB.storyJoin(role, null, 'auto'); }
      if (friend) { try { await NASIB.storyPlayWith(friend.id); } catch (e) { toast(e.message); friend = null; } history.replaceState(null, '', location.pathname + location.hash); }
      if (window.storyRefresh) storyRefresh();
      i = 2; draw();
    } catch (e) {
      nx.disabled = false; nx.textContent = L('Get my half', 'أعطني نصفي');
      $('#si-name-note').textContent = L('Could not reach Athar. Check your connection and try again, or look around first.', 'تعذّر الوصول إلى أثر. تأكّد من الاتصال وحاول مجددًا، أو تجوّل أولًا.');
    }
  }
  async function changeRole(k) {
    try { await NASIB.storyJoin(k, null, 'chosen'); role = k; picking = false; if (window.storyRefresh) storyRefresh(); draw(); }
    catch (e) { toast(e.message); }
  }

  function done(go) {
    localStorage.setItem('athar.onboarded', '1'); localStorage.removeItem('athar.si.pending');
    const b0 = box; b0.classList.add('out'); setTimeout(() => b0.remove(), 420); box = null;
    if (window.nasibRefresh) nasibRefresh();
    if (go === 'story' && window.storyOpen) setTimeout(storyOpen, 300);
    if (go === 'invite') setTimeout(() => { const b = document.createElement('button'); b.dataset.objGo = 'link'; b.hidden = true; $('#app').appendChild(b); b.click(); b.remove(); }, 300);
  }

  // at = 1 starts at the name (from the home "Start" button); 'how' shows the four rules
  window.storyIntro = (at = 0) => {
    if (box) box.remove();
    sessionStorage.setItem('athar.notif', '1');      // the festival figure waits: the case comes first
    box = document.createElement('div'); box.className = 'intro si'; $('#app').appendChild(box);
    if (at === 'how') return how();
    i = at; picking = false; draw();
  };
  function how() {
    box.innerHTML = `<div>${head}<h3 style="margin-top:22px">${L('How to play', 'كيف تُلعب')}</h3></div>
      <ol class="si-how">
        <li><b>${L('Discover', 'اكتشف')}</b> ${L('You get a clue nobody else has.', 'تحصل على دليل ليس عند أحد غيرك.')}</li>
        <li><b>${L('Connect', 'تواصل')}</b> ${L('A friend has the missing half. Play together and compare.', 'صديق معه النصف الآخر. العبا معًا وقارنا.')}</li>
        <li><b>${L('Solve', 'احلل')}</b> ${L('Answer one question together, then make a choice of your own.', 'أجيبا عن سؤال واحد معًا، ثم اتخذ قرارك أنت.')}</li>
        <li><b>${L('Unlock', 'افتح')}</b> ${L('Some parts open only at real places in Al Dhafra, when you scan the place’s Athar Seal.', 'بعض الأجزاء لا تُفتح إلا في أماكن حقيقية في الظفرة، حين تمسح ختم أثر في المكان.')}</li>
      </ol>
      <p class="si-safe">${L('Grains are earned by scanning places and spent at local businesses. Real emergencies are never part of the game: 998 is on every screen.', 'الحبات تُكسب بمسح الأماكن وتُصرف عند المحلات المحلية. والطوارئ الحقيقية ليست جزءًا من اللعبة أبدًا: ٩٩٨ في كل شاشة.')}</p>
      <div class="si-foot"><button class="btn clay si-next" id="si-ok">${L('Back to my investigation', 'ارجع لقضيتي')}</button></div>`;
    $('#si-ok').onclick = () => { const b0 = box; b0.classList.add('out'); setTimeout(() => b0.remove(), 420); box = null; };
  }
  if (!localStorage.getItem('athar.onboarded') && !location.hash) { if (viaFriend) localStorage.setItem('athar.si.pending', '1'); window.storyIntro(); }
})();
