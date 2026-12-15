// الدقائق المفقودة · The Missing Minutes
// Turns separate witness statements (Arabic, English or mixed) into one source-attributed timeline for a handover.
// It organises what people reported. It never diagnoses, judges severity, recommends treatment or invents events:
// every line it produces points back to the witness sentence it came from, uncertain times stay uncertain,
// and disagreements between witnesses are shown, not resolved.
//
// Models (open source, run in the browser with transformers.js; nothing leaves the phone):
//   Xenova/multilingual-e5-small (MIT): meaning of each statement -> what kind of event it reports, duplicates
//   Xenova/mDeBERTa-v3-base-xnli-multilingual-nli-2mil7 (MIT): does one statement contradict another
// The rule-based parts (times, hedging, negation, landmarks) are written out below so they can be checked.

const TJS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
export const MODELS = {embed: 'Xenova/multilingual-e5-small', nli: 'Xenova/mDeBERTa-v3-base-xnli-multilingual-nli-2mil7'};

// ---------- text helpers ----------
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const norm = s => String(s || '').replace(/[٠-٩]/g, d => AR_DIGITS.indexOf(d)).replace(/[ً-ْـ]/g, '')
  .replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
const has = (t, words) => words.some(w => (w instanceof RegExp ? w.test(t) : t.includes(w)));

// ---------- what kind of event a sentence reports (prototypes in both languages) ----------
// Reported observations are recorded as what the witness said they saw, never as a medical finding.
export const TYPES = {
  found:       {en: 'found the person', ar: 'وجد الشخص', group: 'person', ex: ['I found him lying on the ground', 'we saw her sitting on the sand', 'I found the man between the palms', 'I saw him near the shed', 'we spotted her by the road', 'لقيته طايح على الارض', 'شفناها قاعدة على الرمل', 'لقيت الرجال بين النخل', 'شفته عند المخزن', 'شفناه جنب الشارع']},
  collapsed:   {en: 'fell or collapsed (as reported)', ar: 'سقط أو انهار (حسب الشاهد)', group: 'person', ex: ['he fell down suddenly', 'she collapsed next to the truck', 'he dropped while carrying the boxes', 'I saw him fall over', 'we watched her go down', 'طاح فجاة', 'انهارت جنب السيارة', 'طاح وهو شايل الصناديق', 'شفته يطيح', 'شفناها تطيح على الارض']},
  not_answering: {en: 'was not answering (as reported)', ar: 'ما كان يرد (حسب الشاهد)', group: 'person', ex: ['he was not answering when I called his name', 'she did not respond to us', 'ما كان يرد علي لما ناديته', 'ما ردت علينا']},
  breathing:   {en: 'breathing described (as reported)', ar: 'وصف التنفس (حسب الشاهد)', group: 'person', ex: ['he was breathing fast', 'her breathing sounded strange', 'كان يتنفس بسرعة', 'تنفسها كان غريب']},
  bleeding:    {en: 'bleeding seen (as reported)', ar: 'شاف نزيف (حسب الشاهد)', group: 'person', ex: ['there was blood on his hand', 'his leg was bleeding', 'كان في دم على يده', 'رجله كانت تنزف']},
  heat:        {en: 'heat exposure described', ar: 'وصف التعرض للحر', group: 'environment', ex: ['he was working in the sun all afternoon', 'it was very hot and there was no shade', 'كان يشتغل في الشمس طول العصر', 'الجو كان حار وايد وما في ظل']},
  called_998:  {en: 'called 998', ar: 'اتصل بالإسعاف 998', group: 'help', action: true, ex: ['I called 998', 'we phoned the ambulance', 'my brother called the ambulance', 'اتصلت على 998', 'اتصلنا بالاسعاف', 'اخوي اتصل بالاسعاف']},
  moved:       {en: 'moved the person', ar: 'نقلوا الشخص', group: 'help', action: true, ex: ['we moved him into the shade', 'we carried her to the shed', 'نقلناه للظل', 'شلناها للمخزن']},
  gave_water:  {en: 'gave water', ar: 'عطوه ماي', group: 'help', action: true, ex: ['I gave him some water', 'we put water on his face', 'عطيته ماي', 'حطينا ماي على وجهه']},
  cpr:         {en: 'chest compressions given (as reported)', ar: 'سووا ضغطات صدر (حسب الشاهد)', group: 'help', action: true, ex: ['my friend started chest compressions', 'someone did CPR on him', 'ربيعي بدا يضغط على صدره', 'واحد سوا له انعاش']},
  first_aid:   {en: 'brought the first-aid kit', ar: 'جابوا شنطة الإسعافات', group: 'help', action: true, ex: ['I brought the first aid kit from the office', 'جبت شنطة الاسعافات من المكتب']},
  guided:      {en: 'went to guide the ambulance', ar: 'راح يدل الإسعاف', group: 'access', action: true, ex: ['I drove to the main road to show the ambulance the way', 'I waited at the gate for the ambulance', 'رحت للشارع العام عشان ادل الاسعاف', 'انتظرت الاسعاف عند البوابه']},
  access_problem: {en: 'access difficulty', ar: 'صعوبة في الوصول', group: 'access', ex: ['the main gate was locked', 'the car got stuck in the soft sand', 'the ambulance could not find the entrance', 'البوابه الرئيسيه كانت مقفله', 'السياره غرزت في الرمل', 'الاسعاف ما لقى المدخل']},
  no_signal:   {en: 'no phone signal', ar: 'ما في تغطية', group: 'access', ex: ['there was no signal near the back rows', 'my phone had no network there', 'ما في تغطيه عند الصفوف الورانيه', 'تلفوني ما فيه شبكه هناك']},
  arrived:     {en: 'ambulance arrived', ar: 'وصل الإسعاف', group: 'help', action: true, ex: ['the ambulance arrived', 'the paramedics reached us', 'وصل الاسعاف', 'المسعفين وصلوا عندنا']},
  // a place is an attribute of an event (from the landmarks), not an event; a sentence that only names a place becomes 'location'
  location:    {en: 'place named', ar: 'مكان مذكور', group: 'place', ex: []},
};
const TYPE_IDS = Object.keys(TYPES);

// ---------- certainty: seen directly, assumed, or heard from someone else ----------
const HEDGE = ['i think', 'i guess', 'maybe', 'probably', 'might', 'seemed', 'it looked like', 'not sure', 'i assume', 'possibly', 'around', 'about',
  'اظن', 'اعتقد', 'يمكن', 'ربما', 'شكله', 'شكلها', 'مب متاكد', 'مو متاكد', 'احتمال', 'تقريبا', 'حوالي', 'على ما اظن'];
const HEARSAY = ['told me', 'he said', 'she said', 'they said', 'someone said', 'i heard', 'قال لي', 'قالت لي', 'قالوا', 'سمعت', 'خبرني', 'خبروني'];
const NEG = [/\b(didn'?t|did not|never|no one|nobody|not|wasn'?t|hasn'?t)\b/, /(^|\s)(ما|لم|محد|ماحد|ما حد|مب|مو|ولا احد|ما احد)(\s|$)/];
export function certainty(t) { t = norm(t); return has(t, HEARSAY) ? 'hearsay' : has(t, HEDGE) ? 'assumption' : 'direct'; }
// "not at the gate" / "مب عند البوابة" corrects a place; it does not say the event did not happen
const PLACE_CORRECTION = /\b(not|wasn'?t) (at|near|by|in|next to)\b|(^|\s)(مب|مو|مش|ما كان) (عند|في|جنب|قريب)(\s|$)/g;
const CORRECTED_PLACE = /\b(not|wasn'?t) (at|near|by|in|next to) (the )?\S+|(^|\s)(مب|مو|مش|ما كان) (عند|في|جنب|قريب) \S+/g;   // the place a witness corrects away
export const negated = t => has(norm(t).replace(PLACE_CORRECTION, ' '), NEG);

// ---------- times ----------
// Returns minutes after midnight when the statement gives a clock time, or an offset for relative times.
// 12-hour times are placed in the 12 hours before the statement was submitted. Approximate wording is kept.
export function times(text, submittedMin) {
  const t = norm(text), out = [];
  const approx = has(t, ['around', 'about', 'approximately', '~', 'حوالي', 'تقريبا', 'يمكن', 'maybe', 'roughly']);
  const place12 = (h, m) => { if (h > 12) return h * 60 + m; const a = (h % 12) * 60 + m, b = a + 720;
    const before = [a, b].filter(x => x <= submittedMin + 5); return before.length ? Math.max(...before) : a; };
  for (const m of t.matchAll(/(\d{1,2})[:.](\d{2})\s*(am|pm)?/g)) {
    let h = +m[1], mm = +m[2]; if (h > 23 || mm > 59) continue;
    const v = m[3] ? ((h % 12) + (m[3] === 'pm' ? 12 : 0)) * 60 + mm : place12(h, mm);
    out.push({kind: 'clock', min: v, approx, raw: m[0]});
  }
  if (!out.length) for (const m of t.matchAll(/(?:at|around|about|الساعه)\s*(\d{1,2})(?:\s*(am|pm|ونص|و نص|وربع|و ربع|الا ربع))?(?![\d:.])(?!\s*(?:min|دقي|دقا))/g)) {   // 'about 15 minutes' is not a clock time
    let h = +m[1]; if (h > 23) continue; let mm = 0; const q = m[2] || '';
    if (/نص/.test(q)) mm = 30; else if (/الا ربع/.test(q)) { h -= 1; mm = 45; } else if (/ربع/.test(q)) mm = 15;
    const v = /am|pm/.test(q) ? ((h % 12) + (q === 'pm' ? 12 : 0)) * 60 + mm : place12(h, mm);
    out.push({kind: 'clock', min: v, approx: true, raw: m[0]});
  }
  for (const m of t.matchAll(/(\d{1,3})\s*(?:minutes|minute|mins|min|دقيقه|دقايق|دقائق)\s*(ago|later|after|before)?/g)) {   // longest word first
    const before = /قبل\s*$/.test(t.slice(0, m.index)) || m[2] === 'ago' || m[2] === 'before';
    out.push({kind: before ? 'ago' : 'after', offset: +m[1], approx: true, raw: m[0]});
  }
  return out;
}
export const fmtMin = m => m == null ? '' : String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

// ---------- landmarks of the place (from its Emergency Twin) ----------
export function landmarksIn(text, twin) {
  const t = norm(text);
  // Arabic attaches ل ب و ف ك to words: 'للمخزن' is 'to the shed'
  const forms = n => { n = norm(n); const out = [n]; if (n.startsWith('ال')) for (const p of ['لل', 'بال', 'وال', 'فال', 'كال']) out.push(p + n.slice(2)); return out; };
  return (twin?.landmarks || []).filter(l => l.names.some(n => forms(n).some(f => t.includes(f)))).map(l => l.id);
}

// ---------- sentences ----------
export function segment(report) {
  const parts = String(report.text || '').split(/(?<=[.!?؟\n])\s+|\s+(?:and then|then|after that|afterwards)\s+|\s*(?:،|,)?\s*(?:وبعدين|و بعدين|بعدين|بعدها|ثم)\s+/i)
    .map(s => s.trim()).filter(s => s.length > 3);
  return parts.map((text, i) => ({id: `${report.id}.${i + 1}`, witness: report.id, who: report.who, role: report.role, i, text}));
}

// ---------- models ----------
let models = null;
export async function loadModels({local = false, onProgress, nli = true} = {}) {
  if (models && (!nli || models.nli)) return models;
  const T = await import(TJS);
  if (local) { T.env.localModelPath = '/models-local/'; T.env.allowLocalModels = true; T.env.allowRemoteModels = false;
    T.env.backends.onnx.wasm.wasmPaths = location.origin + '/models-local/ort/'; }   // test mode, for networks that block the model servers
  const progress = p => onProgress && p.status === 'progress' && onProgress(p.file, p.progress);
  const ext = models?.ext || await T.pipeline('feature-extraction', MODELS.embed, {dtype: 'q8', progress_callback: progress});
  let tok = models?.tok, mod = models?.mod;
  if (nli && !mod) { tok = await T.AutoTokenizer.from_pretrained(MODELS.nli, {progress_callback: progress});
    mod = await T.AutoModelForSequenceClassification.from_pretrained(MODELS.nli, {dtype: 'q8', progress_callback: progress}); }
  const embed = async texts => (await ext(texts.map(x => 'query: ' + x), {pooling: 'mean', normalize: true})).tolist();
  const contradiction = mod ? async (a, b) => { const x = tok(a, {text_pair: b}); const {logits} = await mod(x);
    const v = Array.from(logits.data), mx = Math.max(...v), e = v.map(z => Math.exp(z - mx)), s = e.reduce((p, q) => p + q);
    const lab = mod.config.id2label; return e[Object.keys(lab).find(k => lab[k] === 'contradiction')] / s; } : null;
  models = {ext, tok, mod, embed, contradiction};
  return models;
}
const cos = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
let protoCache = null;
async function prototypes(m) {
  if (protoCache) return protoCache;
  const flat = TYPE_IDS.flatMap(id => TYPES[id].ex.map(e => ({id, e})));
  const v = await m.embed(flat.map(x => x.e));
  return (protoCache = flat.map((x, i) => ({...x, v: v[i]})));
}

// ---------- classify one sentence ----------
export const CFG = {typeMin: 0.85, typeMargin: 0.004, dupSim: 0.9, conflictMin: 0.7, nliTopical: 0.84, timeTolerance: 4};
// negation words drown the meaning of a short sentence ("nobody called the ambulance"), so the type is read from the
// sentence without them; whether it happened is decided separately by negated()
const stripNeg = t => NEG.reduce((x, re) => x.replace(new RegExp(re.source, 'g'), ' '), norm(t)).replace(/\s+/g, ' ').trim();
const forReading = t => { const c = norm(t).replace(CORRECTED_PLACE, ' '); return negated(t) ? stripNeg(c) : c; };
export async function classify(clauses, m) {
  const P = await prototypes(m), V = await m.embed(clauses.map(c => forReading(c.text)));
  return clauses.map((c, k) => {
    const best = {};
    for (const p of P) { const s = cos(V[k], p.v); if (!(p.id in best) || s > best[p.id]) best[p.id] = s; }
    const ranked = Object.entries(best).sort((a, b) => b[1] - a[1]);
    const [top, s1] = ranked[0], s2 = ranked[1][1];
    return {...c, v: V[k], type: s1 >= CFG.typeMin && s1 - s2 >= CFG.typeMargin ? top : null, score: +s1.toFixed(3), runnerUp: ranked[1][0]};
  });
}

// ---------- the whole reconstruction ----------
// reports: [{id:'W1', who:'Mariam', role:'visitor', text, submitted: 'HH:MM'}]; twin: {name, landmarks:[{id,names,verified,...}], access:[...]}
export async function reconstruct(reports, twin, m, {useNli = true, classify: customClassify = null} = {}) {
  const t0 = performance.now();
  const toMin = s => { const [h, mm] = String(s || '').split(':').map(Number); return Number.isFinite(h) ? h * 60 + (mm || 0) : null; };
  let clauses = reports.flatMap(segment);
  clauses = customClassify ? customClassify(clauses) : await classify(clauses, m);   // the baseline passes a keyword classifier
  // per sentence: time, certainty, negation, landmarks
  const sub = Object.fromEntries(reports.map(r => [r.id, toMin(r.submitted)]));
  const last = {};
  for (const c of clauses) {
    const ts = times(c.text, sub[c.witness] ?? 24 * 60);
    const clock = ts.find(x => x.kind === 'clock'), rel = ts.find(x => x.kind !== 'clock');
    c.time = clock ? {min: clock.min, certainty: clock.approx ? 'approximate' : 'stated', raw: clock.raw}
      : rel && rel.kind === 'ago' && sub[c.witness] != null ? {min: sub[c.witness] - rel.offset, certainty: 'estimated', raw: rel.raw}
      : rel && rel.kind === 'after' && last[c.witness]?.time ? {min: last[c.witness].time.min + rel.offset, certainty: 'estimated', raw: rel.raw}
      : null;
    c.certainty = certainty(c.text);
    c.negated = c.type && TYPES[c.type].action ? negated(c.text) : false;
    c.landmarks = landmarksIn(c.text, twin);
    if (!c.type && c.landmarks.length) c.type = 'location';
    c.after = last[c.witness]?.id || null;       // the witness told it after this sentence
    last[c.witness] = c;
  }
  const typed = clauses.filter(c => c.type);

  // merge the same event told by different witnesses; keep negated statements separate
  const events = [];
  for (const c of typed) {
    const same = events.find(e => e.type === c.type && e.negated === c.negated && !e.sources.some(s => s.witness === c.witness)
      && (cos(e.sources[0].v, c.v) >= CFG.dupSim || (e.type !== 'location' && (!e.time || !c.time || Math.abs(e.time.min - c.time.min) <= CFG.timeTolerance))
          || (e.type === 'location' && c.landmarks.some(l => e.landmarks.includes(l)))));
    if (same) { same.sources.push(c); if (!same.time && c.time) same.time = c.time; c.landmarks.forEach(l => same.landmarks.includes(l) || same.landmarks.push(l)); }
    else events.push({id: 'E' + (events.length + 1), type: c.type, negated: c.negated, time: c.time, landmarks: [...c.landmarks], sources: [c]});
  }

  // disagreements: kept visible, never resolved
  const conflicts = [];
  const byType = t => events.filter(e => e.type === t);
  for (const t of TYPE_IDS) {
    const es = byType(t), pos = es.filter(e => !e.negated), neg = es.filter(e => e.negated);
    for (const a of pos) for (const b of neg) conflicts.push({kind: 'did_or_did_not', type: t, a: a.sources.map(s => s.id), b: b.sources.map(s => s.id)});
    const timed = pos.filter(e => e.time);
    for (let i = 0; i < timed.length; i++) for (let j = i + 1; j < timed.length; j++)
      if (Math.abs(timed[i].time.min - timed[j].time.min) > CFG.timeTolerance) conflicts.push({kind: 'time', type: t, a: timed[i].sources.map(s => s.id), b: timed[j].sources.map(s => s.id), values: [fmtMin(timed[i].time.min), fmtMin(timed[j].time.min)]});
  }
  // where it happened: different named landmarks from different witnesses
  const placeClaims = typed.filter(c => c.landmarks.length && ['location', 'found', 'collapsed'].includes(c.type));
  for (let i = 0; i < placeClaims.length; i++) for (let j = i + 1; j < placeClaims.length; j++) {
    const a = placeClaims[i], b = placeClaims[j];
    if (a.witness !== b.witness && !a.landmarks.some(l => b.landmarks.includes(l)) && !conflicts.some(c => c.kind === 'place' && c.a.includes(a.id) && c.b.includes(b.id)))
      conflicts.push({kind: 'place', type: 'location', a: [a.id], b: [b.id], values: [a.landmarks.join('/'), b.landmarks.join('/')]});
  }
  // statements that contradict each other in meaning (model), between witnesses, on the same topic
  if (useNli && m.contradiction) {
    for (let i = 0; i < typed.length; i++) for (let j = i + 1; j < typed.length; j++) {
      const a = typed[i], b = typed[j];
      if (a.witness === b.witness || cos(a.v, b.v) < CFG.nliTopical) continue;
      if (conflicts.some(c => (c.a.includes(a.id) && c.b.includes(b.id)) || (c.a.includes(b.id) && c.b.includes(a.id)))) continue;
      const p = Math.max(await m.contradiction(a.text, b.text), await m.contradiction(b.text, a.text));
      if (p >= CFG.conflictMin) conflicts.push({kind: 'statement', type: a.type === b.type ? a.type : null, a: [a.id], b: [b.id], p: +p.toFixed(2)});
    }
  }

  // order: stated times first; untimed events follow the sentence the witness told before them
  const timeline = [...events].sort((a, b) => {
    const ta = a.time?.min, tb = b.time?.min;
    if (ta != null && tb != null) return ta - tb;
    const anchor = e => { let c = e.sources[0]; while (c && !c.time) c = clauses.find(x => x.id === c.after); return c?.time?.min ?? Infinity; };
    const aa = ta ?? anchor(a) + 0.5, bb = tb ?? anchor(b) + 0.5;
    return aa - bb || a.sources[0].i - b.sources[0].i;
  });

  // what a handover still needs (logistics only, never clinical)
  const pos = t => events.some(e => e.type === t && !e.negated);
  const missing = [];
  if (!events.some(e => e.landmarks.length)) missing.push('exact_place');
  if (!events.some(e => ['found', 'collapsed'].includes(e.type) && e.time)) missing.push('time_first_noticed');
  if (!pos('called_998')) missing.push('call_998_unconfirmed');
  else if (!events.some(e => e.type === 'called_998' && !e.negated && e.time)) missing.push('time_998_called');
  if (!pos('guided') && !(twin?.access || []).some(a => a.verified)) missing.push('access_route');
  if (!events.some(e => e.type === 'moved' || e.type === 'guided') && !reports.some(r => /with (him|her)|معه|معاه|معها/.test(norm(r.text)))) missing.push('who_is_with_them');

  const ms = Math.round(performance.now() - t0);
  return {clauses, events, conflicts, timeline, missing, ms, untyped: clauses.filter(c => !c.type)};
}

// ---------- the handover: composed only from the records above, each line with its sources ----------
const MISSING_TXT = {
  exact_place: ['Exact place not named by any witness', 'ما حد حدد المكان بالضبط'],
  time_first_noticed: ['Time it was first noticed is unknown', 'وقت ملاحظة الحالة غير معروف'],
  call_998_unconfirmed: ['No witness confirms that 998 was called', 'ما في شاهد يأكد إنهم اتصلوا على 998'],
  time_998_called: ['Time of the 998 call is unknown', 'وقت الاتصال على 998 غير معروف'],
  access_route: ['No verified access route on record', 'ما في طريق وصول موثّق'],
  who_is_with_them: ['Not stated who is with the person now', 'ما انذكر منو مع الشخص الحين'],
};
export function handover(r, reports, twin, lang = 'en') {
  const ar = lang === 'ar', L = (e, a) => (ar ? a : e);
  const who = id => { const w = reports.find(x => x.id === id); return w ? `${w.id}${w.who ? ' ' + w.who : ''}` : id; };
  const lmName = id => { const l = twin?.landmarks?.find(x => x.id === id); return l ? (ar ? l.names.find(n => /[؀-ۿ]/.test(n)) || l.names[0] : l.names[0]) : id; };
  const lines = [];
  lines.push({k: 'head', text: L('Information organised from witness statements. Not a diagnosis. Professional responders decide.', 'معلومات منظّمة من كلام الشهود. مب تشخيص. القرار للمسعفين.')});
  if (twin) {
    lines.push({k: 'place', text: `${L('Place', 'المكان')}: ${twin.name}`, src: []});
    for (const a of (twin.access || []).filter(a => a.verified)) lines.push({k: 'access', text: `${L('Verified access', 'مدخل موثّق')}: ${ar ? a.ar || a.en : a.en} (${L('checked by', 'تحقق منه')} ${a.verifiedBy}, ${a.verifiedOn})`, src: ['twin:' + a.id]});
  }
  for (const e of r.timeline) {
    const t = e.time ? `${e.time.certainty === 'stated' ? '' : '≈'}${fmtMin(e.time.min)}` : L('time ?', 'الوقت ؟');
    const what = (e.negated ? L('NOT ', 'ما ') : '') + (ar ? TYPES[e.type].ar : TYPES[e.type].en);
    const where = e.landmarks.length ? ` · ${e.landmarks.map(lmName).join(' / ')}` : '';
    const cert = [...new Set(e.sources.map(s => s.certainty))].filter(c => c !== 'direct');
    lines.push({k: 'event', text: `${t} · ${what}${where}${cert.length ? ' · ' + cert.map(c => L(c === 'hearsay' ? 'heard from others' : 'assumed', c === 'hearsay' ? 'سمعه من غيره' : 'ظن')).join(', ') : ''}`,
      src: e.sources.map(s => s.id), witnesses: [...new Set(e.sources.map(s => who(s.witness)))]});
  }
  for (const c of r.conflicts) lines.push({k: 'conflict', text: `${L('Witnesses disagree', 'الشهود مختلفين')}: ${c.kind === 'time' ? L('time', 'الوقت') + ' ' + c.values.join(' ≠ ') : c.kind === 'place' ? L('place', 'المكان') + ' ' + c.values.map(v => v.split('/').map(lmName).join('/')).join(' ≠ ') : c.kind === 'did_or_did_not' ? L('whether it happened', 'هل صار أو لا') : L('the statements contradict', 'الكلام متناقض')}${c.type ? ' · ' + (ar ? TYPES[c.type].ar : TYPES[c.type].en) : ''}`, src: [...c.a, ...c.b]});
  for (const k of r.missing) lines.push({k: 'missing', text: `${L('Unknown', 'غير معروف')}: ${MISSING_TXT[k][ar ? 1 : 0]}`, src: []});
  return lines;
}

// ---------- voice: Whisper base (Apache-2.0), loaded only when someone records a statement ----------
export const WHISPER = 'onnx-community/whisper-base';
let asr = null;
export async function transcribe(blob, {local = false, onProgress} = {}) {
  const T = await import(TJS);
  if (local) { T.env.localModelPath = '/models-local/'; T.env.allowLocalModels = true; T.env.allowRemoteModels = false; T.env.backends.onnx.wasm.wasmPaths = location.origin + '/models-local/ort/'; }
  if (!asr) asr = await T.pipeline('automatic-speech-recognition', WHISPER, {dtype: 'q8', progress_callback: p => onProgress && p.status === 'progress' && onProgress(p.file, p.progress)});
  const ac = new (window.AudioContext || window.webkitAudioContext)({sampleRate: 16000});
  const pcm = (await ac.decodeAudioData(await blob.arrayBuffer())).getChannelData(0);
  ac.close();
  const t0 = performance.now();
  const out = await asr(pcm, {task: 'transcribe', chunk_length_s: 30, stride_length_s: 5});   // the language is detected (Arabic or English)
  return {text: String(out.text || '').trim(), ms: Math.round(performance.now() - t0)};
}

// ---------- ذاكرة المكان: which of a place's approved lessons relate to what witnesses are reporting ----------
// Semantic retrieval with the same multilingual model; returns the lessons with their similarity, best first.
export async function relatedLessons(statements, notes, m, k = 3) {
  if (!notes.length || !statements.length) return [];
  const [q, ...v] = await m.embed([statements.join(' '), ...notes.map(n => n.text)]);
  return notes.map((n, i) => ({...n, sim: +cos(q, v[i]).toFixed(3)})).sort((a, b) => b.sim - a.sim).slice(0, k);
}
