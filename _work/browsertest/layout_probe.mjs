import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  executablePath: await chromium.executablePath(),
  headless: true, protocolTimeout: 600000,
  defaultViewport: { width: 960, height: 540 },
});
const page = await browser.newPage();
await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 120000 });
await new Promise(r => setTimeout(r, 13000));
await page.click('#showRoutes');
await new Promise(r => setTimeout(r, 3000));
const info = await page.evaluate(() => {
  const sel = ['#trackSelect', '.track-select-head', '#mapWrap', '.track-select-foot', '.track-detail', '#trackArt', '.track-detail-copy', '#trackName', '#trackSelectTitle'];
  return sel.map(s => {
    const el = document.querySelector(s);
    if (!el) return s + ' MISSING';
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return `${s} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} display=${cs.display} z=${cs.zIndex} vis=${cs.visibility} text=${(el.textContent || '').slice(0, 24)}`;
  });
});
console.log(info.join('\n'));
const extra = await page.evaluate(() => {
  const t = document.querySelector('#trackSelect'), cs = getComputedStyle(t);
  const pts = [[100,60],[480,420],[100,430]];
  return ['opacity='+cs.opacity, 'transform='+cs.transform, 'anim='+cs.animationName,
    ...pts.map(([x,y]) => { const el = document.elementFromPoint(x,y); return `at ${x},${y}: ${el ? el.tagName+'.'+el.className : 'null'}`; })].join(' | ');
});
console.log(extra);
const canv = await page.evaluate(() => {
  return [...document.querySelectorAll('canvas')].map(c => {
    const r = c.getBoundingClientRect();
    return `${c.id||'(anon)'} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} pe=${getComputedStyle(c).pointerEvents}`;
  }).join(' | ') + ' || topAt(100,60)=' + (document.elementFromPoint(100,60)?.id || document.elementFromPoint(100,60)?.className);
});
console.log(canv);
await page.screenshot({ path: '/home/user/APEX-RIDGE/_work/shots/r2_probe.png', timeout: 120000 });
await browser.close();
