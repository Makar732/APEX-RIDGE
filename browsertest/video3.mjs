import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: { width: 800, height: 450 },
  protocolTimeout: 600000,
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.evaluateOnNewDocument(() => {
  const origMin = Math.min;
  Math.min = function (...args) {
    if (args.length === 0) return Infinity;
    if (args.length === 1) return args[0];
    return args[0] === 0.125 || args[0] === 0.1 ? origMin(0.45, args[1]) : origMin(...args);
  };
  localStorage.setItem('apex.progress', JSON.stringify({ version: 3, options: { q: 1, level: 0, laps: 3, bots: 3, assistMode: 2 }, hint: true, owned: [true, true, true, true, true, true, true], tune: [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]], colors: [0xff5408], career: {}, best: {}, form: [], unlocked: [], credits: 100000, index: 0, zone: 0 }));
});
await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => document.querySelector('#loading')?.hidden, { timeout: 120000 });
await page.evaluate(() => { document.querySelector('#race').click(); });
await new Promise(r => setTimeout(r, 3500));
await page.evaluate(() => document.querySelector('#play').click());
await page.keyboard.down('KeyW');
mkdirSync('frames2', { recursive: true });
for (let i = 0; i < 36; i++) {
  const done = await page.evaluate(() => !!document.querySelector('#wheel'));
  if (done) { console.log('reached finish at frame', i); break; }
  await page.screenshot({ path: `frames2/f${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 72, timeout: 120000 });
  if (i % 6 === 0) console.log('frame', i);
}
await page.keyboard.up('KeyW');
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
await browser.close();

const { GIFEncoder, quantize, applyPalette } = (await import('gifenc')).default;
const jpeg = (await import('jpeg-js')).default;
const files = readdirSync('frames2').filter(f => f.endsWith('.jpg')).sort();
const gif = GIFEncoder();
for (const f of files) {
  const raw = jpeg.decode(readFileSync('frames2/' + f), { useTArray: true });
  const palette = quantize(raw.data, 256);
  const index = applyPalette(raw.data, palette);
  gif.writeFrame(index, raw.width, raw.height, { palette, delay: 350 });
}
gif.finish();
writeFileSync('../shots/gameplay.gif', gif.bytes());
console.log('GIF frames', files.length, 'bytes', gif.bytes().length);
