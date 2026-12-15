// النصف الآخر · The Other Half. The words of the story, in English and Arabic: short, plain, one question at a time.
// Fiction. Rashid, Moza, Obaid and Hamad are invented people; the box and the night of 14 January 1969 are invented.
// The places are real and appear only as places people can visit. Arabic drafted by the team: needs_native_review.
// The server decides WHICH of these each person receives and fills in what makes it theirs (numbers, names, choices);
// the answers themselves never leave the server (see supabase/story.sql).
const STORY = (() => {
  const ROLE = {
    navigator: {en: 'The Navigator', ar: 'الملّاح', who: {en: 'Rashid', ar: 'راشد'}, col: '#2538D9', knows: {en: 'the sea and the boat', ar: 'البحر والمركب'}},
    weaver:    {en: 'The Weaver', ar: 'الحائكة', who: {en: 'Moza', ar: 'موزة'}, col: '#ED432B', knows: {en: 'the signs', ar: 'العلامات'}},
    farmer:    {en: 'The Farmer', ar: 'المزارع', who: {en: 'Obaid', ar: 'عبيد'}, col: '#425D43', knows: {en: 'the palms', ar: 'النخيل'}},
    falconer:  {en: 'The Falconer', ar: 'الصقّار', who: {en: 'Hamad', ar: 'حمد'}, col: '#F3C43D', knows: {en: 'the hour', ar: 'الساعة'}},
  };
  // Obaid's four palms (invented names; the varieties are not named on purpose)
  const PALM = {tall: {en: 'the Tall One', ar: 'الطويلة'}, leaning: {en: 'the Leaning One', ar: 'المايلة'}, twin: {en: 'the Twin', ar: 'التوأم'}, quiet: {en: 'the Quiet One', ar: 'الساكتة'}};
  const WHAT = {row: {en: 'the row', ar: 'الصف'}, palm: {en: 'the palm', ar: 'النخلة'}};
  const HAND = {first: {en: 'the first hand', ar: 'الخط الأول'}, second: {en: 'the later correction', ar: 'التصحيح اللاحق'}};   // older chapters only
  const AR_N = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  const EN_N = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

  const LINE = {en: 'Nobody has the full story.', ar: 'ما أحد عنده القصة كاملة.'};
  const PREMISE = {
    en: 'Liwa, winter 1969. Four friends hid a brass box of star charts so it could never be sold. Each of them kept one part of the secret. Nobody kept the whole.',
    ar: 'ليوا، شتاء ١٩٦٩. أربعة أصدقاء خبّأوا صندوقًا نحاسيًا فيه خرائط نجوم حتى لا يُباع أبدًا. كل واحد احتفظ بجزء من السر. ولم يحتفظ أحد بالسر كاملًا.'};
  const val = d => d.value ?? d.first;              // chapters dealt before the simplification kept two readings
  const other = d => (d.what === 'row' ? WHAT.palm : WHAT.row);

  const T = {
    // ---------- first clue: who you are, in two sentences ----------
    'prologue.navigator': d => ({kind: 'letter', title: {en: 'You hold Rashid’s half', ar: 'معك نصف راشد'},
      body: {en: 'Rashid brought the box ashore at Mirfa in 1969. He knew one number of its hiding place, never the other.', ar: 'راشد أوصل الصندوق إلى شاطئ المرفأ عام ١٩٦٩. كان يعرف رقمًا واحدًا من مكان إخفائه، ولم يعرف الآخر أبدًا.'}}),
    'prologue.weaver': d => ({kind: 'letter', title: {en: 'You hold Moza’s half', ar: 'معك نصف موزة'},
      body: {en: 'Moza wove the secret into a sadu strip in 1969. She knew one number of the hiding place, never the other.', ar: 'موزة نسجت السر في شريط سدو عام ١٩٦٩. كانت تعرف رقمًا واحدًا من مكان الإخفاء، ولم تعرف الآخر أبدًا.'}}),
    'prologue.farmer': d => ({kind: 'letter', title: {en: 'You hold Obaid’s half', ar: 'معك نصف عبيد'},
      body: {en: 'Obaid hid the box among his palms in 1969. He wrote down one number of the spot and gave the other away.', ar: 'عبيد خبّأ الصندوق بين نخيله عام ١٩٦٩. كتب رقمًا واحدًا من المكان، وأعطى الآخر لغيره.'}}),
    'prologue.falconer': d => ({kind: 'letter', title: {en: 'You hold Hamad’s half', ar: 'معك نصف حمد'},
      body: {en: 'Hamad watched the hiding from the dunes in 1969. He remembered one number of the spot, never the other.', ar: 'حمد شاهد الإخفاء من الكثبان عام ١٩٦٩. تذكّر رقمًا واحدًا من المكان، ولم يعرف الآخر أبدًا.'}}),

    'invite': d => ({kind: 'note', title: {en: `${d.from} has the other half`, ar: `النصف الآخر مع ${d.from}`},
      body: {en: 'Play together: you each get a number the other does not have.', ar: 'العبا معًا: كل واحد يحصل على رقم ليس عند الآخر.'}}),
    'joined': d => ({kind: 'note', title: {en: `${d.name} joined with the other half`, ar: `${d.name} انضم بالنصف الآخر`},
      body: {en: 'You each have one number now. Put them together.', ar: 'كل واحد معه رقم الآن. اجمعا الرقمين.'}}),
    'declined': d => ({kind: 'note', title: {en: `${d.name} can’t play this now`, ar: `${d.name} لا يستطيع اللعب الآن`},
      body: {en: 'Ask someone else to hold the other half.', ar: 'اطلب من شخص آخر أن يحمل النصف الآخر.'}}),

    // ---------- the clue: one number, in its own form, and what it means ----------
    'piece.navigator': d => ({kind: 'log', title: {en: `Rashid’s log: ${WHAT[d.what].en}`, ar: `دفتر راشد: ${WHAT[d.what].ar}`},
      body: {en: `“14 January. Obaid told me ${WHAT[d.what].en}, and only that.”`, ar: `«١٤ يناير. عبيد أخبرني ب${WHAT[d.what].ar}، ولا شيء غيره.»`}}),
    'piece.weaver': d => ({kind: 'sadu', title: {en: `Moza’s sadu strip: ${WHAT[d.what].en}`, ar: `شريط سدو موزة: ${WHAT[d.what].ar}`},
      body: {en: `She wove ${WHAT[d.what].en} into the pattern. Count the diamonds.`, ar: `نسجت ${WHAT[d.what].ar} في النقشة. عُدّ المعيّنات.`}}),
    'piece.farmer': d => ({kind: 'tally', title: {en: `Obaid’s tally: ${WHAT[d.what].en}`, ar: `حساب عبيد: ${WHAT[d.what].ar}`},
      body: {en: `He marked ${WHAT[d.what].en} on his harvest sheet. Count the marks.`, ar: `علّم ${WHAT[d.what].ar} في ورقة محصوله. عُدّ العلامات.`}}),
    'piece.falconer': d => ({kind: 'voice', title: {en: `Hamad’s cassette: ${WHAT[d.what].en}`, ar: `شريط حمد: ${WHAT[d.what].ar}`},
      body: {en: `“The falcon circled ${EN_N[val(d)]} times over ${WHAT[d.what].en}. I never forgot it.”`, ar: `«الصقر حام ${AR_N[val(d)]} مرات فوق ${WHAT[d.what].ar}. لم أنسَ ذلك أبدًا.»`},
      voice: {en: `The falcon circled ${EN_N[val(d)]} times over ${WHAT[d.what].en}. I never forgot it.`}}),
    // older chapters only (no longer dealt)
    'night.navigator': d => null, 'night.weaver': d => null, 'night.farmer': d => null, 'night.falconer': d => null,

    'hint': d => ({kind: 'note', title: {en: 'Hint', ar: 'تلميح'},
      body: d.what ? {en: `Your clue is ${WHAT[d.what].en}. Your friend’s clue is ${other(d).en}. Put both numbers in the answer.`, ar: `دليلك هو ${WHAT[d.what].ar}. ودليل صاحبك هو ${other(d).ar}. ضع الرقمين في الجواب.`}
        : {en: `In your piece, trust ${HAND[d.own].en}.`, ar: `في نصيبك، صدّق ${HAND[d.own].ar}.`}}),
    'archive': d => ({kind: 'note', title: {en: 'From the archive', ar: 'من الأرشيف'},
      body: {en: `Your friend went quiet, so here is their number: ${WHAT[d.what].en} ${d.value}.`, ar: `صاحبك صمت، فهذا رقمه: ${WHAT[d.what].ar} ${d.value}.`}}),

    // ---------- solved: what you found, explained ----------
    ...Object.fromEntries(Object.keys(ROLE).map(k => ['solved.' + k, d => ({kind: 'letter', title: {en: `Found: row ${d.row}, palm ${d.palm}`, ar: `وجدتماه: الصف ${d.row}، النخلة ${d.palm}`},
      body: {en: `The box was hidden under palm ${d.palm} in row ${d.row}. One of you knew the row, the other the palm. That is why nobody could find it alone for fifty years.`,
             ar: `الصندوق كان مخبّأً تحت النخلة ${d.palm} في الصف ${d.row}. واحد منكما عرف الصف، والآخر عرف النخلة. لهذا لم يجده أحد وحده خمسين سنة.`}})])),

    // ---------- the second line: a choice, in one sentence ----------
    'second.navigator': d => ({kind: 'secret', title: {en: 'Only you can see this', ar: 'هذا لك وحدك'}, body: {en: '“At dawn, someone moved the box again.”', ar: '«عند الفجر، نقل أحدهم الصندوق مرة أخرى.»'}}),
    'second.weaver': d => ({kind: 'secret', title: {en: 'Only you can see this', ar: 'هذا لك وحدك'}, body: {en: '“One of the four could not be trusted.”', ar: '«واحد من الأربعة لم يكن أهلًا للثقة.»'}}),
    'second.farmer': d => ({kind: 'secret', title: {en: 'Only you can see this', ar: 'هذا لك وحدك'}, body: {en: '“Don’t tell the sea people where it goes next.”', ar: '«لا تخبر أهل البحر أين يذهب بعد ذلك.»'}}),
    'second.falconer': d => ({kind: 'secret', title: {en: 'Only you can see this', ar: 'هذا لك وحدك'}, body: {en: '“I carried it the last part myself, and never told them.”', ar: '«حملته في المرحلة الأخيرة بنفسي، ولم أخبرهم أبدًا.»'}}),

    // ---------- at the farm ----------
    'reunion.navigator': d => reunion(d, {en: 'Rashid never saw this farm. You did. This is where the box rested.', ar: 'راشد لم يرَ هذه المزرعة أبدًا. أنت رأيتها. هنا استقرّ الصندوق.'}),
    'reunion.weaver': d => reunion(d, {en: 'Moza wove these rows before she ever saw them. Now you stand in them.', ar: 'موزة نسجت هذه الصفوف قبل أن تراها. والآن أنت تقف فيها.'}),
    'reunion.farmer': d => reunion(d, {en: 'Count the rows from the well, the way Obaid did. Ask the owner how they count theirs.', ar: 'عُدّ الصفوف من البئر، كما كان يفعل عبيد. واسأل صاحب المزرعة كيف يعدّها.'}),
    'reunion.falconer': d => reunion(d, {en: 'Hamad watched from where the shade ends. Stand there.', ar: 'حمد كان يراقب من حيث ينتهي الظل. قف هناك.'}),
    'reunion.apart': d => reunion(d, {en: 'You finished from where you are. The farm still keeps what only visitors receive.', ar: 'أكملت من مكانك. والمزرعة ما زالت تحتفظ بما لا يناله إلا الزوار.'}),

    'given': d => ({kind: 'note', title: {en: `${d.name} gave you their half`, ar: `${d.name} أعطاك نصفه`}, body: {en: 'You now hold two halves. It changes your spring.', ar: 'معك الآن نصفان. وهذا يغيّر ربيعك.'}}),
    'after.bury': d => after(d, {en: 'You buried your half at the farm. A stranger who scans it later may find it and start from your story. You will know when, never who.', ar: 'دفنت نصفك في المزرعة. غريب يمسحها لاحقًا قد يجده ويبدأ من قصتك. ستعرف متى، ولن تعرف من.'}),
    'after.keep': d => after(d, {en: 'You kept your half. It comes with you into spring.', ar: 'احتفظت بنصفك. يرافقك إلى الربيع.'}),
    'after.give': d => after(d, {en: 'You gave your half away. Your friend now holds two.', ar: 'أعطيت نصفك. صاحبك يحمل الآن نصفين.'}),
    'found': d => ({kind: 'letter', title: {en: 'You found someone’s half', ar: 'وجدت نصف أحدهم'},
      body: {en: `Someone buried ${ROLE[d.role].who.en}’s half at ${d.place}. Now it is yours, and your story starts from theirs.`, ar: `أحدهم دفن نصف ${ROLE[d.role].who.ar} في ${d.place}. والآن هو لك، وقصتك تبدأ من قصته.`}}),
    'was_found': d => ({kind: 'note', title: {en: 'Your half was found', ar: 'وُجد نصفك'}, body: {en: `Someone scanned ${d.place} and found the half you buried.`, ar: `أحدهم مسح ${d.place} ووجد النصف الذي دفنته.`}}),

    // ---------- spring: which palm holds the key? one drawing, one list ----------
    'spring.invite': d => ({kind: 'note', title: d.anon
        ? (d.they_found ? {en: 'The one who found your half wants to play spring with you', ar: 'من وجد نصفك يريد أن يلعب الربيع معك'} : {en: 'The one who buried the half you found wants to play spring with you', ar: 'من دفن النصف الذي وجدته يريد أن يلعب الربيع معك'})
        : {en: `${d.from} asks you into spring`, ar: `${d.from} يدعوك إلى الربيع`},
      body: d.anon ? {en: 'Neither of you will see the other’s name.', ar: 'لن يرى أيّ منكما اسم الآخر.'} : {en: 'A new question, with a new half each.', ar: 'سؤال جديد، ونصف جديد لكل منكما.'}}),
    'spring.letter': d => ({kind: 'letter', title: {en: 'Spring: the key', ar: 'الربيع: المفتاح'},
      body: {en: 'Obaid tied the box’s key to one of four palms when he pollinated them by hand. Which one?', ar: 'عبيد ربط مفتاح الصندوق بواحدة من أربع نخلات حين نبّتها بيده. أيّها؟'}}),
    'spring.sketch': d => ({kind: 'sketch', title: {en: 'The drawing: which palm', ar: 'الرسم: أي نخلة'},
      body: {en: `Four palms in a row from the well. Palm ${d.marked} is circled. There are no names.`, ar: `أربع نخلات في صف من البئر. النخلة ${d.marked} محاطة بدائرة. ولا توجد أسماء.`}}),
    'spring.names': d => { const P = (d.palms || []).map(k => PALM[k] || {en: k, ar: k});
      return {kind: 'names', title: {en: 'The list: the names', ar: 'القائمة: الأسماء'},
        body: {en: `From the well: 1 ${P[0].en}, 2 ${P[1].en}, 3 ${P[2].en}, 4 ${P[3].en}.`, ar: `من البئر: ١ ${P[0].ar}، ٢ ${P[1].ar}، ٣ ${P[2].ar}، ٤ ${P[3].ar}.`}}; },
    'spring.kept': d => ({kind: 'letter', title: {en: 'The half you kept', ar: 'النصف الذي احتفظت به'}, body: {en: 'A line has appeared on it: “The key went with the pollen.”', ar: 'ظهر عليه سطر: «المفتاح ذهب مع الطلع.»'}}),
    'spring.gave': d => ({kind: 'note', title: {en: 'You gave your half away', ar: 'أعطيت نصفك'}, body: {en: 'You have no paper this spring, only the memory of the farm.', ar: 'ليس معك ورقة هذا الربيع، فقط ذكرى المزرعة.'}}),
    'spring.two': d => ({kind: 'letter', title: {en: 'Your two halves', ar: 'نصفاك'}, body: {en: 'Laid together, their torn edges match. On the back: “four palms, by hand”.', ar: 'إذا وضعتهما معًا، تتطابق الحواف الممزّقة. وعلى الظهر: «أربع نخلات، باليد».'}}),
    'spring.buried_waiting': d => ({kind: 'note', title: {en: 'Your buried half is still waiting', ar: 'نصفك المدفون ما زال ينتظر'}, body: {en: `Nobody has found it at ${d.place} yet.`, ar: `لم يجده أحد في ${d.place} بعد.`}}),
    'spring.buried_found': d => ({kind: 'note', title: {en: 'Your buried half was found', ar: 'وُجد نصفك المدفون'}, body: {en: `A stranger found it at ${d.place}. You can play spring with them, without names.`, ar: `غريب وجده في ${d.place}. يمكنك أن تلعب الربيع معه، دون أسماء.`}}),
    'spring.apart_before': d => ({kind: 'note', title: {en: 'The farm you did not visit', ar: 'المزرعة التي لم تزرها'}, body: {en: 'This time the ending is at a farm too, and you can go alone.', ar: 'هذه المرة أيضًا النهاية في مزرعة، ويمكنك أن تذهب وحدك.'}}),
    'spring.kept_line': d => ({kind: 'secret', title: {en: 'The line you kept', ar: 'السطر الذي احتفظت به'}, body: {en: 'It was about the key, not the box.', ar: 'كان عن المفتاح، لا عن الصندوق.'}}),
    'spring.found': d => ({kind: 'letter', title: {en: 'The half you found, in spring', ar: 'النصف الذي وجدته، في الربيع'}, body: {en: 'It has four short marks on it, like palms in a row.', ar: 'عليه أربع علامات قصيرة، كنخلات في صف.'}}),
    'spring.plain': d => ({kind: 'note', title: {en: 'Spring', ar: 'الربيع'}, body: {en: 'The farms are pollinating. The story moved.', ar: 'المزارع تنبّت نخيلها. والقصة تحرّكت.'}}),
    'spring.hint': d => ({kind: 'note', title: {en: 'Hint', ar: 'تلميح'},
      body: d.part === 'sketch' ? {en: 'Your drawing gives a number. Your friend’s list turns that number into a name.', ar: 'رسمك يعطي رقمًا. وقائمة صاحبك تحوّل الرقم إلى اسم.'}
        : {en: 'Your list gives the names in order. Your friend’s drawing says which number.', ar: 'قائمتك تعطي الأسماء بالترتيب. ورسم صاحبك يقول أي رقم.'}}),
    'spring.archive': d => ({kind: 'note', title: {en: 'From the archive', ar: 'من الأرشيف'},
      body: d.palms ? {en: 'The names from the well: ' + d.palms.map((k, i) => `${i + 1} ${PALM[k].en}`).join(', ') + '.', ar: 'الأسماء من البئر: ' + d.palms.map((k, i) => `${i + 1} ${PALM[k].ar}`).join('، ') + '.'}
        : {en: `The circled palm is number ${d.marked} from the well.`, ar: `النخلة المحاطة بدائرة رقمها ${d.marked} من البئر.`}}),
    'spring.solved': d => ({kind: 'letter', title: {en: `Found: the key was on ${PALM[d.palm].en}`, ar: `وجدتماه: المفتاح كان على ${PALM[d.palm].ar}`},
      body: {en: 'Obaid tied it into the pollen, high in the palm, where only someone climbing at pollination would find it.', ar: 'ربطه عبيد في الطلع، عاليًا في النخلة، حيث لا يجده إلا من يصعد وقت التنبيت.'},
      next: {en: 'Last part: scan the Seal at a farm that is pollinating now. You can go alone.', ar: 'الجزء الأخير: امسح الختم في مزرعة تنبّت الآن. يمكنك الذهاب وحدك.'}}),
    'spring.place': d => { const out = {kind: 'reunion', title: {en: `Pollination at ${d.place}`, ar: `التنبيت في ${d.place}`},
        body: {en: 'Watch someone climb and pollinate a palm by hand, the way Obaid did.', ar: 'شاهد أحدهم يصعد وينبّت نخلة بيده، كما كان يفعل عبيد.'}, extra: [],
        next: {en: 'Your story goes on after the summer heat.', ar: 'قصتك تستمر بعد حرّ الصيف.'}};
      if (d.words) out.extra.push({who: 'keeper', en: d.words, ar: d.words});
      if (d.kept_line) out.extra.push({en: 'The line you kept was right: someone took the key the spring Obaid did not climb.', ar: 'السطر الذي احتفظت به كان صحيحًا: أحدهم أخذ المفتاح في الربيع الذي لم يصعد فيه عبيد.'});
      return out; },
    'spring.apart': d => ({kind: 'letter', title: {en: 'Spring, from where you are', ar: 'الربيع، من مكانك'},
      body: {en: 'You finished spring from home. When you can, go and watch the pollination: it is the real part of this story.', ar: 'أنهيت الربيع من البيت. وحين تستطيع، اذهب وشاهد التنبيت: إنه الجزء الحقيقي من هذه القصة.'},
      next: {en: 'Your story goes on after the summer heat.', ar: 'قصتك تستمر بعد حرّ الصيف.'}}),
  };

  function reunion(d, own) {
    const out = {kind: 'reunion', title: {en: d.place ? `At ${d.place}` : 'From where you are', ar: d.place ? `في ${d.place}` : 'من مكانك'}, body: own, extra: []};
    if (d.fragment) out.extra.push({who: 'keeper', en: d.fragment, ar: d.fragment});
    if (d.both_shared) out.extra.push({en: 'You both showed your hidden lines. Together they point to a third person: ' + ROLE[d.missing].who.en + '.', ar: 'كلاكما كشف سطره المخفي. ومعًا يشيران إلى شخص ثالث: ' + ROLE[d.missing].who.ar + '.'});
    else if (d.i_kept && !d.they_kept) out.extra.push({en: 'You kept your second line. You alone know where this goes next.', ar: 'احتفظت بسطرك الثاني. أنت وحدك تعرف إلى أين يذهب هذا.'});
    else if (d.they_kept && !d.i_kept) out.extra.push({en: 'They had a hidden line too. They did not show it to you.', ar: 'كان عنده سطر مخفي أيضًا. ولم يُطلعك عليه.'});
    else if (d.i_kept && d.they_kept) out.extra.push({en: 'You both kept something back.', ar: 'كلاكما أخفى شيئًا.'});
    if (d.product) out.offer = {product: d.product, aed: d.aed, place_id: d.place_id};
    return out;
  }
  function after(d, own) {
    const next = d.together ? {en: 'Next: spring, when farms pollinate their palms.', ar: 'التالي: الربيع، حين تنبّت المزارع نخيلها.'} : {en: 'Next: spring. You can still visit the farm any time.', ar: 'التالي: الربيع. وما زال بإمكانك زيارة المزرعة في أي وقت.'};
    const extra = [];
    if (d.kept_from_me) extra.push({en: 'You never saw their hidden line. It will come back.', ar: 'لم ترَ سطره المخفي أبدًا. وسيعود.'});
    return {kind: 'letter', title: {en: 'What you did with your half', ar: 'ما فعلته بنصفك'}, body: own, extra, next};
  }

  function render(item) { const f = T[item.key]; const r = f && f(item.data || {}); return r ? {...r, key: item.key} : null; }
  return {ROLE, PALM, WHAT, HAND, LINE, PREMISE, T, render, EN_N, AR_N, val};
})();
