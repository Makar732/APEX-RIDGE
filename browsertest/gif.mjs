import { readFileSync, readdirSync, writeFileSync } from 'fs';
const dir = process.env.FRAMES || 'frames';
const { GIFEncoder, quantize, applyPalette } = (await import('gifenc')).default;
const jpeg = (await import('jpeg-js')).default;
const files = readdirSync(dir).filter(f => f.endsWith('.jpg')).sort();
const gif = GIFEncoder();
for (const f of files) {
  const raw = jpeg.decode(readFileSync(dir + '/' + f), { useTArray: true });
  const palette = quantize(raw.data, 256);
  const index = applyPalette(raw.data, palette);
  gif.writeFrame(index, raw.width, raw.height, { palette, delay: +(process.env.DELAY || 350) });
}
gif.finish();
writeFileSync('../shots/gameplay.gif', gif.bytes());
console.log('GIF frames', files.length, 'bytes', gif.bytes().length);
