// Build the game's music beds from the 7 original chosic.com MP3s.
// Originals are NEVER modified: each processed loop is written separately
// into game/audio/. Loop recipe: slice [start,end] -> fold the last CF seconds
// into the first (equal-power) -> RMS-normalise -> lamejs 160 kbps.
import { readFileSync, readdirSync, writeFileSync } from 'fs';
import { MPEGDecoder } from 'mpg123-decoder';
import * as lamejs from '@breezystack/lamejs';

const CF = 2.0; // crossfade seconds at the loop seam
const TARGET_RMS = 0.115;

// name: output id | src: file in _work/music_originals | [start,end] seconds
const PLAN = [
  { name: 'music_menu',    src: 'Hitman',                                    start: 56,  end: 150 },
  { name: 'music_garage',  src: 'Dragon-Castle',                             start: 26,  end: 112 },
  { name: 'music_pass',    src: 'Thunder-Unison',                            start: 88,  end: 180 },
  { name: 'music_forest',  src: 'punch-deck-brazilian-street-fight',         start: 158, end: 222 },
  { name: 'music_city',    src: 'yoitrax-warrior',                           start: 64,  end: 124 },
  { name: 'music_event',   src: 'arthur-vyncke-cherry-metal',                start: 100, end: 180 },
  { name: 'music_results', src: 'Samurai-Sake-Showdown',                     start: 12,  end: 62 },
];

const origDir = new URL('../music_originals/', import.meta.url);
const outDir = new URL('../../game/audio/', import.meta.url);
const files = readdirSync(origDir);
const cache = new Map();

async function decode(prefix) {
  if (cache.has(prefix)) return cache.get(prefix);
  const f = files.find((x) => x.startsWith(prefix) && x.endsWith('.mp3'));
  if (!f) throw new Error('no source for ' + prefix);
  const dec = new MPEGDecoder();
  await dec.ready;
  const { channelData, sampleRate } = dec.decode(new Uint8Array(readFileSync(new URL(f, origDir))));
  dec.free();
  const data = { ch: channelData.map((c) => Float32Array.from(c)), sr: sampleRate, file: f };
  cache.set(prefix, data);
  return data;
}

function rmsOf(a, b, ch) {
  let s = 0, n = 0;
  for (const c of ch) for (let i = a; i < b; i++) { s += c[i] * c[i]; n++; }
  return Math.sqrt(s / Math.max(1, n));
}

for (const p of PLAN) {
  const { ch, sr, file } = await decode(p.src);
  const n = ch[0].length;
  let s = Math.floor(p.start * sr), e = Math.min(n, Math.floor(p.end * sr));
  const cf = Math.floor(CF * sr);
  const len = e - s - cf;
  const out = ch.map(() => new Float32Array(len));
  for (let c = 0; c < ch.length; c++) {
    const src = ch[c];
    for (let i = 0; i < len; i++) out[c][i] = src[s + i];
    // fold the tail over the head with equal-power gains
    for (let j = 0; j < cf; j++) {
      const x = j / cf, g1 = Math.sqrt(1 - x), g2 = Math.sqrt(x);
      out[c][j] = src[s + j] * g1 + src[e - cf + j] * g2;
    }
  }
  // normalise on RMS (perceived loudness), keep headroom
  const rms = rmsOf(0, len, out);
  const k = TARGET_RMS / Math.max(1e-6, rms);
  let peak = 0;
  for (const c of out) for (let i = 0; i < len; i++) { c[i] *= k; const v = Math.abs(c[i]); if (v > peak) peak = v; }
  const scale = peak > 0.95 ? 0.95 / peak : 1;
  if (scale < 1) for (const c of out) for (let i = 0; i < len; i++) c[i] *= scale;

  // lamejs wants 16-bit interleaved
  const mp3 = new lamejs.Mp3Encoder(out.length, sr, 160);
  const block = 1152, chunks = [];
  const l = new Int16Array(block), r = out.length > 1 ? new Int16Array(block) : null;
  for (let i = 0; i < len; i += block) {
    const m = Math.min(block, len - i);
    for (let j = 0; j < m; j++) {
      l[j] = Math.max(-32768, Math.min(32767, out[0][i + j] * 32767));
      if (r) r[j] = Math.max(-32768, Math.min(32767, out[1][i + j] * 32767));
    }
    const buf = mp3.encodeBuffer(l.subarray(0, m), r ? r.subarray(0, m) : undefined);
    if (buf.length) chunks.push(Buffer.from(buf));
  }
  const tail = mp3.flush();
  if (tail.length) chunks.push(Buffer.from(tail));
  const outName = p.name + '.mp3';
  writeFileSync(new URL(outName, outDir), Buffer.concat(chunks));
  console.log(`${outName}  <- ${file}  [${p.start}-${p.end}s] loop=${(len / sr).toFixed(1)}s rms=${(rms * k * scale).toFixed(4)} peak=${(peak * scale).toFixed(3)} bytes=${Buffer.concat(chunks).length}`);
}
console.log('done');
