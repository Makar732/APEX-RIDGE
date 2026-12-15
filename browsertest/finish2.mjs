import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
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
  localStorage.setItem('apex.progress', JSON.stringify({ version: 3, options: { q: 0, level: 0, laps: 1, bots: 1, assistMode: 2 }, hint: true, owned: [true, true, true, true, true, true, true], tune: [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]], colors: [0xff5408,0x1680ff,0xecf2f6,0xffbb00,0xd30c24,0x1680ff,0xecf2f6], career: {}, best: {}, form: [], unlocked: [], credits: 100000, index: 0, zone: 0 }));
});
await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => document.querySelector('#loading')?.hidden, { timeout: 120000 });
await page.evaluate(() => { document.querySelector('#race').click(); });
await new Promise(r => setTimeout(r, 3500));
await page.evaluate(() => document.querySelector('#play').click());
await new Promise(r => setTimeout(r, 4000));
await page.keyboard.down('KeyW');
let finished = false;
for (let i = 0; i < 80 && !finished; i++) {
  await new Promise(r => setTimeout(r, 3000));
  finished = await page.evaluate(() => !!document.querySelector('#wheel'));
}
await page.keyboard.up('KeyW');
console.log('finished=' + finished);
await page.evaluate(() => document.querySelector('#skipWheel')?.click());
await new Promise(r => setTimeout(r, 3000));
const txt = await page.evaluate(() => document.querySelector('#panel')?.textContent?.slice(0, 400));
console.log('PANEL:', txt);
await page.screenshot({ path: '../shots/f3_results.png', timeout: 120000 });
console.log('shot f3_results');
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
