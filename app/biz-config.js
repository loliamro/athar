// Al Khairat House (بيت الخيرات لتجارة المواد الغذائية): a real local business.
// This file is the one place that says what is confirmed.
//
// status 'partner' = CONFIRMED LOCAL BUSINESS PARTNER (شريك محلي متعاون). On 19 December 2026 the shop's representative
//                    confirmed in writing (WhatsApp) the collaboration with Team Athar, agreed to the shop being included
//                    in the app and to trying suitable services, supplied photographs and the logo, and agreed that the
//                    conversation be used as competition evidence: docs/partnerships/khairat-house/EVIDENCE.md
// status 'listed'  = public listing facts only (the earlier state).
// This flag changes labels only. It does not switch on rewards, offers, a Seal or any activity: each needs the shop's own
// approval. It is not financial sponsorship. Every 'proposed' experience below is an idea from the Athar team, shown as
// pending. The shop's contact number is never stored in the app or the repository.
window.ATHAR_BIZ = {
  khairat: {
    status: 'partner',
    since: '2026-12-19',
    // 24 December 2026: the team reports that the shop agreed to set up its own Seal and to be in the demonstration of the mystery.
    // seal: null until the owner has pressed Create on his own phone AND the team has checked the place id with him in person;
    // then the place id goes here (for example seal: 'a1B2c3D4'). Anyone can register a place under any name, so only this id counts.
    seal: null,
    // proposed by the Athar team, NOT confirmed by the shop; each shows what it needs before it can go live
    proposals: [
      {id: 'stop', en: 'The supplies stop', ar: 'محطة التموين',
       d_en: 'Heading into the desert? Stop here first. Scan the shop’s Seal to add its stamp and earn grains.', d_ar: 'رايح للصحراء؟ مرّ على المحل أول. امسح ختمه الرقمي لتحصل على ختم المكان وتكسب حبّات.',
       needs_en: 'Needs: the shop’s own Seal and its OK on the grains', needs_ar: 'يحتاج: أن يجهّز المحل ختمه وأن يوافق على الحبّات'},
      {id: 'bring', en: 'Bring me something', ar: 'جيب لي شي',
       d_en: 'A friend asks you to bring one thing from the shop. They send it as a لك نصيب moment; you answer from the counter.', d_ar: 'صديقك يطلب منك تجيب له شيئًا من المحل، ويرسل الطلب كلحظة «لك نصيب». وتردّ عليه وأنت في المحل.',
       needs_en: 'Needs: the shop choosing what it lists, and its OK', needs_ar: 'يحتاج: أن يحدد المحل ما يعرضه ويوافق'},
      {id: 'drop', en: 'The shop’s quiet hour', ar: 'ساعة المحل الهادية',
       d_en: 'The shop picks a quiet hour as its Golden Drop: visits then earn bonus grains.', d_ar: 'يختار المحل ساعة هادئة للهبّة الذهبية، فتكسب الزيارات فيها حبّات إضافية.',
       needs_en: 'Needs: the shop choosing the hour and the bonus', needs_ar: 'يحتاج: أن يختار المحل الساعة والمكافأة'},
      {id: 'share', en: 'Share the stop', ar: 'شارك المحطة',
       d_en: 'Post a story with the shop’s stamp and tell friends what you picked up. Works today as a tag.', d_ar: 'انشر قصة عليها ختم المحل، واحكِ لأصحابك وش شفت هناك. تعمل الآن كوسم للمكان.',
       needs_en: 'Works now (a tag, not a visit)', needs_ar: 'تعمل الآن (وسم وليس زيارة موثّقة)', live: true},
      {id: 'thread', en: 'A thread in the Tapestry', ar: 'خيط في نسيج الظفرة',
       d_en: 'After the first verified visits the shop gets its own woven thread in the Al Dhafra Tapestry and a place in the Place Cup.', d_ar: 'بعد أول زيارات موثّقة، يحصل المحل على خيط خاص به في نسيج الظفرة ومكان في كأس الأماكن.',
       needs_en: 'Needs: the shop’s Seal and real visits', needs_ar: 'يحتاج: ختم المحل نفسه وزيارات حقيقية'},
      {id: 'errand', en: 'Provisions for the road to the farm', ar: 'تموين للطريق إلى المزرعة',
       d_en: 'An optional real errand while you play: stock up before the drive. It is not part of the mystery.', d_ar: 'مشوار حقيقي اختياري وأنت تلعب: تزوّد بما تحتاجه قبل الطريق. وهو ليس جزءًا من اللغز.',
       needs_en: 'Needs: the shop’s OK to be shown here', needs_ar: 'يحتاج: موافقة المحل ليظهر هنا'}
    ]
  }
};
