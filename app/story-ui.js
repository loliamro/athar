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
        const pn = Object.fromEntries((await NASIB.places().catch(() => [])).map(x => [x.id, L(x.name, x.name_ar || x.name)]));
        S = {...S, ...me, partners, hosts, spring, placeNames: pn, err: null, at: Date.now()};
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
  const fiction = () => `<span class="st-fic">${L('FICTION · THE OTHER HALF', 'قصة متخيَّلة · النصف الآخر')}</span>`;

  // ---------- the one thing to do next ----------
  // Athar works out where the player is and shows one headline, one line and one main action. Everything else
  // (old papers, other people, settings) is one tap away but never competes with it.
  const live = s => ['invited', 'active', 'solved', 'reunited'].includes(s.status);
  const chosen = (s, k) => S.choices.find(c => c.session_id === s.id && c.key === k);
  const ended4 = s => S.items.some(i => i.session_id === s.id && i.mine && (i.key === 'spring.place' || i.key === 'spring.apart'));
  function next() {
    if (!NASIB.ready && S.err) return {state: 'offline', kick: L('NO CONNECTION', 'لا يوجد اتصال'), title: L('Your story is waiting for a connection', 'قصتك تنتظر الاتصال'),
      line: L('Everything in it is kept on the server, so nobody can read the other half. Your traces and the map still work.', 'كل ما فيها محفوظ على الخادم حتى لا يقرأ أحد النصف الآخر. آثارك والخريطة ما زالت تعمل.'), go: {label: L('Try again', 'حاول مجددًا'), act: 'retry'}};
    if (!NASIB.profile || !S.player) {
      const found = S.items.find(i => i.key === 'found');
      return found ? {state: 'found', kick: L('YOU DUG SOMETHING UP', 'نبشت شيئًا'), title: L('Someone left half of a story here, and you found it', 'أحدهم ترك نصف قصة هنا، ووجدته أنت'),
          line: L('Take a piece of your own and it becomes your story too.', 'خذ نصيبًا لك فتصبح قصتك أيضًا.'), go: {label: L('Start', 'ابدأ'), act: 'start'}}
        : {state: 'new', kick: L('A STORY ACROSS AL DHAFRA', 'قصة عبر الظفرة'), title: L('Your first piece is waiting', 'نصيبك الأول ينتظرك'),
          line: L('Everyone gets a different piece of the same mystery. Your friends hold the rest.', 'كل واحد يحصل على نصيب مختلف من اللغز نفسه. وأصحابك يحملون البقية.'), go: {label: L('Start', 'ابدأ'), act: 'start'}};
    }
    const ss = S.sessions.filter(live);
    const inv = ss.find(s => s.status === 'invited' && !s.meA);
    if (inv) return {state: 'invited', s: inv, kick: inv.chapter === 4 ? L('SPRING', 'الربيع') : L('THE OTHER HALF', 'النصف الآخر'),
      title: L(`${inv.partnerName} has the other half`, `النصف الآخر مع ${inv.partnerName}`), line: L('Play together: you each get a clue the other does not have.', 'العبا معًا: كل واحد يحصل على دليل ليس عند الآخر.'),
      go: {label: L(`Play with ${inv.partnerName}`, `العب مع ${inv.partnerName}`), act: 'accept', id: inv.id}, alt: {label: L('Not now', 'ليس الآن'), act: 'decline', id: inv.id}};
    const act = ss.find(s => s.status === 'active');
    if (act) {
      const theirs = S.items.some(i => i.session_id === act.id && !i.mine);
      const q = act.chapter === 4 ? L('Which palm did Obaid tie the key to?', 'بأي نخلة ربط عبيد المفتاح؟') : L('Where did the box sleep the first night?', 'أين نام الصندوق أول ليلة؟');
      return {state: 'solve', s: act, kick: act.tries ? L('SOMETHING DOES NOT FIT YET', 'شيء لا يتطابق بعد') : theirs ? L(`${act.partnerName.toUpperCase()} SHOWED YOU THEIR CLUE`, `${act.partnerName} أطلعك على دليله`) : L('SOMEONE ELSE HOLDS THE MISSING PIECE', 'القطعة الناقصة مع شخص آخر'),
        title: q, line: theirs ? L('Put the two clues together and answer.', 'ضع الدليلين معًا وأجب.') : L(`You have one clue. ${act.partnerName} has the other. Compare them.`, `معك دليل واحد. والآخر مع ${act.partnerName}. قارنا بينهما.`),
        go: {label: theirs ? L('Answer together', 'أجيبا معًا') : L('Compare clues', 'قارن الأدلة'), act: 'open'}};
    }
    const sol = ss.find(s => s.chapter === 1 && s.status === 'solved');
    if (sol && !chosen(sol, 'second')) return {state: 'reveal', s: sol, kick: L('YOU SOLVED IT', 'حللتماه'), title: L('You unlocked something only you can see', 'فتحت شيئًا لا يراه غيرك'),
      line: L(`A second line in your clue. Show it to ${sol.partnerName}, or keep it.`, `سطر ثانٍ في دليلك. أطلع ${sol.partnerName} عليه، أو احتفظ به.`), go: {label: L('Reveal it', 'اكشفه'), act: 'open'}};
    if (sol) return sol.place ? {state: 'visit', s: sol, kick: L('THE NEXT PART IS AT A REAL PLACE', 'الجزء التالي في مكان حقيقي'), title: L(`Meet ${sol.partnerName} at ${sol.place.name}`, `قابل ${sol.partnerName} في ${sol.place.name_ar || sol.place.name}`),
        line: L('The owner keeps something only people who come in person receive. Both of you scan the place’s Seal.', 'عند صاحب المكان شيء لا يناله إلا من يأتي بنفسه. كلاكما يمسح ختم المكان.'), go: {label: L('See the visit', 'تفاصيل الزيارة'), act: 'open'}}
      : {state: 'visit', s: sol, kick: L('THE NEXT PART', 'الجزء التالي'), title: L('No place has taken this chapter yet', 'لم يستقبل أي مكان هذا الفصل بعد'), line: L('You can go on from where you are.', 'يمكنكما الإكمال من مكانكما.'), go: {label: L('Go on', 'تابع'), act: 'open'}};
    const reu = ss.find(s => s.chapter === 1 && s.status === 'reunited' && !chosen(s, 'leave'));
    if (reu) return {state: 'decide', s: reu, kick: reu.reunion === 'together' ? L('YOU MET', 'التقيتما') : L('YOU WENT ON APART', 'أكملتما عن بُعد'),
      title: L('Choose what happens to your half', 'اختر ماذا يحدث لنصفك'), line: L('Keep it, give it, or bury it for a stranger. Your story goes a different way each time.', 'احتفظ به، أو أعطه، أو ادفنه لغريب. قصتك تمضي في طريق مختلف كل مرة.'), go: {label: L('Choose', 'اختر'), act: 'open'}};
    const sp4 = ss.find(s => s.chapter === 4 && (s.status === 'solved' || s.status === 'reunited') && !ended4(s));
    if (sp4) return {state: 'visit4', s: sp4, kick: L('SPRING · THE LAST PART', 'الربيع · الجزء الأخير'), title: L('Watch a farm pollinate its palms', 'شاهد مزرعة تنبّت نخيلها'),
      line: L('Scan the Seal at any farm where pollination has started. You can go alone, or finish from home.', 'امسح الختم في أي مزرعة بدأ فيها التنبيت. يمكنك الذهاب وحدك، أو الإنهاء من البيت.'), go: {label: L('See the visit', 'تفاصيل الزيارة'), act: 'open'}};
    const wait = ss.find(s => s.status === 'invited' && s.meA) || ss.find(s => s.chapter === 4 && s.status === 'reunited');
    if (wait) return {state: 'waiting', s: wait, kick: L('WAITING', 'بانتظار'), title: wait.status === 'invited' ? L(`Waiting for ${wait.partnerName}`, `بانتظار ${wait.partnerName}`) : L(`Waiting for ${wait.partnerName} to finish spring`, `بانتظار ${wait.partnerName} لينهي الربيع`),
      line: L('Nothing is broken: the story moves when they do.', 'لا شيء معطّل: القصة تتحرّك حين يتحرّكون.'), go: {label: L('Send a reminder', 'أرسل تذكيرًا'), act: 'remind'}, alt: {label: L('Play with someone else', 'العب مع شخص آخر'), act: 'open'}};
    const sp = S.spring;
    if (sp && sp.open && sp.done && (sp.friends.length || sp.links.length)) {
      const f = sp.friends[0], l = sp.links[0];
      return {state: 'spring', kick: L('SPRING · التنبيت', 'الربيع · التنبيت'), title: L('Spring has started at a farm', 'بدأ الربيع في مزرعة'), line: L('What you did in winter comes with you.', 'ما فعلته في الشتاء يرافقك.'),
        go: f ? {label: L(`Open spring with ${f.name}`, `افتح الربيع مع ${f.name}`), act: 'spring', id: f.id} : {label: L('Open spring with the one who found your half', 'افتح الربيع مع من وجد نصفك'), act: 'springlink', id: l.cache}};
    }
    const any = S.sessions.some(s => s.status === 'closed');
    const free = S.partners.filter(x => !x.busy);
    if (!any || free.length) return {state: 'invite', kick: L('SOMEONE ELSE HOLDS THE MISSING PIECE', 'القطعة الناقصة مع شخص آخر'), title: free.length ? L(`${free[0].name} may have the other half`, `قد يكون النصف الآخر مع ${free[0].name}`) : L('Your friends hold the other half', 'النصف الآخر مع أصحابك'),
      line: free.length ? L('Play together: you each get a clue the other does not have.', 'العبا معًا: كل واحد يحصل على دليل ليس عند الآخر.') : L('Send one of them a link. They get a different clue, and you solve it together.', 'أرسل لأحدهم رابطًا. يحصل على دليل مختلف، وتحلّانه معًا.'),
      go: free.length ? {label: L(`Play with ${free[0].name}`, `العب مع ${free[0].name}`), act: 'invite', id: free[0].id} : {label: L('Invite a friend', 'ادعُ صديقًا'), act: 'link'}, alt: free.length ? {label: L('Invite someone else', 'ادعُ شخصًا آخر'), act: 'link'} : null};
    return {state: 'continue', kick: L('YOUR STORY IS CONTINUING', 'قصتك مستمرة'), title: L('The next part comes with the season', 'الجزء التالي يأتي مع الموسم'),
      line: L('Visit a place, share what you see, or invite a friend to start their own half.', 'زر مكانًا، شارك ما تراه، أو ادعُ صديقًا ليبدأ نصفه.'), go: {label: L('Invite a friend', 'ادعُ صديقًا'), act: 'link'}, alt: {label: L('Explore places', 'استكشف الأماكن'), act: 'places'}};
  }

  // ---------- home: the story comes first, as one objective ----------
  function home() {
    const el = $('#story-home'); if (!el) return;
    const o = next(), fresh = S.items.filter(i => !seen()[i.id] && (i.mine || i.shared_to)).length;
    el.innerHTML = `<article class="st-obj ${o.state}">
      <div class="st-k">${fiction()}<span class="mono">${esc(o.kick)}${fresh ? ` · <b class="st-newn">${fresh} ${L('NEW', 'جديد')}</b>` : ''}</span></div>
      ${o.state === 'new' ? `<p class="st-line ar" lang="ar">${STORY.LINE.ar}</p><p class="st-line en">${STORY.LINE.en}</p>` : `<h2 dir="auto">${esc(o.title)}</h2>`}
      <p class="st-say1" dir="auto">${esc(o.state === 'new' ? o.line : o.line)}</p>
      <div class="st-obj-acts"><button class="btn clay" data-obj-go="${o.go.act}" data-id="${o.go.id || ''}">${esc(o.go.label)}</button>${o.alt ? `<button class="st-alt" data-obj-go="${o.alt.act}" data-id="${o.alt.id || ''}">${esc(o.alt.label)}</button>` : ''}</div>
    </article>`;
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
  }
  // invite someone by link: opening it gives them the other half and starts the chapter at once
  async function inviteLink(reminder) {
    try { await NASIB.storyLooking(); } catch (e) { return toast(e.message); }
    const url = location.origin + location.pathname + '?join=' + NASIB.profile.code + '&play=1&with=' + S.player.role;
    const text = reminder ? L('Your half of our mystery is still waiting in Athar.', 'نصفك من لغزنا ما زال ينتظرك في أثر.') : L('I have half of a mystery set in Al Dhafra. You have the other half. Open this to see yours.', 'معي نصف لغز في الظفرة. والنصف الآخر معك. افتح هذا لترى نصفك.');
    if (navigator.share) { try { await navigator.share({title: 'Athar', text, url}); return; } catch { /* cancelled: fall through to copy */ } }
    try { await navigator.clipboard.writeText(text + ' ' + url); toast(L('Link copied. Send it to a friend.', 'نُسخ الرابط. أرسله لصديق.')); } catch { prompt(L('Send this link to a friend', 'أرسل هذا الرابط لصديق'), url); }
  }

  // ---------- my profile: a Story tab next to Posts, Buried and Stamps ----------
  function profileTab() {
    // the character sits in the profile header, under the name
    const head = $('#me-head h2');
    const old = $('#me-head .st-char'); if (old) old.remove();
    if (head) head.insertAdjacentHTML('afterend', S.player ? `<span class="st-char">${band(S.player.role)}${L('carries', 'يحمل')} ${roleName(S.player.role)}</span>` : `<button class="st-char" data-story-open>${L('No piece yet: find yours →', 'بلا نصيب بعد: اعرف نصيبك ←')}</button>`);
    const el = $('#me-story'); if (!el) return;
    if (!S.player) { el.innerHTML = `<p class="fine" style="margin:14px 0">${L('You have not taken a piece of the story yet.', 'لم تأخذ نصيبك من القصة بعد.')} <button class="act" data-story-open>${L('Find your piece →', 'اعرف نصيبك ←')}</button></p>`; return; }
    const mine = S.items.filter(i => i.mine).slice().reverse();
    el.innerHTML = `<div class="st-me" style="margin:12px 0">${band(S.player.role)}<span>${roleName(S.player.role)} · ${mine.length} ${L(mine.length === 1 ? 'piece of paper' : 'pieces of paper', 'ورقة')}</span></div>
      ${mine.map(i => { const r = STORY.render(i); return r ? `<button class="st-row" data-story-open><span class="mono">${kindLabel(r.kind)}</span><b>${esc(t2(r.title))}</b></button>` : ''; }).join('')}`;
  }
  const kindLabel = k => ({letter: L('LETTER', 'رسالة'), log: L('LOG', 'دفتر'), sadu: L('SADU', 'سدو'), tally: L('TALLY', 'حساب'), voice: L('CASSETTE', 'شريط'),
    witness: L('WITNESS', 'شاهد'), sketch: L('DRAWING', 'رسم'), names: L('NAMES', 'أسماء'), secret: L('ONLY YOU', 'لك وحدك'), reunion: L('IN PERSON', 'حضوريًّا'), note: L('NOTE', 'ملاحظة')}[k] || '');

  // ---------- the evidence: each kind looks like what it is ----------
  function saduSVG(a, b) {
    const eye = (x, fill) => `<path d="M${x + 9} 4L${x + 17} 14L${x + 9} 24L${x + 1} 14Z" fill="${fill}" stroke="#191919" stroke-width="1.5"/><circle cx="${x + 9}" cy="14" r="2" fill="#F5EFE3"/>`;
    const w = (a + b) * 18 + 40;
    let s = `<svg class="st-sadu" viewBox="0 0 ${w} 28" role="img" aria-label="${L(`A sadu strip: ${a} eyes, then ${b} in a darker thread`, `شريط سدو: ${a} عيون، ثم ${b} بخيط أغمق`)}">`;
    s += `<rect width="${w}" height="28" fill="#F5EFE3"/><path d="M0 2h${w}M0 26h${w}" stroke="#191919" stroke-width="2" stroke-dasharray="4 3"/>`;
    for (let i = 0; i < a; i++) s += eye(4 + i * 18, '#ED432B');
    s += `<rect x="${8 + a * 18}" y="6" width="14" height="16" fill="#191919"/>`;
    for (let i = 0; i < b; i++) s += eye(30 + a * 18 + i * 18, '#4a2a22');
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
    if (r.kind === 'log') body += `<p class="st-num"><s>${d.first}</s> <span class="st-corr">${d.second}</span></p><p class="fine">${L('The first hand wrote the number struck through; another hand wrote the one beside it.', 'الخط الأول كتب الرقم المشطوب؛ ويد أخرى كتبت الرقم الذي بجانبه.')}</p>`;
    if (r.kind === 'sadu') body += saduSVG(d.first, d.second);
    if (r.kind === 'tally') body += `<p class="st-num">${tally(d.first)} <span class="st-scratch">${tally(d.second)}</span></p><p class="fine">${L('His own marks, then the count scratched in later.', 'علاماته هو، ثم العدّ المحفور لاحقًا.')}</p>`;
    if (r.kind === 'sketch') body += sketchSVG(d.marked);
    if (r.kind === 'voice') body += `<button class="act" data-st-voice="${i.id}">▶ ${L('Play the cassette', 'شغّل الشريط')}</button><p class="fine">${L('Your phone reads it aloud. The cassette is part of the fiction.', 'هاتفك يقرؤه بصوت عالٍ. الشريط جزء من القصة المتخيَّلة.')}</p>`;
    if (d.rule && i.mine) body += `<p class="st-pencil">${L(`Pencilled at the edge: “Whoever holds ${R[d.partner_role].en.toLowerCase()}’s piece: in theirs, trust ${STORY.HAND[d.rule].en}.”`, `بقلم رصاص على الحافة: «من يحمل نصيب ${R[d.partner_role].ar}: في نصيبه، صدّق ${STORY.HAND[d.rule].ar}.»`)}</p>`;
    (r.extra || []).forEach(x => { body += x.who === 'keeper' ? `<blockquote class="st-keeper"><span class="mono">${L('THE KEEPER OF THE PLACE, IN THEIR OWN WORDS', 'صاحب المكان، بكلماته')}</span><p dir="auto">${esc(x.en)}</p></blockquote>` : `<p class="st-extra">${esc(t2(x))}</p>`; });
    if (r.next) body += `<p class="st-next"><span class="mono">${L('YOUR STORY GOES ON', 'قصتك تستمر')}</span>${esc(t2(r.next))}</p>`;
    if (r.offer && i.mine && !still) body += `<div class="st-offer"><span>${esc(r.offer.product)}${r.offer.aed != null ? ` · ${r.offer.aed} AED` : ''}</span><button class="act" data-st-order="${i.id}">${L('Ask the place for it', 'اطلبه من المكان')}</button><small>${L('Optional. The story never needs it.', 'اختياري. القصة لا تحتاجه أبدًا.')}</small></div>`;
    let acts = '';
    if (!still && sess && i.mine && i.session_id && !i.shared_to && /^(piece\.|night\.|spring\.(sketch|names|kept|two|found|kept_line))/.test(i.key) && sess.status !== 'invited')
      acts += `<button class="act" data-st-show="${i.id}">${L('Show this to', 'أطلع')} ${esc(sess.partnerName)}</button>`;
    if (i.mine && i.shared_to) acts += `<span class="st-shared">${L('SHOWN', 'مكشوف')}</span>`;
    return `<article class="st-doc st-${r.kind} ${!seen()[i.id] ? 'new' : ''}"><header><span class="mono">${kindLabel(r.kind)}</span>${from}</header><h4 dir="auto">${esc(t2(r.title))}</h4>${body}${acts ? `<div class="st-acts">${acts}</div>` : ''}</article>`;
  }

  // ---------- the story: the current objective in focus, everything else folded away ----------
  async function sheet(redraw) {
    open = true;
    if (!redraw) openSheet(`<div data-story><p class="lead">${L('Opening your story…', 'نفتح قصتك…')}</p></div>`);
    const box = $('#sheet-in [data-story]'); if (!box) return;
    if (!NASIB.ready) { try { await NASIB.init(); } catch { box.innerHTML = `<p class="lead">${L('Your story needs a connection: everything in it is kept on the server so nobody can read the other half. Try again when you are online.', 'قصتك تحتاج اتصال: كل ما فيها محفوظ على الخادم حتى لا يقرأ أحد النصف الآخر. حاول حين تتصل.')}</p><button class="btn soft" onclick="closeSheet()">${L('Close', 'إغلاق')}</button>`; return; } }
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
    const latest = S.items.filter(i => (i.mine || i.shared_to) && !seen()[i.id] && !shown.has(i.id) && !/invite$/.test(i.key)).slice(-1)[0];
    const done = S.items.filter(i => i.mine || i.shared_to);
    box.innerHTML = `
      <div class="st-top">${fiction()}<span class="mono st-kick">${esc(o.kick)}</span><h3 dir="auto">${esc(o.title)}</h3><p dir="auto">${esc(o.line)}</p></div>
      ${latest ? `<div class="st-latest">${itemHTML(latest)}</div>` : ''}
      <div class="st-focus">${focus}</div>
      <div id="st-conn"></div>
      <details class="st-fold"><summary>${L('Story so far', 'القصة حتى الآن')} <span class="mono">${done.length}</span></summary>${archiveHTML(done)}</details>
      <details class="st-fold"><summary>${L('Your piece', 'نصيبك')} · ${roleName(S.player.role)}</summary>${pieceHTML()}</details>`;
    wire(box);
    markSeen(S.items.map(i => i.id)); home();
    connectionsFromMoments();
  }
  const objButtons = o => `<div class="st-obj-acts in"><button class="btn clay" data-obj-go="${o.go.act}" data-id="${o.go.id || ''}">${esc(o.go.label)}</button>${o.alt ? `<button class="st-alt" data-obj-go="${o.alt.act}" data-id="${o.alt.id || ''}">${esc(o.alt.label)}</button>` : ''}</div>`;

  // solving: the question, your clue, their clue (or how to get it), one answer, a hint when asked
  function solveHTML(s, its, msgs) {
    const spring = s.chapter === 4, keyRe = spring ? /^spring\.(sketch|names|archive)$/ : /^(piece\.|archive$|hint$)/;
    const mine = its.filter(i => i.mine && keyRe.test(i.key)), theirs = its.filter(i => !i.mine);
    const hints = its.filter(i => i.mine && /hint$/.test(i.key));
    let ans;
    if (spring) ans = `<div class="st-palms">${Object.keys(STORY.PALM).map(k => `<button class="btn soft" data-sp-answer="${s.id}" data-palm="${k}">${esc(t2(STORY.PALM[k]))}</button>`).join('')}</div>`;
    else { const pk = picked[s.id] || {}, opts = v => [2, 3, 4, 5, 6, 7, 8, 9].map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('');
      ans = `<div class="st-ans"><label>${L('Row', 'الصف')} <select id="st-row-${s.id}" data-pick="${s.id}" data-n="row">${opts(pk.row)}</select></label><label>${L('Palm', 'النخلة')} <select id="st-palm-${s.id}" data-pick="${s.id}" data-n="palm">${opts(pk.palm)}</select></label><button class="btn clay" data-st-answer="${s.id}">${L('Answer', 'أجب')}</button></div>`; }
    return `<div class="st-step"><span class="st-n">1</span><b>${L('Your clue', 'دليلك')}</b></div>${mine.filter(i => !/hint$/.test(i.key)).map(i => itemHTML(i, s)).join('')}
      <div class="st-step"><span class="st-n">2</span><b>${L(`${s.partnerName}’s clue`, `دليل ${s.partnerName}`)}</b></div>
      ${theirs.length ? theirs.map(i => itemHTML(i, s)).join('') : `<p class="st-wait">${L(`Not shown yet. Ask ${s.partnerName} what their clue says, or show them yours first.`, `لم يُكشف بعد. اسأل ${s.partnerName} ماذا يقول دليله، أو أطلعه على دليلك أولًا.`)}</p>`}
      ${talkHTML(s, msgs)}
      <div class="st-step"><span class="st-n">3</span><b>${L('Answer together', 'أجيبا معًا')}</b></div>
      <div class="st-q">${ans}
        ${s.tries ? `<p class="fine">${L('Something does not fit yet. Check which number each clue says to trust.', 'شيء لا يتطابق بعد. تأكّدا أي رقم يقول كل دليل أن نصدّقه.')}</p>` : ''}
        ${hints.map(i => itemHTML(i, s)).join('')}
        <div class="st-acts">${hints.length ? '' : `<button class="act" data-st-hint="${s.id}">${L('Get a hint', 'اطلب تلميحًا')}</button>`}${quiet(s) ? `<button class="act" data-st-archive="${s.id}">${L(`${s.partnerName} is quiet: ask the archive for a copy`, `${s.partnerName} صامت: اطلب نسخة من الأرشيف`)}</button>` : ''}</div></div>`;
  }
  const choiceSecond = s => `<div class="st-q"><p>${L(`Show it to ${s.partnerName}, or keep it?`, `تُطلع ${s.partnerName} عليه، أم تحتفظ به؟`)}</p><p class="fine">${L('They will not see what you chose. It changes what each of you finds later.', 'لن يرى ما اخترت. لكنه يغيّر ما يجده كل منكما لاحقًا.')}</p>
    <div class="row2"><button class="btn soft" data-st-choose="${s.id}" data-k="second" data-c="keep">${L('Keep it', 'احتفظ به')}</button><button class="btn clay" data-st-choose="${s.id}" data-k="second" data-c="share">${L('Show it', 'أطلعه')}</button></div></div>`;
  // the visit: why this place, what happens there, who needs to come, what you earn, when
  function visitHTML(s) {
    if (!s.place) return `<div class="st-q"><button class="btn clay" data-st-apart="${s.id}">${L('Go on from where we are', 'نكمل من مكاننا')}</button></div>`;
    const pn = L(s.place.name, s.place.name_ar || s.place.name);
    return `<div class="st-visit">
      <dl>
        <dt>${L('Why here', 'لماذا هنا')}</dt><dd>${L('In the story, this is the kind of farm where the box was hidden in 1969.', 'في القصة، هذه هي المزرعة التي خُبّئ فيها الصندوق عام ١٩٦٩.')}</dd>
        <dt>${L('What you find', 'ماذا تجد')}</dt><dd>${L('A different ending for each of you, and the owner’s own words, given only in person.', 'نهاية مختلفة لكل منكما، وكلمات صاحب المكان، لا تُعطى إلا حضوريًّا.')}</dd>
        <dt>${L('Who comes', 'من يأتي')}</dt><dd>${L(`You and ${s.partnerName}, both scanning the Seal within two hours of each other.`, `أنت و${s.partnerName}، وكلاكما يمسح الختم خلال ساعتين من بعض.`)}</dd>
        <dt>${L('What you earn', 'ماذا تكسب')}</dt><dd>${L('The next chapter. Scanning the Seal also earns 30 grains (once every 4 hours per place).', 'الفصل التالي. ومسح الختم يكسبك أيضًا ٣٠ حبة (مرة كل ٤ ساعات لكل مكان).')}</dd>
        <dt>${L('When', 'متى')}</dt><dd>${L('Check the opening hours with the farm before you go. Never drive in the midday heat for this.', 'تأكّد من مواعيد المزرعة قبل أن تذهب. ولا تقد في حرّ الظهيرة لأجل هذا.')}</dd>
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
  const leaveHTML = s => `<div class="st-leave">${s.reunion === 'together' ? `<button class="btn soft" data-st-choose="${s.id}" data-k="leave" data-c="bury"><b>${L('Bury it here', 'ادفنه هنا')}</b><small>${L('A stranger who scans this place later may find it, and their story starts from yours', 'غريب يمسح هذا المكان لاحقًا قد يجده، فتبدأ قصته من قصتك')}</small></button>` : ''}
    <button class="btn soft" data-st-choose="${s.id}" data-k="leave" data-c="keep"><b>${L('Keep it', 'احتفظ به')}</b><small>${L('It comes with you into spring', 'يرافقك إلى الربيع')}</small></button>
    <button class="btn soft" data-st-choose="${s.id}" data-k="leave" data-c="give"><b>${L(`Give it to ${s.partnerName}`, `أعطه لـ${s.partnerName}`)}</b><small>${L('They will carry two pieces', 'سيحمل نصيبين')}</small></button></div>`;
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
    return `<p>${L('You carry', 'معك')} ${roleName(p.role)}${L('’s piece', '')}: ${L(R[p.role].who.en, R[p.role].who.ar)}, ${L('who knew', 'الذي عرف')} ${t2(R[p.role].knows)} ${L('and nothing else.', 'ولا شيء غيره.')}</p>
      <p class="fine">${p.how === 'ai' ? L('Suggested on your phone from what you have done in Athar', 'اقتُرح على هاتفك مما فعلته في أثر') + (p.why ? `: <q dir="auto">${esc(p.why)}</q>` : '') : p.how === 'auto' ? L('Given to you when you started.', 'أُعطي لك حين بدأت.') : L('You chose it.', 'اخترته.')} ${L('Rashid, Moza, Obaid and Hamad are invented. The places are real.', 'راشد وموزة وعبيد وحمد شخصيات متخيَّلة. والأماكن حقيقية.')}</p>
      <label class="st-check"><input type="checkbox" id="st-open" ${p.open_to_friends ? 'checked' : ''}> ${L('My people can invite me to play', 'أهلي وأصحابي يقدرون يدعوني للعب')}</label>
      <label class="st-check"><input type="checkbox" id="st-pause" ${p.paused ? 'checked' : ''}> ${L('Pause my story', 'أوقف قصتي مؤقتًا')}</label>
      <div class="st-acts"><button class="act" id="st-change">${L('Change my piece', 'غيّر نصيبي')}</button><button class="act" id="st-how">${L('How to play', 'كيف تُلعب')}</button></div>
      <p class="fine">${L('Your photos and notes never go into the story. Athar reads them on this phone only, to suggest a piece.', 'صورك وملاحظاتك لا تدخل القصة أبدًا. أثر يقرؤها على هذا الهاتف فقط، ليقترح نصيبًا.')}</p>`;
  }
  const springFarms = () => { const l = S.hosts.filter(h => h.on_air && h.spring_open); if (!l.length) return ''; return ' ' + L('Pollinating now:', 'تنبّت الآن:') + ' ' + l.map(h => esc((S.placeNames || {})[h.place_id] || h.place_id)).join(', ') + '.'; };
  const talkHTML = (s, msgs) => `<div class="st-talk">${msgs.map(m => `<p class="${m.from_user === NASIB.me ? 'me' : ''}" dir="auto"><b>${m.from_user === NASIB.me ? L('You', 'أنت') : esc(s.partnerName)}</b> ${esc(m.text)}</p>`).join('')}
      <div class="st-say"><input id="st-say-${s.id}" maxlength="400" dir="auto" placeholder="${L(`Message ${s.partnerName}`, `راسل ${s.partnerName}`)}"><button class="act" data-st-say="${s.id}">${L('Send', 'أرسل')}</button></div></div>`;
  const quiet = s => { const t = s.meA ? (s.b_last || s.created_at) : s.a_last; return Date.now() - new Date(t) > 2 * 864e5; };

  // ---------- before the story: a name, then a piece ----------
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
    if (!ex.length) { m.innerHTML = `<p class="fine">${L('Athar has nothing of yours to go on yet: seal a place or post something, and it can match a piece to you. Or choose one below.', 'ليس عند أثر شيء منك بعد: اختم مكانًا أو انشر شيئًا، ليطابق لك نصيبًا. أو اختر واحدًا بالأسفل.')}</p>`; return; }
    if (aiState && aiState.n === ex.length) return showMatch(m, aiState.res);
    m.innerHTML = `<div class="st-ai"><span class="mono">${L('READING YOUR ATHAR ON THIS PHONE', 'نقرأ أثرك على هذا الهاتف')}</span><p>${L(`${ex.length} things you have done. Nothing leaves the phone.`, `${ex.length} من الأشياء التي فعلتها. لا شيء يغادر الهاتف.`)}</p><p class="fine" id="st-ai-p"></p></div>`;
    try {
      const AI = await import('./story-ai.js');
      const res = await AI.matchPiece(ex, {local: LOCAL, onProgress: (f, p) => { const e = $('#st-ai-p'); if (e) e.textContent = `${L('Getting the model ready', 'نجهّز النموذج')} ${Math.round(p || 0)}%`; }});
      aiState = {n: ex.length, res}; showMatch($('#st-match'), res);
    } catch (e) { const el = $('#st-match'); if (el) el.innerHTML = `<p class="fine">${L('The matcher could not load on this phone (it needs to download a small model once). Choose a piece below.', 'لم يعمل المطابِق على هذا الهاتف (يحتاج تنزيل نموذج صغير مرة واحدة). اختر نصيبًا بالأسفل.')}</p>`; }
  }
  function showMatch(m, res) {
    if (!m || !res) return;
    const why = `${res.because.source}: “${res.because.text.slice(0, 80)}”`;
    m.innerHTML = `<div class="st-ai done">${band(res.role)}<span class="mono">${L('YOUR PIECE', 'نصيبك')}</span><h3>${L(R[res.role].en, R[res.role].ar)}</h3>
      <p dir="auto">${L('Because of', 'بسبب')} ${esc(why)}</p>
      ${res.sure ? '' : `<p class="fine">${L(`Close call: ${R[res.ranked[1]].en.toLowerCase()} fits you almost as well.`, `قريب جدًّا: ${R[res.ranked[1]].ar} يناسبك تقريبًا بالقدر نفسه.`)}</p>`}
      <button class="btn clay" id="st-take">${L('Take this piece', 'خذ هذا النصيب')}</button></div>`;
    $('#st-take').onclick = () => join(res.role, why, 'ai');
  }
  async function join(role, why, how) {
    try { await NASIB.storyJoin(role, why, how); changing = false; await refresh(); sheet(true); } catch (e) { toast(e.message); }
  }

  // ---------- moments from my people that touch my story (offered, never applied) ----------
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
      if (d.found) notes.push(L('You dug up someone else’s half of a story.', 'نبشت نصف قصة شخص آخر.'));
      await refresh();
      for (const s of S.sessions.filter(x => x.status === 'solved' && x.place_id === placeId)) {
        const r = await NASIB.storyReunite(s.id, false).catch(() => ({ok: false}));
        notes.push(r.ok ? L(`You and ${s.partnerName} met here. Your story moved.`, `التقيت أنت و${s.partnerName} هنا. قصتكما تحرّكت.`) : L(`${s.partnerName} has not sealed here yet. When they do, your chapter goes on.`, `${s.partnerName} لم يختم هنا بعد. حين يفعل، يستمر فصلكما.`));
      }
      for (const s of S.sessions.filter(x => x.chapter === 4 && (x.status === 'solved' || x.status === 'reunited'))) {
        const r = await NASIB.springEnd(s.id, false).catch(() => ({ok: false}));
        if (r.ok && !r.again) notes.push(L('Pollination is on here. The spring chapter ends for you at this farm.', 'التنبيت قائم هنا. فصل الربيع ينتهي لك في هذه المزرعة.'));
      }
      if (notes.length) { const box = $('#sheet-in .res'); if (box) box.insertAdjacentHTML('afterbegin', `<button class="st-sealnote" data-story-open>${fiction()}${notes.map(n => `<b>${esc(n)}</b>`).join('')}<span>${L('Open your story →', 'افتح قصتك ←')}</span></button>`); if (d.found) await refresh(); }
    } catch { /* the Seal already worked; the story is extra */ }
  };

  document.addEventListener('click', async e => {
    if (e.target.closest('[data-story-open]')) { e.preventDefault(); return sheet(); }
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
  window.storyProfile = () => { const c = $('#me-head .st-char'); if (c) c.remove(); profileTab(); };
  window.storyRefresh = refresh;
  if (typeof NASIB !== 'undefined') { NASIB.on(() => {}); refresh().then(playFromLink); setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 20000); }
})();
