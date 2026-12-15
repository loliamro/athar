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
  let open = false, aiState = null;
  const picked = {};   // the numbers someone chose stay chosen when the page redraws

  // ---------- data ----------
  async function refresh() {
    if (S.loading) return; S.loading = true;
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

  // ---------- home: the first thing anyone sees ----------
  function home() {
    const el = $('#story-home'); if (!el) return;
    const p = S.player, fresh = S.items.filter(i => !seen()[i.id] && (i.mine || i.shared_to));
    const latest = fresh.length ? fresh[fresh.length - 1] : S.items[S.items.length - 1];
    const r = latest && STORY.render(latest);
    const live = S.sessions.find(s => ['invited', 'active', 'solved', 'reunited'].includes(s.status));
    el.innerHTML = `<article class="st-home" data-story-open>
      <div class="st-k">${fiction()}<span class="mono">${p ? L('YOUR PIECE', 'نصيبك') : L('ACROSS AL DHAFRA', 'عبر الظفرة')}</span></div>
      <p class="st-line ar" lang="ar">${STORY.LINE.ar}</p>
      <p class="st-line en">${STORY.LINE.en}</p>
      ${p ? `<div class="st-me">${band(p.role)}<span>${L('You carry', 'معك')} ${roleName(p.role)}${L('’s piece', '')}${live ? ` · ${L('a chapter with', 'فصل مع')} <b>${esc(live.partnerName)}</b>` : ''}</span></div>
        ${r ? `<div class="st-peek ${fresh.length ? 'new' : ''}"><span class="mono">${fresh.length ? `${fresh.length} ${L('NEW', 'جديد')}` : L('LAST', 'الأخير')}</span><b>${esc(t2(r.title))}</b></div>` : ''}`
        : `<p class="st-prem">${L('Four friends took something back one night in 1969, and split the story so nobody could ever hold all of it. One of the pieces fits you. Someone you know may hold the other half.', 'أربعة أصدقاء استرجعوا شيئًا ذات ليلة في ١٩٦٩، وقسّموا القصة حتى لا يملكها أحد كاملة. واحد من الأنصبة يناسبك. وقد يكون النصف الآخر عند شخص تعرفه.')}</p>`}
      <span class="st-go">${p ? L('Open your story →', 'افتح قصتك ←') : L('Find your piece →', 'اعرف نصيبك ←')}</span>
    </article>`;
  }

  // ---------- my profile: a Story tab next to Posts, Buried and Stamps ----------
  function profileTab() {
    // the character sits in the profile header, under the name
    const head = $('#me-head h2');
    if (head && !$('#me-head .st-char')) head.insertAdjacentHTML('afterend', S.player ? `<span class="st-char">${band(S.player.role)}${L('carries', 'يحمل')} ${roleName(S.player.role)}</span>` : `<button class="st-char" data-story-open>${L('No piece yet: find yours →', 'بلا نصيب بعد: اعرف نصيبك ←')}</button>`);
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
  function itemHTML(i, sess) {
    const r = STORY.render(i); if (!r) return '';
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
    if (r.offer && i.mine) body += `<div class="st-offer"><span>${esc(r.offer.product)}${r.offer.aed != null ? ` · ${r.offer.aed} AED` : ''}</span><button class="act" data-st-order="${i.id}">${L('Ask the place for it', 'اطلبه من المكان')}</button><small>${L('Optional. The story never needs it.', 'اختياري. القصة لا تحتاجه أبدًا.')}</small></div>`;
    let acts = '';
    if (sess && i.mine && i.session_id && !i.shared_to && /^(piece\.|night\.|spring\.(sketch|names|kept|two|found|kept_line))/.test(i.key) && sess.status !== 'invited')
      acts += `<button class="act" data-st-show="${i.id}">${L('Show this to', 'أطلع')} ${esc(sess.partnerName)}</button>`;
    if (i.mine && i.shared_to) acts += `<span class="st-shared">${L('SHOWN', 'مكشوف')}</span>`;
    return `<article class="st-doc st-${r.kind} ${!seen()[i.id] ? 'new' : ''}"><header><span class="mono">${kindLabel(r.kind)}</span>${from}</header><h4 dir="auto">${esc(t2(r.title))}</h4>${body}${acts ? `<div class="st-acts">${acts}</div>` : ''}</article>`;
  }

  // ---------- the story sheet ----------
  async function sheet(redraw) {
    open = true;
    if (!redraw) openSheet(`<div data-story><p class="lead">${L('Opening your story…', 'نفتح قصتك…')}</p></div>`);
    const box = $('#sheet-in [data-story]'); if (!box) return;
    if (!NASIB.ready) { try { await NASIB.init(); } catch { box.innerHTML = `<p class="lead">${L('The story needs a connection: everything in it is kept on the server so nobody can read the other half.', 'القصة تحتاج اتصال: كل ما فيها محفوظ على الخادم حتى لا يقرأ أحد النصف الآخر.')}</p>`; return; } }
    if (!NASIB.profile) return nameFirst(box);
    if (!S.player) return findPiece(box);
    const p = S.player, sessions = S.sessions.filter(s => s.status !== 'declined');
    const loose = S.items.filter(i => !i.session_id);
    box.innerHTML = `
      <div class="st-top">${fiction()}<h3>${L('You carry', 'معك')} ${roleName(p.role)}${L('’s piece', '')}</h3>${band(p.role)}
        <p class="fine">${p.how === 'ai' ? L('Matched on your phone from what you have done in Athar', 'اختير على هاتفك مما فعلته في أثر') + (p.why ? `: <q dir="auto">${esc(p.why)}</q>` : '') : p.how === 'found' ? L('It found you: you dug it up.', 'هو وجدك: نبشته.') : L('You chose it yourself.', 'اخترته بنفسك.')}</p>
        <p class="fine">${L('Rashid, Moza, Obaid and Hamad are invented. The places are real.', 'راشد وموزة وعبيد وحمد شخصيات متخيَّلة. والأماكن حقيقية.')}</p></div>
      ${sessions.map(sessionHTML).join('')}
      ${springPanel()}
      ${partnersHTML()}
      ${loose.length ? `<div class="st-h">${L('YOUR PAPERS', 'أوراقك')}</div>${loose.slice().reverse().map(i => itemHTML(i)).join('')}` : ''}
      <div id="st-conn"></div>
      <details class="st-set"><summary>${L('Your story settings', 'إعدادات قصتك')}</summary>
        <label class="st-check"><input type="checkbox" id="st-open" ${p.open_to_friends ? 'checked' : ''}> ${L('My people can invite me into a chapter', 'أهلي وأصحابي يقدرون يدعوني لفصل')}</label>
        <label class="st-check"><input type="checkbox" id="st-pause" ${p.paused ? 'checked' : ''}> ${L('Pause my story (nothing new arrives)', 'أوقف قصتي مؤقتًا (لا يصل شيء جديد)')}</label>
        <button class="act" id="st-change">${L('Take a different piece', 'خذ نصيبًا آخر')}</button>
        <button class="act" id="st-how">${L('How the game works', 'كيف تُلعب')}</button>
        <p class="fine">${L('Your photos and notes are never put into the story. The matcher reads them on this phone only, and only the piece and the one line above are saved.', 'صورك وملاحظاتك لا تدخل القصة أبدًا. المطابِق يقرؤها على هذا الهاتف فقط، ولا يُحفظ إلا النصيب والسطر أعلاه.')}</p>
      </details>`;
    wire(box);
    markSeen(S.items.map(i => i.id)); home();
    connectionsFromMoments();
  }

  function springHTML(s, head, mineItems, msgs) {
    let out = head + mineItems.filter(i => i.key !== 'spring.invite').map(i => itemHTML(i, s)).join('');
    const ended = mineItems.some(i => i.mine && (i.key === 'spring.place' || i.key === 'spring.apart'));
    if (s.status === 'active') out += `<div class="st-q"><span class="mono">${L('THE QUESTION YOU SHARE', 'السؤال المشترك')}</span><p>${L('Which palm did Obaid tie the key to?', 'بأي نخلة ربط عبيد المفتاح؟')}</p>
      <p class="fine">${L('One of you has the drawing, the other has the names. Neither says it alone.', 'واحد منكما معه الرسم، والآخر معه الأسماء. ولا يقولها أيّ منهما وحده.')}</p>
      <div class="st-palms">${Object.keys(STORY.PALM).map(k => `<button class="btn soft" data-sp-answer="${s.id}" data-palm="${k}">${esc(t2(STORY.PALM[k]))}</button>`).join('')}</div>
      ${s.tries ? `<p class="fine">${s.tries} ${L('wrong so far. After three, you each get help reading your own paper.', 'خطأ حتى الآن. بعد ثلاث، يحصل كل واحد على مساعدة لقراءة ورقته.')}</p>` : ''}
      ${quiet(s) ? `<button class="act" data-st-archive="${s.id}">${L('They have been quiet for two days: ask the archive for a copy', 'صامت منذ يومين: اطلب نسخة من الأرشيف')}</button>` : ''}</div>`;
    if ((s.status === 'solved' || s.status === 'reunited') && !ended) out += `<div class="st-q st-meet"><span class="mono">${L('THE LAST PART IS AT A FARM', 'الجزء الأخير في مزرعة')}</span>
      <p>${L('Go to a farm while it is pollinating, and seal it.', 'اذهب إلى مزرعة وقت التنبيت، واختمها.')}</p>
      <p class="fine">${L('Any farm in Athar that says pollination has started. You can go on your own. Never in the midday heat.', 'أي مزرعة في أثر تقول إن التنبيت بدأ. يمكنك أن تذهب وحدك. وليس في حرّ الظهيرة أبدًا.')}${springFarms()}</p>
      <div class="row2"><button class="btn soft" data-sp-end="${s.id}" data-apart="1">${L('I can’t go: finish from here', 'لا أستطيع: أُنهي من مكاني')}</button><button class="btn clay" data-sp-end="${s.id}" data-apart="0">${L('I’m at the farm: check', 'أنا في المزرعة: تحقّق')}</button></div></div>`;
    if (s.status !== 'invited') out += talkHTML(s, msgs);
    return `<section class="st-sess st-spring">${out}</section>`;
  }
  const springFarms = () => { const l = S.hosts.filter(h => h.on_air && h.spring_open); if (!l.length) return ''; return ' ' + L('Pollinating now:', 'تنبّت الآن:') + ' ' + l.map(h => esc((S.placeNames || {})[h.place_id] || h.place_id)).join(', ') + '.'; };
  const talkHTML = (s, msgs) => `<div class="st-talk"><span class="mono">${L('TALK IT THROUGH', 'تناقشا')}</span>${msgs.map(m => `<p class="${m.from_user === NASIB.me ? 'me' : ''}" dir="auto"><b>${m.from_user === NASIB.me ? L('You', 'أنت') : esc(s.partnerName)}</b> ${esc(m.text)}</p>`).join('')}
      <div class="st-say"><input id="st-say-${s.id}" maxlength="400" dir="auto" placeholder="${L('Your theory, or what your paper says', 'نظريتك، أو ماذا تقول ورقتك')}"><button class="act" data-st-say="${s.id}">${L('Send', 'أرسل')}</button></div></div>`;

  function sessionHTML(s) {
    const mineItems = S.items.filter(i => i.session_id === s.id), ch = k => S.choices.find(c => c.session_id === s.id && c.key === k);
    const msgs = S.msgs.filter(m => m.session_id === s.id);
    const head = `<div class="st-sess-h">${band(s.myRole)}${band(s.partnerRole)}<span>${L('With', 'مع')} <b>${esc(s.partnerName)}</b> · ${L(R[s.partnerRole].en, R[s.partnerRole].ar)}</span><span class="mono">${statusLabel(s)}</span></div>`;
    if (s.chapter === 4 && s.status !== 'invited') return springHTML(s, head, mineItems, msgs);
    if (s.status === 'invited') return `<section class="st-sess">${head}${s.meA ? `<p class="fine">${L('Waiting for them to accept.', 'ننتظر قبوله.')}</p>` :
      `${mineItems.filter(i => i.key === 'invite' || i.key === 'spring.invite').map(i => itemHTML(i)).join('')}<div class="row2"><button class="btn soft" data-st-accept="${s.id}" data-yes="0">${L('Not now', 'ليس الآن')}</button><button class="btn clay" data-st-accept="${s.id}" data-yes="1">${L('Open the chapter', 'افتح الفصل')}</button></div>`}</section>`;
    let out = head;
    const docs = mineItems.filter(i => i.key !== 'invite');
    out += docs.map(i => itemHTML(i, s)).join('');
    if (s.status === 'active') {
      const pk = picked[s.id] || {}, opts = v => [2, 3, 4, 5, 6, 7, 8, 9].map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('');
      out += `<div class="st-q"><span class="mono">${L('THE QUESTION YOU SHARE', 'السؤال المشترك')}</span><p>${L('Where did the box sleep the first night?', 'أين نام الصندوق أول ليلة؟')}</p>
        <p class="fine">${L('Your piece holds one number and the rule for reading theirs. Theirs holds the other. Neither works alone.', 'نصيبك فيه رقم واحد وقاعدة قراءة نصيبه. ونصيبه فيه الرقم الآخر. ولا يكفي أيّ منهما وحده.')}</p>
        <div class="st-ans"><label>${L('Row', 'الصف')} <select id="st-row-${s.id}" data-pick="${s.id}" data-n="row">${opts(pk.row)}</select></label><label>${L('Palm', 'النخلة')} <select id="st-palm-${s.id}" data-pick="${s.id}" data-n="palm">${opts(pk.palm)}</select></label><button class="btn clay" data-st-answer="${s.id}">${L('Answer together', 'أجيبا معًا')}</button></div>
        ${s.tries ? `<p class="fine">${s.tries} ${L('wrong so far. After three, you each get help reading your own piece.', 'خطأ حتى الآن. بعد ثلاث، يحصل كل واحد على مساعدة لقراءة نصيبه.')}</p>` : ''}
        ${quiet(s) ? `<button class="act" data-st-archive="${s.id}">${L(`${s.partnerName} has been quiet for two days: ask the archive for a copy`, `${s.partnerName} صامت منذ يومين: اطلب نسخة من الأرشيف`)}</button>` : ''}</div>`;
    }
    if (s.status === 'solved' || s.status === 'reunited') {
      const sec = ch('second');
      if (!sec) out += `<div class="st-q"><span class="mono">${L('ONLY YOU CAN SEE YOUR SECOND LINE', 'أنت وحدك ترى سطرك الثاني')}</span><p>${L(`Show it to ${s.partnerName}, or keep it?`, `تُطلع ${s.partnerName} عليه، أم تحتفظ به؟`)}</p><p class="fine">${L('They will not see what you chose. They will feel it later.', 'لن يرى ما اخترت. لكنه سيشعر به لاحقًا.')}</p>
        <div class="row2"><button class="btn soft" data-st-choose="${s.id}" data-k="second" data-c="keep">${L('Keep it', 'احتفظ به')}</button><button class="btn clay" data-st-choose="${s.id}" data-k="second" data-c="share">${L('Show it', 'أطلعه')}</button></div></div>`;
    }
    if (s.status === 'solved') {
      out += s.place ? `<div class="st-q st-meet"><span class="mono">${L('THE NEXT PART IS NOT ON A SCREEN', 'الجزء التالي ليس على الشاشة')}</span><p>${L(`Meet at ${s.place.name}.`, `التقيا في ${s.place.name_ar || s.place.name}.`)}</p>
          <p class="fine">${L('Both of you seal it with the Athar Seal, within two hours of each other. The keeper of the place has something only people who come in person receive.', 'كلاكما يختم بختم أثر، خلال ساعتين من بعض. وعند صاحب المكان شيء لا يناله إلا من يأتي بنفسه.')}</p>
          <div class="row2"><button class="btn soft" data-st-apart="${s.id}">${L('We can’t travel: go on apart', 'لا نستطيع السفر: نكمل كلٌّ من مكانه')}</button><button class="btn clay" data-st-meet="${s.id}">${L('We’re both here: check', 'نحن هنا: تحقّق')}</button></div>
          <p class="fine">${L('Never drive in the midday heat for this. The place and the story will wait.', 'لا تقد في حرّ الظهيرة لأجل هذا. المكان والقصة سينتظران.')}</p></div>`
        : `<div class="st-q"><p>${L('No place has taken this chapter yet. You can go on apart.', 'لم يستقبل أي مكان هذا الفصل بعد. يمكنكما الإكمال كلٌّ من مكانه.')}</p><button class="btn clay" data-st-apart="${s.id}">${L('Go on apart', 'أكملا كلٌّ من مكانه')}</button></div>`;
    }
    if (s.status === 'reunited' && !ch('leave')) {
      out += `<div class="st-q"><span class="mono">${L('WHAT DO YOU DO WITH YOUR HALF?', 'ماذا تفعل بنصفك؟')}</span>
        <div class="st-leave">${s.reunion === 'together' ? `<button class="btn soft" data-st-choose="${s.id}" data-k="leave" data-c="bury"><b>${L('Bury it here', 'ادفنه هنا')}</b><small>${L('The next person to seal this place may dig it up, and their story starts from yours', 'أول من يختم هذا المكان قد ينبشه، فتبدأ قصته من قصتك')}</small></button>` : ''}
        <button class="btn soft" data-st-choose="${s.id}" data-k="leave" data-c="keep"><b>${L('Keep it', 'احتفظ به')}</b><small>${L('It comes with you into spring', 'يرافقك إلى الربيع')}</small></button>
        <button class="btn soft" data-st-choose="${s.id}" data-k="leave" data-c="give"><b>${L(`Give it to ${s.partnerName}`, `أعطه لـ${s.partnerName}`)}</b><small>${L('They will carry two pieces', 'سيحمل نصيبين')}</small></button></div></div>`;
    }
    if (s.status !== 'invited') out += talkHTML(s, msgs);
    return `<section class="st-sess">${out}</section>`;
  }
  const quiet = s => { const t = s.meA ? (s.b_last || s.created_at) : s.a_last; return Date.now() - new Date(t) > 2 * 864e5; };
  const statusLabel = s => s.chapter === 4 ? ({invited: L('SPRING · INVITED', 'الربيع · دعوة'), active: L('SPRING · THE FOUR PALMS', 'الربيع · النخلات الأربع'), solved: L('SPRING · TO THE FARM', 'الربيع · إلى المزرعة'),
    reunited: L('SPRING · ONE OF YOU HAS FINISHED', 'الربيع · أحدكما أنهى'), closed: L('SPRING CLOSED · STORY GOES ON', 'انتهى الربيع · القصة تستمر')}[s.status] || '') : ({invited: L('INVITED', 'دعوة'), active: L('CHAPTER 1 · TWO HALVES', 'الفصل ١ · نصفان'), solved: L('CHAPTER 2 · THE PLACE', 'الفصل ٢ · المكان'),
    reunited: s.reunion === 'together' ? L('MET IN PERSON', 'التقيا حضوريًّا') : L('WENT ON APART', 'أكملا عن بُعد'), closed: L('CHAPTER CLOSED · STORY GOES ON', 'الفصل انتهى · القصة تستمر')}[s.status] || '');

  function springPanel() {
    const sp = S.spring; if (!sp || !sp.open) return '';
    if (!sp.done) return `<div class="st-h">${L('SPRING · التنبيت', 'الربيع · التنبيت')}</div><p class="fine">${L('The farms are pollinating. Finish your first chapter and spring opens for you.', 'المزارع تنبّت نخيلها. أنهِ فصلك الأول ويُفتح لك الربيع.')}</p>`;
    if (!sp.friends.length && !sp.links.length) return `<div class="st-h">${L('SPRING · التنبيت', 'الربيع · التنبيت')}</div><p class="fine">${L('Spring is open. Nobody you can open it with has finished a chapter yet.', 'الربيع مفتوح. لا أحد ممن يمكنك فتحه معهم أنهى فصلًا بعد.')}</p>`;
    return `<div class="st-h">${L('SPRING IS OPEN · OPEN IT WITH', 'الربيع مفتوح · افتحه مع')}</div>
      ${sp.friends.map(x => `<div class="st-partner">${band(x.role)}<span><b>${esc(x.name)}</b> · ${L(R[x.role].en, R[x.role].ar)}</span><button class="act" data-sp-invite="${x.id}">${L('Open spring', 'افتح الربيع')}</button></div>`).join('')}
      ${sp.links.map(x => `<div class="st-partner">${band(x.role)}<span><b>${x.kind === 'finder' ? L('The one who dug up your half', 'من نبش نصفك') : L('The one who left the half you found', 'من ترك النصف الذي وجدته')}</b> · ${L('no names on either side', 'بلا أسماء من الطرفين')}</span><button class="act" data-sp-link="${x.cache}">${L('Open spring', 'افتح الربيع')}</button></div>`).join('')}`;
  }
  function partnersHTML() {
    const free = S.partners.filter(x => !x.busy);
    const hosts = S.hosts.filter(h => h.on_air);
    if (!S.partners.length) return `<div class="st-h">${L('THE OTHER HALF', 'النصف الآخر')}</div><p class="fine">${L('Nobody in your people has taken a different piece yet. Send them Athar: when they take theirs, you can open a chapter together.', 'لا أحد من أهلك وأصحابك أخذ نصيبًا مختلفًا بعد. أرسل لهم أثر: حين يأخذون نصيبهم، تستطيعون فتح فصل معًا.')}</p>`;
    return `<div class="st-h">${L('YOUR PEOPLE WHO HOLD A DIFFERENT PIECE', 'من أهلك وأصحابك من يحمل نصيبًا مختلفًا')}</div>
      ${S.partners.map(x => `<div class="st-partner">${band(x.role)}<span><b>${esc(x.name)}</b> · ${L(R[x.role].en, R[x.role].ar)}</span>${x.busy ? `<span class="mono">${L('IN A CHAPTER WITH YOU', 'في فصل معك')}</span>` : `<button class="act" data-st-invite="${x.id}">${L('Open a chapter', 'افتح فصلًا')}</button>`}</div>`).join('')}
      ${free.length && hosts.length ? `<p class="fine">${L(`${hosts.length} ${hosts.length === 1 ? 'place has' : 'places have'} said yes to the story. The chapter ends at one of them.`, `${hosts.length} من الأماكن وافق على القصة. والفصل ينتهي في واحد منها.`)}</p>` : ''}`;
  }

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
    try { await NASIB.storyJoin(role, why, how); await refresh(); sheet(true); } catch (e) { toast(e.message); }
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
    act('[data-st-archive]', async b => { await NASIB.storyArchive(b.dataset.stArchive); await refresh(); });
    act('[data-st-say]', async b => { const id = b.dataset.stSay, i = $('#st-say-' + id), v = i.value.trim(); if (!v) return; await NASIB.storySay(id, v); i.value = ''; await refresh(); });
    act('[data-st-order]', async b => { const it = S.items.find(x => x.id === b.dataset.stOrder), d = it.data; await NASIB.storyOrder(d.place_id, d.product, d.aed); toast(L('Sent to the place. They will answer in Athar.', 'أُرسل للمكان. سيردّون في أثر.')); });
    box.querySelectorAll('[data-st-voice]').forEach(b => b.onclick = () => { const it = S.items.find(x => x.id === b.dataset.stVoice), r = STORY.render(it);
      if (!('speechSynthesis' in window)) return toast(L('This phone cannot read aloud', 'هذا الهاتف لا يقرأ بصوت')); speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(L(r.voice.en, r.body.ar)); u.lang = L('en-GB', 'ar-AE'); u.rate = .85; speechSynthesis.speak(u); });
    box.querySelectorAll('[data-pick]').forEach(x => x.onchange = () => { (picked[x.dataset.pick] = picked[x.dataset.pick] || {})[x.dataset.n] = +x.value; });
    const o = $('#st-open'), pz = $('#st-pause'), ch = $('#st-change');
    if (o) o.onchange = pz.onchange = async () => { try { await NASIB.storySettings(o.checked, pz.checked); await refresh(); } catch (e) { toast(e.message); } };
    if (ch) ch.onclick = () => { S.player = null; sheet(true); };
    const how = $('#st-how'); if (how) how.onclick = () => { closeSheet(); window.storyIntro && storyIntro(1); };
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

  document.addEventListener('click', e => { if (e.target.closest('[data-story-open]')) { e.preventDefault(); sheet(); } });
  // the sheet closes through the page's own closeSheet; remember that it is closed
  const _close = window.closeSheet; window.closeSheet = function () { open = false; return _close.apply(this, arguments); };
  const _lang = window.setLang; if (_lang) window.setLang = function () { const r = _lang.apply(this, arguments); home(); profileTab(); return r; };
  window.storyOpen = () => sheet();
  window.storyProfile = () => { const c = $('#me-head .st-char'); if (c) c.remove(); profileTab(); };
  window.storyRefresh = refresh;
  if (typeof NASIB !== 'undefined') { NASIB.on(() => {}); refresh(); setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 20000); }
})();
