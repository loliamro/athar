// Athar: check a scanned Seal on the server, then record a verified visit.
// Deploy: npx supabase functions deploy seal --project-ref <ref> --use-api
// The service role key comes from the function's own environment and is never sent to any phone.
// Checks, in order: the caller is signed in; the code is an Athar Seal (ATHAR1|place|window|lat|lon[|bonus|dropEnd]|sig);
// the place is registered and its public key verifies the ECDSA P-256 signature; the 30-second window is current
// (one window of clock skew); at most 20 visits per person per 10 minutes. One visit per person, place and window.
// Limit: a live code can be relayed to someone elsewhere within its window, so a visit means "saw the live code in time".
import {createClient} from 'npm:@supabase/supabase-js@2';

const WINDOW_MS = 30_000, MAX_SKEW = 1;
const cors = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS'};
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), {status, headers: {...cors, 'content-type': 'application/json'}});
const b64u = (s: string) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
const season = (d: Date) => { const m = Number(new Intl.DateTimeFormat('en', {month: 'numeric', timeZone: 'Asia/Dubai'}).format(d)) - 1;
  return [11, 0, 1].includes(m) ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'; };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', {headers: cors});
  if (req.method !== 'POST') return reply(405, {error: 'POST only'});
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {auth: {persistSession: false}});
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const {data: u} = await admin.auth.getUser(jwt);
  if (!u?.user) return reply(401, {error: 'signin', why: 'Sign in first.'});
  let code = '';
  try { code = String((await req.json()).code || '').trim(); } catch { /* empty */ }
  const p = code.split('|');
  if (p[0] !== 'ATHAR1' || (p.length !== 6 && p.length !== 8)) return reply(400, {error: 'notseal', why: 'This is not an Athar Seal.'});
  const placeId = p[1], win = Number(p[2]), sig = p[p.length - 1], body = p.slice(0, -1).join('|');
  const {data: place} = await admin.from('places').select('id,name,name_ar,pub,region,kind,menu').eq('id', placeId).maybeSingle();
  if (!place) return reply(404, {error: 'unknown', why: 'This place is not on Athar yet.'});
  let ok = false;
  try {
    const key = await crypto.subtle.importKey('raw', b64u(place.pub), {name: 'ECDSA', namedCurve: 'P-256'}, false, ['verify']);
    ok = await crypto.subtle.verify({name: 'ECDSA', hash: 'SHA-256'}, key, b64u(sig), new TextEncoder().encode(body));
  } catch { ok = false; }
  if (!ok) return reply(403, {error: 'badsig', why: 'The code was not made by this place.'});
  if (!Number.isFinite(win) || Math.abs(Math.floor(Date.now() / WINDOW_MS) - win) > MAX_SKEW) return reply(403, {error: 'expired', why: 'This code has expired. Scan the live code on their screen.'});
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const {count} = await admin.from('visits').select('id', {count: 'exact', head: true}).eq('user_id', u.user.id).gte('created_at', since);
  if ((count || 0) >= 20) return reply(429, {error: 'slow', why: 'Too many scans. Try again in a few minutes.'});
  const s = season(new Date());
  const ins = await admin.from('visits').upsert({user_id: u.user.id, place_id: placeId, win, season: s}, {onConflict: 'user_id,place_id,win', ignoreDuplicates: true}).select('id').maybeSingle();
  if (ins.error) return reply(500, {error: 'db', why: 'Could not record the visit.'});
  const {pub: _pub, ...safe} = place;
  return reply(200, {ok: true, place: {...safe, pub: place.pub}, season: s});
});
