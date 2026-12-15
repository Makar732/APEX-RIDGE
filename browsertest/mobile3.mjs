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
await page.evaluate(() => document.querySelector('#play').click());
await new Promise(r => setTimeout(r, 9000));
const speed0 = await page.evaluate(() => document.querySelector('#speed')?.textContent);
const boxes = await page.evaluate(() => {
  const b = {};
  for (const k of ['gas', 'right', 'brake', 'left']) {
    const r = document.querySelector(`[data-key="${k}"]`).getBoundingClientRect();
    b[k] = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }
  return b;
});
console.log('speed at rest =', speed0);
const cdp = await page.createCDPSession();
// Multitouch: gas + right steer held together
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: boxes.gas.x, y: boxes.gas.y, id: 1 }, { x: boxes.right.x, y: boxes.right.y, id: 2 }] });
await new Promise(r => setTimeout(r, 6000));
const speed1 = await page.evaluate(() => document.querySelector('#speed')?.textContent);
await page.screenshot({ path: '../shots/m4_multitouch.png', timeout: 120000 });
console.log('shot m4_multitouch gas+steer speed =', speed1);
// Add brake while gas held (third finger)
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: boxes.gas.x, y: boxes.gas.y, id: 1 }, { x: boxes.right.x, y: boxes.right.y, id: 2 }, { x: boxes.brake.x, y: boxes.brake.y, id: 3 }] });
await new Promise(r => setTimeout(r, 4000));
const speed2 = await page.evaluate(() => document.querySelector('#speed')?.textContent);
console.log('with brake (3 fingers) speed =', speed2);
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
