// Decode the 7 chosic.com MP3s and print an energy/tempo profile per track
// so loop segments can be chosen on data, not guesses.
import { readFileSync, readdirSync } from 'fs';
import { MPEGDecoder } from 'mpg123-decoder';

const dir = new URL('../../_work/music_originals/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.mp3')).sort();
for (const f of files) {
  const dec = new MPEGDecoder();
  await dec.ready;
  const bytes = readFileSync(new URL(f, dir));
  const { channelData, samplesDecoded, sampleRate } = dec.decode(new Uint8Array(bytes));
  dec.free();
  const n = samplesDecoded, sr = sampleRate, ch = channelData.length;
  const dur = n / sr;
  // mono envelope in 2s windows
  const win = Math.floor(sr * 2), wins = Math.floor(n / win);
  const env = [];
  let peak = 0, sum2 = 0;
  for (let w = 0; w < wins; w++) {
    let s = 0, s2 = 0;
    for (let c = 0; c < ch; c++) {
      const a = channelData[c];
      for (let i = w * win; i < (w + 1) * win; i += 4) { s2 += a[i] * a[i]; }
    }
    const rms = Math.sqrt(s2 / (win / 4) / ch);
    env.push(rms);
    sum2 += s2;
    if (rms > peak) peak = rms;
  }
  const gRms = Math.sqrt(sum2 / (n / 4) / ch);
  // quietest 2s windows after the intro (loop-point candidates)
  const ranked = env.map((v, w) => [v, w * 2]).filter(([, t]) => t >= 8 && t <= dur - 12).sort((a, b) => a[0] - b[0]).slice(0, 6);
  console.log(`\n== ${f}`);
  console.log(`   dur=${dur.toFixed(1)}s sr=${sr} ch=${ch} peak=${peak.toFixed(3)} rms=${gRms.toFixed(4)}`);
  console.log('   quiet windows(s): ' + ranked.map(([v, t]) => `${t}@${v.toFixed(3)}`).join(' '));
  console.log('   env(2s): ' + env.map((v) => (v * 100 | 0).toString(16).padStart(2, '0')).join(' '));
}
