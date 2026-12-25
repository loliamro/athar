// النصف الآخر · The Other Half, in the Athar visitor app. "Nobody has the full story."
// Each person carries one of four pieces of an invented 1969 story. A piece is matched to them on their phone from
// what they have actually done in Athar (story-ai.js), they open chapters with their own people, each receiving
// something the other does not have, and some chapters only go on when both stand at a participating place (Athar Seal).
// Uses the page's helpers ($, $$, esc, toast, openSheet, closeSheet, store, myPosts, PLACES, LANG) and NASIB.
(() => {
  const L = (en, ar) => (typeof LANG !== 'undefined' && LANG === 'ar' ? ar : en);
  const t2 = o => (o ? L(o.en, o.ar) : '');
  const R = STORY.ROLE;
  const LOCAL = new URLSearchParams(location.search).has('local');
  let S = {player: null, items: [], sessions: [], msgs: [], choices: [], partners: [], hosts: [], spring: null, err: null, at: 0, loading: false};
  let open = false, aiState = null, changing = false;   // changing: the player asked to choose another piece
  const picked = {};   // the numbers someone chose stay chosen when the page redraws

  // ---------- data ----------
  // a refresh asked for while another runs is queued (once) and runs right after it: never dropped, never doubled
  let running = null, queued = null;
  function refresh() {
    if (running) { if (!queued) queued = running.then(() => { queued = null; return refresh(); }); return queued; }
    running = load().finally(() => { running = null; });
    return running;
  }
  async function load() {
    S.loading = true;
    try {
      await NASIB.init();
      if (!NASIB.profile) { S = {...S, player: null, err: null, at: Date.now()}; }
      else {
        const me = await NASIB.storyMe();
        const [partners, hosts, spring] = await Promise.all([me.player ? NASIB.storyPartners().catch(() => []) : [], NASIB.storyHosts().catch(() => []), me.player ? NASIB.springReady().catch(() => null) : null]);
        // a spring chapter between strangers never shows a name: only which side of the buried half they were on
        me.sessions.forEach(x => { if (x.anon) x.partnerName = x.finder === x.partner ? L('the one who dug up your half', 'من نبش نصفك') : L('the one who left the half you found', 'من ترك النصف الذي وجدته'); });
        const all = await NASIB.places().catch(() => []), pn = Object.fromEntries(all.map(x => [x.id, L(x.name, x.name_ar || x.name)]));
        S = {...S, ...me, partners, hosts, spring, placeNames: pn, placeMenus: Object.fromEntries(all.map(x => [x.id, x.menu || []])), err: null, at: Date.now()};
      }
    } catch (e) { S.err = e.message || String(e); }
    S.loading = false; draw();
  }
  const draw = () => { home(); profileTab(); const b = $('#sheet-in [data-story]'), f = document.activeElement; if (open && b && !(b.contains(f) && f.matches('input,textarea,select'))) sheet(true); };   // never redraw under someone typing

  // ---------- small pieces of the page ----------
  const seenKey = 'athar.story.seen';
  const seen = () => JSON.parse(localStorage.getItem(seenKey) || '{}');
  const markSeen = ids => { const s = seen(); ids.forEach(i => s[i] = 1); localStorage.setItem(seenKey, JSON.stringify(s)); };
  const band = role => `<i class="st-band" style="--c:${R[role].col}"></i>`;
  const roleName = role => `<b>${L(R[role].en, R[role].ar)}</b>`;
  const fiction = () => `<span class="st-fic">${L('FICTION · THE OTHER HALF', 'قضية متخيَّلة · النصف الآخر')}</span>`;

  // ---------- the one thing to do next ----------
  // Athar works out where the player is and shows one headline, one line and one main action. Everything else
  // (old papers, other people, settings) is one tap away but never competes with it.
  const live = s => ['invited', 'active', 'solved', 'reunited'].includes(s.status);
  const sharedEp = id => !!JSON.parse(localStorage.getItem('athar.story.shared') || '{}')[id];
  const markShared = id => { const m = JSON.parse(localStorage.getItem('athar.story.shared') || '{}'); m[id] = 1; localStorage.setItem('athar.story.shared', JSON.stringify(m)); };
  const chosen = (s, k) => S.choices.find(c => c.session_id === s.id && c.key === k);
  const ended4 = s => S.items.some(i => i.session_id === s.id && i.mine && (i.key === 'spring.place' || i.key === 'spring.apart'));
  const autoSecond = {};
  function next() {
    if (!NASIB.ready && S.err) return {state: 'offline', kick: L('NO CONNECTION', 'لا يوجد اتصال'), title: L('Your investigation is waiting for a connection', 'قضيتك تنتظر الاتصال'),
      line: L('Everything in it is kept on the server, so nobody can read the other half. Your traces and the map still work.', 'كل ما فيها محفوظ على الخادم حتى لا يقرأ أحد النصف الآخر. آثارك والخريطة ما زالت تعمل.'), go: {label: L('Try again', 'حاول مجددًا'), act: 'retry'}};
    if (!NASIB.profile || !S.player) {
      const found = S.items.find(i => i.key === 'found');
      return found ? {state: 'found', kick: L('YOU DUG SOMETHING UP', 'نبشت شيئًا'), title: L('Someone left half of a case here, and you found it', 'أحدهم ترك نصف قضية هنا، ووجدته أنت'),
          line: L('Take a half of your own and it becomes your investigation too.', 'خذ نصفًا لك فتصبح قضيتك أيضًا.'), go: {label: L('Start', 'ابدأ'), act: 'start'}}
        : {state: 'new', kick: L('A CASE ACROSS AL DHAFRA', 'قضية عبر الظفرة'), title: L('Your first half is waiting', 'نصفك الأول ينتظرك'),
          line: L('Everyone gets a different half of the same mystery. Your friends hold the rest.', 'كل واحد يحصل على نصيب مختلف من اللغز نفسه. وأصحابك يحملون البقية.'), go: {label: L('Start', 'ابدأ'), act: 'start'}};
    }
    const ss = S.sessions.filter(live);
    const inv = ss.find(s => s.status === 'invited' && !s.meA);
    if (inv) return {state: 'invited', s: inv, kick: inv.chapter === 4 ? L('SPRING', 'الربيع') : L('THE OTHER HALF', 'النصف الآخر'),
      title: L(`${inv.partnerName} has the other half`, `النصف الآخر مع ${inv.partnerName}`), line: L('Play together: you each get a clue the other does not have.', 'العبا معًا: كل واحد يحصل على دليل ليس عند الآخر.'),
      go: {label: L(`Play with ${inv.partnerName}`, `العب مع ${inv.partnerName}`), act: 'accept', id: inv.id}, alt: {label: L('Not now', 'ليس الآن'), act: 'decline', id: inv.id}};
    const act = ss.find(s => s.status === 'active');
    if (act) {
      const theirs = S.items.some(i => i.session_id === act.id && !i.mine);
      const isCase = S.items.some(i => i.session_id === act.id && i.key === 'case.brief');
      const q = act.chapter === 4 ? L('Which palm did Obaid tie the key to?', 'بأي نخلة ربط عبيد المفتاح؟') : isCase ? L('Who took the star charts?', 'من أخذ خرائط النجوم؟') : L('Where did the box sleep the first night?', 'أين نام الصندوق أول ليلة؟');
      return {state: 'solve', s: act, kick: act.tries ? L('SOMETHING DOES NOT FIT YET', 'شيء لا يتطابق بعد') : theirs ? L(`${act.partnerName.toUpperCase()} SHOWED YOU THEIR CLUE`, `${act.partnerName} أطلعك على دليله`) : L('SOMEONE ELSE HOLDS THE MISSING PIECE', 'النصف الآخر مع شخص آخر'),
        title: q, line: isCase ? (theirs ? L('Cross out everyone with an alibi. Accuse who is left.', 'اشطب كل من له عذر. واتّهم من بقي.') : L(`Your evidence clears two suspects. ${act.partnerName}’s clears two others.`, `أدلتك تبرّئ مشتبهَين اثنين. وأدلة ${act.partnerName} تبرّئ اثنين آخرين.`))
          : theirs ? L('Put the two clues together and answer.', 'ضع الدليلين معًا وأجب.') : L(`You have one clue. ${act.partnerName} has the other. Compare them.`, `معك دليل واحد. والآخر مع ${act.partnerName}. قارنا بينهما.`),
        go: {label: isCase ? (theirs ? L('Find who did it', 'اعرف الفاعل') : L('Open the case', 'افتح القضية')) : theirs ? L('Answer together', 'أجيبا معًا') : L('Compare clues', 'قارن الأدلة'), act: 'open'}};
    }
    const shopAt = s => !!(s.place && s.place.kind === 'shop');
    const sol = ss.find(s => s.chapter === 1 && s.status === 'solved');
    if (sol && !chosen(sol, 'second') && !autoSecond[sol.id]) { autoSecond[sol.id] = 1; NASIB.storyChoose(sol.id, 'second', 'share').then(() => refresh()).catch(() => {}); }   // one choice fewer: the hidden line is shared
    if (sol) return sol.place ? {state: 'visit', s: sol, kick: L('THE NEXT PART IS AT A REAL PLACE', 'الجزء التالي في مكان حقيقي'), title: L(`Meet ${sol.partnerName} at ${sol.place.name}`, `قابل ${sol.partnerName} في ${sol.place.name_ar || sol.place.name}`),
        line: L(`Go there together and both scan the ${shopAt(sol) ? 'shop' : 'farm'}’s Seal. The ending is only given in person.`, 'عند صاحب المكان شيء لا يناله إلا من يأتي بنفسه. كلاكما يمسح ختم المكان.'), go: {label: L('See the visit', 'تفاصيل الزيارة'), act: 'open'}}
      : {state: 'visit', s: sol, kick: L('THE NEXT PART', 'الجزء التالي'), title: L('No place has taken this chapter yet', 'لم يستقبل أي مكان هذا الفصل بعد'), line: L('You can go on from where you are.', 'يمكنكما الإكمال من مكانكما.'), go: {label: L('Go on', 'تابع'), act: 'open'}};
    const reu = ss.find(s => s.chapter === 1 && s.status === 'reunited' && !chosen(s, 'leave'));
    if (reu) return {state: 'decide', s: reu, kick: reu.reunion === 'together' ? L('YOU MET', 'التقيتما') : L('YOU WENT ON APART', 'أكملتما عن بُعد'),
      title: L('Your ending is here', 'نهايتك هنا'), line: L(`Read what happened at the ${shopAt(reu) ? 'shop' : 'farm'}. You can bury your half for a stranger, or simply keep it.`, 'احتفظ به، أو أعطه، أو ادفنه لغريب. قضيتك تمضي في طريق مختلف كل مرة.'), go: {label: L('Choose', 'اختر'), act: 'open'}};
    const sp4 = ss.find(s => s.chapter === 4 && (s.status === 'solved' || s.status === 'reunited') && !ended4(s));
    if (sp4) return {state: 'visit4', s: sp4, kick: L('SPRING · THE LAST PART', 'الربيع · الجزء الأخير'), title: L('Watch a farm pollinate its palms', 'شاهد مزرعة تنبّت نخيلها'),
      line: L('Scan the Seal at any farm where pollination has started. You can go alone, or finish from home.', 'امسح الختم في أي مزرعة بدأ فيها التنبيت. يمكنك الذهاب وحدك، أو الإنهاء من البيت.'), go: {label: L('See the visit', 'تفاصيل الزيارة'), act: 'open'}};
    const wait = ss.find(s => s.status === 'invited' && s.meA) || ss.find(s => s.chapter === 4 && s.status === 'reunited');
    if (wait) return {state: 'waiting', s: wait, kick: L('WAITING', 'بانتظار'), title: wait.status === 'invited' ? L(`Waiting for ${wait.partnerName}`, `بانتظار ${wait.partnerName}`) : L(`Waiting for ${wait.partnerName} to finish spring`, `بانتظار ${wait.partnerName} لينهي الربيع`),
      line: L('Your friend holds the other half. The case moves when they open the link and show you their evidence. Meanwhile, read your Journal or try a quick game.', 'صديقك معه النصف الآخر. تتحرّك القضية حين يفتح الرابط ويُطلعك على أدلته. وفي الأثناء، اقرأ اليوميات أو جرّب لعبة سريعة.'), go: {label: L('Send a reminder', 'أرسل تذكيرًا'), act: 'remind'}, alt: {label: L('Play with someone else', 'العب مع شخص آخر'), act: 'open'}};
    const sp = S.spring;
    if (sp && sp.open && sp.done && (sp.friends.length || sp.links.length)) {
      const f = sp.friends[0], l = sp.links[0];
      return {state: 'spring', kick: L('SPRING · التنبيت', 'الربيع · التنبيت'), title: L('Spring has started at a farm', 'بدأ الربيع في مزرعة'), line: L('What you did in winter comes with you.', 'ما فعلته في الشتاء يرافقك.'),
        go: f ? {label: L(`Open spring with ${f.name}`, `افتح الربيع مع ${f.name}`), act: 'spring', id: f.id} : {label: L('Open spring with the one who found your half', 'افتح الربيع مع من وجد نصفك'), act: 'springlink', id: l.cache}};
    }
    const any = S.sessions.some(s => s.status === 'closed');
    const free = S.partners.filter(x => !x.busy);
    if (!any || free.length) return {state: 'invite', kick: L('SOMEONE ELSE HOLDS THE MISSING PIECE', 'النصف الآخر مع شخص آخر'), title: free.length ? L(`${free[0].name} may have the other half`, `قد يكون النصف الآخر مع ${free[0].name}`) : L('Your friends hold the other half', 'النصف الآخر مع أصحابك'),
      line: free.length ? L('Play together: you each get a clue the other does not have.', 'العبا معًا: كل واحد يحصل على دليل ليس عند الآخر.') : L('Send one of them a link. They get a different clue, and you solve it together.', 'أرسل لأحدهم رابطًا. يحصل على دليل مختلف، وتحلّانه معًا.'),
      go: free.length ? {label: L(`Play with ${free[0].name}`, `العب مع ${free[0].name}`), act: 'invite', id: free[0].id} : {label: L('Invite a friend', 'ادعُ صديقًا'), act: 'link'}, alt: free.length ? {label: L('Invite someone else', 'ادعُ شخصًا آخر'), act: 'link'} : null};
    return {state: 'continue', kick: L('YOUR INVESTIGATION CONTINUES', 'قضيتك مستمرة'), title: L('The next part comes with the season', 'الجزء التالي يأتي مع الموسم'),
      line: L('Visit a place, share what you see, or invite a friend to start their own half.', 'زر مكانًا، شارك ما تراه، أو ادعُ صديقًا ليبدأ نصفه.'), go: {label: L('Invite a friend', 'ادعُ صديقًا'), act: 'link'}, alt: {label: L('Explore places', 'استكشف الأماكن'), act: 'places'}};
  }

  // ---------- the episode: one recognisable structure for every chapter ----------
  const STEPS = [['receive', 'Receive', 'استلم'], ['connect', 'Connect', 'تواصل'], ['investigate', 'Investigate', 'حقّق'], ['visit', 'Visit', 'زُر'], ['reveal', 'Reveal', 'اكشف'], ['share', 'Share', 'شارك']];
  const STEP_OF = {new: 0, found: 0, offline: 0, invite: 1, invited: 1, waiting: 1, spring: 1, solve: 2, reveal: 2, visit: 3, visit4: 3, decide: 4, share: 5, continue: 6};
  function episode(o) {
    const sp = o.s ? o.s.chapter === 4 : o.state === 'spring' || o.state === 'visit4';
    return {n: sp ? 2 : 1, title: sp ? L('The key in the pollen', 'المفتاح في الطلع') : L('Who took the star charts?', 'من أخذ خرائط النجوم؟'), step: STEP_OF[o.state] ?? 0};
  }
  const stepsLine = step => `<p class="st-steps" aria-label="${L('Episode progress', 'تقدّم الحلقة')}">${STEPS.map(([k, en, ar], i) => `<span class="${i < step ? 'done' : i === step ? 'now' : ''}">${L(en, ar)}</span>`).join('<i>·</i>')}</p>`;
  // what this step gives: story, grains and what a host offers are never mixed up
  function unlocks(o) {
    const s = o.s, h = s && s.place_id ? S.hosts.find(x => x.place_id === s.place_id) : null;
    const u = {
      new: [['story', L('your first clue', 'أول دليل لك')]], found: [['story', L('an investigation that starts from someone else’s', 'قضية تبدأ من قضية غيرك')]],
      invite: [['story', L('the other half of your clue', 'النصف الآخر من دليلك')]], invited: [['story', L('a clue only you will have', 'دليل لن يملكه غيرك')]],
      waiting: [['story', L('the chapter, as soon as they join', 'الفصل، حالما ينضم')]], spring: [['story', L('spring: what you did in winter changes it', 'الربيع: ما فعلته في الشتاء يغيّره')]],
      solve: [['story', L('a line only you will see', 'سطر لن يراه غيرك')]], reveal: [['story', L('the place where the next part waits', 'المكان الذي ينتظر فيه الجزء التالي')]],
      visit: [['story', L('a different ending for each of you', 'نهاية مختلفة لكل منكما')], ['grains', L('+30 for scanning the Seal', '+٣٠ لمسح الختم')]].concat(h && h.product ? [['host', h.product + (h.product_aed != null ? ` · ${h.product_aed} AED` : '')]] : []),
      visit4: [['story', L('the end of spring', 'نهاية الربيع')], ['grains', L('+30 for scanning the Seal', '+٣٠ لمسح الختم')], ['host', L('watching the pollination, with the owner', 'مشاهدة التنبيت مع صاحب المزرعة')]],
      decide: [['story', L('where your investigation goes next', 'إلى أين تمضي قضيتك')]], share: [['story', L('your circle sees the moment', 'دائرتك ترى اللحظة')]],
      continue: [['story', L('the next season’s chapter', 'فصل الموسم القادم')]],
    }[o.state] || [];
    const lab = {story: L('STORY', 'القضية'), grains: L('GRAINS', 'الحبات'), host: L('FROM THE HOST', 'من المضيف')};
    return u.length ? `<p class="st-unl"><span class="mono">${L('UNLOCKS', 'يفتح')}</span>${u.map(([k, t]) => `<span class="st-u u-${k}"><b class="mono">${lab[k]}</b> ${esc(t)}</span>`).join('')}</p>` : '';
  }
  function whyDhafra(o) {
    const s = o.s;
    if (s && s.place) return `<p class="st-why"><span class="mono">${L('WHY AL DHAFRA', 'لماذا الظفرة')}</span>${L(`The next part waits at ${s.place.name}. Only people who go there receive it.`, `الجزء التالي ينتظر في ${s.place.name_ar || s.place.name}. لا يناله إلا من يذهب.`)}</p>`;
    if (o.state === 'visit4' || o.state === 'spring') return `<p class="st-why"><span class="mono">${L('WHY AL DHAFRA', 'لماذا الظفرة')}</span>${L('Spring ends at a farm while it pollinates its palms, something you can only see there.', 'الربيع ينتهي في مزرعة وقت التنبيت، وهذا لا يُرى إلا هناك.')}</p>`;
    return `<p class="st-why"><span class="mono">${L('WHY AL DHAFRA', 'لماذا الظفرة')}</span>${L('The case begins anywhere. The truth waits at a farm in Liwa.', 'القضية تبدأ من أي مكان. والحقيقة تنتظر في مزرعة في ليوا.')}</p>`;
  }
  // what I found, and what my friends found (titles only; the papers are on the Evidence board)
  function foundLines(o) {
    const mine = S.items.filter(i => i.mine && /^(ev\.|case\.solved|prologue|piece|night|second|spring\.(sketch|names|kept|two|found|kept_line)|found)/.test(i.key)).slice(-2);
    const theirs = S.items.filter(i => !i.mine).slice(-2);
    const li = (i, who) => { const r = STORY.render(i); return r ? `<button class="st-fl" data-view-go="evidence"><b>${esc(t2(r.title))}</b><span class="mono">${who}</span></button>` : ''; };
    if (!mine.length && !theirs.length) return '';
    return `<div class="st-found"><div><span class="mono">${L('YOU FOUND', 'وجدت')}</span>${mine.map(i => li(i, kindLabel(STORY.render(i).kind))).join('') || `<p class="fine">—</p>`}</div>
      <div><span class="mono">${L('YOUR FRIENDS FOUND', 'وجد أصحابك')}</span>${theirs.map(i => li(i, esc(i.fromName || ''))).join('') || `<p class="fine">${o.s && o.s.partnerName ? L(`${esc(o.s.partnerName)} has not shown you anything yet`, `${esc(o.s.partnerName)} لم يُطلعك على شيء بعد`) : L('Nothing yet. Their half is with them.', 'لا شيء بعد. نصفهم معهم.')}</p>`}</div></div>`;
  }

  // ---------- the Half, shown: your piece is torn; the other piece is with someone else, and joins when you connect ----------
  function halfPair(o) {
    const joined = o.state === 'solve' && o.s && S.items.some(i => i.session_id === o.s.id && !i.mine);
    const show = ['new', 'found', 'invite', 'invited', 'waiting', 'solve'].includes(o.state);
    if (!show) return '';
    const who = (o.s && o.s.partnerName) || (S.partners && S.partners.find(x => !x.busy) || {}).name || '';
    const mine = L('YOUR HALF', 'نصفك'), other = who ? L(`${who.toUpperCase()}’S HALF`, `نصف ${who}`) : L('A FRIEND’S HALF', 'نصف صديق');
    return `<div class="st-pair ${joined ? 'joined' : 'open'}" aria-label="${esc(joined ? L('The two halves fit together', 'النصفان يتطابقان') : L('You hold one half. A friend holds the other.', 'معك نصف. والنصف الآخر مع صديق.'))}">
      <div class="h mine"><span class="mono">${mine}</span><i></i><i></i><i></i><i></i></div>
      <div class="h other"><span class="mono">${joined ? other : '?'}</span>${joined ? '<i></i><i></i><i></i><i></i>' : `<small>${esc(other)}</small>`}</div></div>`;
  }

  // ---------- home: the current episode is the page; friends come after it ----------
  function home() {
    const el = $('#story-home'); if (!el) return;
    const o = next(), fresh = S.items.filter(i => !seen()[i.id] && (i.mine || i.shared_to)).length;
    const ep = episode(o), echo = S.items.find(i => i.mine && i.key === 'was_found' && !seen()[i.id]);
    el.innerHTML = `${echo ? `<button class="st-echo" data-echo="${echo.id}"><span class="mono">${L('YOUR TRACE TRAVELLED', 'أثرك سافر')}</span><b>${L('Something you left behind has changed someone’s investigation.', 'شيء تركته خلفك غيّر قضية شخص آخر.')}</b><small>${esc(t2(STORY.render(echo).body))} ${L('You will never know who. They will never know you.', 'لن تعرف من هو. ولن يعرفك.')}</small></button>` : ''}
    <article class="st-obj ${o.state}">
      <div class="st-art" aria-hidden="true">${CASE_SCENE}<span class="st-fic">${L(`EPISODE ${ep.n} · FICTION`, `الحلقة ${ep.n} · قضية متخيَّلة`)}${fresh ? ` · <b class="st-newn">${fresh} ${L('NEW', 'جديد')}</b>` : ''}</span></div>
      <h2 dir="auto">${esc(ep.title)}</h2>
      ${halfPair(o)}
      <p class="st-say1" dir="auto">${esc(o.state === 'new' ? L('Five suspects. One missing box of star charts. A friend holds the other half of the evidence.', 'خمسة مشتبهين. صندوق خرائط نجوم مفقود. ومع صديق النصف الآخر من الأدلة.') : o.title === ep.title ? o.line : `${o.title}. ${o.line}`.replace(/\.\./g, '.').replace(/\?\./g, '?'))}</p>
      <div class="st-obj-acts"><button class="btn clay" data-obj-go="${o.go.act}" data-id="${o.go.id || ''}">${esc(o.go.label)}</button>${o.alt ? `<button class="st-alt" data-obj-go="${o.alt.act}" data-id="${o.alt.id || ''}">${esc(o.alt.label)}</button>` : ''}</div>
    </article>
    <div class="st-doors"><button data-view-go="evidence"><span class="mono">${L('JOURNAL', 'اليوميات')}</span><b>${L('What you have found so far', 'ما وجدته حتى الآن')}</b></button><button data-wc-open><span class="mono">${L('QUICK GAME', 'لعبة سريعة')}</span><b>${L('What changed?', 'ما الذي تغيّر؟')}</b></button></div>`;
    document.body.dataset.discovered = echo ? '1' : '';   // a real discovery of something you left: a dot on Profile
    evidence(); circle(); discoveries();
  }
  // ---------- Evidence board: every clue you hold, what friends showed you, what is still missing, your theories ----------
  // ---------- the Journal: built by itself from what you have done; nothing to manage ----------
  function journal(o) {
    const solved = S.sessions.some(s => s.status === 'solved' || s.status === 'reunited' || s.status === 'closed');
    const connected = S.sessions.some(s => ['active', 'solved', 'reunited', 'closed'].includes(s.status));
    const partner = (o.s && o.s.partnerName) || ((S.sessions.find(s => s.status !== 'declined') || {}).partnerName) || '';
    const rows = [
      [true, L('DISCOVERED', 'اكتشفت'), L('The missing star charts.', 'خرائط النجوم المفقودة.')],
      [connected, L('CONNECTED', 'ترابطتما'), connected ? L(`Your half and ${partner}’s half.`, `نصفك ونصف ${partner}.`) : L('Your half and a friend’s half.', 'نصفك ونصف صديق.')],
      [solved, L('INVESTIGATING', 'تحقّق'), solved ? (o.s && o.s.place && o.s.place.kind === 'shop' ? L('The shop visit.', 'زيارة المحل.') : L('The farm visit.', 'زيارة المزرعة.')) : (o.state === 'solve' ? (o.s && localStorage.getItem('athar.scene.' + o.s.id) ? L('You looked closer at the scene.', 'دقّقت في المشهد.') : o.s && localStorage.getItem('athar.join.' + o.s.id) ? L('The halves are joined. Look closer at the scene.', 'اجتمع النصفان. دقّق في المشهد.') : L('Join the two halves.', 'اجمع النصفين.')) : t2({en: 'Invite a friend.', ar: 'ادعُ صديقًا.'}))],
      [solved && ['decide', 'share', 'continue'].includes(o.state), L('FINAL DEDUCTION', 'الاستنتاج الأخير'), L('Who took the collection.', 'من أخذ المجموعة.')]
    ];
    const cur = rows.findIndex(r => !r[0]);
    return `<ol class="st-journal">${rows.map((r, i) => `<li class="${r[0] ? 'done' : i === cur ? 'now' : ''}"><span class="mono">${r[1]}</span><b dir="auto">${esc(r[2])}</b></li>`).join('')}</ol>`;
  }
  function evidence() {
    const el = $('#evidence'); if (!el) return;
    if (!S.player) { el.innerHTML = `${journal(next())}<p class="ev-empty">${L('Your clues will be pinned here. Start the case to receive your first.', 'أدلتك ستُثبَّت هنا. ابدأ القضية لتستلم أولها.')}</p><button class="btn clay" data-obj-go="start">${L('Start', 'ابدأ')}</button>`; return; }
    const o = next(), cur = o.s;
    const jr = journal(o);
    const keep = i => /^(case|ev\.|prologue|piece|night|second|solved|spring\.(letter|sketch|names|kept|two|found|kept_line|gave|solved)|found|given|archive|hint)/.test(i.key);
    const mine = S.items.filter(i => i.mine && keep(i)).reverse(), theirs = S.items.filter(i => !i.mine).reverse();
    const pin = (i, k) => { const r = STORY.render(i); return r ? `<button class="ev-pin" data-ev="${i.id}" style="--r:${(k % 2 ? 1.6 : -1.4)}deg"><i class="tape"></i><span class="mono">${kindLabel(r.kind)}</span><b dir="auto">${esc(t2(r.title))}</b>${!i.mine ? `<small>${esc(i.fromName)}</small>` : ''}</button>` : ''; };
    const missing = cur && ['solve', 'invited'].includes(o.state) && !theirs.some(i => i.session_id === cur.id)
      ? `<div class="ev-missing"><b>?</b><span>${L(`${esc(cur.partnerName)}’s half`, `نصف ${esc(cur.partnerName)}`)}</span><small>${L('Ask them to show it to you', 'اطلب منه أن يُطلعك عليه')}</small></div>`
      : !cur && !S.sessions.length ? `<div class="ev-missing"><b>?</b><span>${L('The other half', 'النصف الآخر')}</span><small>${L('One of your friends will hold it', 'سيكون مع أحد أصحابك')}</small></div>` : '';
    const theories = cur ? S.msgs.filter(m => m.session_id === cur.id).slice(-4) : [];
    el.innerHTML = `${jr}${cur && o.state === 'solve' ? `<button class="ev-q" data-obj-go="open"><span class="mono">${L('THE QUESTION', 'السؤال')}</span><b dir="auto">${esc(o.title)}</b><span class="mono">${L('ANSWER →', 'أجب ←')}</span></button>` : ''}
      <div class="ev-h"><span class="mono">${L('YOUR CLUES', 'أدلتك')}</span><span class="mono">${mine.length}</span></div><div class="ev-board">${mine.map(pin).join('')}</div>
      <div class="ev-h"><span class="mono">${L('SHOWN TO YOU BY FRIENDS', 'أطلعك عليه أصحابك')}</span><span class="mono">${theirs.length}</span></div><div class="ev-board">${theirs.map(pin).join('') || ''}${missing}</div>
      ${cur ? `<div class="ev-h"><span class="mono">${L('THEORIES', 'نظريات')}</span></div><div class="ev-th">${theories.map(m => `<p dir="auto"><b>${m.from_user === NASIB.me ? L('You', 'أنت') : esc(cur.partnerName)}</b> ${esc(m.text)}</p>`).join('') || `<p class="fine">${L('Nothing yet. Say what you think happened.', 'لا شيء بعد. قل ماذا تظن أنه حدث.')}</p>`}
        <div class="st-say"><input id="ev-say" maxlength="400" dir="auto" placeholder="${L(`Your theory, to ${cur.partnerName}`, `نظريتك، إلى ${cur.partnerName}`)}"><button class="act" data-ev-say="${cur.id}">${L('Send', 'أرسل')}</button></div></div>` : ''}`;
  }
  // ---------- Your Circle: who holds which half, and your conversations (the moments band follows below) ----------
  function circle() {
    const el = $('#circle'); if (!el) return;
    if (!S.player) { el.innerHTML = ''; return; }
    const rows = S.sessions.filter(s => s.status !== 'declined').map(s => {
      const last = S.msgs.filter(m => m.session_id === s.id).slice(-1)[0];
      return `<button class="ci-row" data-obj-go="open"><span class="ci-av" style="--c:${R[s.partnerRole].col}"></span><span><b>${esc(s.partnerName)}</b><small>${L('holds', 'يحمل')} ${L(R[s.partnerRole].who.en, R[s.partnerRole].who.ar)}${L('’s half', '')} · ${esc(ciStatus(s))}</small>${last ? `<small class="ci-last" dir="auto">${last.from_user === NASIB.me ? L('You: ', 'أنت: ') : ''}${esc(last.text.slice(0, 60))}</small>` : ''}</span></button>`; });
    const free = S.partners.filter(x => !x.busy).map(x => `<div class="ci-row"><span class="ci-av" style="--c:${R[x.role].col}"></span><span><b>${esc(x.name)}</b><small>${L('holds', 'يحمل')} ${L(R[x.role].who.en, R[x.role].who.ar)}${L('’s half', '')}</small></span><button class="act" data-obj-go="invite" data-id="${x.id}">${L('Play', 'العب')}</button></div>`);
    el.innerHTML = `<div class="ev-h"><span class="mono">${L('YOUR HALVES', 'أنصافك')}</span><span class="mono">${L('YOU HOLD', 'معك')} ${L(R[S.player.role].who.en, R[S.player.role].who.ar).toUpperCase()}</span></div>
      ${[...rows, ...free].join('') || `<p class="fine" style="margin:8px 0">${L('Nobody in your circle holds a half yet.', 'لا أحد في دائرتك يحمل نصفًا بعد.')}</p>`}
      <button class="btn soft ci-inv" data-add-friend>${L('Add a friend', 'أضف صديقًا')}</button>`;
  }
  const ciStatus = s => s.status === 'invited' ? (s.meA ? L('invited', 'مدعو') : L('invited you', 'دعاك')) : s.status === 'active' ? L('investigating with you', 'يحقّق معك')
    : s.status === 'solved' ? L('next: a visit', 'التالي: زيارة') : s.status === 'reunited' ? L('choosing', 'يختار') : L('chapter closed', 'انتهى الفصل');
  // ---------- Discoveries: what waits at real places across Al Dhafra ----------
  function discoveries() {
    const el = $('#discover'); if (!el) return;
    const o = next(), target = o.s && o.s.place_id, names = S.placeNames || {};
    const hs = S.hosts.filter(h => h.on_air).sort((a, b) => (b.place_id === target) - (a.place_id === target));
    if (!hs.length) { el.innerHTML = `<p class="fine" style="margin:10px 0">${L('No place has opened a chapter yet. When one does, it appears here with what waits there.', 'لم يفتح أي مكان فصلًا بعد. حين يفعل، يظهر هنا مع ما ينتظر فيه.')}</p>`; return; }
    el.innerHTML = hs.map(h => `<article class="di-card ${h.place_id === target ? 'next' : ''}">
      <span class="mono">${h.place_id === target ? L('YOUR NEXT CHAPTER IS HERE', 'فصلك التالي هنا') : h.spring_open ? L('POLLINATING NOW', 'تنبّت الآن') : L('A CHAPTER ENDS HERE', 'فصل ينتهي هنا')}</span>
      <h3 dir="auto">${esc(names[h.place_id] || h.place_id)}</h3>
      <ul><li><b class="mono">${L('STORY', 'القضية')}</b> ${h.spring_open ? L('the end of spring, watching the palms pollinated by hand', 'نهاية الربيع، ومشاهدة النخيل تُنبَّت باليد') : L('a different ending for each of the two who come', 'نهاية مختلفة لكل من الاثنين القادمين')}</li>
        <li><b class="mono">${L('GRAINS', 'الحبات')}</b> ${L('+30 for scanning the Seal', '+٣٠ لمسح الختم')}</li>
        ${h.product ? `<li><b class="mono">${L('FROM THE HOST', 'من المضيف')}</b> ${own(h.product)}${h.product_aed != null ? ` · ${AED(h.product_aed)}` : ''} <small>${L('(optional)', '(اختياري)')}</small></li>` : ''}
        ${h.fragment || h.spring_words ? `<li><b class="mono">${L('THE HOST', 'المضيف')}</b> ${L('welcomes people who come in person', 'يرحّب بمن يأتي بنفسه')}</li>` : ''}</ul>
      ${(S.placeMenus && S.placeMenus[h.place_id] || []).filter(m => m.name).slice(0, 4).map(m => `<div class="di-exp"><span><b dir="auto">${esc(m.name)}</b><small>${AED(m.aed)}${m.when ? ` · ${esc(m.when)}` : ''}</small></span><button class="act" data-book="${esc(h.place_id)}" data-item="${esc(m.id || '')}">${m.kind === 'experience' ? L('Ask to book', 'اطلب الحجز') : L('Ask for it', 'اطلبه')}</button></div>`).join('')}
    </article>`).join('');
  }

  async function doObj(a, id) {
    if (a === 'start') return window.storyIntro ? storyIntro(1) : sheet();
    if (a === 'retry') return refresh();
    if (a === 'open') return sheet();
    if (a === 'accept' || a === 'decline') { await NASIB.storyAccept(id, a === 'accept'); await refresh(); if (a === 'accept') sheet(); return; }
    if (a === 'invite') { await NASIB.storyInvite(id); toast(L('Invitation sent. You will see when they join.', 'أُرسلت الدعوة. سترى حين ينضم.')); return refresh(); }
    if (a === 'link') return inviteLink();
    if (a === 'remind') return inviteLink(true);
    if (a === 'spring') { await NASIB.springInvite(id, null); toast(L('Invitation sent', 'أُرسلت الدعوة')); return refresh(); }
    if (a === 'springlink') { await NASIB.springInvite(null, id); toast(L('Invitation sent, without your name', 'أُرسلت الدعوة، دون اسمك')); return refresh(); }
    if (a === 'places') { closeSheet(); return show('atlas'); }
    if (a === 'share') { markShared(id); closeSheet(); home(); return openPost(); }
    if (a === 'noshare') { markShared(id); return refresh(); }
    if (a === 'rewind') { closeSheet(); return window.athaRewind && athaRewind(); }
  }
  // invite someone by link: opening it gives them the other half and starts the chapter at once
  async function inviteLink(reminder) {
    try { await NASIB.storyLooking(); } catch (e) { return toast(e.message); }
    const url = location.origin + location.pathname + '?join=' + NASIB.profile.code + '&play=1&with=' + S.player.role;
    const text = reminder ? L('Your half of our mystery is still waiting in Athar.', 'نصفك من لغزنا ما زال ينتظرك في أثر.') : L('I have half of a mystery set in Al Dhafra. You have the other half. Open this to see yours.', 'معي نصف لغز في الظفرة. والنصف الآخر معك. افتح هذا لترى نصفك.');
    if (navigator.share) { try { await navigator.share({title: 'Athar', text, url}); return; } catch { /* cancelled: fall through to copy */ } }
    try { await navigator.clipboard.writeText(text + ' ' + url); toast(L('Link copied. Send it to a friend.', 'نُسخ الرابط. أرسله لصديق.')); } catch { prompt(L('Send this link to a friend', 'أرسل هذا الرابط لصديق'), url); }
  }

  function addFriend() {
    const code = NASIB.profile && NASIB.profile.code;
    openSheet(`<h3>${L('Add a friend', 'أضف صديقًا')}</h3>
      <button class="btn clay" id="af-link" style="width:100%">${L('Send them your link', 'أرسل لهم رابطك')}</button>
      <p class="fine" style="margin:6px 0 16px">${L('Opening it makes you friends and gives them the other half of your investigation.', 'فتحه يجعلكما صديقين ويعطيهم النصف الآخر من تحقيقك.')}</p>
      <label class="field"><span>${L('Or type their code', 'أو اكتب رمزهم')}</span><input id="af-code" maxlength="8" autocapitalize="characters" dir="ltr" placeholder="ABC123"></label>
      <button class="btn soft" id="af-add" style="width:100%">${L('Add', 'أضف')}</button>
      ${code ? `<p class="fine" style="margin-top:14px">${L('Your code', 'رمزك')}: <b class="mono">${esc(code)}</b></p>` : ''}`);
    $('#af-link').onclick = () => { closeSheet(); if (S.player) inviteLink(); else toast(L('Start the case first.', 'ابدأ القضية أولًا.')); };
    $('#af-add').onclick = async () => { const v = $('#af-code').value.trim(); if (!v) return; try { const f = await NASIB.addFriend(v); toast(L(`${f.name || 'Your friend'} is in your circle.`, `${f.name || 'صديقك'} في دائرتك.`)); closeSheet(); refresh(); } catch (e) { toast(e.message); } };
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-add-friend]')) addFriend(); });
  // ---------- my profile: a Story tab next to Posts, Buried and Stamps ----------
  function profileTab() {
    // the character sits in the profile header, under the name
    const head = $('#me-head h2');
    const old = $('#me-head .st-char'); if (old) old.remove();
    if (head) head.insertAdjacentHTML('afterend', S.player ? `<span class="st-char">${band(S.player.role)}${L('half:', 'نصفك:')} ${roleName(S.player.role)}</span>` : `<button class="st-char" data-story-open>${L('No half yet: find yours →', 'بلا نصيب بعد: اعرف نصفك ←')}</button>`);
    mysteriesTab();
    const el = $('#me-story'); if (!el) return;
    if (!S.player) { el.innerHTML = `<p class="fine" style="margin:14px 0">${L('You have not taken a half of the case yet.', 'لم تأخذ نصفك من القضية بعد.')} <button class="act" data-story-open>${L('Find your half →', 'اعرف نصفك ←')}</button></p>`; return; }
    const mine = S.items.filter(i => i.mine).slice().reverse();
    el.innerHTML = `<div class="st-me" style="margin:12px 0">${band(S.player.role)}<span>${roleName(S.player.role)} · ${mine.length} ${L(mine.length === 1 ? 'clue' : 'clues', 'دليل')}</span></div>
      ${mine.map(i => { const r = STORY.render(i); return r ? `<button class="st-row" data-story-open><span class="mono">${kindLabel(r.kind)}</span><b>${esc(t2(r.title))}</b></button>` : ''; }).join('')}`;
  }
  // the profile's Mysteries tab: what you are investigating now, and what you have solved
  function mysteriesTab() {
    const el = $('#me-myst'); if (!el) return;
    if (!S.player) { el.innerHTML = `<p class="fine" style="margin:14px 0">${L('No mystery yet.', 'لا لغز بعد.')} <button class="act" data-obj-go="start">${L('Start →', 'ابدأ ←')}</button></p>`; return; }
    const ss = S.sessions.filter(s => s.status !== 'declined'), now = ss.filter(live), done = ss.filter(s => s.status === 'closed');
    const ep = s => s.chapter === 4 ? L('Episode 2 · The key in the pollen', 'الحلقة ٢ · المفتاح في الطلع') : L('Episode 1 · Who took the star charts?', 'الحلقة ١ · الصندوق الذي نام بين النخيل');
    const row = (s, open) => `<button class="my-row ${open ? 'now' : ''}" data-obj-go="open"><span class="mono">${esc(ep(s))}</span><b>${L('With', 'مع')} ${esc(s.partnerName)}</b><small>${open ? esc(ciStatus(s)) : s.reunion === 'together' ? (s.place && s.place.kind === 'shop' ? L('Solved · met at the shop', 'حُلّ · التقيتما في المحل') : L('Solved · met at the farm', 'حُلّ · التقيتما في المزرعة')) : L('Solved', 'حُلّ')}</small></button>`;
    const got = S.items.filter(i => i.mine && i.key === 'found').length, left = S.items.filter(i => i.mine && i.key === 'after.bury').length, changed = S.items.filter(i => i.mine && i.key === 'was_found').length;
    const chain = `<div class="tr-chain" aria-label="${L('Your traces', 'آثارك')}">
      <div><b class="mono">${got}</b><span>${L('found from visitors before you', 'وجدتها من زوار قبلك')}</span></div><i aria-hidden="true"></i>
      <div class="me"><b class="mono">${L('YOU', 'أنت')}</b><span>${L('in Al Dhafra', 'في الظفرة')}</span></div><i aria-hidden="true"></i>
      <div><b class="mono">${left}</b><span>${L('left for visitors after you', 'تركتها لزوار بعدك')}</span></div></div>
      <p class="tr-line">${changed ? L(`Your traces have changed ${changed} ${changed === 1 ? 'stranger’s investigation' : 'strangers’ investigations'}.`, `آثارك غيّرت قضية ${changed} من الغرباء.`) : left ? L('Your buried half is waiting for someone.', 'نصفك المدفون ينتظر أحدًا.') : L('Bury your half at a farm, and your investigation can travel to someone you will never meet.', 'ادفن نصفك في مزرعة، وقد تسافر قضيتك إلى شخص لن تقابله أبدًا.')}</p>`;
    el.innerHTML = `<div class="ev-h"><span class="mono">${L('YOUR TRACES', 'آثارك')}</span></div>${chain}<div class="ev-h"><span class="mono">${L('INVESTIGATING NOW', 'قيد التحقيق')}</span><span class="mono">${now.length}</span></div>${now.map(s => row(s, true)).join('') || `<p class="fine" style="margin:8px 0">${L('Nothing open. Your next step is on the Case tab.', 'لا شيء مفتوح. خطوتك التالية في تبويب القضية.')}</p>`}
      <div class="ev-h"><span class="mono">${L('SOLVED', 'محلولة')}</span><span class="mono">${done.length}</span></div>${done.map(s => row(s, false)).join('') || `<p class="fine" style="margin:8px 0">${L('None yet.', 'لا شيء بعد.')}</p>`}`;
  }
  const kindLabel = k => ({letter: L('CLUE', 'دليل'), log: L('LOG', 'دفتر'), sadu: L('SADU', 'سدو'), tally: L('TALLY', 'حساب'), voice: L('CASSETTE', 'شريط'),
    witness: L('WITNESS', 'شاهد'), evidence: L('CLUE', 'دليل'), case: L('THE CASE', 'القضية'), sketch: L('DRAWING', 'رسم'), names: L('NAMES', 'أسماء'), secret: L('ONLY YOU', 'لك وحدك'), reunion: L('IN PERSON', 'حضوريًّا'), note: L('NOTE', 'ملاحظة')}[k] || '');

  // ---------- the evidence: each kind looks like what it is ----------
  function saduSVG(a, b) {
    const eye = (x, fill) => `<path d="M${x + 9} 4L${x + 17} 14L${x + 9} 24L${x + 1} 14Z" fill="${fill}" stroke="#191919" stroke-width="1.5"/><circle cx="${x + 9}" cy="14" r="2" fill="#F5EFE3"/>`;
    const w = (a + b) * 18 + 40;
    let s = `<svg class="st-sadu" viewBox="0 0 ${w} 28" role="img" aria-label="${L(`A sadu strip: ${a} eyes, then ${b} in a darker thread`, `شريط سدو: ${a} عيون، ثم ${b} بخيط أغمق`)}">`;
    s += `<rect width="${w}" height="28" fill="#F5EFE3"/><path d="M0 2h${w}M0 26h${w}" stroke="#191919" stroke-width="2" stroke-dasharray="4 3"/>`;
    for (let i = 0; i < a; i++) s += eye(4 + i * 18, '#ED432B');
    s += `<rect x="${8 + a * 18}" y="6" width="14" height="16" fill="#191919"/>`;
    for (let i = 0; i < b; i++) s += eye(30 + a * 18 + i * 18, '#4a2a22');
    if (!b) s = s.replace(`<rect x="${8 + a * 18}" y="6" width="14" height="16" fill="#191919"/>`, '');
    return s + '</svg>';
  }
  function sketchSVG(marked) {   // the son's drawing: a well, four palms going away from it, one circled, no names
    const palm = (x, i) => `<g transform="translate(${x} 0)"><path d="M0 70 Q2 40 0 22" stroke="#191919" stroke-width="3" fill="none"/>${[-1, 1].map(k => `<path d="M0 22 q${k * 14} -6 ${k * 22} 6" stroke="#425D43" stroke-width="3" fill="none"/><path d="M0 22 q${k * 8} -12 ${k * 16} -14" stroke="#425D43" stroke-width="3" fill="none"/>`).join('')}${i + 1 === marked ? `<ellipse cx="0" cy="34" rx="22" ry="34" fill="none" stroke="#ED432B" stroke-width="2.5" transform="rotate(-4)"/>` : ''}</g>`;
    return `<svg class="st-drawing" viewBox="0 0 300 84" role="img" aria-label="${L(`A drawing: a well, then four palms in a line; palm ${marked} from the well is circled`, `رسم: بئر، ثم أربع نخلات في صف؛ النخلة رقم ${marked} من البئر محاطة بدائرة`)}">
      <rect x="10" y="46" width="34" height="24" fill="#F5EFE3" stroke="#191919" stroke-width="2.5"/><path d="M10 52h34" stroke="#2538D9" stroke-width="3"/><text x="27" y="82" font-size="9" text-anchor="middle" font-family="monospace">${L('WELL', 'البئر')}</text>
      ${[0, 1, 2, 3].map(i => palm(86 + i * 56, i)).join('')}<path d="M4 72h292" stroke="#191919" stroke-width="2" stroke-dasharray="3 4"/></svg>`;
  }
  const tally = n => `<span class="st-tally">${Array.from({length: n}, (_, i) => (i % 5 === 4 ? '<i class="x"></i>' : '<i></i>')).join('')}</span>`;
  let rendered = null;   // the papers drawn in the current focus, so the newest one is not shown twice
  function itemHTML(i, sess, still) {   // still: a copy in the archive, read-only
    const r = STORY.render(i); if (!r) return ''; if (rendered) rendered.add(i.id);
    const d = i.data || {}, from = !i.mine ? `<span class="st-from">${L('SHOWN TO YOU BY', 'أطلعك عليه')} ${esc(sess && sess.anon ? sess.partnerName : i.fromName)}</span>` : '';
    let body = `<p dir="auto">${esc(t2(r.body))}</p>`;
    const v = STORY.val(d);
    if (r.kind === 'log') body += d.second != null && d.value == null ? `<p class="st-num"><s>${d.first}</s> <span class="st-corr">${d.second}</span></p>` : `<p class="st-num"><span class="st-corr">${v}</span></p>`;
    if (r.kind === 'sadu') body += saduSVG(v, d.value == null ? (d.second || 0) : 0);
    if (r.kind === 'tally') body += `<p class="st-num">${tally(v)}</p>`;
    if (d.what && /^piece\./.test(i.key) && !still) body += `<p class="st-means">${i.mine ? L(`Your number is <b>${STORY.WHAT[d.what].en}</b>. ${sess ? esc(sess.partnerName) : L('Your friend', 'صاحبك')} has <b>${STORY.WHAT[d.what === 'row' ? 'palm' : 'row'].en}</b>.`, `رقمك هو <b>${STORY.WHAT[d.what].ar}</b>. و<b>${STORY.WHAT[d.what === 'row' ? 'palm' : 'row'].ar}</b> مع ${sess ? esc(sess.partnerName) : 'صاحبك'}.`)
      : L(`This number is <b>${STORY.WHAT[d.what].en}</b>.`, `هذا الرقم هو <b>${STORY.WHAT[d.what].ar}</b>.`)}</p>`;
    if (r.kind === 'sketch') body += sketchSVG(d.marked);
    if (r.kind === 'evidence') body += `<p class="ev-stamp">${L('ALIBI FOR', 'عذر لـ')} ${esc(t2(STORY.SUSPECTS[r.clears].name)).toUpperCase()}</p>`;
    if (r.kind === 'voice') body += `<button class="act" data-st-voice="${i.id}">▶ ${L('Play the cassette', 'شغّل الشريط')}</button><p class="fine">${L('Your phone reads it aloud. The cassette is part of the fiction.', 'هاتفك يقرؤه بصوت عالٍ. الشريط جزء من القضية المتخيَّلة.')}</p>`;
    if (d.rule && i.mine) body += `<p class="st-pencil">${L(`Pencilled at the edge: “Whoever holds ${R[d.partner_role].en.toLowerCase()}’s half: in theirs, trust ${STORY.HAND[d.rule].en}.”`, `بقلم رصاص على الحافة: «من يحمل نصيب ${R[d.partner_role].ar}: في نصيبه، صدّق ${STORY.HAND[d.rule].ar}.»`)}</p>`;
    (r.extra || []).forEach(x => { body += x.who === 'keeper' ? `<blockquote class="st-keeper"><span class="mono">${L('THE KEEPER OF THE PLACE, IN THEIR OWN WORDS', 'صاحب المكان، بكلماته')}</span><p dir="auto">${esc(x.en)}</p></blockquote>` : `<p class="st-extra">${esc(t2(x))}</p>`; });
    if (r.next) body += `<p class="st-next"><span class="mono">${L('YOUR INVESTIGATION GOES ON', 'قضيتك تستمر')}</span>${esc(t2(r.next))}</p>`;
    if (/^(reunion\.(?!apart)|spring\.place)/.test(i.key) && !d.novoice && i.mine && !still && (d.place_id || (sess && sess.place_id))) body += `<button class="act hv-play" data-voice="${esc(d.place_id || sess.place_id)}">▶ ${L('Hear the owner’s welcome', 'اسمع ترحيب صاحب المكان')}</button>`;
    if (r.offer && i.mine && !still) body += `<div class="st-offer"><span>${own(r.offer.product)}${r.offer.aed != null ? ` · ${AED(r.offer.aed)}` : ''}</span><button class="act" data-st-order="${i.id}">${L('Ask the place for it', 'اطلبه من المكان')}</button><small>${L('Optional. The case never needs it.', 'اختياري. القضية لا تحتاجه أبدًا.')}</small></div>`;
    let acts = '';
    if (!still && sess && i.mine && i.session_id && !i.shared_to && /^(piece\.|night\.|spring\.(sketch|names|kept|two|found|kept_line))/.test(i.key) && sess.status !== 'invited')
      acts += `<button class="act" data-st-show="${i.id}">${L('Show this to', 'أطلع')} ${esc(sess.partnerName)}</button>`;
    if (i.mine && i.shared_to) acts += `<span class="st-shared">${L('SHOWN', 'مكشوف')}</span>`;
    return `<article class="st-doc st-${r.kind} ${!seen()[i.id] ? 'new' : ''}"><header><span class="mono">${kindLabel(r.kind)}</span>${from}</header><h4 dir="auto">${esc(t2(r.title))}</h4>${body}${acts ? `<div class="st-acts">${acts}</div>` : ''}</article>`;
  }

  // ---------- the case: the current objective in focus, everything else folded away ----------
  async function sheet(redraw) {
    open = true;
    if (!redraw) openSheet(`<div data-story><p class="lead">${L('Opening your investigation…', 'نفتح قضيتك…')}</p></div>`);
    const box = $('#sheet-in [data-story]'); if (!box) return;
    if (!NASIB.ready) { try { await NASIB.init(); } catch { box.innerHTML = `<p class="lead">${L('Your investigation needs a connection: everything in it is kept on the server so nobody can read the other half. Try again when you are online.', 'قضيتك تحتاج اتصال: كل ما فيها محفوظ على الخادم حتى لا يقرأ أحد النصف الآخر. حاول حين تتصل.')}</p><button class="btn soft" onclick="closeSheet()">${L('Close', 'إغلاق')}</button>`; return; } }
    if (!NASIB.profile) return nameFirst(box);
    if (!S.player || changing) return findPiece(box);
    const o = next(), s = o.s;
    let focus = ''; rendered = new Set();
    if (s) {
      const its = S.items.filter(i => i.session_id === s.id), msgs = S.msgs.filter(m => m.session_id === s.id);
      if (o.state === 'invited') focus = its.filter(i => /invite$/.test(i.key)).map(i => itemHTML(i)).join('') + objButtons(o);
      else if (o.state === 'solve') focus = solveHTML(s, its, msgs);
      else if (o.state === 'reveal') focus = its.filter(i => i.mine && /^second\./.test(i.key)).map(i => itemHTML(i, s)).join('') + choiceSecond(s);
      else if (o.state === 'visit') focus = visitHTML(s) + talkHTML(s, msgs);
      else if (o.state === 'decide') focus = its.filter(i => i.mine && /^reunion\./.test(i.key)).map(i => itemHTML(i, s)).join('') + leaveHTML(s);
      else if (o.state === 'visit4') focus = its.filter(i => i.key === 'spring.solved' && i.mine).map(i => itemHTML(i, s)).join('') + visit4HTML(s) + talkHTML(s, msgs);
      else if (o.state === 'waiting') focus = objButtons(o) + othersHTML();
    } else if (o.state === 'invite' || o.state === 'continue' || o.state === 'spring') focus = objButtons(o) + othersHTML();
    // the newest paper that is not part of the current focus, if any: "here is what happened"
    const shown = rendered; rendered = null;
    // a refresh never folds away what the player opened (Case so far, Your piece, the companion)
    const wasOpen = [...box.querySelectorAll('details.st-fold, details.cs-comp, details.cs-q, details.cs-more')].map(d => d.open);
    const latest = S.items.filter(i => (i.mine || i.shared_to) && !seen()[i.id] && !shown.has(i.id) && !/invite$|^prologue\./.test(i.key)).slice(-1)[0];   // your first letter is in Case so far, not on top of a case
    const done = S.items.filter(i => i.mine || i.shared_to);
    box.innerHTML = `
      <div class="st-top">${fiction()}<span class="mono st-kick">${esc(o.kick)}</span><h3 dir="auto">${esc(o.title)}</h3><p dir="auto">${esc(o.line)}</p></div>
      ${latest ? `<div class="st-latest">${itemHTML(latest)}</div>` : ''}
      <div class="st-focus">${focus}</div>
      <div id="st-conn"></div>
      <details class="st-fold"><summary>${L('Case so far', 'القضية حتى الآن')} <span class="mono">${done.length}</span></summary>${archiveHTML(done)}</details>
      <details class="st-fold"><summary>${L('Your half', 'نصفك')} · ${roleName(S.player.role)}</summary>${pieceHTML()}</details>`;
    [...box.querySelectorAll('details.st-fold, details.cs-comp, details.cs-q, details.cs-more')].forEach((d, k) => { if (wasOpen[k]) d.open = true; });
    box.classList.toggle('cs-mode', !!box.querySelector('.cs-scene'));
    wire(box);
    markSeen(S.items.map(i => i.id)); home();
    connectionsFromMoments();
  }
  const objButtons = o => `<div class="st-obj-acts in"><button class="btn clay" data-obj-go="${o.go.act}" data-id="${o.go.id || ''}">${esc(o.go.label)}</button>${o.alt ? `<button class="st-alt" data-obj-go="${o.alt.act}" data-id="${o.alt.id || ''}">${esc(o.alt.label)}</button>` : ''}</div>`;

  // solving: the question, your clue, their clue (or how to get it), one answer, a hint when asked
  // ---------- the case: who took the star charts? ----------
  const AR = () => typeof LANG !== 'undefined' && LANG === 'ar';
  const AED = n => n == null ? '' : AR() ? `${String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d])} درهم` : `${n} AED`;
  const own = t => `<bdi dir="auto">${esc(t)}</bdi>`;   // words the owner wrote, in whatever language they wrote them
  const SUS = STORY.SUSPECTS;
  const sname = n => t2(SUS[n].name);
  // the night of the case, drawn: palms, stars, the dug ground and the empty box
  const CASE_SCENE = `<svg class="cs-night" viewBox="0 0 390 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="390" height="250" fill="#141a3a"/><circle cx="318" cy="52" r="22" fill="#F5EFE3"/><circle cx="310" cy="46" r="20" fill="#141a3a"/>
    ${[[40, 30], [92, 54], [150, 22], [204, 44], [256, 18], [350, 110], [24, 92], [118, 96], [278, 84], [180, 76]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.2 : 2}" fill="#F5EFE3" opacity="${i % 2 ? .6 : .95}"/>`).join('')}
    <path d="M0 196 C80 168 160 178 220 190 C280 202 340 186 390 172 V250 H0Z" fill="#2a2418"/>
    ${[[52, 200, 118, -6], [106, 192, 92, 8], [338, 190, 110, -4], [300, 196, 70, 6]].map(([x, y, h, l]) => `<g stroke="#0b0d1c" stroke-width="5" fill="none" stroke-linecap="round"><path d="M${x} ${y} Q${x + l} ${y - h / 2} ${x + l} ${y - h}"/>${[-2.7, -2.2, -1.6, -1.1, -.5, -3.0, .1].map(t => `<path d="M${x + l} ${y - h} q${Math.cos(t) * h * .3} ${Math.sin(t) * h * .3 - 6} ${Math.cos(t) * h * .55} ${Math.sin(t) * h * .3 + h * .2 * Math.abs(Math.cos(t))}"/>`).join('')}</g>`).join('')}
    <ellipse cx="206" cy="214" rx="64" ry="13" fill="#0e0c08"/><path d="M146 210 l10 -14 h100 l10 14" fill="#3b3121"/>
    <g transform="translate(184 186)"><rect x="0" y="12" width="46" height="24" fill="#8a5a2b" stroke="#0e0c08" stroke-width="2"/><path d="M0 12 L-8 -10 L38 -10 L46 12Z" fill="#ED432B" stroke="#0e0c08" stroke-width="2"/><rect x="4" y="16" width="38" height="8" fill="#0e0c08"/></g>
    <path d="M150 224 q20 -6 34 2 M232 226 q14 -8 30 -2" stroke="#5b4a2e" stroke-width="3" fill="none"/>
  </svg>`;
  // illustrated portraits: headwear and the tool of their trade, never a face copied from anyone
  const PORTRAIT = {
    1: `<path d="M20 80 Q50 58 80 80Z" fill="#191919"/><circle cx="50" cy="42" r="15" fill="#c98f62"/><path d="M33 40 Q50 18 67 40 L70 62 Q50 50 30 62Z" fill="#F5EFE3"/><path d="M36 38 Q50 30 64 38" stroke="#191919" stroke-width="3" fill="none"/><g stroke="#F3C43D" stroke-width="2.2"><path d="M74 18 l4 8 l-8 -4 l8 0 l-8 4z"/></g>`,
    2: `<path d="M18 82 Q50 54 82 82Z" fill="#191919"/><path d="M30 64 Q28 26 50 22 Q72 26 70 64 Q50 56 30 64Z" fill="#191919"/><circle cx="50" cy="44" r="12" fill="#b98055"/><path d="M40 40 h20 v6 h-20z" fill="#b08a2e"/><g stroke="#F5EFE3" stroke-width="2"><path d="M14 30 h16 M14 36 h16 M14 42 h16"/></g><path d="M14 30 l8 6 l-8 6" stroke="#F3C43D" stroke-width="2" fill="none"/>`,
    3: `<path d="M20 82 Q50 58 80 82Z" fill="#F5EFE3"/><circle cx="50" cy="44" r="14" fill="#a8744a"/><path d="M34 42 Q50 22 66 42 L68 58 Q50 48 32 58Z" fill="#F5EFE3"/><path d="M36 40 Q50 33 64 40" stroke="#191919" stroke-width="3" fill="none"/><path d="M78 80 Q80 50 84 30" stroke="#F3C43D" stroke-width="3" fill="none"/>${[0, 1, 2, 3].map(k => `<path d="M83 ${36 + k * 9} l-10 -4 M83 ${36 + k * 9} l9 -5" stroke="#F3C43D" stroke-width="2"/>`).join('')}`,
    4: `<path d="M18 82 Q50 58 82 82Z" fill="#F5EFE3"/><circle cx="46" cy="44" r="14" fill="#b98055"/><path d="M30 42 Q46 22 62 42 L64 58 Q46 48 28 58Z" fill="#F5EFE3"/><path d="M32 40 Q46 33 60 40" stroke="#191919" stroke-width="3" fill="none"/><path d="M70 62 h18 v14 h-18z" fill="#8a5a2b"/><path d="M74 62 Q72 44 80 40 Q88 38 88 46 L84 50 Q86 58 80 62Z" fill="#191919"/><circle cx="83" cy="44" r="1.6" fill="#F3C43D"/>`,
    5: `<path d="M16 82 Q50 56 84 82Z" fill="#3a3733"/><path d="M42 66 l8 10 l8 -10" fill="#F5EFE3"/><circle cx="50" cy="46" r="14" fill="#e0b48f"/><path d="M28 34 h44 l-4 -4 h-36z" fill="#191919"/><path d="M36 30 q14 -16 28 0z" fill="#191919"/><circle cx="44" cy="46" r="4" stroke="#191919" stroke-width="1.6" fill="none"/><circle cx="56" cy="46" r="4" stroke="#191919" stroke-width="1.6" fill="none"/>`,
  };
  const portrait = n => `<svg viewBox="0 0 100 84" aria-hidden="true"><rect width="100" height="84" fill="${SUS[n].col}"/>${PORTRAIT[n]}</svg>`;
  function caseHTML(s, its, msgs) {
    const brief = its.find(i => i.key === 'case.brief');
    const myEv = its.filter(i => i.mine && /^ev\./.test(i.key)), theirEv = its.filter(i => !i.mine && /^ev\./.test(i.key));
    const arch = its.find(i => i.mine && i.key === 'archive' && i.data && i.data.suspects);
    const cleared = {};
    myEv.forEach(i => cleared[i.data.suspect] = 'you');
    theirEv.forEach(i => cleared[i.data.suspect] = 'friend');
    if (arch) arch.data.suspects.forEach(n => cleared[n] = cleared[n] || 'friend');
    const left = [1, 2, 3, 4, 5].filter(n => !cleared[n]), unshown = myEv.filter(i => !i.shared_to).length;
    const joinedK = 'athar.join.' + s.id, sceneK = 'athar.scene.' + s.id;
    const joined = !!localStorage.getItem(joinedK), scened = !!localStorage.getItem(sceneK);
    const gate = (theirEv.length > 0 || !!arch) && !joined;                 // your friend's alibis stay on their half until you join the two
    const vis = gate ? Object.fromEntries(Object.entries(cleared).filter(([k, v]) => v === 'you')) : cleared;
    const hints = its.filter(i => i.mine && i.key === 'hint'), both = theirEv.length > 0 || !!arch, P = esc(s.partnerName);
    if (rendered) its.filter(i => /^ev\./.test(i.key) || i.key === 'case.brief' || i.key === 'joined' || i.key === 'invite').forEach(i => rendered.add(i.id));
    // one objective and one action, decided by where the two of you are
    const goal = gate ? L('Your friend’s half is here. Slide the two halves together.', 'نصف صديقك وصل. حرّك النصفين ليلتقيا.') : both ? (left.length === 1 ? L(`Only ${sname(left[0])} has no alibi.`, `${sname(left[0])} وحده بلا عذر.`) : L(`${left.length} people have no alibi. Tap one to look closer.`, `${left.length} بلا عذر. اضغط على أحدهم لتنظر عن قرب.`))
      : unshown ? L(`You hold two alibis. ${s.partnerName} holds the other two.`, `معك عذران. ومع ${s.partnerName} العذران الآخران.`)
      : L(`Your alibis are with ${s.partnerName}. Now you need theirs.`, `أعذارك وصلت إلى ${s.partnerName}. الآن تحتاج أعذاره.`);
    const main = gate ? `<button class="btn clay cs-main" data-cs-joinbtn="${s.id}">${L('Join the halves', 'اجمع النصفين')}</button>`
      : both && left.length === 1 && !scened ? `<button class="btn clay cs-main" data-cs-scene="${s.id}" data-who="${left[0]}">${L('Look closer at the scene', 'دقّق في المشهد')}</button><button class="st-alt" data-accuse="${s.id}" data-who="${left[0]}">${L('Accuse without looking', 'اتّهم دون أن تدقّق')}</button>`
      : both && left.length === 1 ? `<button class="btn clay cs-main" data-accuse="${s.id}" data-who="${left[0]}">${L(`Accuse ${sname(left[0])}`, `اتّهم ${sname(left[0])}`)}</button>`
      : unshown ? `<button class="btn clay cs-main" data-show-all="${s.id}">${L(`Show my evidence to ${s.partnerName}`, `أطلع ${s.partnerName} على أدلتي`)}</button>`
      : !both ? `<button class="btn soft cs-main" data-cs-talk="${s.id}">${L(`Ask ${s.partnerName} for theirs`, `اطلب أدلة ${s.partnerName}`)}</button>` : '';
    const lineup = [1, 2, 3, 4, 5].map(n => { const c = vis[n];
      return `<button class="cs-p ${c ? 'cleared' : 'open'}${both && joined && !c && left.length === 1 ? ' last' : ''}" data-cs-pick="${n}" aria-label="${esc(sname(n))}, ${esc(t2(SUS[n].who))}">
        <span class="cs-port">${portrait(n)}${c ? `<i class="cs-alibi">${L('ALIBI', 'عذر')}</i>` : ''}</span><b>${esc(sname(n).replace(/^The /, ''))}</b></button>`; }).join('');
    const pick = n => { const c = vis[n];
      return `<div class="cs-pick" data-cs-card="${n}" hidden><b>${esc(sname(n))}</b><span class="mono">${esc(t2(SUS[n].who))}</span><p dir="auto">${esc(t2(SUS[n].motive))}</p>
        <p class="cs-by">${c === 'you' ? L('Your evidence clears them.', 'أدلتك تبرّئه.') : c === 'friend' ? L(`${s.partnerName}’s evidence clears them.`, `أدلة ${s.partnerName} تبرّئه.`) : L('No alibi yet.', 'لا عذر بعد.')}</p>
        ${!c && both ? `<button class="act" data-accuse="${s.id}" data-who="${n}">${L('Accuse', 'اتّهم')}</button>` : ''}</div>`; };
    const slip = (i, whose) => { const r = STORY.render(i); return `<details class="cs-slip ${whose}"><summary><span class="mono">${whose === 'mine' ? L('YOURS', 'لك') : P}</span><b dir="auto">${esc(t2(r.title))}</b><i>${L('Alibi for', 'عذر لـ')} ${esc(sname(i.data.suspect))}</i></summary><p dir="auto">${esc(t2(r.body))}</p></details>`; };
    const missing = both ? '' : `<div class="cs-slip gone"><span class="mono">${P}</span><b>?</b><i>${L('Two alibis you have not seen', 'عذران لم ترهما')}</i></div>`.repeat(2);
    const names = ns => ns.map(n => esc(sname(n))).join(L(' and ', ' و'));
    const joinBox = gate ? `<section class="cs-join" style="--p:0" data-sid="${s.id}"><span class="mono">${L('THE MISSING HALF', 'النصف المفقود')}</span>
        <div class="cj-pair"><div class="cj-h mine"><span class="mono">${L('YOURS', 'لك')}</span><b>${L('Alibis for', 'أعذار لـ')}</b><i dir="auto">${names(myEv.map(i => i.data.suspect))}</i></div>
        <div class="cj-h theirs"><span class="mono">${P}</span><b>${L('Alibis for', 'أعذار لـ')}</b><i class="cj-red"></i><i class="cj-red"></i><i class="cj-names" dir="auto">${names(Object.keys(cleared).map(Number).filter(n => cleared[n] === 'friend'))}</i></div></div>
        <input type="range" min="0" max="100" value="0" class="cj-slide" data-sid="${s.id}" aria-label="${L('Slide the halves together', 'حرّك النصفين ليلتقيا')}"></section>`
      : both && joined && left.length === 1 ? `<section class="cs-reveal"><span class="mono">${L('JOINED · WHAT THE TWO HALVES SAY', 'اجتمع النصفان · ماذا يقولان')}</span><b dir="auto">${L(`Four names are on the pages. One is on neither: ${esc(sname(left[0]))}.`, `أربعة أسماء على الورقتين. واسم واحد ليس على أيّ منهما: ${esc(sname(left[0]))}.`)}</b>
        <p dir="auto">${esc(t2(SUS[left[0]].who))}. ${esc(t2(SUS[left[0]].motive))}${scened ? ` ${L('The object at the scene belongs to their trade.', 'والشيء في المشهد من أدوات مهنته.')}` : ''}</p></section>` : '';
    const lastHint = hints.slice(-1)[0], lhr = lastHint && STORY.render(lastHint);
    const tip = gate ? L('Drag the bar to the right, or tap Join the halves. Your friend’s alibis stay on their half until then.', 'اسحب الشريط لليمين، أو اضغط «اجمع النصفين». أعذار صديقك تبقى على نصفه إلى أن تجمعهما.')
      : !both ? (unshown ? L(`Tap Show my evidence first. You and ${s.partnerName} hold different alibis; only together do they narrow it to one name.`, `اضغط «أطلع ${s.partnerName} على أدلتي» أولًا. عندك وعند ${s.partnerName} أعذار مختلفة، وبالجمع فقط يضيق الأمر إلى اسم واحد.`)
          : L(`Now ask ${s.partnerName} to show you theirs. Until they do, the line-up cannot narrow.`, `اطلب الآن من ${s.partnerName} أن يُطلعك على أدلته. وإلى أن يفعل، لن يضيق الأمر.`))
      : left.length === 1 && !scened ? L('Tap Look closer at the scene and find the one thing that was added. It belongs to the one name with no alibi.', 'اضغط «دقّق في المشهد» وابحث عن الشيء الوحيد الذي أُضيف. هو من أدوات صاحب الاسم الذي بلا عذر.')
      : left.length === 1 ? L('You have enough to accuse. If you are unsure, read the evidence cards below first.', 'معك ما يكفي لتتّهم. وإذا لم تكن متأكدًا، اقرأ بطاقات الأدلة تحت أولًا.')
      : L('Tap a face to read why they have, or lack, an alibi.', 'اضغط على وجه لتقرأ لماذا له عذر أو ليس له.');
    const help = `<div class="cs-help"><span class="mono">${L('STUCK?', 'علقت؟')}</span><p dir="auto">${esc(tip)}</p>
      ${lhr ? `<p class="cs-last" dir="auto"><b>${L('Your last hint:', 'آخر تلميح لك:')}</b> ${esc(t2(lhr.body))}</p>` : ''}
      <button class="act" data-st-hint="${s.id}">${hints.length ? L('Another hint', 'تلميح آخر') : L('Get a hint', 'اطلب تلميحًا')}</button></div>`;
    return `<section class="cs-scene">${CASE_SCENE}<div class="cs-cap"><span class="mono">${L('SPRING 1970 · FICTION', 'ربيع ١٩٧٠ · قضية متخيَّلة')}</span>
        <h3>${L('Who took the star charts?', 'من أخذ خرائط النجوم؟')}</h3><p>${L('The box under the palms is empty. Five people knew where it was.', 'الصندوق تحت النخيل فارغ. خمسة كانوا يعرفون مكانه.')}</p></div></section>
      ${joinBox}
      <p class="cs-goal" dir="auto">${goal}</p>
      <div class="cs-line" data-cs-line="${s.id}">${lineup}</div>
      ${[1, 2, 3, 4, 5].map(pick).join('')}
      ${main ? `<div class="cs-do">${main}</div>` : ''}
      ${help}
      <div class="cs-tray"><span class="mono cs-tl">${L('THE EVIDENCE · TAP TO READ', 'الأدلة · اضغط لتقرأ')}</span>${myEv.map(i => slip(i, 'mine')).join('')}${theirEv.map(i => slip(i, 'theirs')).join('')}${missing}</div>
      ${both && unshown ? `<button class="st-alt cs-also" data-show-all="${s.id}">${L(`Also show ${s.partnerName} your evidence`, `أطلع ${s.partnerName} على أدلتك أيضًا`)}</button>` : ''}
      <details class="cs-more" ${hints.length || msgs.length ? 'open' : ''}><summary>${L('Talk, hints and the companion', 'الحديث والتلميحات والرفيق')}</summary>
        ${companion(s, myEv, theirEv, cleared, left, both)}
        ${talkHTML(s, msgs)}
        <div class="st-q">${hints.map(i => itemHTML(i, s)).join('')}
          <div class="st-acts">${quiet(s) ? `<button class="act" data-st-archive="${s.id}">${L(`${s.partnerName} is quiet: ask the archive for a copy`, `${s.partnerName} صامت: اطلب نسخة من الأرشيف`)}</button>` : ''}</div></div>
      </details>`;
  }
  // the companion: five questions a player may have, answered from the case as it stands right now
  function companion(s, myEv, theirEv, cleared, left, both) {
    const names = ns => ns.map(sname).join(L(' and ', ' و'));
    const mineN = myEv.map(i => i.data.suspect), theirN = Object.keys(cleared).map(Number).filter(n => cleared[n] === 'friend');
    const place = s.place ? L(s.place.name, s.place.name_ar || s.place.name) : L('a participating farm', 'مزرعة مشاركة');
    const qa = [
      [L('What happened?', 'ماذا حدث؟'), L('In spring 1970, someone dug up the hidden box and took the star charts. Five people knew where it was.', 'في ربيع ١٩٧٠، نبش أحدهم الصندوق المخبّأ وأخذ خرائط النجوم. خمسة أشخاص كانوا يعرفون مكانه.')],
      [L('What do I know?', 'ماذا أعرف؟'), L(`Your evidence gives ${names(mineN)} an alibi.${theirN.length ? ` ${s.partnerName}’s gives ${names(theirN)} one.` : ''}`, `أدلتك تعطي ${names(mineN)} عذرًا.${theirN.length ? ` وأدلة ${s.partnerName} تعطي ${names(theirN)} عذرًا.` : ''}`)],
      [L('What’s missing?', 'ماذا ينقص؟'), !both ? L(`${s.partnerName}’s two alibis. Until you see them, three people are still possible.`, `عذرا ${s.partnerName}. حتى تراهما، يبقى ثلاثة محتملين.`)
        : left.length === 1 ? L('Nothing. One person has no alibi. Accuse them together.', 'لا شيء. شخص واحد بلا عذر. اتّهماه معًا.') : L(`${left.length} people still have no alibi. Check the evidence again.`, `${left.length} ما زالوا بلا عذر. راجعا الأدلة.`)],
      [L('Who can help?', 'من يستطيع المساعدة؟'), quiet(s) ? L(`${s.partnerName} has been quiet for two days. The archive can give you a copy of their evidence.`, `${s.partnerName} صامت منذ يومين. الأرشيف يستطيع أن يعطيك نسخة من أدلته.`)
        : L(`${s.partnerName}. They hold the other half of the evidence. Send them a message below.`, `${s.partnerName}. معه النصف الآخر من الأدلة. أرسل له رسالة بالأسفل.`)],
      [L('What will I unlock?', 'ماذا سأفتح؟'), L(`The next chapter, at ${place}: a different ending for each of you, the owner’s welcome, and +30 grains when you scan its Seal.`, `الفصل التالي، في ${place}: نهاية مختلفة لكل منكما، وترحيب صاحب المكان، و+٣٠ حبة حين تمسح ختمه.`)],
    ];
    return `<details class="cs-comp"><summary><span lang="ar">الرفيق</span> ${L('Ask the companion', 'اسأل الرفيق')}</summary>${qa.map(([q, a]) => `<details class="cs-q"><summary>${esc(q)}</summary><p dir="auto">${esc(a)}</p></details>`).join('')}</details>`;
  }
  function solveHTML(s, its, msgs) {
    if (s.chapter === 1 && its.some(i => i.key === 'case.brief')) return caseHTML(s, its, msgs);
    const spring = s.chapter === 4, keyRe = spring ? /^spring\.(sketch|names|archive)$/ : /^(piece\.|archive$|hint$)/;
    const mine = its.filter(i => i.mine && keyRe.test(i.key)), theirs = its.filter(i => !i.mine);
    const hints = its.filter(i => i.mine && /hint$/.test(i.key));
    let ans;
    if (spring) ans = `<div class="st-palms">${Object.keys(STORY.PALM).map(k => `<button class="btn soft" data-sp-answer="${s.id}" data-palm="${k}">${esc(t2(STORY.PALM[k]))}</button>`).join('')}</div>`;
    else { const pk = picked[s.id] || {}, opts = v => [2, 3, 4, 5, 6, 7, 8, 9].map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('');
      ans = `<div class="st-ans"><label>${L('Row', 'الصف')} <select id="st-row-${s.id}" data-pick="${s.id}" data-n="row">${opts(pk.row)}</select></label><label>${L('Palm', 'النخلة')} <select id="st-palm-${s.id}" data-pick="${s.id}" data-n="palm">${opts(pk.palm)}</select></label><button class="btn clay" data-st-answer="${s.id}">${L('Answer', 'أجب')}</button></div>`; }
    const myWhat = ((mine.find(i => /^piece\./.test(i.key)) || {}).data || {}).what;
    const missingLine = spring ? L(`Missing: ${theirs.length ? 'nothing, you have both' : `${s.partnerName}’s half`}.`, `الناقص: ${theirs.length ? 'لا شيء، معكما الاثنان' : `نصف ${s.partnerName}`}.`)
      : myWhat ? (theirs.length ? L('You have both numbers now. Answer below.', 'معك الرقمان الآن. أجب بالأسفل.') : L(`Missing: ${STORY.WHAT[myWhat === 'row' ? 'palm' : 'row'].en}. ${s.partnerName} has it.`, `الناقص: ${STORY.WHAT[myWhat === 'row' ? 'palm' : 'row'].ar}. وهو مع ${s.partnerName}.`)) : '';
    return `${missingLine ? `<p class="st-missing">${esc(missingLine)}</p>` : ''}<div class="st-step"><span class="st-n">1</span><b>${L('Your clue', 'دليلك')}</b></div>${mine.filter(i => !/hint$/.test(i.key)).map(i => itemHTML(i, s)).join('')}
      <div class="st-step"><span class="st-n">2</span><b>${L(`${s.partnerName}’s clue`, `دليل ${s.partnerName}`)}</b></div>
      ${theirs.length ? theirs.map(i => itemHTML(i, s)).join('') : `<p class="st-wait">${L(`Not shown yet. Ask ${s.partnerName} what their clue says, or show them yours first.`, `لم يُكشف بعد. اسأل ${s.partnerName} ماذا يقول دليله، أو أطلعه على دليلك أولًا.`)}</p>`}
      ${theirs.length && mine.length ? joinHTML(s, mine, theirs) : ''}
      ${talkHTML(s, msgs)}
      <div class="st-step"><span class="st-n">3</span><b>${L('Answer together', 'أجيبا معًا')}</b></div>
      <div class="st-q">${ans}
        ${s.tries ? `<p class="fine">${L('Something does not fit yet. Check which number each clue says to trust.', 'شيء لا يتطابق بعد. تأكّدا أي رقم يقول كل دليل أن نصدّقه.')}</p>` : ''}
        ${hints.map(i => itemHTML(i, s)).join('')}
        <div class="st-acts">${hints.length ? '' : `<button class="act" data-st-hint="${s.id}">${L('Get a hint', 'اطلب تلميحًا')}</button>`}${quiet(s) ? `<button class="act" data-st-archive="${s.id}">${L(`${s.partnerName} is quiet: ask the archive for a copy`, `${s.partnerName} صامت: اطلب نسخة من الأرشيف`)}</button>` : ''}</div></div>`;
  }
  const joined = {};
  function joinHTML(s, mine, theirs) {
    const a = STORY.render(mine.find(i => !/hint|archive/.test(i.key)) || mine[0]), b = STORY.render(theirs[0]);
    if (!joined[s.id]) return `<div class="st-join" data-st-join="${s.id}"><div class="st-half l"><span class="mono">${L('YOURS', 'لك')}</span><b>${esc(t2(a.title))}</b></div><div class="st-half r"><span class="mono">${esc(s.partnerName)}</span><b>${esc(t2(b.title))}</b></div>
      <button class="btn clay st-join-go" data-st-join-go="${s.id}">${L('Put the halves together', 'اجمع النصفين')}</button></div>`;
    const mi = mine.find(i => /^(piece\.|spring\.(sketch|names))/.test(i.key)), ti = theirs.find(i => /^(piece\.|spring\.(sketch|names))/.test(i.key));
    const lab = i => { const d = (i && i.data) || {}; return d.what ? L(STORY.WHAT[d.what].en.replace('the ', '').toUpperCase(), STORY.WHAT[d.what].ar) : i && /sketch/.test(i.key) ? L('WHICH NUMBER', 'أي رقم') : L('THE NAMES', 'الأسماء'); };
    return `<div class="st-joined"><span class="mono">${L('THE TWO HALVES, TOGETHER', 'النصفان، معًا')}</span><div class="st-cols">
      <div><span class="mono">${L('YOURS', 'لك')} · ${lab(mi)}</span>${mi ? itemHTML(mi, s, true) : ''}</div><div><span class="mono">${esc(s.partnerName)} · ${lab(ti)}</span>${ti ? itemHTML(ti, s, true) : ''}</div></div></div>`;
  }
  // sand blows from the tear when the halves meet (Athar's own palette; skipped when motion is reduced)
  function sand(el, done) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
    const r = el.getBoundingClientRect(), c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1);
    c.className = 'st-sand'; c.width = r.width * dpr; c.height = r.height * dpr; c.style.width = r.width + 'px'; c.style.height = r.height + 'px'; el.appendChild(c);
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const cols = ['#F3C43D', '#ED432B', '#191919', '#d9b25a', '#F3C43D'];
    const ps = Array.from({length: 260}, () => ({x: r.width / 2 + (Math.random() - .5) * 8, y: Math.random() * r.height, vx: (Math.random() - .5) * 7, vy: -Math.random() * 3 - .5, s: 1 + Math.random() * 2.4, c: cols[Math.floor(Math.random() * cols.length)], life: 40 + Math.random() * 40}));
    el.classList.add('meeting'); let t = 0;
    (function tick() {
      g.clearRect(0, 0, r.width, r.height); t++;
      for (const q of ps) { if (q.life <= 0) continue; q.life--; q.vy += .12; q.vx *= .98; q.x += q.vx; q.y += q.vy; g.globalAlpha = Math.max(0, Math.min(1, q.life / 30)); g.fillStyle = q.c; g.fillRect(q.x, q.y, q.s, q.s); }
      if (t < 75) requestAnimationFrame(tick); else { c.replaceWith(''); done(); }
    })();
  }
  const choiceSecond = s => `<div class="st-q"><p>${L(`Show it to ${s.partnerName}, or keep it?`, `تُطلع ${s.partnerName} عليه، أم تحتفظ به؟`)}</p><p class="fine">${L('They will not see what you chose. It changes what each of you finds later.', 'لن يرى ما اخترت. لكنه يغيّر ما يجده كل منكما لاحقًا.')}</p>
    <div class="row2"><button class="btn soft" data-st-choose="${s.id}" data-k="second" data-c="keep">${L('Keep it', 'احتفظ به')}</button><button class="btn clay" data-st-choose="${s.id}" data-k="second" data-c="share">${L('Show it', 'أطلعه')}</button></div></div>`;
  // the visit: why this place, what happens there, who needs to come, what you earn, when
  function visitHTML(s) {
    if (!s.place) return `<div class="st-q"><button class="btn clay" data-st-apart="${s.id}">${L('Go on from where we are', 'نكمل من مكاننا')}</button></div>`;
    const pn = L(s.place.name, s.place.name_ar || s.place.name);
    return `<div class="st-visit">
      <dl>
        <dt>${L('Why here', 'لماذا هنا')}</dt><dd>${s.place && s.place.kind === 'shop' ? L('The trail leads from the palms to town. The case is fiction; this shop is real.', 'الأثر يقود من النخيل إلى المدينة. القضية خيال، وهذا المحل حقيقي.') : (() => { const sv = S.items.find(i => i.session_id === s.id && i.key === 'case.solved'); return sv ? L(`In the case, this is where ${t2(STORY.SUSPECTS[sv.data.culprit].name)} dug up the box in 1970.`, `في القضية، هنا نبش ${t2(STORY.SUSPECTS[sv.data.culprit].name)} الصندوق عام ١٩٧٠.`) : L('In the case, this is the kind of farm where the box was hidden in 1969.', 'في القضية، هذه هي المزرعة التي خُبّئ فيها الصندوق عام ١٩٦٩.'); })()}</dd>
        <dt>${L('What you find', 'ماذا تجد')}</dt><dd>${L('A different ending for each of you, and the owner’s own words, given only in person.', 'نهاية مختلفة لكل منكما، وكلمات صاحب المكان، لا تُعطى إلا حضوريًّا.')}</dd>
        <dt>${L('Who comes', 'من يأتي')}</dt><dd>${L(`You and ${s.partnerName}, both scanning the Seal within two hours of each other.`, `أنت و${s.partnerName}، وكلاكما يمسح الختم خلال ساعتين من بعض.`)}</dd>
        <dt>${L('What you earn', 'ماذا تكسب')}</dt><dd>${L('The next chapter. Scanning the Seal also earns 30 grains (once every 4 hours per place).', 'الفصل التالي. ومسح الختم يكسبك أيضًا ٣٠ حبة (مرة كل ٤ ساعات لكل مكان).')}</dd>
        <dt>${L('When', 'متى')}</dt><dd>${s.place && s.place.kind === 'shop' ? L('Check the opening hours with the shop before you go.', 'تأكّد من مواعيد المحل قبل أن تذهب.') : L('Check the opening hours with the farm before you go. Never drive in the midday heat for this.', 'تأكّد من مواعيد المزرعة قبل أن تذهب. ولا تقد في حرّ الظهيرة لأجل هذا.')}</dd>
      </dl>
      <p class="st-where"><b>${esc(pn)}</b></p>
      <div class="st-obj-acts in"><button class="btn clay" data-st-scan="1">${L('I’m there: scan the Seal', 'أنا هناك: امسح الختم')}</button><button class="st-alt" data-st-meet="${s.id}">${L(`Did ${s.partnerName} arrive?`, `هل وصل ${s.partnerName}؟`)}</button><button class="st-alt" data-st-apart="${s.id}">${L('We can’t travel: go on apart', 'لا نستطيع السفر: نكمل عن بُعد')}</button></div></div>`;
  }
  function visit4HTML(s) {
    return `<div class="st-visit"><dl>
        <dt>${L('Where', 'أين')}</dt><dd>${L('Any farm in Athar where hand pollination has started.', 'أي مزرعة في أثر بدأ فيها التنبيت.')}${springFarms()}</dd>
        <dt>${L('Who comes', 'من يأتي')}</dt><dd>${L('Just you. Your partner finishes on their own.', 'أنت فقط. وشريكك ينهي وحده.')}</dd>
        <dt>${L('What you earn', 'ماذا تكسب')}</dt><dd>${L('The end of spring, in the owner’s words. Scanning the Seal also earns 30 grains.', 'نهاية الربيع، بكلمات صاحب المزرعة. ومسح الختم يكسبك أيضًا ٣٠ حبة.')}</dd>
        <dt>${L('When', 'متى')}</dt><dd>${L('Early morning is best. Never in the midday heat.', 'الصباح الباكر أفضل. وليس في حرّ الظهيرة أبدًا.')}</dd></dl>
      <div class="st-obj-acts in"><button class="btn clay" data-st-scan="1">${L('I’m there: scan the Seal', 'أنا هناك: امسح الختم')}</button><button class="st-alt" data-sp-end="${s.id}" data-apart="0">${L('I already scanned it', 'مسحته بالفعل')}</button><button class="st-alt" data-sp-end="${s.id}" data-apart="1">${L('I can’t go: finish from here', 'لا أستطيع: أُنهي من مكاني')}</button></div></div>`;
  }
  const leaveHTML = s => `<div class="st-leave"><button class="btn clay" data-st-choose="${s.id}" data-k="leave" data-c="keep">${L('Done: keep my half', 'تم: أحتفظ بنصفي')}</button>
    ${s.reunion === 'together' ? `<button class="st-alt" data-st-choose="${s.id}" data-k="leave" data-c="bury">${L('Or bury it here for a stranger to find', 'أو ادفنه هنا ليجده غريب')}</button>` : ''}</div>${window.ATHAR_CR ? ATHAR_CR.cta() : ''}`;
  // other people you could play with (a secondary list, under the main action)
  function othersHTML() {
    const free = S.partners.filter(x => !x.busy), sp = S.spring && S.spring.open && S.spring.done ? S.spring : null;
    const rows = [...free.map(x => `<div class="st-partner"><span><b>${esc(x.name)}</b></span><button class="act" data-st-invite="${x.id}">${L('Play together', 'العبا معًا')}</button></div>`),
      ...(sp ? sp.friends.map(x => `<div class="st-partner"><span><b>${esc(x.name)}</b> · ${L('spring', 'الربيع')}</span><button class="act" data-sp-invite="${x.id}">${L('Open spring', 'افتح الربيع')}</button></div>`) : []),
      ...(sp ? sp.links.map(x => `<div class="st-partner"><span><b>${x.kind === 'finder' ? L('The one who dug up your half', 'من نبش نصفك') : L('The one who left the half you found', 'من ترك النصف الذي وجدته')}</b> · ${L('no names', 'بلا أسماء')}</span><button class="act" data-sp-link="${x.cache}">${L('Open spring', 'افتح الربيع')}</button></div>`) : [])];
    return rows.length ? `<div class="st-h">${L('OR PLAY WITH', 'أو العب مع')}</div>${rows.join('')}` : '';
  }
  function archiveHTML(done) {
    if (!done.length) return `<p class="fine">${L('Nothing yet.', 'لا شيء بعد.')}</p>`;
    return done.slice().reverse().map(i => { const r = STORY.render(i); return r ? `<details class="st-arch"><summary><span class="mono">${kindLabel(r.kind)}</span>${esc(t2(r.title))}</summary>${itemHTML(i, S.sessions.find(x => x.id === i.session_id), true)}</details>` : ''; }).join('');
  }
  function pieceHTML() {
    const p = S.player;
    return `<p>${L('You carry', 'معك')} ${roleName(p.role)}${L('’s half', '')}: ${L(R[p.role].who.en, R[p.role].who.ar)}, ${L('who knew', 'الذي عرف')} ${t2(R[p.role].knows)} ${L('and nothing else.', 'ولا شيء غيره.')}</p>
      <p class="fine">${p.how === 'ai' ? L('Suggested on your phone from what you have done in Athar', 'اقتُرح على هاتفك مما فعلته في أثر') + (p.why ? `: <q dir="auto">${esc(p.why)}</q>` : '') : p.how === 'auto' ? L('Given to you when you started.', 'أُعطي لك حين بدأت.') : L('You chose it.', 'اخترته.')} ${L('Rashid, Moza, Obaid and Hamad are invented. The places are real.', 'راشد وموزة وعبيد وحمد شخصيات متخيَّلة. والأماكن حقيقية.')}</p>
      <label class="st-check"><input type="checkbox" id="st-open" ${p.open_to_friends ? 'checked' : ''}> ${L('My people can invite me to play', 'أهلي وأصحابي يقدرون يدعوني للعب')}</label>
      <label class="st-check"><input type="checkbox" id="st-pause" ${p.paused ? 'checked' : ''}> ${L('Pause my investigation', 'أوقف قضيتي مؤقتًا')}</label>
      <div class="st-acts"><button class="act" id="st-change">${L('Change my half', 'غيّر نصفي')}</button><button class="act" id="st-how">${L('How to play', 'كيف تُلعب')}</button></div>
      <p class="fine">${L('Your photos and notes never go into the case. Athar reads them on this phone only, to suggest a half.', 'صورك وملاحظاتك لا تدخل القضية أبدًا. أثر يقرؤها على هذا الهاتف فقط، ليقترح نصفًا.')}</p>`;
  }
  const springFarms = () => { const l = S.hosts.filter(h => h.on_air && h.spring_open); if (!l.length) return ''; return ' ' + L('Pollinating now:', 'تنبّت الآن:') + ' ' + l.map(h => esc((S.placeNames || {})[h.place_id] || h.place_id)).join(', ') + '.'; };
  const talkHTML = (s, msgs) => `<div class="st-talk">${msgs.map(m => `<p class="${m.from_user === NASIB.me ? 'me' : ''}" dir="auto"><b>${m.from_user === NASIB.me ? L('You', 'أنت') : esc(s.partnerName)}</b> ${esc(m.text)}</p>`).join('')}
      <div class="st-say"><input id="st-say-${s.id}" maxlength="400" dir="auto" placeholder="${L(`Message ${s.partnerName}`, `راسل ${s.partnerName}`)}"><button class="act" data-st-say="${s.id}">${L('Send', 'أرسل')}</button></div></div>`;
  const quiet = s => { const t = s.meA ? (s.b_last || s.created_at) : s.a_last; return Date.now() - new Date(t) > 2 * 864e5; };

  // ---------- before the case: a name, then a piece ----------
  function nameFirst(box) {
    box.innerHTML = `<div class="st-top">${fiction()}<h3>${L('First, the name your people know you by', 'أولًا، الاسم الذي يعرفك به أهلك')}</h3></div>
      <label class="field"><span>${L('Your name', 'اسمك')}</span><input id="st-name" maxlength="30" dir="auto"></label><button class="btn clay" id="st-name-go">${L('Go on', 'تابع')}</button>`;
    $('#st-name-go').onclick = async () => { try { await NASIB.setName($('#st-name').value); await refresh(); sheet(true); } catch (e) { toast(e.message); } };
  }
  function experiences() {
    const ex = [], P = id => (typeof PLACES !== 'undefined' ? PLACES.find(p => p.id === id) : null);
    try { myPosts().forEach(t => ex.push({text: [t.text, (P(t.place) || {}).name].filter(Boolean).join(' · '), source: L('your post', 'منشورك')})); } catch {}
    try { Object.keys(store('sealed')).forEach(id => { const p = P(id); if (p) ex.push({text: `${p.name}. ${Object.values(p.offers || {}).join(". ")}`, source: L('a place you sealed', 'مكان ختمته')}); }); } catch {}
    try { const palm = store('palm'); if (palm && palm.id) ex.push({text: 'the date palm I adopted at a Liwa farm', source: L('your adopted palm', 'نخلتك المتبنّاة')}); } catch {}
    return ex;
  }
  async function findPiece(box) {
    const ex = experiences();
    try {
      const vs = await NASIB.visits(), ps = await NASIB.places();
      vs.slice(0, 20).forEach(v => { const p = ps.find(x => x.id === v.place_id); if (p) ex.push({text: `${p.name} ${p.kind || ''} ${p.region || ''}`, source: L('a verified visit', 'زيارة موثّقة')}); });
      (await NASIB.moments()).filter(m => m.mine && m.text).forEach(m => ex.push({text: m.text + ' · ' + m.place.name, source: L('a moment you shared', 'لحظة شاركتها')}));
    } catch {}
    box.innerHTML = `<div class="st-top">${fiction()}<p class="st-line ar" lang="ar">${STORY.LINE.ar}</p><p class="st-line en">${STORY.LINE.en}</p>
      <p dir="auto" style="margin:10px 0">${esc(t2(STORY.PREMISE))}</p></div>
      <div id="st-match"></div>
      <div class="st-h">${L('OR CHOOSE ONE YOURSELF', 'أو اختر بنفسك')}</div>
      <div class="st-roles">${Object.keys(R).map(k => `<button class="st-role" data-st-pick="${k}">${band(k)}<b>${L(R[k].en, R[k].ar)}</b><small>${L('knows', 'يعرف')} ${t2(R[k].knows)}</small></button>`).join('')}</div>`;
    $$('[data-st-pick]').forEach(b => b.onclick = () => join(b.dataset.stPick, null, 'chosen'));
    const m = $('#st-match');
    if (!ex.length) { m.innerHTML = `<p class="fine">${L('Athar has nothing of yours to go on yet: seal a place or post something, and it can match a half to you. Or choose one below.', 'ليس عند أثر شيء منك بعد: اختم مكانًا أو انشر شيئًا، ليطابق لك نصيبًا. أو اختر واحدًا بالأسفل.')}</p>`; return; }
    if (aiState && aiState.n === ex.length) return showMatch(m, aiState.res);
    m.innerHTML = `<div class="st-ai"><span class="mono">${L('READING YOUR ATHAR ON THIS PHONE', 'نقرأ أثرك على هذا الهاتف')}</span><p>${L(`${ex.length} things you have done. Nothing leaves the phone.`, `${ex.length} من الأشياء التي فعلتها. لا شيء يغادر الهاتف.`)}</p><p class="fine" id="st-ai-p"></p></div>`;
    try {
      const AI = await import('./story-ai.js');
      const res = await AI.matchPiece(ex, {local: LOCAL, onProgress: (f, p) => { const e = $('#st-ai-p'); if (e) e.textContent = `${L('Getting the model ready', 'نجهّز النموذج')} ${Math.round(p || 0)}%`; }});
      aiState = {n: ex.length, res}; showMatch($('#st-match'), res);
    } catch (e) { const el = $('#st-match'); if (el) el.innerHTML = `<p class="fine">${L('The matcher could not load on this phone (it needs to download a small model once). Choose a half below.', 'لم يعمل المطابِق على هذا الهاتف (يحتاج تنزيل نموذج صغير مرة واحدة). اختر نصفًا بالأسفل.')}</p>`; }
  }
  function showMatch(m, res) {
    if (!m || !res) return;
    const why = `${res.because.source}: “${res.because.text.slice(0, 80)}”`;
    m.innerHTML = `<div class="st-ai done">${band(res.role)}<span class="mono">${L('YOUR PIECE', 'نصفك')}</span><h3>${L(R[res.role].en, R[res.role].ar)}</h3>
      <p dir="auto">${L('Because of', 'بسبب')} ${esc(why)}</p>
      ${res.sure ? '' : `<p class="fine">${L(`Close call: ${R[res.ranked[1]].en.toLowerCase()} fits you almost as well.`, `قريب جدًّا: ${R[res.ranked[1]].ar} يناسبك تقريبًا بالقدر نفسه.`)}</p>`}
      <button class="btn clay" id="st-take">${L('Take this half', 'خذ هذا النصيب')}</button></div>`;
    $('#st-take').onclick = () => join(res.role, why, 'ai');
  }
  async function join(role, why, how) {
    try { await NASIB.storyJoin(role, why, how); changing = false; await refresh(); sheet(true); } catch (e) { toast(e.message); }
  }

  // ---------- moments from my people that touch my investigation (offered, never applied) ----------
  async function connectionsFromMoments() {
    const el = $('#st-conn'); if (!el || !S.player) return;
    try {
      const ms = (await NASIB.moments()).filter(m => !m.mine && m.text).slice(0, 15);
      const pieces = S.items.filter(i => i.mine && /^(piece|night|second|solved)\./.test(i.key)).map(i => STORY.render(i)).filter(Boolean);
      if (!ms.length || !pieces.length) return;
      const AI = await import('./story-ai.js');
      const hits = await AI.connections(pieces.map(p => p.body.en), ms.map(m => ({text: m.text, who: m.authorName, place: m.place.name})), {local: LOCAL});
      if (!hits.length || !$('#st-conn')) return;
      $('#st-conn').innerHTML = `<div class="st-h">${L('THIS MIGHT CONNECT', 'قد يكون له صلة')}</div>${hits.map(h => `<div class="st-doc st-note"><p dir="auto"><b>${esc(h.who)}</b> ${L('at', 'في')} ${esc(h.place)}: “${esc(h.text)}”</p><p class="fine">${L('Close in meaning to', 'قريب في المعنى من')} “${esc(t2(pieces[h.piece].title))}”. ${L('Ask them about it.', 'اسأله عنه.')}</p></div>`).join('')}`;
    } catch { /* optional */ }
  }

  // ---------- actions ----------
  function wire(box) {
    const act = (sel, f) => box.querySelectorAll(sel).forEach(b => b.onclick = async () => { b.disabled = true; try { await f(b); } catch (e) { toast(e.message); } b.disabled = false; });
    box.querySelectorAll('[data-cs-pick]').forEach(b => b.onclick = () => { const n = b.dataset.csPick, open = !b.classList.contains('on');
      box.querySelectorAll('[data-cs-pick]').forEach(x => x.classList.toggle('on', open && x === b));
      box.querySelectorAll('[data-cs-card]').forEach(c => c.hidden = !(open && c.dataset.csCard === n)); });
    box.querySelectorAll('[data-cs-talk]').forEach(b => b.onclick = () => { const m = box.querySelector('.cs-more'); if (m) { m.open = true; const i = m.querySelector('.st-say input'); if (i) { i.focus(); i.scrollIntoView({block: 'center', behavior: 'smooth'}); } } });
    act('[data-st-accept]', async b => { await NASIB.storyAccept(b.dataset.stAccept, b.dataset.yes === '1'); await refresh(); });
    act('[data-st-invite]', async b => { await NASIB.storyInvite(b.dataset.stInvite); toast(L('Invitation sent', 'أُرسلت الدعوة')); await refresh(); });
    act('[data-st-show]', async b => { await NASIB.storyShow(b.dataset.stShow); toast(L('Shown', 'تم الإطلاع')); await refresh(); });
    act('[data-st-answer]', async b => {
      const id = b.dataset.stAnswer, r = await NASIB.storyAnswer(id, +$('#st-row-' + id).value, +$('#st-palm-' + id).value);
      toast(r.ok ? L('That is where it slept.', 'هناك نام.') : L('Not there. Talk it through.', 'ليس هناك. تناقشا.')); await refresh();
    });
    act('[data-st-choose]', async b => { await NASIB.storyChoose(b.dataset.stChoose, b.dataset.k, b.dataset.c); await refresh(); });
    act('[data-st-meet]', async b => meet(b.dataset.stMeet));
    act('[data-st-apart]', async b => { if (!confirm(L('Go on apart? You will miss what only the place can give, but you can still visit later.', 'تكملان كلٌّ من مكانه؟ ستفوتكما أشياء لا يعطيها إلا المكان، لكن يمكنكما الزيارة لاحقًا.'))) return; await NASIB.storyReunite(b.dataset.stApart, true); await refresh(); });
    act('[data-sp-invite]', async b => { await NASIB.springInvite(b.dataset.spInvite, null); toast(L('Invitation sent', 'أُرسلت الدعوة')); await refresh(); });
    act('[data-sp-link]', async b => { await NASIB.springInvite(null, b.dataset.spLink); toast(L('Invitation sent, without your name', 'أُرسلت الدعوة، دون اسمك')); await refresh(); });
    act('[data-sp-answer]', async b => { const r = await NASIB.springAnswer(b.dataset.spAnswer, b.dataset.palm); toast(r.ok ? L('That is the palm.', 'هذه هي النخلة.') : L('Not that one. Talk it through.', 'ليست هذه. تناقشا.')); await refresh(); });
    act('[data-sp-end]', async b => { const r = await NASIB.springEnd(b.dataset.spEnd, b.dataset.apart === '1');
      if (r.ok === false) toast(L('Seal a farm where pollination has started first: tap Post, then scan its Seal.', 'اختم أولًا مزرعة بدأ فيها التنبيت: اضغط انشر، ثم امسح ختمها.')); await refresh(); });
    box.querySelectorAll('[data-st-join-go]').forEach(b => b.onclick = () => { const id = b.dataset.stJoinGo; b.disabled = true; sand(b.closest('.st-join'), () => { joined[id] = true; sheet(true); }); });
    act('[data-accuse]', async b => { const n = +b.dataset.who, s = S.sessions.find(x => x.id === b.dataset.accuse);
      if (!confirm(L(`Accuse ${sname(n)}?`, `تتّهم ${sname(n)}؟`))) return;
      const r = await NASIB.storyAccuse(b.dataset.accuse, n);
      if (r.ok) { const line = $('#sheet-in [data-cs-line]'); if (line) await new Promise(ok => sand(line, ok)); toast(L(`It was ${sname(n)}.`, `الفاعل: ${sname(n)}.`)); if (window.ATHAR_FB) ATHAR_FB.maybe('app'); }
      else toast(r.cleared_by === 'you' ? L(`${sname(n)} has an alibi in your own evidence.`, `${sname(n)} له عذر في أدلتك أنت.`) : L(`${s.partnerName}’s evidence clears ${sname(n)}. Ask to see it.`, `أدلة ${s.partnerName} تبرّئ ${sname(n)}. اطلب أن تراها.`));
      await refresh(); });
    const joinHalves = sid => { const bx = box.querySelector('.cs-join'); if (!bx || bx.classList.contains('joined')) return; bx.classList.add('joined'); bx.style.setProperty('--p', 1);
      const r = bx.querySelector('.cj-slide'); if (r) r.value = 100; localStorage.setItem('athar.join.' + sid, '1'); setTimeout(() => { sheet(true); refresh(); }, 1100); };
    box.querySelectorAll('[data-cs-joinbtn]').forEach(b => b.onclick = () => { const bx = box.querySelector('.cs-join'); if (bx) bx.style.setProperty('--p', 1); joinHalves(b.dataset.csJoinbtn); });
    box.querySelectorAll('.cj-slide').forEach(r => r.oninput = () => { const bx = r.closest('.cs-join'); bx.style.setProperty('--p', r.value / 100); if (+r.value >= 96) joinHalves(r.dataset.sid); });
    box.querySelectorAll('[data-cs-scene]').forEach(b => b.onclick = () => { const sid = b.dataset.csScene; if (window.openScene) openScene(+b.dataset.who, () => { localStorage.setItem('athar.scene.' + sid, '1'); setTimeout(() => window.storyOpen && storyOpen(), 0); }); });
    act('[data-show-all]', async b => { await NASIB.storyShowAll(b.dataset.showAll); toast(L('Shown', 'تم الإطلاع')); await refresh(); });
    act('[data-st-hint]', async b => { await NASIB.storyHint(b.dataset.stHint); await refresh(); });
    box.querySelectorAll('[data-st-scan]').forEach(b => b.onclick = () => openScan(L('Scan the Athar Seal on the place’s screen.', 'امسح ختم أثر على شاشة المكان.')));
    act('[data-st-archive]', async b => { await NASIB.storyArchive(b.dataset.stArchive); await refresh(); });
    act('[data-st-say]', async b => { const id = b.dataset.stSay, i = $('#st-say-' + id), v = i.value.trim(); if (!v) return; await NASIB.storySay(id, v); i.value = ''; await refresh(); });
    act('[data-st-order]', async b => { const it = S.items.find(x => x.id === b.dataset.stOrder), d = it.data; await NASIB.storyOrder(d.place_id, d.product, d.aed); toast(L('Sent to the place. They will answer in Athar.', 'أُرسل للمكان. سيردّون في أثر.')); });
    box.querySelectorAll('[data-st-voice]').forEach(b => b.onclick = () => { const it = S.items.find(x => x.id === b.dataset.stVoice), r = STORY.render(it);
      if (!('speechSynthesis' in window)) return toast(L('This phone cannot read aloud', 'هذا الهاتف لا يقرأ بصوت')); speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(L(r.voice.en, r.body.ar)); u.lang = L('en-GB', 'ar-AE'); u.rate = .85; speechSynthesis.speak(u); });
    box.querySelectorAll('[data-pick]').forEach(x => x.onchange = () => { (picked[x.dataset.pick] = picked[x.dataset.pick] || {})[x.dataset.n] = +x.value; });
    const o = $('#st-open'), pz = $('#st-pause'), ch = $('#st-change');
    if (o) o.onchange = pz.onchange = async () => { try { await NASIB.storySettings(o.checked, pz.checked); await refresh(); } catch (e) { toast(e.message); } };
    if (ch) ch.onclick = () => { changing = true; sheet(true); };
    const how = $('#st-how'); if (how) how.onclick = () => { closeSheet(); window.storyIntro && storyIntro('how'); };
  }
  async function meet(id) {
    const r = await NASIB.storyReunite(id, false);
    if (r.ok) { toast(L('You met. Read what the place gave each of you.', 'التقيتما. اقرأ ما أعطاه المكان لكل واحد.')); await refresh(); return; }
    const s = S.sessions.find(x => x.id === id), who = r.waiting;
    toast(who === 'apart_in_time' ? L('Your seals are more than two hours apart. Seal again together.', 'ختماكما بينهما أكثر من ساعتين. اختما معًا من جديد.')
      : who === 'both' ? L('Neither of you has sealed the place yet.', 'لم يختم أيّ منكما المكان بعد.')
      : (who === 'a') === r.me_a ? L('Seal the place first: tap Post, then scan its Seal.', 'اختم المكان أولًا: اضغط انشر، ثم امسح ختمه.') : L(`Waiting for ${s.partnerName} to seal it.`, `ننتظر ${s.partnerName} أن يختمه.`));
  }

  // after any verified Seal: dig up a half someone left here, and try the reunion
  window.storyAfterSeal = async placeId => {
    try {
      await NASIB.init(); if (!NASIB.profile) return;
      const notes = [];
      const d = await NASIB.storyDig(placeId).catch(() => ({found: false}));
      if (d.found) notes.push(L('You dug up someone else’s half of a case.', 'نبشت نصف قضية شخص آخر.'));
      await refresh();
      for (const s of S.sessions.filter(x => x.place_id === placeId && x.chapter === 1 && (x.status === 'solved' || (x.status === 'reunited' && x.reunion === 'together' && !chosen(x, 'leave'))))) {
        const r = await NASIB.storyReunite(s.id, false).catch(() => ({ok: false}));
        notes.push(r.ok ? L(`You and ${s.partnerName} met here. Your investigation moved.`, `التقيت أنت و${s.partnerName} هنا. قضيتكما تحرّكت.`) : L(`${s.partnerName} has not sealed here yet. When they do, your chapter goes on.`, `${s.partnerName} لم يختم هنا بعد. حين يفعل، يستمر فصلكما.`));
      }
      for (const s of S.sessions.filter(x => x.chapter === 4 && (x.status === 'solved' || x.status === 'reunited'))) {
        const r = await NASIB.springEnd(s.id, false).catch(() => ({ok: false}));
        if (r.ok && !r.again) notes.push(L('Pollination is on here. The spring chapter ends for you at this farm.', 'التنبيت قائم هنا. فصل الربيع ينتهي لك في هذه المزرعة.'));
      }
      if (notes.length) { const box = $('#sheet-in .res'); if (box) box.insertAdjacentHTML('afterbegin', `<button class="st-sealnote" data-story-open>${fiction()}${notes.map(n => `<b>${esc(n)}</b>`).join('')}<span>${L('Open your investigation →', 'افتح قضيتك ←')}</span></button>`); if (d.found) await refresh(); }
    } catch { /* the Seal already worked; the case is extra */ }
  };

  document.addEventListener('click', async e => {
    if (e.target.closest('[data-story-open]')) { e.preventDefault(); return sheet(); }
    const vp = e.target.closest('[data-voice]'); if (vp) { e.preventDefault(); try { const a = await NASIB.storyVoice(vp.dataset.voice); if (a) new Audio(a).play(); else toast(L('The owner has not recorded a welcome yet.', 'صاحب المكان لم يسجّل ترحيبًا بعد.')); } catch (err) { toast(err.message); } return; }
    const bk = e.target.closest('[data-book]'); if (bk) { e.preventDefault(); const m = (S.placeMenus[bk.dataset.book] || []).find(x => x.id === bk.dataset.item); if (!m) return;
      try { await NASIB.ask({place_id: bk.dataset.book, kind: 'request', item_id: m.id, item_name: m.name, aed: m.aed ?? null, qty: 1, text: m.kind === 'experience' ? 'Booking request from Athar' : 'Request from Athar'}); toast(L('Sent. The place will answer in Athar.', 'أُرسل. سيردّ المكان في أثر.')); } catch (err) { toast(err.message); } return; }
    if (e.target.closest('[data-rewind]')) { e.preventDefault(); return window.athaRewind && athaRewind(); }
    const eb = e.target.closest('[data-echo]'); if (eb) { markSeen([eb.dataset.echo]); home(); return show('me'), setTimeout(() => { const t = $('[data-ptab="myst"]'); if (t) t.click(); }, 50); }
    const vg = e.target.closest('[data-view-go]'); if (vg) { e.preventDefault(); closeSheet(); return show(vg.dataset.viewGo); }
    const ev = e.target.closest('[data-ev]'); if (ev) { e.preventDefault(); return openPaper(ev.dataset.ev); }
    const es = e.target.closest('[data-ev-say]'); if (es) { e.preventDefault(); const v = ($('#ev-say').value || '').trim(); if (!v) return; try { await NASIB.storySay(es.dataset.evSay, v); await refresh(); } catch (err) { toast(err.message); } return; }
    const g = e.target.closest('[data-obj-go]'); if (!g || g.disabled) return;
    e.preventDefault(); g.disabled = true;
    try { await doObj(g.dataset.objGo, g.dataset.id); } catch (err) { toast(err.message || String(err)); } g.disabled = false;
  });
  // a friend's "play with me" link, for someone who already has Athar: become friends, take a different piece if needed, start
  async function playFromLink() {
    const q = new URLSearchParams(location.search); if (!q.has('play') || !q.get('join') || !NASIB.profile || localStorage.getItem('athar.si.pending')) return;
    try {
      const f = await NASIB.addFriend(q.get('join'));
      if (!S.player) { const others = Object.keys(R).filter(k => k !== q.get('with')); await NASIB.storyJoin(others[Math.floor(Math.random() * others.length)], null, 'auto'); }
      await NASIB.storyPlayWith(f.id); toast(L(`You and ${f.name} each have half. Compare your clues.`, `أنت و${f.name} لكل منكما نصف. قارنا أدلتكما.`));
    } catch (err) { if (!/own code/.test(err.message)) toast(err.message); }
    history.replaceState(null, '', location.pathname + location.hash); await refresh();
  }
  window.storyPlayFromLink = playFromLink;
  // the sheet closes through the page's own closeSheet; remember that it is closed
  const _close = window.closeSheet; window.closeSheet = function () { open = false; changing = false; return _close.apply(this, arguments); };
  const _lang = window.setLang; if (_lang) window.setLang = function () { const r = _lang.apply(this, arguments); home(); profileTab(); return r; };
  window.storyOpen = () => sheet();
  window.storyEpisodeNow = () => (S.player ? episode(next()).title : null);   // for "Add to my mystery" when sharing
  // one paper, full size, from the Evidence board
  function openPaper(id) {
    const i = S.items.find(x => x.id === id); if (!i) return;
    openSheet(`<div data-paper>${itemHTML(i, S.sessions.find(x => x.id === i.session_id), true)}<button class="btn soft" style="width:100%;margin-top:12px" onclick="closeSheet()">${L('Back to the board', 'ارجع للوحة')}</button></div>`);
    markSeen([id]);
  }
  window.storyProfile = () => { const c = $('#me-head .st-char'); if (c) c.remove(); profileTab(); };
  window.storyRefresh = refresh;
  if (typeof NASIB !== 'undefined') { NASIB.on(() => {}); refresh().then(playFromLink); setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 20000); }
})();
