// النصف الآخر · The Other Half. The words of the story, in English and Arabic.
// Fiction. Rashid, Moza, Obaid and Hamad are invented people; the box, the boat and the night of 14 January 1969 are invented.
// The places are real and appear only as places people can visit. Arabic drafted by the team: needs_native_review.
// The server decides WHICH of these each person receives and fills in what makes it theirs (numbers, names, their choices);
// the answers themselves never leave the server (see supabase/story.sql).
const STORY = (() => {
  const ROLE = {
    navigator: {en: 'The Navigator', ar: 'الملّاح', who: {en: 'Rashid', ar: 'راشد'}, col: '#2538D9', knows: {en: 'the sea and the boat', ar: 'البحر والمركب'}},
    weaver:    {en: 'The Weaver', ar: 'الحائكة', who: {en: 'Moza', ar: 'موزة'}, col: '#ED432B', knows: {en: 'the signs', ar: 'العلامات'}},
    farmer:    {en: 'The Farmer', ar: 'المزارع', who: {en: 'Obaid', ar: 'عبيد'}, col: '#425D43', knows: {en: 'the palms', ar: 'النخيل'}},
    falconer:  {en: 'The Falconer', ar: 'الصقّار', who: {en: 'Hamad', ar: 'حمد'}, col: '#F3C43D', knows: {en: 'the hour', ar: 'الساعة'}},
  };
  const WHAT = {row: {en: 'the row', ar: 'الصف'}, palm: {en: 'the palm in that row, counted from the well', ar: 'النخلة في ذلك الصف، عدًّا من البئر'}};
  const HAND = {first: {en: 'the first hand', ar: 'الخط الأول'}, second: {en: 'the later correction', ar: 'التصحيح اللاحق'}};
  const AR_N = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  const EN_N = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

  // the rule they made in 1969, and the line that opens the app
  const LINE = {en: 'Nobody has the full story.', ar: 'ما أحد عنده القصة كاملة.'};
  const PREMISE = {
    en: 'Mirfa, winter 1969. A brass box holding a chart of stars was sold to a foreign boat for less than the price of a net. The night before the boat sailed, four friends took it back. They split the plan so that no one of them could ever sell it: each knew one part, and nobody kept the whole.',
    ar: 'المرفأ، شتاء ١٩٦٩. صندوق نحاسي فيه خريطة نجوم بيع لمركب أجنبي بأقل من ثمن شبكة. في الليلة التي سبقت إبحار المركب، استرجعه أربعة أصدقاء. وقسّموا الخطة حتى لا يستطيع أحد منهم أن يبيعه أبدًا: كل واحد عرف جزءًا، ولم يحتفظ أحد بالقصة كاملة.'};

  const T = {
    // ---------- the four openings: the same night, four people who each saw a different part ----------
    'prologue.navigator': d => ({kind: 'letter', title: {en: 'You carry the Navigator’s piece', ar: 'معك نصيب الملّاح'},
      body: {en: 'Rashid knew the boat, the tide and the hour the watch fell asleep. He rowed the box ashore and handed it over in the dark. He never asked where it went after it touched the sand. That was the rule.',
             ar: 'راشد كان يعرف المركب والمدّ والساعة التي ينام فيها الحارس. جدّف بالصندوق إلى الشاطئ وسلّمه في الظلام. ولم يسأل أبدًا أين ذهب بعد أن لمس الرمل. هذه كانت القاعدة.'}}),
    'prologue.weaver': d => ({kind: 'letter', title: {en: 'You carry the Weaver’s piece', ar: 'معك نصيب الحائكة'},
      body: {en: 'Moza wove the plan into a strip of sadu, so it could travel in plain sight on a camel’s saddle. She knew the signs and what each one meant. She never saw the box.',
             ar: 'موزة نسجت الخطة في شريط سدو، حتى تسافر أمام الجميع على شداد الذلول. كانت تعرف العلامات ومعنى كل واحدة. ولم ترَ الصندوق أبدًا.'}}),
    'prologue.farmer': d => ({kind: 'letter', title: {en: 'You carry the Farmer’s piece', ar: 'معك نصيب المزارع'},
      body: {en: 'Obaid hid the box in his harvest, between the palms, where nobody would look twice. He knew the palms by name. He never knew why the others wanted it back so badly.',
             ar: 'عبيد خبّأ الصندوق في محصوله، بين النخيل، حيث لا ينظر أحد مرتين. كان يعرف النخل باسمه. ولم يعرف أبدًا لماذا أراده الآخرون بهذا الإصرار.'}}),
    'prologue.falconer': d => ({kind: 'letter', title: {en: 'You carry the Falconer’s piece', ar: 'معك نصيب الصقّار'},
      body: {en: 'Hamad watched from the dunes and carried word between the others with his bird. He knew every hour of that night. He never knew where any of it ended.',
             ar: 'حمد كان يراقب من الكثبان، وينقل الخبر بين الآخرين بطيره. كان يعرف كل ساعة من تلك الليلة. ولم يعرف أبدًا أين انتهى أي شيء.'}}),

    'invite': d => ({kind: 'note', title: {en: `${d.from} thinks their piece fits yours`, ar: `${d.from} يظن أن نصيبه يكمّل نصيبك`},
      body: {en: `${d.from} carries ${ROLE[d.role].en.toLowerCase()}’s piece. Open a chapter together: you will each receive something the other does not have.`,
             ar: `${d.from} معه نصيب ${ROLE[d.role].ar}. افتحا فصلًا معًا: كل واحد منكما سيستلم شيئًا ليس عند الآخر.`}}),
    'declined': d => ({kind: 'note', title: {en: `${d.name} can’t take this chapter now`, ar: `${d.name} لا يستطيع هذا الفصل الآن`},
      body: {en: 'Your piece still waits. Ask someone else whose piece is different from yours.', ar: 'نصيبك ما زال ينتظر. اسأل شخصًا آخر نصيبه مختلف عن نصيبك.'}}),

    // ---------- chapter 1: each holds half of the answer, and the rule for reading the OTHER half ----------
    'piece.navigator': d => ({kind: 'log', title: {en: 'Rashid’s log, 14 January 1969', ar: 'دفتر راشد، ١٤ يناير ١٩٦٩'},
      body: {en: `Wind from the north, then nothing. Obaid made me write where it sleeps tonight as a bearing, so nobody else could read it. ${cap(WHAT[d.what].en)}:`,
             ar: `ريح شمالية، ثم سكون. عبيد جعلني أكتب أين ينام الليلة كأنه اتجاه بحري، حتى لا يقرأه غيري. ${WHAT[d.what].ar}:`}}),
    'piece.weaver': d => ({kind: 'sadu', title: {en: 'Moza’s strip', ar: 'شريط موزة'},
      body: {en: `She wove ${WHAT[d.what].en} into the eyes of the pattern. Count the eyes. Part of it was re-woven later, in a darker thread, by someone else.`,
             ar: `نسجت ${WHAT[d.what].ar} في عيون النقشة. عُدّ العيون. جزء منها أُعيد نسجه لاحقًا بخيط أغمق، بيد شخص آخر.`}}),
    'piece.farmer': d => ({kind: 'tally', title: {en: 'Obaid’s harvest tally, the night of 14 January', ar: 'حساب محصول عبيد، ليلة ١٤ يناير'},
      body: {en: `Next to “${WHAT[d.what].en}” he made his marks. Beside them, scratched in later with another tool, a second count.`,
             ar: `بجانب «${WHAT[d.what].ar}» وضع علاماته. وبجانبها، محفور لاحقًا بأداة أخرى، عدّ ثانٍ.`}}),
    'piece.falconer': d => ({kind: 'voice', title: {en: 'Hamad, recorded on a cassette, years later', ar: 'حمد، مسجَّل على شريط كاسيت، بعد سنين'},
      body: {en: `“The bird told us ${WHAT[d.what].en}. She circled before she came down… ${EN_N[d.first]} times. Or ${EN_N[d.second]}. My memory says one thing and my notebook says another.”`,
             ar: `«الطير قال لنا ${WHAT[d.what].ar}. حامت قبل أن تنزل… ${AR_N[d.first]} مرات. أو ${AR_N[d.second]}. ذاكرتي تقول شيئًا ودفتري يقول شيئًا آخر.»`},
      voice: {en: `The bird told us ${WHAT[d.what].en}. She circled before she came down. ${EN_N[d.first]} times. Or ${EN_N[d.second]}. My memory says one thing and my notebook says another.`}}),

    'night.navigator': d => ({kind: 'witness', title: {en: 'What Rashid saw', ar: 'ما رآه راشد'},
      body: {en: 'The watch was asleep by the second bell. Someone on the shore had a lamp and covered it twice. Rashid always believed that was the Falconer. Hamad, later, said he had no lamp that night.',
             ar: 'نام الحارس قبل الجرس الثاني. شخص على الشاطئ كان معه فانوس وغطّاه مرتين. راشد ظل يعتقد أنه الصقّار. وحمد قال لاحقًا إنه لم يكن معه فانوس تلك الليلة.'}}),
    'night.weaver': d => ({kind: 'witness', title: {en: 'What Moza heard', ar: 'ما سمعته موزة'},
      body: {en: 'Moza was not at the shore. She heard about the night from three people, and the three stories did not agree on the hour. She wove all three into the strip and never said which was true.',
             ar: 'موزة لم تكن على الشاطئ. سمعت عن الليلة من ثلاثة أشخاص، ولم تتفق رواياتهم على الساعة. نسجت الثلاث في الشريط ولم تقل أبدًا أيّها الصحيحة.'}}),
    'night.farmer': d => ({kind: 'witness', title: {en: 'What Obaid remembered', ar: 'ما تذكّره عبيد'},
      body: {en: 'The box arrived wet and heavier than he expected. Obaid swore it was not only the chart inside, but he never opened it. He told his son, much later, that it rattled.',
             ar: 'وصل الصندوق مبللًا وأثقل مما توقّع. أقسم عبيد أنه لم يكن فيه الخريطة وحدها، لكنه لم يفتحه أبدًا. وقال لابنه بعد زمن طويل إنه كان يخشخش.'}}),
    'night.falconer': d => ({kind: 'witness', title: {en: 'What Hamad saw', ar: 'ما رآه حمد'},
      body: {en: 'From the dune he saw two lights on the shore, not one. He thought someone else knew. He sent the bird early, and that is why, he said, the box moved twice that night.',
             ar: 'من فوق الكثيب رأى ضوءين على الشاطئ لا ضوءًا واحدًا. ظنّ أن أحدًا آخر يعرف. فأرسل الطير مبكرًا، ولهذا، كما قال، انتقل الصندوق مرتين تلك الليلة.'}}),

    'hint': d => ({kind: 'note', title: {en: 'Read your own piece again', ar: 'اقرأ نصيبك من جديد'},
      body: {en: `In your piece, trust ${HAND[d.own].en}. Ask the other person what their piece says about theirs.`,
             ar: `في نصيبك، صدّق ${HAND[d.own].ar}. واسأل الشخص الآخر ماذا يقول نصيبه عن نصيبه.`}}),
    'archive': d => ({kind: 'note', title: {en: 'From the archive', ar: 'من الأرشيف'},
      body: {en: `The other half went quiet, so the archive kept a copy. It is plainer than the real thing: ${WHAT[d.what].en}, ${d.value}. Your story goes on.`,
             ar: `النصف الآخر صمت، فاحتفظ الأرشيف بنسخة. هي أبسط من الأصل: ${WHAT[d.what].ar}، ${d.value}. وقصتك تستمر.`}}),

    'solved.navigator': d => ({kind: 'letter', title: {en: `Row ${d.row}, palm ${d.palm}`, ar: `الصف ${d.row}، النخلة ${d.palm}`},
      body: {en: 'Rashid never knew it went to a farm. He spent forty years looking at the sea for that box. It was eighty kilometres inland, under a palm.',
             ar: 'راشد لم يعرف أبدًا أنه ذهب إلى مزرعة. قضى أربعين سنة ينظر إلى البحر بحثًا عن ذلك الصندوق. وكان على بعد ثمانين كيلومترًا في الداخل، تحت نخلة.'}}),
    'solved.weaver': d => ({kind: 'letter', title: {en: `Row ${d.row}, palm ${d.palm}`, ar: `الصف ${d.row}، النخلة ${d.palm}`},
      body: {en: 'Moza wove those two numbers and never knew what they counted. Now you do. The darker thread was not a mistake: someone corrected her on purpose.',
             ar: 'موزة نسجت هذين الرقمين ولم تعرف أبدًا ماذا يعدّان. الآن أنت تعرف. والخيط الأغمق لم يكن خطأ: أحدهم صحّحها عن قصد.'}}),
    'solved.farmer': d => ({kind: 'letter', title: {en: `Row ${d.row}, palm ${d.palm}`, ar: `الصف ${d.row}، النخلة ${d.palm}`},
      body: {en: 'Obaid’s own count was right, but he scratched it out in the morning. Someone told him to. He did as he was asked, and the box moved before noon.',
             ar: 'عدّ عبيد نفسه كان صحيحًا، لكنه شطبه في الصباح. أحدهم طلب منه ذلك. ففعل ما طُلب، وانتقل الصندوق قبل الظهر.'}}),
    'solved.falconer': d => ({kind: 'letter', title: {en: `Row ${d.row}, palm ${d.palm}`, ar: `الصف ${d.row}، النخلة ${d.palm}`},
      body: {en: 'Hamad’s bird came down where the box was. He always said the bird knew more than the four of them together. He was half right.',
             ar: 'طير حمد نزل حيث كان الصندوق. كان يقول دائمًا إن الطير يعرف أكثر من الأربعة مجتمعين. وكان محقًّا نصف الحق.'}}),

    // chapter 2: a line only you have, and the choice to show it or keep it
    'second.navigator': d => ({kind: 'secret', title: {en: 'A second line in your piece', ar: 'سطر ثانٍ في نصيبك'},
      body: {en: 'On the back of the log, in pencil: “It did not stay. At dawn it went with the one who had two lamps.”', ar: 'على ظهر الدفتر، بقلم رصاص: «لم يبقَ. عند الفجر ذهب مع صاحب الفانوسين.»'}}),
    'second.weaver': d => ({kind: 'secret', title: {en: 'A second line in your piece', ar: 'سطر ثانٍ في نصيبك'},
      body: {en: 'At the very end of the strip, a pattern Moza never used anywhere else: the mark she gave to people she did not trust.', ar: 'في آخر الشريط تمامًا، نقشة لم تستعملها موزة في أي مكان آخر: العلامة التي كانت تضعها لمن لا تثق بهم.'}}),
    'second.farmer': d => ({kind: 'secret', title: {en: 'A second line in your piece', ar: 'سطر ثانٍ في نصيبك'},
      body: {en: 'Under the tally, smaller: “Don’t tell the sea people where it goes next.”', ar: 'تحت الحساب، بخط أصغر: «لا تخبر أهل البحر أين يذهب بعد ذلك.»'}}),
    'second.falconer': d => ({kind: 'secret', title: {en: 'A second line in your piece', ar: 'سطر ثانٍ في نصيبك'},
      body: {en: 'At the end of the cassette, after a long silence: “I carried it the last part myself. I never told them.”', ar: 'في نهاية الشريط، بعد صمت طويل: «حملته في المرحلة الأخيرة بنفسي. ولم أخبرهم أبدًا.»'}}),

    // the reunion at the place: different for each piece, and shaped by what each chose to show
    'reunion.navigator': d => reunion(d, {en: 'You came from the sea’s side of the story to a farm Rashid never saw. Stand by the well and look west: that is the way the box came, in the dark, on a camel, wrapped in a sadu strip.',
                                           ar: 'جئت من جهة البحر في القصة إلى مزرعة لم يرها راشد. قف عند البئر وانظر غربًا: من هناك جاء الصندوق، في الظلام، على ذلول، ملفوفًا بشريط سدو.'}),
    'reunion.weaver': d => reunion(d, {en: 'Moza’s strip was made to be carried here and unrolled once. Look at how the palms stand in rows: she wove the farm before she ever saw it, from Obaid’s description.',
                                       ar: 'شريط موزة صُنع ليُحمل إلى هنا ويُفرد مرة واحدة. انظر كيف يقف النخل صفوفًا: نسجت المزرعة قبل أن تراها، من وصف عبيد.'}),
    'reunion.farmer': d => reunion(d, {en: 'This is the kind of ground Obaid knew: count the rows from the well, the way a farmer does. Ask the keeper how they count theirs.',
                                       ar: 'هذه هي الأرض التي كان عبيد يعرفها: عُدّ الصفوف من البئر، كما يفعل المزارع. واسأل صاحب المكان كيف يعدّ صفوفه.'}),
    'reunion.falconer': d => reunion(d, {en: 'Hamad’s bird came down somewhere like this, at the edge of the palms where the sand starts. Stand where the shade ends. He would have watched from there.',
                                         ar: 'طير حمد نزل في مكان مثل هذا، على طرف النخيل حيث يبدأ الرمل. قف حيث ينتهي الظل. من هناك كان سيراقب.'}),
    'reunion.apart': d => reunion(d, {en: 'You went on apart, each from where you are. The place still keeps what only people who come in person receive. When you can, go together.',
                                      ar: 'أكملتما كلٌّ من مكانه. المكان ما زال يحتفظ بما لا يناله إلا من يأتي بنفسه. وحين تستطيعان، اذهبا معًا.'}),

    'given': d => ({kind: 'note', title: {en: `${d.name} gave you their half`, ar: `${d.name} أعطاك نصفه`},
      body: {en: `You now hold two pieces: yours and ${ROLE[d.role].en.toLowerCase()}’s. It changes what you can open next season.`,
             ar: `معك الآن نصيبان: نصيبك ونصيب ${ROLE[d.role].ar}. وهذا يغيّر ما تستطيع فتحه في الموسم القادم.`}}),
    'after.bury': d => after(d, {en: 'You buried your half at the place. The next person to seal there may dig it up, and their story will begin with yours. You will know when it is found, but never who found it.',
                                 ar: 'دفنت نصفك في المكان. أول من يختم هناك قد ينبشه، فتبدأ قصته من قصتك. ستعرف حين يُعثر عليه، لكنك لن تعرف من وجده.'}),
    'after.keep': d => after(d, {en: 'You kept your half. It stays with you into the next season, and it will matter.', ar: 'احتفظت بنصفك. سيبقى معك إلى الموسم القادم، وسيكون له شأن.'}),
    'after.give': d => after(d, {en: 'You gave your half away. Your partner now carries two pieces; you carry the memory of the night and a lighter story.',
                                 ar: 'أعطيت نصفك. صاحبك يحمل الآن نصيبين، وأنت تحمل ذكرى الليلة وقصة أخف.'}),
    'found': d => ({kind: 'letter', title: {en: 'You dug up someone else’s half', ar: 'نبشت نصف شخص آخر'},
      body: {en: `Someone left ${ROLE[d.role].en.toLowerCase()}’s piece in the sand at ${d.place} (${d.when}). You did not choose this story. It chose you because you stood here.`,
             ar: `أحدهم ترك نصيب ${ROLE[d.role].ar} في رمل ${d.place} (${d.when}). لم تختر هذه القصة. اختارتك لأنك وقفت هنا.`}}),
    'was_found': d => ({kind: 'note', title: {en: 'Your half was found', ar: 'وُجد نصفك'},
      body: {en: `Someone sealed ${d.place} and dug up the half you left. Their story starts where yours went quiet.`,
             ar: `أحدهم ختم ${d.place} ونبش النصف الذي تركته. قصته تبدأ من حيث سكتت قصتك.`}}),
  };

  function reunion(d, own) {
    const out = {kind: 'reunion', title: {en: d.place ? `At ${d.place}` : 'Apart', ar: d.place ? `في ${d.place}` : 'كلٌّ من مكانه'}, body: own, extra: []};
    if (d.fragment) out.extra.push({who: 'keeper', en: d.fragment, ar: d.fragment});
    if (d.both_shared) out.extra.push({en: 'You both showed your second lines. Put together, they point to someone neither of you carries: ' + ROLE[d.missing].en.toLowerCase() + '.',
      ar: 'كلاكما كشف سطره الثاني. ومعًا يشيران إلى شخص لا يحمله أيّ منكما: ' + ROLE[d.missing].ar + '.'});
    else if (d.i_kept && !d.they_kept) out.extra.push({en: 'You kept your second line. You alone know where this goes next, and you cannot follow it without them.',
      ar: 'احتفظت بسطرك الثاني. أنت وحدك تعرف إلى أين يذهب هذا، ولا تستطيع أن تتبعه من دونه.'});
    else if (d.they_kept && !d.i_kept) out.extra.push({en: 'Their piece had a second line too. They did not show it to you.', ar: 'نصيبه كان فيه سطر ثانٍ أيضًا. ولم يُطلعك عليه.'});
    else if (d.i_kept && d.they_kept) out.extra.push({en: 'You both kept something back. The box knows more than either of you will admit.', ar: 'كلاكما أخفى شيئًا. الصندوق يعرف أكثر مما يعترف به أيّ منكما.'});
    if (d.product) out.offer = {product: d.product, aed: d.aed, place_id: d.place_id};
    return out;
  }
  function after(d, own) {
    const next = d.together ? {en: 'Next: spring, when the farms pollinate their palms. Check with the farm before you go; the chapter opens there, not on a date.', ar: 'التالي: الربيع، حين تنبّت المزارع نخيلها. تأكّد من المزرعة قبل أن تذهب؛ الفصل يُفتح هناك، لا في تاريخ.'}
      : {en: 'Next: spring. You went on apart, so the next chapter starts with a letter, not a place. When you can travel, the place will still be there.', ar: 'التالي: الربيع. أكملتما كلٌّ من مكانه، فالفصل القادم يبدأ برسالة لا بمكان. وحين تستطيع السفر، سيكون المكان هناك.'};
    const extra = [];
    if (d.kept_from_me) extra.push({en: 'You never saw their second line. It will come back.', ar: 'لم ترَ سطره الثاني أبدًا. وسيعود.'});
    if (d.i_kept) extra.push({en: 'What you kept will matter more than what you gave.', ar: 'ما أخفيته سيكون له شأن أكبر مما أعطيت.'});
    return {kind: 'letter', title: {en: 'What you left', ar: 'ما تركته'}, body: own, extra, next};
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function render(item) { const f = T[item.key]; return f ? {...f(item.data || {}), key: item.key} : null; }
  return {ROLE, WHAT, HAND, LINE, PREMISE, T, render, EN_N, AR_N};
})();
