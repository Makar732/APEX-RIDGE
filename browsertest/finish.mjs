import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: { width: 480, height: 270 },
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) errors.push('console: ' + m.text()); });
await page.evaluateOnNewDocument(() => {
  // Test-only: let each rendered frame advance up to 15 s of simulation so a full
  // race can complete under software rendering. Physics still steps at fixed dt.
  const origMin = Math.min;
  Math.min = (a, b, ...r) => (a === 0.125 || a === 0.1 ? origMin(15, b) : origMin(a, b, ...r));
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
for (let i = 0; i < 240 && !finished; i++) {
  await new Promise(r => setTimeout(r, 4000));
  finished = await page.evaluate(() => !!document.querySelector('#wheel'));
  if (i % 6 === 0) {
    const hud = await page.evaluate(() => document.querySelector('#rank')?.textContent?.slice(0, 60) || '');
    console.log('t=' + (i * 4) + 's', finished ? 'FINISHED' : hud);
  }
}
await page.keyboard.up('KeyW');
await page.screenshot({ path: '../shots/f2_finish.png', timeout: 120000 });
console.log('shot f2_finish', 'finished=' + finished);
if (finished) {
  await page.evaluate(() => document.querySelector('#skipWheel')?.click());
  await new Promise(r => setTimeout(r, 3500));
}
await page.screenshot({ path: '../shots/f3_results.png', timeout: 120000 });
console.log('shot f3_results');
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
