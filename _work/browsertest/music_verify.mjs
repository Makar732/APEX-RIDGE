import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  executablePath: await chromium.executablePath(),
  headless: true, protocolTimeout: 600000,
  defaultViewport: { width: 640, height: 400 },
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 120000 });
await new Promise(r => setTimeout(r, 9000));
const out = await page.evaluate(async () => {
  const c = new AudioContext();
  const ids = ['music_menu', 'music_garage', 'music_pass', 'music_forest', 'music_city', 'music_event', 'music_results'];
  const res = [];
  for (const id of ids) {
    try {
      const r = await fetch('audio/' + id + '.mp3');
      const buf = await c.decodeAudioData(await r.arrayBuffer());
      const d = buf.getChannelData(0);
      let s = 0; for (let i = 0; i < d.length; i += 97) s += d[i] * d[i];
      res.push(`${id}: ${buf.duration.toFixed(1)}s ${r.status} rms=${Math.sqrt(s / (d.length / 97)).toFixed(3)}`);
    } catch (e) { res.push(`${id}: FAIL ${e.message}`); }
  }
  await c.close();
  return res.join(' | ');
});
console.log(out);
console.log('errors:', errors.length ? errors.slice(0, 5).join(' | ') : 'none');
await browser.close();
