import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: { width: 960, height: 540 },
});
const errors = [];
const shot = async (page, name) => {
  for (let k = 0; k < 3; k++) {
    try { await page.screenshot({ path: '../shots/' + name + '.png', timeout: 170000 }); console.log('shot', name); return; }
    catch (e) { console.log('retry', name, k); }
  }
};
for (const [zone, tag] of [[0, 'pass'], [1, 'forest'], [2, 'city']]) {
  const page = await browser.newPage();
  page.on('pageerror', e => errors.push(`[${tag}] pageerror: ` + e.message));
  page.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(`[${tag}] console: ` + m.text()); });
  await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => document.querySelector('#loading')?.hidden, { timeout: 120000 });
  await page.evaluate(z => document.querySelectorAll('.routes button')[z].click(), zone);
  await new Promise(r => setTimeout(r, 5000));
  await page.evaluate(() => document.querySelector('#auto').click());
  await new Promise(r => setTimeout(r, 15000));
  await shot(page, `r1_${tag}`);
  await new Promise(r => setTimeout(r, 10000));
  await shot(page, `r2_${tag}`);
  await page.close();
}
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
