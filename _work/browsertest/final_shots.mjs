import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  executablePath: await chromium.executablePath(),
  headless: true, protocolTimeout: 600000,
});
const wait = (ms) => new Promise(r => setTimeout(r, ms));
// 1) Mobile portrait map screen
{
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 120000 });
  await wait(13000);
  await page.screenshot({ path: '/home/user/APEX-RIDGE/_work/shots/m7_menu.png', timeout: 120000 });
  await page.tap('#showRoutes');
  await wait(6000);
  await page.screenshot({ path: '/home/user/APEX-RIDGE/_work/shots/m8_map.png', timeout: 120000 });
  await page.tap('.map-pin[data-zone="2"]');
  await wait(4000);
  await page.screenshot({ path: '/home/user/APEX-RIDGE/_work/shots/m9_map_city.png', timeout: 120000 });
  console.log('mobile shots done');
  await page.close();
}
// 2) Tunnel approach on the pass (auto drive until ~800 m)
{
  const page = await browser.newPage();
  await page.setViewport({ width: 960, height: 540 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:8080/game/index.html', { waitUntil: 'load', timeout: 120000 });
  await wait(12000);
  await page.evaluate(() => document.querySelectorAll('.routes button')[0].click());
  await wait(5000);
  await page.evaluate(() => document.querySelector('#auto').click());
  await wait(42000);
  await page.screenshot({ path: '/home/user/APEX-RIDGE/_work/shots/r2_tunnel.png', timeout: 120000 });
  await wait(9000);
  await page.screenshot({ path: '/home/user/APEX-RIDGE/_work/shots/r2_tunnel2.png', timeout: 120000 });
  console.log('tunnel shots done, errors:', errors.length ? errors.slice(0, 4).join('|') : 'none');
  await page.close();
}
await browser.close();
