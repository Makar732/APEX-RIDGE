import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { writeFileSync } from 'fs';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: { width: 640, height: 360 },
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) errors.push('console: ' + m.text()); });
await page.evaluateOnNewDocument(() => {
  const origMin = Math.min;
  Math.min = function (...args) {
    if (args.length === 0) return Infinity;
    if (args.length === 1) return args[0];
    return args[0] === 0.125 || args[0] === 0.1 ? origMin(15, args[1]) : origMin(...args);
  };
  localStorage.setItem('apex.progress', JSON.stringify({ version: 3, options: { q: 1, level: 0, laps: 3, bots: 3, assistMode: 2 }, hint: true, owned: [true, true, true, true, true, true, true], tune: [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]], colors: [0xff5408,0x1680ff,0xecf2f6,0xffbb00,0xd30c24,0x1680ff,0xecf2f6], career: {}, best: {}, form: [], unlocked: [], credits: 100000, index: 0, zone: 0 }));
});
await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => document.querySelector('#loading')?.hidden, { timeout: 120000 });
await page.evaluate(() => { document.querySelector('#race').click(); });
await new Promise(r => setTimeout(r, 3500));
await page.evaluate(() => document.querySelector('#play').click());
await new Promise(r => setTimeout(r, 5000));
await page.keyboard.down('KeyW');
await new Promise(r => setTimeout(r, 8000));
// Record the live canvas for 30 seconds
await page.evaluate(() => new Promise(res => {
  const canvas = document.querySelector('canvas');
  const stream = canvas.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 2500000 });
  const chunks = [];
  rec.ondataavailable = e => chunks.push(e.data);
  rec.onstop = () => {
    const blob = new Blob(chunks, { type: 'video/webm' });
    const fr = new FileReader();
    fr.onload = () => { window.__videoB64 = fr.result.split(',')[1]; res(); };
    fr.readAsDataURL(blob);
  };
  rec.start();
  setTimeout(() => rec.stop(), 30000);
}));
await page.keyboard.up('KeyW');
const b64 = await page.evaluate(() => window.__videoB64);
writeFileSync('../shots/gameplay.webm', Buffer.from(b64, 'base64'));
console.log('video bytes', Buffer.from(b64, 'base64').length);
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
