import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  executablePath: await chromium.executablePath(),
  headless: true,
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) errors.push('console: ' + m.text()); });
await page.evaluateOnNewDocument(() => {
  const origMin = Math.min;
  Math.min = function (...args) {
    if (args.length === 0) return Infinity;
    if (args.length === 1) return args[0];
    return args[0] === 0.125 || args[0] === 0.1 ? origMin(1, args[1]) : origMin(...args);
  };
  localStorage.setItem('apex.progress', JSON.stringify({ version: 3, options: { q: 1, level: 0, assistMode: 2, padScale: 1, padFlip: false }, hint: true, owned: [true, true, true, true, true, true, true], tune: [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]], colors: [0xff5408], career: {}, best: {}, form: [], unlocked: [], credits: 100000, index: 0, zone: 0 }));
});
await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => document.querySelector('#loading')?.hidden, { timeout: 120000 });
await page.screenshot({ path: '../shots/m1_menu.png', timeout: 120000 });
console.log('shot m1_menu');
await page.evaluate(() => document.querySelector('#garage').click());
await new Promise(r => setTimeout(r, 9000));
await page.screenshot({ path: '../shots/m2_garage.png', timeout: 120000 });
console.log('shot m2_garage');
await page.evaluate(() => { document.querySelector('#back').click(); });
await new Promise(r => setTimeout(r, 6000));
await page.screenshot({ path: '../shots/m3_trackmap.png', timeout: 120000 });
console.log('shot m3_trackmap');
// Start free drive
await page.evaluate(() => { document.querySelector('#free')?.click(); document.querySelector('#play').click(); });
await new Promise(r => setTimeout(r, 8000));
// Multitouch: gas + right steer
const boxes = await page.evaluate(() => {
  const g = document.querySelector('[data-key="gas"]').getBoundingClientRect();
  const r = document.querySelector('[data-key="right"]').getBoundingClientRect();
  const b = document.querySelector('[data-key="brake"]').getBoundingClientRect();
  return { gas: { x: g.x + g.width / 2, y: g.y + g.height / 2 }, right: { x: r.x + r.width / 2, y: r.y + r.height / 2 }, brake: { x: b.x + b.width / 2, y: b.y + b.height / 2 } };
});
console.log('buttons', JSON.stringify(boxes));
const cdp = await page.createCDPSession();
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: boxes.gas.x, y: boxes.gas.y, id: 1 }, { x: boxes.right.x, y: boxes.right.y, id: 2 }] });
await new Promise(r => setTimeout(r, 2500));
await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: boxes.gas.x, y: boxes.gas.y, id: 1 }, { x: boxes.right.x, y: boxes.right.y, id: 2 }] });
await new Promise(r => setTimeout(r, 4500));
const speed1 = await page.evaluate(() => document.querySelector('#meter')?.textContent);
await page.screenshot({ path: '../shots/m4_multitouch.png', timeout: 120000 });
console.log('shot m4_multitouch speed=', speed1);
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
// Touch settings: padScale + padSide
await page.evaluate(() => document.querySelector('#set').click());
await new Promise(r => setTimeout(r, 1500));
await page.evaluate(() => { document.querySelector('#padScale').click(); document.querySelector('#padSide').click(); });
await new Promise(r => setTimeout(r, 800));
const padInfo = await page.evaluate(() => ({
  scale: getComputedStyle(document.documentElement).getPropertyValue('--touch-scale'),
  flip: document.body.classList.contains('touch-flip'),
}));
console.log('padInfo', JSON.stringify(padInfo));
await page.screenshot({ path: '../shots/m5_padsettings.png', timeout: 120000 });
console.log('shot m5_padsettings');
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
