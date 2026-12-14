// Publish a voice that a keeper exported ("Send to the Athar team"), after the team has checked consent.
//   node scripts/publish-voice.mjs path/to/athar-voice-XXXX.json
// Writes the audio to voices/<id>.<ext> and adds the place and the voice to voices/voices.json.
import {readFileSync, writeFileSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = process.argv[2];
if (!file) { console.error('Usage: node scripts/publish-voice.mjs <exported voice .json>'); process.exit(1); }
const pack = JSON.parse(readFileSync(file, 'utf8'));
if (pack.kind !== 'athar-voice' || !pack.voice || !pack.place) { console.error('This is not an exported Athar voice.'); process.exit(1); }
if (!pack.voice.consent) { console.error('This voice has no consent recorded. Not publishing.'); process.exit(1); }
if (!/^[\w-]{4,20}$/.test(pack.voice.id) || !/^[\w-]{4,20}$/.test(pack.place.id)) { console.error('Unexpected id format.'); process.exit(1); }

const regPath = join(root, 'voices', 'voices.json');
const reg = JSON.parse(readFileSync(regPath, 'utf8'));
const {source, ...voice} = pack.voice;
if (pack.audio) {
  const m = /^data:(audio\/[\w.+-]+)(?:;[^,]*)?;base64,(.+)$/.exec(pack.audio);
  if (!m) { console.error('The audio is not a base64 audio data URL.'); process.exit(1); }
  const ext = m[1].includes('mp4') ? 'm4a' : m[1].includes('ogg') ? 'ogg' : 'webm';
  writeFileSync(join(root, 'voices', `${voice.id}.${ext}`), Buffer.from(m[2], 'base64'));
  voice.audio = `voices/${voice.id}.${ext}`;
}
delete voice.hasAudio; voice.hasAudio = !!voice.audio;
const {source: _s, ...place} = pack.place;
reg.places = reg.places.filter(p => p.id !== place.id).concat(place);
reg.voices = reg.voices.filter(v => v.id !== voice.id).concat(voice);
writeFileSync(regPath, JSON.stringify(reg, null, 2) + '\n');
console.log(`Published "${voice.title}" by ${voice.speaker} at ${place.name}.`);
