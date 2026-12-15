import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
// Robust visual-check shooter: 960x540, long timeouts, error log.
const url = process.argv[2] || 'http://127.0.0.1:8080/game/index.html';
const out = process.argv[3] || '/tmp/shot.png';
const wait = +(process.argv[4] || 14000);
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
await page.goto(url, { waitUntil: 'load', timeout: 120000 });
await new Promise(r => setTimeout(r, wait));
await page.screenshot({ path: out, timeout: 120000 });
console.log('SHOT', out, 'errors:', errors.length ? errors.slice(0, 6).join(' | ') : 'none');
await browser.close();
