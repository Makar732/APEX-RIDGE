import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: { width: 640, height: 360 },
});
const page = await browser.newPage();
await page.evaluateOnNewDocument(() => {
  const origMin = Math.min;
  Math.min = function (...args) {
    if (args.length === 0) return Infinity;
    if (args.length === 1) return args[0];
    return args[0] === 0.125 || args[0] === 0.1 ? origMin(15, args[1]) : origMin(...args);
  };
  const g = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    if (type === 'webgl2' || type === 'webgl') attrs = Object.assign({}, attrs, { preserveDrawingBuffer: true });
    return g.call(this, type, attrs);
  };
  localStorage.setItem('apex.progress', JSON.stringify({ version: 3, options: { q: 1, level: 0, assistMode: 2 }, hint: true, owned: [true, true, true, true, true, true, true], tune: [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]], colors: [0xff5408], career: {}, best: {}, form: [], unlocked: [], credits: 100000, index: 0, zone: 0 }));
});
await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => document.querySelector('#loading')?.hidden, { timeout: 120000 });
await page.evaluate(() => { document.querySelector('#race').click(); });
await new Promise(r => setTimeout(r, 3500));
await page.evaluate(() => document.querySelector('#play').click());
await new Promise(r => setTimeout(r, 5000));
await page.keyboard.down('KeyW');
const out = await page.evaluate(() => new Promise(res => {
  const canvas = document.querySelector('canvas');
  const sizes = [];
  let n = 0;
  const grab = () => {
    const u = canvas.toDataURL('image/jpeg', 0.72);
    sizes.push(u.length);
    if (++n < 8) setTimeout(grab, 1200); else res(sizes);
  };
  grab();
}));
await page.keyboard.up('KeyW');
console.log('frame dataURL sizes:', out.join(', '));
await browser.close();
