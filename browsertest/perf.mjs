import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: { width: 960, height: 540 },
  protocolTimeout: 300000,
});
for (const q of [0, 1, 2]) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.evaluateOnNewDocument((q) => {
    const origMin = Math.min;
    Math.min = function (...args) {
      if (args.length === 0) return Infinity;
      if (args.length === 1) return args[0];
      return args[0] === 0.125 || args[0] === 0.1 ? origMin(1, args[1]) : origMin(...args);
    };
    localStorage.setItem('apex.progress', JSON.stringify({ version: 3, options: { q, level: 0, assistMode: 2, fps: true }, hint: true, owned: [true, true, true, true, true, true, true], tune: [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]], colors: [0xff5408], career: {}, best: {}, form: [], unlocked: [], credits: 100000, index: 0, zone: 0 }));
  }, q);
  await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => document.querySelector('#loading')?.hidden, { timeout: 120000 });
  const gpu = await page.evaluate(() => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'n/a';
  });
  await page.evaluate(() => document.querySelector('#play').click());
  await new Promise(r => setTimeout(r, 30000));
  const stats = await page.evaluate(() => document.querySelector('#frameStats')?.textContent);
  const mem = await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1);
  console.log(`Q=${q} GPU=${gpu} JSheapMB=${mem} STATS=${JSON.stringify(stats)} errors=${errors.length}`);
  if (q === 1) await page.screenshot({ path: '../shots/perf_med.png', timeout: 120000 });
  await page.close();
}
await browser.close();
