import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: { width: 480, height: 270 },
});
const page = await browser.newPage();
const logs = [];
page.on('console', m => logs.push(m.text()));
await page.evaluateOnNewDocument(() => {
  const origMin = Math.min;
  Math.min = (a, b, ...r) => (a === 0.125 || a === 0.1 ? origMin(15, b) : origMin(a, b, ...r));
  const op = Array.prototype.push;
  Array.prototype.push = function (...a) {
    if (a.some(x => typeof x === 'number' && isNaN(x))) console.log('NANPUSH ' + a.join(',') + ' STACK ' + new Error().stack.replaceAll('\n', ' | ').slice(0, 500));
    return op.apply(this, a);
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
for (let i = 0; i < 60 && !finished; i++) {
  await new Promise(r => setTimeout(r, 3000));
  finished = await page.evaluate(() => !!document.querySelector('#wheel'));
}
await page.keyboard.up('KeyW');
console.log('finished=' + finished);
console.log(logs.filter(l => l.includes('NANPUSH') || l.includes('lap')).slice(0, 10).join('\n') || 'no nan pushes');
await page.evaluate(() => document.querySelector('#skipWheel')?.click());
await new Promise(r => setTimeout(r, 3000));
const txt = await page.evaluate(() => document.querySelector('#panel')?.textContent?.slice(0, 500));
console.log('PANEL:', txt);
await browser.close();
