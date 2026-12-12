// Athar: validate a scanned Seal on the server and open a visit session.
// Deploy:  supabase functions deploy validate-seal
// The function uses the service role key from the function's own environment (never shipped to the app).
//
// Checks, in order:
//   1. the caller is signed in (anonymous visitors are fine)
//   2. the code is an Athar Seal: ATHAR1|placeId|window|lat|lon[|bonus|dropEnd]|sig
//   3. the place exists, and its registered public key verifies the ECDSA P-256 signature
//   4. the code's 30-second window is current (one window of clock skew allowed)
//   5. rate limit: at most 12 visits per participant per 10 minutes
//   6. replay: one visit per participant per place per window (unique index)
// Limit: a live code can be relayed to someone elsewhere within its window. A visit means the participant saw the
// place's live code in time; verified places (checked in person by the Athar team) carry more trust.
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const WINDOW_MS = 30_000, MAX_SKEW = 1;
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const b64u = (s: string) => {
  s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
};
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), {status, headers: {...cors, 'content-type': 'application/json'}});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', {headers: cors});
  if (req.method !== 'POST') return reply(405, {error: 'POST only'});

  const url = Deno.env.get('SUPABASE_URL')!, service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const admin = createClient(url, service, {auth: {persistSession: false}});
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const {data: who, error: authErr} = await admin.auth.getUser(jwt);
  if (authErr || !who?.user) return reply(401, {error: 'sign in first'});
  const uid = who.user.id;

  let code = '';
  try { code = String((await req.json()).code || '').trim(); } catch { return reply(400, {error: 'send {"code": "..."}'}); }
  const p = code.split('|');
  if (p[0] !== 'ATHAR1' || (p.length !== 6 && p.length !== 8)) return reply(400, {error: 'not an Athar Seal'});
  const placeId = p[1], win = Number(p[2]), sig = p[p.length - 1], body = p.slice(0, -1).join('|');

  const {data: place} = await admin.from('places').select('id,name_en,name_ar,public_key,verified').eq('id', placeId).maybeSingle();
  if (!place) return reply(404, {error: 'this place is not on Athar'});

  let ok = false;
  try {
    const key = await crypto.subtle.importKey('raw', b64u(place.public_key), {name: 'ECDSA', namedCurve: 'P-256'}, false, ['verify']);
    ok = await crypto.subtle.verify({name: 'ECDSA', hash: 'SHA-256'}, key, b64u(sig), new TextEncoder().encode(body));
  } catch { ok = false; }
  if (!ok) return reply(403, {error: 'signature does not match this place'});
  if (!Number.isFinite(win) || Math.abs(Math.floor(Date.now() / WINDOW_MS) - win) > MAX_SKEW) return reply(410, {error: 'this code has expired: scan the live code'});

  await admin.from('participants').upsert({id: uid}, {onConflict: 'id', ignoreDuplicates: true});
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const {count} = await admin.from('visits').select('id', {count: 'exact', head: true}).eq('participant_id', uid).gte('created_at', since);
  if ((count ?? 0) >= 12) return reply(429, {error: 'too many scans: wait a few minutes'});

  const {data: visit, error} = await admin.from('visits')
    .insert({participant_id: uid, place_id: place.id, seal_window: win, place_verified: place.verified})
    .select('id,created_at').single();
  if (error) {
    if (error.code === '23505') return reply(409, {error: 'this code was already used: wait for the next one'});
    return reply(500, {error: 'could not record the visit'});
  }
  return reply(200, {visit_id: visit.id, started_at: visit.created_at, place: {id: place.id, name_en: place.name_en, name_ar: place.name_ar, verified: place.verified}});
});
