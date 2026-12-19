// Khairat House (بيت الخيرات لتجارة المواد الغذائية): a REAL shop. This file is the one place that says what is confirmed.
//
// status 'listed'   = a real shop with public listing facts only (today).
// status 'partner'  = the shop confirmed in writing that it is an Athar partner. To switch it on, once we hold that
//                     confirmation: set status to 'partner' and since to the date (e.g. '2026-12-20'). The profile,
//                     the Community card and the stamp then show it as an official local partner.
// Nothing below is attributed to the shop. Every 'proposed' experience is an idea from the Athar team, shown as pending.
// Contact details of the shop are never stored in the app or the repository.
window.ATHAR_BIZ = {
  khairat: {
    status: 'listed',
    since: null,
    // proposed by the Athar team, NOT confirmed by the shop; each shows what it needs before it can go live
    proposals: [
      {id: 'stop', en: 'The supplies stop', ar: 'محطة التموين',
       d_en: 'Heading into the desert? Stop here first. Scan the shop’s Seal to add its stamp and earn grains.', d_ar: 'رايح للصحراء؟ مرّ هنا أول. امسح ختم المحل لتضيف ختمه وتكسب حبّات.',
       needs_en: 'Needs: the shop’s own Seal and its OK on the grains', needs_ar: 'يحتاج: ختم المحل وموافقته على الحبّات'},
      {id: 'bring', en: 'Bring me something', ar: 'جيب لي شي',
       d_en: 'A friend asks you to bring one thing from the shop. They send it as a لك نصيب moment; you answer from the counter.', d_ar: 'صديقك يطلب منك تجيب شي من المحل. يرسلها لحظة لك نصيب وتردّ عليه من المحل.',
       needs_en: 'Needs: the shop choosing what it lists, and its OK', needs_ar: 'يحتاج: المحل يحدد ما يعرضه وموافقته'},
      {id: 'drop', en: 'The shop’s quiet hour', ar: 'ساعة المحل الهادية',
       d_en: 'The shop picks a quiet hour as its Golden Drop: visits then earn bonus grains.', d_ar: 'المحل يختار ساعة هادية للهبّة الذهبية: الزيارات فيها تكسب حبّات إضافية.',
       needs_en: 'Needs: the shop choosing the hour and the bonus', needs_ar: 'يحتاج: المحل يختار الساعة والمكافأة'},
      {id: 'share', en: 'Share the stop', ar: 'شارك المحطة',
       d_en: 'Post a story with the shop’s stamp and tell friends what you picked up. Works today as a tag.', d_ar: 'انشر قصة بختم المحل وقل لأصحابك وش أخذت. يعمل الحين كوسم.',
       needs_en: 'Works now (a tag, not a visit)', needs_ar: 'يعمل الآن (وسم وليس زيارة)', live: true},
      {id: 'thread', en: 'A thread in the Tapestry', ar: 'خيط في نسيج الظفرة',
       d_en: 'After the first verified visits the shop gets its own woven thread in the Al Dhafra Tapestry and a place in the Place Cup.', d_ar: 'بعد أول زيارات موثّقة يحصل المحل على خيطه في نسيج الظفرة ومكانه في كأس الأماكن.',
       needs_en: 'Needs: the shop’s Seal and real visits', needs_ar: 'يحتاج: ختم المحل وزيارات حقيقية'},
      {id: 'errand', en: 'Provisions for the road to the farm', ar: 'تموين للطريق إلى المزرعة',
       d_en: 'An optional real errand while you play: stock up before the drive. It is not part of the mystery.', d_ar: 'مشوار حقيقي اختياري وأنت تلعب: تزوّد قبل الطريق. ليس جزءًا من اللغز.',
       needs_en: 'Needs: the shop’s OK to be shown here', needs_ar: 'يحتاج: موافقة المحل ليظهر هنا'}
    ]
  }
};
