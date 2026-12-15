import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const BASE = 'http://127.0.0.1:8080/game/index.html';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: { width: 1280, height: 720 },
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) errors.push('console: ' + m.text()); });
const shot = async (name, wait = 4500) => {
  await new Promise(r => setTimeout(r, wait));
  await page.screenshot({ path: '../shots/' + name + '.png' });
  console.log('shot', name);
};
const click = async (sel) => {
  await page.evaluate(s => document.querySelector(s)?.click(), sel);
};
await page.goto(BASE, { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => document.querySelector('#loading')?.hidden, { timeout: 120000 });
await shot('01_menu', 3500);
// Garage / studio
await click('#garage');
await shot('02_garage', 7000);
// cycle cars
await click('#next'); await shot('03_garage_car2', 5500);
await click('#next'); await shot('04_garage_car3', 5500);
// track picker
await click('#back');
await shot('05_after_back', 3500);
await click('#showRoutes');
await shot('06_trackmap', 3500);
await page.evaluate(() => document.querySelectorAll('.track-card')[1].click());
await shot('07_trackmap_forest', 3500);
await page.evaluate(() => document.querySelectorAll('.track-card')[2].click());
await shot('08_trackmap_city', 3500);
await page.evaluate(() => document.querySelectorAll('.track-card')[0].click());
await click('#closeTracks');
await shot('09_menu_pass', 3500);
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
