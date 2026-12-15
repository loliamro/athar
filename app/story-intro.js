// The opening of Athar, after the splash: the mystery first, then how it is played, your name, your character,
// and your first move. Athar is a game played through the people you share with and the places you visit;
// the social part is how the story travels, not a separate app with a game in it.
// Uses the page's helpers ($, esc, toast, setLang, LANG) and NASIB; drawn in the existing .intro style.
(() => {
  const L = (en, ar) => (LANG === 'ar' ? ar : en);
  const R = STORY.ROLE;
  const EMBLEM = {navigator: 'dhow', weaver: 'sadu', farmer: 'farms', falconer: 'falcon'};   // Athar's own stamps
  let i = 0, box = null, choice = null;

  const steps = [
    // 1 · the mystery
    () => `<div><div class="logo"><b>athar</b><span>أثر</span></div>
        <span class="st-fic" style="margin-top:22px">${L('FICTION · THE OTHER HALF', 'قصة متخيَّلة · النصف الآخر')}</span>
        <div class="giant" lang="ar" style="margin-top:6px">النصف</div><div class="wv" style="background-image:url(assets/dune/weave/weave-caravan.svg)"></div></div>
      <div><p class="ar-t" lang="ar">ما أحد عنده القصة كاملة.</p><h3>Nobody has the full story.</h3>
        <p class="t" dir="auto">${esc(L(STORY.PREMISE.en, STORY.PREMISE.ar))}</p>
        <p class="t" dir="auto" style="font-weight:700">${L('Fifty years later, the pieces are in Al Dhafra again, and one of them is yours.', 'بعد خمسين سنة، عادت الأنصبة إلى الظفرة، وواحد منها لك.')}</p></div>`,
    // 2 · how it is played
    () => `<div><div class="logo"><b>athar</b><span>أثر</span></div>${LANG === 'ar' ? '' : `<p class="ar-t" lang="ar" style="margin-top:22px;text-align:start">كيف تُلعب</p>`}<h3>${L('How it is played', 'كيف تُلعب')}</h3></div>
      <ol class="si-how">
        <li><b>${L('You carry one piece.', 'تحمل نصيبًا واحدًا.')}</b> ${L('A character, with things only they knew.', 'شخصية، ومعها أشياء لم يعرفها غيرها.')}</li>
        <li><b>${L('Your people carry the others.', 'أهلك وأصحابك يحملون البقية.')}</b> ${L('Every photo you send them, every moment you share, is how the pieces travel. You solve it by talking to them.', 'كل صورة ترسلها لهم، وكل لحظة تشاركها، هي الطريقة التي تنتقل بها الأنصبة. وتحلّها بالكلام معهم.')}</li>
        <li><b>${L('Some chapters open only at real places.', 'بعض الفصول لا تُفتح إلا في أماكن حقيقية.')}</b> ${L('A farm, a fort, a café in Al Dhafra. You scan the place’s Athar Seal to prove you are there.', 'مزرعة، حصن، مقهى في الظفرة. تمسح ختم أثر في المكان لتثبت أنك هناك.')}</li>
        <li><b>${L('What you keep, show or bury changes someone else’s story.', 'ما تحتفظ به أو تكشفه أو تدفنه يغيّر قصة شخص آخر.')}</b> ${L('Even a stranger’s.', 'حتى قصة غريب.')}</li>
      </ol>
      <p class="si-safe">${L('Real emergencies are never part of the game. 998 is on every screen.', 'الطوارئ الحقيقية ليست جزءًا من اللعبة أبدًا. ٩٩٨ موجود في كل شاشة.')}</p>`,
    // 3 · your name
    () => `<div><div class="logo"><b>athar</b><span>أثر</span></div>${LANG === 'ar' ? '' : `<p class="ar-t" lang="ar" style="margin-top:22px;text-align:start">اسمك في القصة</p>`}<h3>${L('Your name in the story', 'اسمك في القصة')}</h3>
        <p class="t">${L('The name your people see when you show them a piece or invite them into a chapter. No phone number, no email.', 'الاسم الذي يراه أهلك حين تُطلعهم على نصيب أو تدعوهم إلى فصل. بلا رقم هاتف، بلا بريد.')}</p></div>
      <div><label class="field"><span>${L('Your name', 'اسمك')}</span><input id="si-name" maxlength="30" dir="auto" autocomplete="nickname" value="${esc((typeof NASIB !== 'undefined' && NASIB.profile && NASIB.profile.name) || localStorage.getItem('athar.si.name') || '')}" style="width:100%;height:56px;border:2px solid var(--k);padding:0 14px;font-size:20px;background:#fff"></label>
        <p class="fine" id="si-name-note"></p></div>`,
    // 4 · your character
    () => `<div><div class="logo"><b>athar</b><span>أثر</span></div>${LANG === 'ar' ? '' : `<p class="ar-t" lang="ar" style="margin-top:18px;text-align:start">شخصيتك</p>`}<h3>${L('Choose who you carry', 'اختر من تحمل')}</h3>
        <p class="t">${L('Each of the four knew one part of that night, and nothing else.', 'كل واحد من الأربعة عرف جزءًا من تلك الليلة، ولا شيء غيره.')}</p></div>
      <div class="si-chars">${Object.keys(R).map(k => `<button class="si-char ${choice === k ? 'on' : ''}" data-si-char="${k}" style="--c:${R[k].col}">
          <span class="si-em" data-stamp="${EMBLEM[k]}" aria-hidden="true"></span>
          <span><b>${L(R[k].en, R[k].ar)}</b><small lang="ar">${R[k].ar} · ${R[k].who.ar}</small><small>${L('knew', 'عرف')} ${L(R[k].knows.en, R[k].knows.ar)}</small></span></button>`).join('')}
        <button class="si-later ${choice === 'later' ? 'on' : ''}" data-si-char="later">${L('Let Athar choose from what I do', 'دع أثر يختار مما أفعله')}<small>${L('Once you have been somewhere, the matcher on your phone suggests one', 'بعد أن تزور مكانًا، يقترح المطابِق على هاتفك واحدًا')}</small></button></div>`,
    // 5 · the first move
    () => { const r = choice && R[choice];
      return `<div><div class="logo"><b>athar</b><span>أثر</span></div>
        ${r ? `<span class="si-em si-big" data-stamp="${EMBLEM[choice]}" aria-hidden="true"></span>${LANG === 'ar' ? '' : `<p class="ar-t" lang="ar" style="text-align:start">معك نصيب ${r.ar}</p>`}<h3>${L(`You carry ${r.en}’s piece`, `معك نصيب ${r.ar}`)}</h3>
          <p class="t">${esc(L(STORY.T['prologue.' + choice]().body.en, STORY.T['prologue.' + choice]().body.ar))}</p>`
          : `${LANG === 'ar' ? '' : `<p class="ar-t" lang="ar" style="margin-top:22px;text-align:start">أول خطوة</p>`}<h3>${L('Your first move', 'أول خطوة')}</h3><p class="t">${L('Go somewhere in Al Dhafra and scan its Seal, or post what you see. Athar will match a piece to you from it.', 'اذهب إلى مكان في الظفرة وامسح ختمه، أو انشر ما تراه. سيطابق لك أثر نصيبًا منه.')}</p>`}</div>
      <div class="si-moves">
        ${r ? `<button class="btn clay" data-si-go="story">${L('Read your first paper', 'اقرأ أول ورقة')}</button>` : ''}
        <button class="btn ${r ? 'soft' : 'clay'}" data-si-go="people">${L('Bring in your people: one of them holds the other half', 'أدخل أهلك وأصحابك: أحدهم يحمل النصف الآخر')}</button>
        <button class="btn soft" data-si-go="look">${L('Look around first', 'تجوّل أولًا')}</button></div>`; },
  ];

  function draw() {
    const last = i === steps.length - 1;
    box.innerHTML = `${steps[i]()}
      <div class="si-foot"><div class="dots">${steps.map((_, k) => `<span class="${k <= i ? 'on' : ''}"></span>`).join('')}</div>
      ${last ? '' : `<div class="row2"><button class="btn soft" id="si-back">${i ? L('Back', 'رجوع') : L('Skip', 'تخطي')}</button><button class="btn clay" id="si-next">${L('Next', 'التالي')}</button></div>`}
      <button class="lang" id="si-lang">${LANG === 'ar' ? 'English' : 'عربي'}</button></div>`;
    box.scrollTop = 0; if (typeof fillStamps === 'function') fillStamps(box);
    const nx = $('#si-next'), bk = $('#si-back');
    if (bk) bk.onclick = () => (i ? (i--, draw()) : done('look'));
    if (nx) nx.onclick = next;
    $('#si-lang').onclick = () => { setLang(LANG === 'ar' ? 'en' : 'ar'); draw(); };
    box.querySelectorAll('[data-si-char]').forEach(b => b.onclick = () => { choice = b.dataset.siChar; draw(); });
    box.querySelectorAll('[data-si-go]').forEach(b => b.onclick = () => done(b.dataset.siGo));
    const n = $('#si-name'); if (n) { n.onkeydown = e => { if (e.key === 'Enter') next(); }; }
  }

  async function next() {
    const nx = $('#si-next');
    if (i === 2) {                                   // the name: saved on the server, so your people can see it
      const v = ($('#si-name').value || '').trim(); if (!v) return toast(L('Add your name', 'أضف اسمك'));
      localStorage.setItem('athar.si.name', v); nx.disabled = true;
      try { await NASIB.init(); if (!NASIB.profile || NASIB.profile.name !== v) await NASIB.setName(v); }
      catch { $('#si-name-note').textContent = L('No connection: your name is kept on this phone and saved when you are online.', 'لا يوجد اتصال: اسمك محفوظ على هذا الهاتف وسيُحفظ حين تتصل.'); }
      nx.disabled = false;
    }
    if (i === 3) {                                   // the character: joins the story on the server
      if (!choice) return toast(L('Choose one, or let Athar choose', 'اختر واحدًا، أو دع أثر يختار'));
      if (choice !== 'later') {
        nx.disabled = true;
        try { await NASIB.init(); if (!NASIB.profile) await NASIB.setName(localStorage.getItem('athar.si.name') || 'Visitor'); await NASIB.storyJoin(choice, null, 'chosen'); if (window.storyRefresh) storyRefresh(); }
        catch (e) { nx.disabled = false; return toast(L('Could not reach Athar. Try again, or let Athar choose later.', 'تعذّر الوصول إلى أثر. حاول مجددًا، أو دع أثر يختار لاحقًا.')); }
      }
    }
    i++; draw();
  }

  function done(go) {
    localStorage.setItem('athar.onboarded', '1');
    box.classList.add('out'); setTimeout(() => box.remove(), 420);
    if (window.nasibRefresh) nasibRefresh();
    if (go === 'story' && window.storyOpen) setTimeout(storyOpen, 300);
    if (go === 'people') setTimeout(() => { const b = document.createElement('button'); b.dataset.people = ''; b.hidden = true; $('#app').appendChild(b); b.click(); b.remove(); }, 300);
  }

  window.storyIntro = (at = 0) => {
    if (box) box.remove();
    sessionStorage.setItem('athar.notif', '1');      // the festival figure waits: the story comes first
    i = at; box = document.createElement('div'); box.className = 'intro si'; $('#app').appendChild(box); draw();
  };
  if (!localStorage.getItem('athar.onboarded') && !location.hash) window.storyIntro();
})();
