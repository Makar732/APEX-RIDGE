import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const url = process.argv[2] || 'http://127.0.0.1:8080/index.html';
const out = process.argv[3] || 'shot.png';
const wait = +(process.argv[4] || 9000);
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  executablePath: await chromium.executablePath(),
  headless: 'shell' in chromium ? chromium.headless : true,
  defaultViewport: { width: 1280, height: 720 },
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
await page.goto(url, { waitUntil: 'load', timeout: 60000 });
await new Promise(r => setTimeout(r, wait));
await page.screenshot({ path: out });
console.log('SHOT', out, 'errors:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
