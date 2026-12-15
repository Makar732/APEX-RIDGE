import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const out = process.argv[2] || '/home/user/APEX-RIDGE/_work/shots';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  executablePath: await chromium.executablePath(),
  headless: true,
  protocolTimeout: 600000,
  defaultViewport: { width: 960, height: 540 },
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const shot = async (name) => { await page.screenshot({ path: `${out}/${name}.png`, timeout: 120000 }); console.log('shot', name); };
const wait = (ms) => new Promise(r => setTimeout(r, ms));
await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 120000 });
await wait(14000);
await shot('r2_menu2');
await page.click('#showRoutes');
await wait(6000);
await shot('r2_map');
await page.click('.map-pin[data-zone="1"]');
await wait(4500);
await shot('r2_map_forest');
await page.click('.map-pin[data-zone="2"]');
await wait(4500);
await shot('r2_map_city');
console.log('errors:', errors.length ? errors.slice(0, 8).join(' | ') : 'none');
await browser.close();
