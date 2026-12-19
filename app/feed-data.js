// Community sample world: FICTIONAL accounts and example posts, written by the team so Community is not empty.
// None of these people exist. Photographs are real, licensed photographs of Al Dhafra and the UAE
// (assets/photo-plain/dhafra/CREDITS.md); avatars are illustrations, never photographs of people.
// Likes and replies on example posts are example numbers, never real engagement. Loaded before the main script.
(() => {
  const N = s => 'assets/photo-plain/dhafra/' + s + '.jpg';
  const T = s => 'assets/dune/photo/dhafra-' + s + '.webp';
  // [handle]: {name, ar, role, av: illustrated avatar, bio, bio_ar, interests}
  const acc = {
    'maitha.dhafra': {name: 'Maitha', ar: 'ميثاء', role: 'Teacher and weaver, Madinat Zayed', av: ['hijab', '#ED432B', '#c98a5a', '#2538D9'], bio: 'Sadu on weekends. Slow mornings, strong coffee.', bio_ar: 'سدو في الويكند. صباحات هادية وقهوة ثقيلة.', interests: ['Sadu', 'heritage', 'coffee']},
    'obaid.camper': {name: 'Obaid', ar: 'عبيد', role: 'Camper, comes from Abu Dhabi', av: ['ghutra', '#425D43', '#a8724a', '#191919'], bio: 'Tent, dallah, no signal. Back Sunday.', bio_ar: 'خيمة ودلّة وبدون شبكة. أرجع الأحد.', interests: ['camping', 'stars', 'dunes']},
    'sara.lens': {name: 'Sara', ar: 'سارة', role: 'Photographer from Dubai', av: ['long', '#2538D9', '#d8a27a', '#191919', '#F3C43D'], bio: 'Golden hour or nothing. I wait a lot.', bio_ar: 'الساعة الذهبية أو ولا شي. أنتظر كثير.', interests: ['sunsets', 'night photos', 'architecture']},
    'juma.farm': {name: 'Juma', ar: 'جمعة', role: 'Farmer in Liwa', av: ['ghutra', '#425D43', '#a86b45', '#191919'], bio: 'Third generation. The palms are older than my phone.', bio_ar: 'الجيل الثالث. النخل أكبر من جوالي.', interests: ['dates', 'irrigation', 'palms']},
    'reem.family': {name: 'Reem', ar: 'ريم', role: 'Mum of three, road-trip planner', av: ['hijab', '#F3C43D', '#b97a4e', '#425D43'], bio: 'Three kids, one cooler bag, many stops.', bio_ar: 'ثلاث عيال وشنطة تبريد واحدة ووقفات كثيرة.', interests: ['family trips', 'snacks', 'beaches']},
    'tariq.runs': {name: 'Tariq', ar: 'طارق', role: 'Sand-race fan, Liwa', av: ['beard', '#ED432B', '#a8724a', '#2a1708', '#119fc7'], bio: 'If it has an engine and a dune, I am there.', bio_ar: 'إذا فيه محرك وطعس، أنا موجود.', interests: ['motorsport', 'Tal Moreeb', 'road trips']},
    'noor.bites': {name: 'Noor', ar: 'نور', role: 'Eats her way around Al Dhafra', av: ['shayla', '#ED432B', '#d8a27a'], bio: 'Ranking karak, harees and luqaimat. Fairly.', bio_ar: 'أقيّم الكرك والهريس واللقيمات. بإنصاف.', interests: ['food', 'karak', 'markets']},
    'faisal.delma': {name: 'Faisal', ar: 'فيصل', role: 'Delma Island local, boat guy', av: ['ghutra', '#2538D9', '#a86b45', '#191919'], bio: 'Born on Delma. Ask me about the ferry.', bio_ar: 'مولود في دلما. اسألني عن العبّارة.', interests: ['sea', 'Delma', 'old boats']},
    'sundus.paints': {name: 'Sundus', ar: 'سندس', role: 'Collage artist, Abu Dhabi', av: ['bun', '#F3C43D', '#e0b48a', '#c2436b', '#fff7e8'], bio: 'Cutting up my own photographs, then gluing them back.', bio_ar: 'أقصّ صوري وأرجع ألصقها.', interests: ['collage', 'sadu patterns', 'printmaking']},
    'omar.trail': {name: 'Omar', ar: 'عمر', role: 'Hiker and runner, Ruwais', av: ['curly', '#425D43', '#8d5a3b', '#1d140c', '#fff7e8'], bio: 'Early starts, long walks, dusty shoes.', bio_ar: 'بدايات بدري ومشاوير طويلة وجزمة مغبرّة.', interests: ['hiking', 'wildlife', 'dawn']},
    'dalal.karak': {name: 'Dalal (example café)', ar: 'دلال (مقهى مثال)', role: 'EXAMPLE small business: a made-up café, not a real shop', av: ['long', '#F3C43D', '#c99a6e', '#1d140c', '#ED432B'], bio: 'A made-up café, here to show how a local business could post. Not a real place.', bio_ar: 'مقهى مختلق، لنوضّح كيف ممكن يكتب محل محلي. ليس مكانًا حقيقيًا.', interests: ['karak', 'mornings']},
    'yusuf.mirfa': {name: 'Yusuf', ar: 'يوسف', role: 'Fisherman, Mirfa', av: ['beard', '#119fc7', '#a8724a', '#2a1708', '#fff7e8'], bio: 'Out before the sun. Catch depends on the sea, not on me.', bio_ar: 'أطلع قبل الشمس. الصيد على البحر مو علي.', interests: ['fishing', 'Mirfa', 'tea']},
    'priya.nomad': {name: 'Priya', ar: 'بريا', role: 'Visitor from India, mystery fan', av: ['long', '#ED432B', '#b97a4e', '#1d140c', '#2538D9'], bio: 'Collecting stamps and half-clues.', bio_ar: 'أجمع الأختام وأنصاف الأدلة.', interests: ['mysteries', 'stamps', 'street food']},
    'hind.sets': {name: 'Hind', ar: 'هند', role: 'Plays the investigation with friends', av: ['shayla', '#2538D9', '#d8a27a'], bio: 'Detective by weekend. Always has the wrong half.', bio_ar: 'محققة بالويكند. دايم معي النصف الغلط.', interests: ['investigations', 'friends', 'Liwa']}
  };
  // existing example accounts get a short bio too
  const bios = {
    'mariam.k': ['Visitor who keeps coming back to Moreeb.', 'زائرة ترجع لمريب كل مرة.', ['sunsets', 'dunes']],
    'hamad.liwa': ['Looks after the fort and tells its stories.', 'يحرس الحصن ويحكي حكاياته.', ['heritage', 'guiding']],
    'saeed.farm': ['Dates, palms and slow mornings.', 'تمر ونخل وصباحات هادية.', ['dates', 'farming']],
    'falcon.majlis': ['Falconry evenings and long conversations.', 'سهرات صقارة وسواليف طويلة.', ['falcons', 'majlis']],
    'hassan.mirfa': ['Boats, tides and tea on the harbour.', 'قوارب ومدّ وشاهي عند الميناء.', ['sea', 'boats']],
    'joy.ph': ['Visitor from the Philippines, first time in Al Dhafra.', 'زائرة من الفلبين، أول مرة في الظفرة.', ['festivals', 'food']],
    'arjun.trips': ['Weekend trips, always back before dark.', 'رحلات الويكند، ودايم قبل العتمة.', ['road trips', 'safety']],
    'amina.sd': ['Teacher. Takes her class everywhere that teaches something.', 'معلمة. تاخذ صفها لكل مكان يعلّم شي.', ['school trips', 'sadu']],
    'lena.travels': ['Visitor from Germany, collects quiet places.', 'زائرة من ألمانيا، تجمع الأماكن الهادية.', ['quiet', 'forts']],
    'kofi.d': ['Engineer in Ruwais. Weekends belong to the desert.', 'مهندس في الرويس. الويكند للصحراء.', ['desert', 'food']],
    'rania.jo': ['Photographer. Light first, subject second.', 'مصوّرة. الضوء أولًا والموضوع ثانيًا.', ['light', 'forts']],
    'bilal.pk': ['Drives the Liwa Run. Knows when the wind changes.', 'سائق الطعس. يعرف متى تتغير الريح.', ['dunes', 'safety']]
  };
  // hours ago, likes (example numbers); where = a place outside the five on the map; posted = a tag, never a verified visit
  const P = (id, by, img, text, h, likes, o = {}) => ({id, by, img, text, h, likes, posted: 1, plain: 1, ...o});
  const traces = [
    P('t41', 'faisal.delma', T('delma-sunrise-duotone-vermilion'), 'Left the harbour at 5:30. The sea was flat like someone ironed it. وصلنا الجزيرة والشمس توها طالعة.', 1.0, 96, {where: 'Delma Island'}),
    P('t42', 'faisal.delma', T('delma-port-dhows-duotone-ultramarine'), 'القوارب القديمة، كل واحد يعرف اسم قاربه. Dad still counts them every morning.', 3, 74, {where: 'Delma Island'}),
    P('t43', 'reem.family', N('delma-camel'), 'The kids wanted to feed a camel. The camel wanted my sandwich. Nobody won.', 7, 131, {where: 'Delma Island'}),
    P('t44', 'priya.nomad', N('delma-ferry-view'), 'Ferry day! Honest question: do I need a jacket? The wind on deck is no joke.', 9, 38, {where: 'Delma Island'}),
    P('t45', 'sundus.paints', T('delma-rocky-shore-riso-ultramarine'), 'Rocks, turquoise, nothing else. I am going to paint this one. هذا اللون ما ينكتب.', 12, 59, {where: 'Delma Island'}),
    P('t46', 'faisal.delma', N('delma-heritage-fishing'), 'Old fishing tools at the island’s heritage corner. جدي يد يده تعرف كل وحدة منها.', 14, 88, {where: 'Delma Island'}),
    P('t47', 'omar.trail', N('delma-shore-clouds'), 'Cloudy day on Delma and the best light of the whole trip. Nobody on the shore but me.', 16, 52, {where: 'Delma Island'}),
    P('t48', 'yusuf.mirfa', N('mirfa-shore-pier'), 'Morning at the Mirfa pier. Water so calm I could hear the boats talking. الله يعطيكم العافية.', 5, 67, {place: 'mirfa'}),
    P('t49', 'tariq.runs', T('tal-moreeb-dunes-riso-vermilion'), 'The hill is quiet today. Saturday it will sound like a stadium. تعالوا شوفوا.', 6, 83, {place: 'moreeb'}),
    P('t50', 'sara.lens', T('dune-sunset-walker-duotone-vermilion'), 'One person on the ridge changes the whole picture. Waited forty minutes for him to walk.', 8, 142, {place: 'moreeb'}),
    P('t51', 'obaid.camper', N('rub-al-khali-dunes'), 'Camp spot found. The wind erases our footprints by morning, which is kind of the point.', 11, 61, {place: 'moreeb'}),
    P('t52', 'maitha.dhafra', T('sadu-weaving-women-duotone-vermilion'), 'Watched two ladies weave palm fronds at a heritage tent. My hands cannot do this, I tried.', 13, 109, {place: 'falcon'}),
    P('t53', 'noor.bites', T('liwa-bazaar-halftone-ink'), 'Friday market after prayer. Bought way too many dates, zero regrets. وش تنصحوني أجرب بعدها؟', 15, 45, {where: 'Liwa Oasis'}),
    P('t54', 'hamad.liwa', T('liwa-fort-arch-threshold-ink'), 'The arch frames the whole courtyard. Come at four when the sun comes in sideways.', 17, 77, {place: 'fort'}),
    P('t55', 'tariq.runs', N('liwa-fort-road'), 'The road leads straight to the fort at sunset. Drive slow, it is worth it.', 18, 90, {place: 'fort'}),
    P('t56', 'sundus.paints', T('liwa-fort-courtyard-duotone-ultramarine'), 'Sketching the courtyard walls. The teeth along the top look like sadu to me.', 19, 41, {place: 'fort'}),
    P('t57', 'sara.lens', N('liwa-fort-night'), 'The fort lit up at night. Tripod, patience, cold hands.', 20, 118, {place: 'fort'}),
    P('t58', 'juma.farm', T('liwa-oasis-palms-view-duotone-date'), 'The oasis from above. Every green patch is somebody’s family farm.', 21, 70, {place: 'farm'}),
    P('t59', 'juma.farm', T('date-grove-aerial-riso-date'), 'Rows after the irrigation. هذا اللي نسميه صبر. ما شاء الله.', 22, 54, {place: 'farm'}),
    P('t60', 'reem.family', T('dhafeer-palms-halftone-date'), 'Palms by the old tower. The kids counted twelve before they got bored.', 10, 36, {place: 'farm'}),
    P('t61', 'omar.trail', N('liwa-road-palms'), 'Dunes touching the road. Slow down and enjoy it, there is no hurry out here.', 24, 49, {place: 'moreeb'}),
    P('t62', 'obaid.camper', T('liwa-road-dune-halftone-ultramarine'), 'No signal for the next stretch. Told the group chat. The dallah is packed.', 26, 33, {place: 'moreeb'}),
    P('t63', 'hind.sets', N('liwa-desert-road'), 'Driving to the farm to finish our case. Salem is navigating, badly.', 27, 29, {place: 'farm'}),
    P('t64', 'amina.sd', N('dawn-fog-madinat-zayed'), 'Fog on the way to school. Madinat Zayed looked like another planet. ضباب الفجر.', 28, 64, {place: 'falcon'}),
    P('t65', 'bilal.pk', N('dune-road-poles'), 'Same road as last winter, different dune. Sand does not stay where you leave it.', 30, 47, {place: 'moreeb'}),
    P('t66', 'omar.trail', N('arabian-gazelle'), 'Two gazelles at the edge of the greenery. We froze for ten minutes. A photo of UAE wildlife, not a place tag.', 31, 101, {where: 'UAE wildlife'}),
    P('t67', 'sara.lens', N('arabian-oryx'), 'The oryx walks like it owns the horizon. It kind of does.', 32, 87, {where: 'UAE wildlife'}),
    P('t68', 'dalal.karak', null, 'EXAMPLE café post: karak is on, cardamom heavy. Come before nine for the quiet. (Made-up café, not a real shop.)', 33, 12, {place: 'falcon'}),
    P('t69', 'yusuf.mirfa', null, 'ما اصطدت اليوم شي. بس البحر كان حلو والشاي حار. بكرة إن شاء الله.', 34, 31, {place: 'mirfa'}),
    P('t70', 'hind.sets', null, 'Who has the half with the star charts? Kidding. Kind of. No spoilers please!', 35, 22, {place: 'fort'}),
    P('t71', 'priya.nomad', null, 'Three days in Al Dhafra and my camera roll is ninety percent sand. No complaints.', 36, 40, {where: 'Al Dhafra'}),
    P('t72', 'maitha.dhafra', null, 'اللي يبي يتعلم سدو، أنا أعلّم الخميس. Bring patience, I will bring the thread.', 37, 58, {place: 'falcon'}),
    P('t73', 'tariq.runs', null, 'Question: is this weekend’s sand race open to spectators with kids? Asking for my sister.', 38, 11, {place: 'moreeb'}),
    P('t74', 'noor.bites', null, 'My week in karak. Mon 6/10, Tue 8/10, Wed 5/10, Thu 9/10. Liwa wins, as usual.', 39, 35, {where: 'Liwa'}),
    P('t75', 'faisal.delma', null, 'ناس يسألون كيف توصلون دلما. Short answer: a ferry, and some patience with the timetable.', 40, 44, {where: 'Delma Island'}),
    P('t76', 'reem.family', null, 'Road-trip snack ranking, family vote: dates beat chips. First time ever.', 41, 66, {where: 'Al Dhafra'}),
    P('t77', 'obaid.camper', null, 'Camping checklist: dallah, extra water, a second lighter, a friend who snores less than mine.', 42, 72, {where: 'Al Dhafra'}),
    P('t78', 'sundus.paints', null, 'Started a collage from my Liwa photographs. Sand, sadu teeth, a red sun. Come back in a week.', 43, 27, {where: 'Abu Dhabi'}),
    P('t79', 'noor.bites', null, 'Tried making my grandmother’s harees at home. Eight hours, one burnt pot, zero shame. وصفتها ما تنكتب، تنحسّ.', 44, 52, {where: 'Al Dhafra'}),
    P('t80', 'omar.trail', null, 'Sunrise run on the road out of Ruwais. Twelve kilometres, one camel, no traffic.', 45, 38, {where: 'Ruwais'}),
    P('t81', 'hind.sets', null, 'We solved it! Not telling who. Come find out yourself and then tell me I was right.', 46, 63, {place: 'farm'}),
    P('t82', 'amina.sd', null, 'My class asked why the fort walls have teeth on top. Best question of the term. أحسن سؤال هالفصل.', 47, 49, {place: 'fort'}),
    P('t83', 'faisal.delma', null, 'Weather looks good for Delma this weekend. If you are coming, message me, I will point you to the quiet beaches.', 48, 57, {where: 'Delma Island'}),
    P('t84', 'priya.nomad', null, 'Collected four stamps this week: Liwa, Moreeb, Mirfa, Delma. The Delma one is my favourite, the boat looks so good on it.', 49, 71, {where: 'Delma Island'}),
    P('t85', 'juma.farm', null, 'ينادون الرطب «سكر الصحرا». ما أختلف معهم. Come in the season and taste it still warm.', 50, 80, {place: 'farm'}),
    P('t86', 'tariq.runs', null, 'Overheard at the hill: “nobody has the full story.” Funny, my friend said the same thing about the sand race results.', 51, 26, {place: 'moreeb'})
  ];
  // example replies: [post id] -> [[handle, text], ...]
  const replies = {
    t41: [['hamad.liwa', 'ما شاء الله. The light there is unreal.'], ['reem.family', 'We are going next month, any tips?']],
    t43: [['faisal.delma', 'The camel always wins. Ask anyone here.']],
    t44: [['faisal.delma', 'Yes, bring one. The sea wind is cold even in sun.']],
    t50: [['rania.jo', 'Forty minutes is nothing. Worth it.'], ['tariq.runs', 'I was that guy. Sorry!']],
    t52: [['amina.sd', 'Come Thursday, I will teach you.']],
    t53: [['saeed.farm', 'Try the khalas first.'], ['kofi.d', 'And the karak across the road.']],
    t57: [['rania.jo', 'The long exposure on the towers is perfect.']],
    t66: [['sara.lens', 'Ten minutes frozen is the right amount.']],
    t73: [['bilal.pk', 'Kids are fine in the family area. Not near the track.']],
    t75: [['priya.nomad', 'Thank you, this helps a lot!']],
    t63: [['hind.sets', 'He knows exactly where he is going. Mostly.']],
    t77: [['kofi.d', 'The snoring part is too real.']],
    t81: [['mariam.k', 'Tell us who!! Okay, no. Do not.']],
    t83: [['reem.family', 'We might come Saturday!']]
  };
  window.ATHAR_FEED_DATA = {acc, bios, traces, replies};
})();
