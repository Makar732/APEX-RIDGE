import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { writeFileSync, mkdirSync } from 'fs';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  executablePath: await chromium.executablePath(),
  headless: true,
});
const page = await browser.newPage();
page.on('pageerror', e => console.log('pageerror', e.message));
await page.goto('http://127.0.0.1:8080/_work/browsertest/blank.html', { waitUntil: 'load' });
const results = await page.evaluate(async () => {
  const { musicSynth } = await import('/src/music.js');
  const SR = 44100, DUR = 10;
  function wav(samples) {
    const n = samples.length, buf = new DataView(new ArrayBuffer(44 + n * 2));
    const w4 = (o, v) => buf.setUint32(o, v, true), w2 = (o, v) => buf.setUint16(o, v, true);
    buf.setUint8(0, 82); buf.setUint8(1, 73); buf.setUint8(2, 70); buf.setUint8(3, 70);
    w4(4, 36 + n * 2); buf.setUint8(8, 87); buf.setUint8(9, 65); buf.setUint8(10, 86); buf.setUint8(11, 69);
    buf.setUint8(12, 102); buf.setUint8(13, 109); buf.setUint8(14, 116); buf.setUint8(15, 32);
    w4(16, 16); w2(20, 1); w2(22, 1); w4(24, SR); w4(28, SR * 2); w2(32, 2); w2(34, 16);
    buf.setUint8(36, 100); buf.setUint8(37, 97); buf.setUint8(38, 116); buf.setUint8(39, 97);
    w4(40, n * 2);
    for (let i = 0; i < n; i++) buf.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))), true);
    let s = ''; const bytes = new Uint8Array(buf.buffer);
    for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(s);
  }
  const out = [];
  for (const id of ['music_menu', 'music_pass', 'music_forest', 'music_city']) {
    const ctx = new OfflineAudioContext(1, SR * DUR, SR);
    const dest = ctx.createGain(); dest.gain.value = 1; dest.connect(ctx.destination);
    const s = musicSynth(dest);
    s.theme(id); s.intensity(id === 'music_menu' ? 0.2 : 0.75); s.fade(1, 0.001);
    s._pump(DUR);
    const rendered = await ctx.startRendering();
    const data = rendered.getChannelData(0);
    let sum = 0, peak = 0;
    for (let i = 0; i < data.length; i++) { sum += data[i] * data[i]; peak = Math.max(peak, Math.abs(data[i])); }
    out.push({ id, rms: Math.sqrt(sum / data.length), peak, wav: wav(data) });
  }
  return out;
});
mkdirSync('../audio_preview', { recursive: true });
for (const r of results) {
  writeFileSync(`../audio_preview/${r.id}.wav`, Buffer.from(r.wav, 'base64'));
  console.log(r.id, 'rms=' + r.rms.toFixed(4), 'peak=' + r.peak.toFixed(3), r.rms > 0.002 && r.peak < 0.999 ? 'PASS' : 'FAIL');
}
await browser.close();
