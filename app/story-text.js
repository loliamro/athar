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
  // Obaid's four palms (invented names; the varieties are not named on purpose)
  const PALM = {tall: {en: 'the Tall One', ar: 'الطويلة'}, leaning: {en: 'the Leaning One', ar: 'المايلة'}, twin: {en: 'the Twin', ar: 'التوأم'}, quiet: {en: 'the Quiet One', ar: 'الساكتة'}};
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

    // ---------- chapter 4 · spring: التنبيت, hand pollination. What you did at the end of chapter 3 comes with you. ----------
    'spring.invite': d => ({kind: 'note', title: d.anon
        ? (d.they_found ? {en: 'The one who dug up your half wants to open spring with you', ar: 'من نبش نصفك يريد أن يفتح الربيع معك'}
                        : {en: 'The one who left the half you found wants to open spring with you', ar: 'من ترك النصف الذي وجدته يريد أن يفتح الربيع معك'})
        : {en: `${d.from} asks you into spring`, ar: `${d.from} يدعوك إلى الربيع`},
      body: d.anon ? {en: 'Neither of you will see the other’s name. You only know each other through the sand.', ar: 'لن يرى أيّ منكما اسم الآخر. لا تعرفان بعضكما إلا عبر الرمل.'}
        : {en: 'The farms are pollinating. Something moved in the story while you were away.', ar: 'المزارع تنبّت نخيلها. وشيء تحرّك في القصة أثناء غيابك.'}}),
    'spring.letter': d => ({kind: 'letter', title: {en: 'A letter from Obaid’s son, spring 1970', ar: 'رسالة من ابن عبيد، ربيع ١٩٧٠'},
      body: {en: 'Every spring my father climbed four palms himself and tied the pollen in by hand. He would not let anyone else do those four. The spring after the box came, he tied something else in with the pollen of one of them. He never told me which. I drew what I remembered, and I wrote down their names, but I gave the drawing and the names to different people.',
             ar: 'كل ربيع كان أبي يصعد أربع نخلات بنفسه ويربط فيها الطلع بيده. لم يكن يسمح لأحد غيره بهذه الأربع. وفي الربيع الذي تلا مجيء الصندوق، ربط شيئًا آخر مع طلع واحدة منها. ولم يخبرني أيّها. رسمت ما تذكّرته، وكتبت أسماءها، لكني أعطيت الرسم والأسماء لشخصين مختلفين.'},
      role: d.role}),
    'spring.sketch': d => ({kind: 'sketch', title: {en: 'The son’s drawing', ar: 'رسم الابن'},
      body: {en: 'The well, and four palms in a line going away from it. He circled one. He did not write any names.', ar: 'البئر، وأربع نخلات في صف يبتعد عنه. وضع دائرة حول واحدة. ولم يكتب أي اسم.'}}),
    'spring.names': d => { const P = (d.palms || []).map(k => PALM[k] || {en: k, ar: k});
      return {kind: 'names', title: {en: 'The son’s list of names', ar: 'قائمة الابن بالأسماء'},
        body: {en: `${cap(P[0].en)} stands nearest the well. ${cap(P[3].en)} is the last before the sand. ${cap(P[2].en)} stands between ${P[1].en} and ${P[3].en}. My father said ${P[1].en} was the one he trusted most.`,
               ar: `${P[0].ar} هي الأقرب إلى البئر. ${P[3].ar} هي الأخيرة قبل الرمل. ${P[2].ar} تقف بين ${P[1].ar} و${P[3].ar}. وكان أبي يقول إن ${P[1].ar} هي التي يثق بها أكثر.`}}; },

    'spring.kept': d => ({kind: 'letter', title: {en: 'The half you kept', ar: 'النصف الذي احتفظت به'},
      body: {en: 'The paper you kept through the winter has dried. A line has come through that the damp had hidden: “The key went with the pollen.”', ar: 'الورقة التي احتفظت بها طوال الشتاء جفّت. وظهر سطر كانت الرطوبة تخفيه: «المفتاح ذهب مع الطلع.»'}}),
    'spring.gave': d => ({kind: 'witness', title: {en: 'What you remember', ar: 'ما تتذكّره'},
      body: {en: 'You gave your half away, so you have no paper this spring. What you have is a memory from the story: the smell of pollen on the hands of the man who carried the box.', ar: 'أعطيت نصفك، فليس معك ورقة هذا الربيع. ما معك ذكرى من القصة: رائحة الطلع على يدي الرجل الذي حمل الصندوق.'}}),
    'spring.two': d => ({kind: 'letter', title: {en: 'Two pieces, laid side by side', ar: 'نصيبان، جنبًا إلى جنب'},
      body: {en: `You carry your piece and ${ROLE[d.role] ? ROLE[d.role].en.toLowerCase() + '’s' : 'another'}. Laid together, the torn edges match: they were cut from one sheet. On the back, across the tear: “four, by hand”.`,
             ar: `معك نصيبك ونصيب ${ROLE[d.role] ? ROLE[d.role].ar : 'آخر'}. إذا وضعتهما معًا، تتطابق الحواف الممزّقة: قُصّا من ورقة واحدة. وعلى الظهر، عبر التمزّق: «أربع، باليد».`}}),
    'spring.buried_waiting': d => ({kind: 'note', title: {en: 'Your half is still in the sand', ar: 'نصفك ما زال في الرمل'},
      body: {en: `Nobody has dug up what you left at ${d.place} yet. It is waiting for whoever seals there next.`, ar: `لم ينبش أحد ما تركته في ${d.place} بعد. إنه ينتظر أول من يختم هناك.`}}),
    'spring.buried_found': d => ({kind: 'note', title: {en: 'Your half travelled without you', ar: 'نصفك سافر من دونك'},
      body: {en: `Someone dug up what you left at ${d.place}. Their story started from yours. You can open spring with them, without either of you seeing a name.`, ar: `أحدهم نبش ما تركته في ${d.place}. وبدأت قصته من قصتك. يمكنك أن تفتح الربيع معه، دون أن يرى أيّ منكما اسم الآخر.`}}),
    'spring.apart_before': d => ({kind: 'note', title: {en: 'The place you did not go to', ar: 'المكان الذي لم تذهب إليه'},
      body: {en: `In winter you went on apart. ${d.place || 'The farm'} still keeps what you missed. This time the ending is at a farm too, and you can go alone.`, ar: `في الشتاء أكملت عن بُعد. ${d.place || 'المزرعة'} ما زالت تحتفظ بما فاتك. وهذه المرة أيضًا النهاية في مزرعة، ويمكنك أن تذهب وحدك.`}}),
    'spring.kept_line': d => ({kind: 'secret', title: {en: 'The line you kept back', ar: 'السطر الذي أخفيته'},
      body: {en: 'The second line you never showed anyone has changed its meaning. It was not about the box. It was about the key.', ar: 'السطر الثاني الذي لم تُطلع عليه أحدًا تغيّر معناه. لم يكن عن الصندوق. كان عن المفتاح.'}}),
    'spring.found': d => ({kind: 'letter', title: {en: 'The half you dug up, in spring', ar: 'النصف الذي نبشته، في الربيع'},
      body: {en: `The half you found at ${d.place} has a mark you did not notice in winter: four short strokes, like palms in a row.`, ar: `النصف الذي وجدته في ${d.place} عليه علامة لم تنتبه لها في الشتاء: أربعة خطوط قصيرة، كنخلات في صف.`}}),
    'spring.plain': d => ({kind: 'note', title: {en: 'Spring', ar: 'الربيع'}, body: {en: 'The farms are pollinating. The story moved while you were away.', ar: 'المزارع تنبّت نخيلها. والقصة تحرّكت أثناء غيابك.'}}),

    'spring.hint': d => ({kind: 'note', title: {en: 'Read your paper again', ar: 'اقرأ ورقتك من جديد'},
      body: d.part === 'sketch' ? {en: 'Count the palms from the well, not from the sand. Tell the other person the number of the circled one.', ar: 'عُدّ النخلات من البئر، لا من الرمل. وأخبر الشخص الآخر برقم النخلة المحاطة بالدائرة.'}
        : {en: 'Put the four names in order from the well before you guess. The other person only knows a number.', ar: 'رتّب الأسماء الأربعة من البئر قبل أن تخمّن. الشخص الآخر لا يعرف إلا رقمًا.'}}),
    'spring.archive': d => ({kind: 'note', title: {en: 'From the archive', ar: 'من الأرشيف'},
      body: d.palms ? {en: 'The other paper went quiet, so the archive kept the names in order from the well: ' + d.palms.map(k => PALM[k].en).join(', ') + '.', ar: 'الورقة الأخرى صمتت، فاحتفظ الأرشيف بالأسماء مرتّبة من البئر: ' + d.palms.map(k => PALM[k].ar).join('، ') + '.'}
        : {en: `The other paper went quiet, so the archive kept the drawing: the circled palm is number ${d.marked} from the well.`, ar: `الورقة الأخرى صمتت، فاحتفظ الأرشيف بالرسم: النخلة المحاطة بالدائرة رقمها ${d.marked} من البئر.`}}),
    'spring.solved': d => ({kind: 'letter', title: {en: `The key was tied to ${PALM[d.palm].en}`, ar: `المفتاح رُبط بـ${PALM[d.palm].ar}`},
      body: {en: 'Obaid tied the key of the box into the pollen strand, high in the palm, where only the person who climbs at pollination would ever find it. Every spring, he climbed and checked that it was still there. The spring he did not climb was the spring it went missing.',
             ar: 'ربط عبيد مفتاح الصندوق في شمراخ الطلع، عاليًا في النخلة، حيث لا يجده إلا من يصعد وقت التنبيت. وكل ربيع كان يصعد ويتأكد أنه ما زال هناك. والربيع الذي لم يصعد فيه هو الربيع الذي اختفى فيه.'},
      next: {en: 'The last part is at a farm, while it is pollinating. Go when the farm says it has started, and seal it. You can go on your own.', ar: 'الجزء الأخير في مزرعة، وقت التنبيت. اذهب حين تقول المزرعة إنه بدأ، واختمها. يمكنك أن تذهب وحدك.'}}),
    'spring.place': d => { const out = {kind: 'reunion', title: {en: `Pollination at ${d.place}`, ar: `التنبيت في ${d.place}`},
        body: {en: 'Watch someone climb and tie the pollen in by hand, the way Obaid did. Nobody climbs for a key any more. Everyone climbs for the dates.', ar: 'شاهد أحدهم يصعد ويربط الطلع بيده، كما كان يفعل عبيد. لم يعد أحد يصعد من أجل مفتاح. الجميع يصعد من أجل التمر.'}, extra: [],
        next: {en: 'In summer the farms rest, and so does the story. It picks up again after the heat.', ar: 'في الصيف ترتاح المزارع، وترتاح القصة. وتعود بعد الحر.'}};
      if (d.words) out.extra.push({who: 'keeper', en: d.words, ar: d.words});
      if (d.kept_line) out.extra.push({en: 'You think of the line you kept back. The one with two lamps took the key down the spring Obaid did not climb. You are the only one who can know that.', ar: 'تتذكّر السطر الذي أخفيته. صاحب الفانوسين أنزل المفتاح في الربيع الذي لم يصعد فيه عبيد. وأنت وحدك من يمكنه أن يعرف ذلك.'});
      return out; },
    'spring.apart': d => ({kind: 'letter', title: {en: 'Spring, from where you are', ar: 'الربيع، من مكانك'},
      body: {en: 'You finished spring without going to a farm. The key is somewhere between a palm and a man with two lamps. When you can, go and watch the pollination: it is the only part of this story that is real.', ar: 'أنهيت الربيع دون أن تذهب إلى مزرعة. المفتاح في مكان ما بين نخلة ورجل معه فانوسان. وحين تستطيع، اذهب وشاهد التنبيت: إنه الجزء الوحيد الحقيقي في هذه القصة.'},
      next: {en: 'In summer the farms rest, and so does the story. It picks up again after the heat.', ar: 'في الصيف ترتاح المزارع، وترتاح القصة. وتعود بعد الحر.'}}),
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
  return {ROLE, PALM, WHAT, HAND, LINE, PREMISE, T, render, EN_N, AR_N};
})();
