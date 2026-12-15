import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
// Flow shooter: enters the garage studio and captures states.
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
await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 120000 });
await new Promise(r => setTimeout(r, 14000));
await page.click('#garage');
await new Promise(r => setTimeout(r, 9000));
await shot('r2_garage');
// orbit drag to inspect
await page.mouse.move(480, 300); await page.mouse.down();
await page.mouse.move(660, 270, { steps: 12 }); await page.mouse.up();
await new Promise(r => setTimeout(r, 2500));
await shot('r2_garage_orbit');
// switch car
await page.click('#next');
await new Promise(r => setTimeout(r, 4500));
await shot('r2_garage_car2');
console.log('errors:', errors.length ? errors.slice(0, 8).join(' | ') : 'none');
await browser.close();
