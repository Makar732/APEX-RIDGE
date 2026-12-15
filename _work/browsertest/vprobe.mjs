import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  executablePath: await chromium.executablePath(),
  headless: true,
});
const page = await browser.newPage();
await page.goto('http://127.0.0.1:8080/_work/browsertest/blank.html', { waitUntil: 'load' });
const out = await page.evaluate(async () => {
  const types = ['video/webm', 'video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/x-matroska;codecs=avc1'];
  const support = types.map(t => t + '=' + MediaRecorder.isTypeSupported(t));
  // synthetic canvas test
  const c = document.createElement('canvas'); c.width = 160; c.height = 90;
  const ctx = c.getContext('2d');
  let n = 0;
  const draw = () => { ctx.fillStyle = n++ % 2 ? 'red' : 'blue'; ctx.fillRect(0, 0, 160, 90); requestAnimationFrame(draw); };
  draw();
  const stream = c.captureStream(25);
  const chunks = [];
  let rec;
  try {
    rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8' });
  } catch (e) {
    return { support, error: 'ctor: ' + e.message };
  }
  rec.ondataavailable = e => chunks.push(e.data.size);
  await new Promise(res => { rec.onstop = res; rec.start(); setTimeout(() => rec.stop(), 3000); });
  return { support, chunks, state: rec.state };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();
