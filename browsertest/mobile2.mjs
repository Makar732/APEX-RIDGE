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
  localStorage.setItem('apex.progress', JSON.stringify({ version: 3, options: { q: 1, level: 0, assistMode: 2, padScale: 1, padFlip: false }, hint: true, owned: [true, true, true, true, true, true, true], tune: [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]], colors: [0xff5408], career: {}, best: {}, form: [], unlocked: [], credits: 100000, index: 0, zone: 0 }));
});
await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => document.querySelector('#loading')?.hidden, { timeout: 120000 });
await page.evaluate(() => document.querySelector('#settings').click());
await new Promise(r => setTimeout(r, 1500));
await page.screenshot({ path: '../shots/m5_settings.png', timeout: 120000 });
console.log('shot m5_settings');
await page.evaluate(() => { document.querySelector('#padScale').click(); document.querySelector('#padScale').click(); document.querySelector('#padSide').click(); });
await new Promise(r => setTimeout(r, 800));
const padInfo = await page.evaluate(() => ({
  scale: getComputedStyle(document.documentElement).getPropertyValue('--touch-scale'),
  flip: document.body.classList.contains('touch-flip'),
  persisted: JSON.parse(localStorage.getItem('apex.progress')).options.padScale,
  persistedFlip: JSON.parse(localStorage.getItem('apex.progress')).options.padFlip,
}));
console.log('padInfo', JSON.stringify(padInfo));
await page.screenshot({ path: '../shots/m6_padsettings.png', timeout: 120000 });
console.log('shot m6_padsettings');
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
