import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: { width: 640, height: 400 },
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) errors.push('console: ' + m.text()); });
await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => document.querySelector('#loading')?.hidden, { timeout: 120000 });
// unlock audio with a click, then start auto drive and probe the audio graph
await page.mouse.click(320, 200);
await new Promise(r => setTimeout(r, 1500));
await page.evaluate(() => document.querySelector('#auto').click());
await new Promise(r => setTimeout(r, 9000));
const probe = await page.evaluate(() => {
  const ctxs = [];
  const orig = window.AudioContext;
  // find running context via existing instances is not possible; report what we can
  return { haveCtx: typeof orig === 'function', state: 'n/a' };
});
console.log('probe', JSON.stringify(probe));
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
