import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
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
const shot = async (name, wait = 5000) => {
  await new Promise(r => setTimeout(r, wait));
  await page.screenshot({ path: '../shots/' + name + '.png' });
  console.log('shot', name);
};
await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => document.querySelector('#loading')?.hidden, { timeout: 120000 });
await page.evaluate(() => document.querySelector('#garage').click());
await shot('g1_garage', 12000);
await page.evaluate(() => document.querySelector('#next').click());
await shot('g2_garage_car2', 8000);
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
