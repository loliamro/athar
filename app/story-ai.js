// The story matcher: which piece of النصف الآخر fits a person, and which of their people's moments touch their story.
// It runs on the phone with the same open model as the Missing Minutes (multilingual-e5-small, MIT), so a person's
// photos, notes and visits are never sent anywhere to be read. Only the result (a piece, and a one-line reason the
// person can see and change) goes to the server, and only if they accept it.
// It does not write the story. The story is written by people (app/story-text.js); the model chooses and connects.
import {loadModels} from './emergency/mm.js';

// What each piece is about, in the words people actually use when they share a moment. English and Arabic.
export const PROTO = {
  navigator: ['the sea, the corniche and the harbour at sunset', 'boats, fishing and the coast at Mirfa', 'a walk by the water in Abu Dhabi',
              'البحر والكورنيش والميناء عند الغروب', 'القوارب والصيد وساحل المرفأ', 'مشي على البحر في أبوظبي'],
  weaver:    ['sadu weaving, crafts and patterns made by hand', 'an artisan workshop, colours and threads', 'a market stall with handmade things',
              'السدو والحرف والنقوش اليدوية', 'ورشة حرفي وألوان وخيوط', 'بسطة في السوق فيها أشياء مصنوعة باليد'],
  farmer:    ['date palms, the harvest and a farm in Liwa', 'fresh dates, the farmer and the palm I adopted', 'an oasis with water and shade under the palms',
              'نخيل التمر والحصاد ومزرعة في ليوا', 'رطب طازج والمزارع والنخلة التي تبنيتها', 'واحة فيها ماء وظل تحت النخيل'],
  falconer:  ['falcons, the desert and the dunes at Moreeb', 'camping in the sand, the night sky and a fire', 'a fort on a hill and the view over the dunes',
              'الصقور والصحراء وكثبان مريب', 'مخيم في الرمل وسماء الليل ونار', 'حصن على تلة وإطلالة على الكثبان'],
};
const cos = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
let protoV = null, M = null;

export async function ready({local = false, onProgress} = {}) {
  M = M || await loadModels({local, onProgress, nli: false});
  if (!protoV) {
    const flat = Object.entries(PROTO).flatMap(([role, l]) => l.map(t => ({role, t})));
    const v = await M.embed(flat.map(x => x.t));
    protoV = flat.map((x, i) => ({...x, v: v[i]}));
  }
  return M;
}

// experiences: [{text, source, when}] from this phone (visits, own posts and moments, notes they allowed, an adopted palm)
// returns {role, scores, because: the experience that decided it, margin, sure}
export async function matchPiece(experiences, opts) {
  await ready(opts);
  const ex = experiences.filter(e => e.text && e.text.trim()).slice(0, 60);
  if (!ex.length) return null;
  const v = await M.embed(ex.map(e => e.text));
  const roles = Object.keys(PROTO), per = {}, best = {};
  for (const r of roles) {
    const pv = protoV.filter(p => p.role === r);
    // how close each experience is to this piece: its best match among the piece's descriptions
    const sims = v.map((e, i) => ({i, s: Math.max(...pv.map(p => cos(e, p.v)))})).sort((a, b) => b.s - a.s);
    const top = sims.slice(0, 3);
    per[r] = top.reduce((s, x) => s + x.s, 0) / top.length;
    best[r] = ex[sims[0].i];
  }
  const ranked = roles.slice().sort((a, b) => per[b] - per[a]);
  const margin = per[ranked[0]] - per[ranked[1]];
  return {role: ranked[0], scores: Object.fromEntries(ranked.map(r => [r, +per[r].toFixed(3)])), because: best[ranked[0]],
    margin: +margin.toFixed(3), sure: margin >= 0.01, ranked};
}

// Which of the moments my people sent me touch the story I am in right now. Each moment is compared with the
// pieces I hold; a connection is offered (never applied) only when it is clearly closer than the rest.
export async function connections(pieceTexts, moments, opts, min = 0.84) {
  if (!pieceTexts.length || !moments.length) return [];
  await ready(opts);
  const [pv, mv] = await Promise.all([M.embed(pieceTexts), M.embed(moments.map(m => m.text))]);
  return moments.map((m, i) => {
    const s = pv.map((p, j) => ({j, s: cos(p, mv[i])})).sort((a, b) => b.s - a.s)[0];
    return {...m, sim: +s.s.toFixed(3), piece: s.j};
  }).filter(x => x.sim >= min).sort((a, b) => b.sim - a.sim).slice(0, 2);
}
