import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [main, layout, build] = await Promise.all([
  readFile(new URL('./src/main.js', import.meta.url), 'utf8'),
  readFile(new URL('./src/layout.html', import.meta.url), 'utf8'),
  readFile(new URL('./game/index.html', import.meta.url), 'utf8'),
]);

const routes = ['Закатный перевал', 'Лесное ралли', 'Ночной город'];
const cars = ['Strada GT', 'Kuro RS', 'Ravine X', 'Vetra 84', 'Lume 62', 'Rivvo 27', 'Aeris E'];

assert.match(layout, /id="trackSelect"[^>]*role="dialog"[^>]*aria-modal="true"/,
  'route picker must be exposed as a modal dialog');
assert.equal((layout.match(/<button data-num="0[1-3]">/g) ?? []).length, 3,
  'main screen must retain exactly three route choices');
assert.equal((main.match(/\{eyebrow:\[/g) ?? []).length, 3,
  'route picker copy must have one entry per standalone route');
for (const route of routes) assert.ok(main.includes(route), `missing route name: ${route}`);
for (const car of cars) assert.ok(main.includes(car) || (await readFile(new URL('./src/auto.js', import.meta.url), 'utf8')).includes(car),
  `missing vehicle name: ${car}`);

assert.match(main, /trackCards\.querySelectorAll\('\.track-card'\)[\s\S]*?card\.onclick=\(\)=>routeButtons\[i\]\.click\(\)/,
  'route cards must use the existing route-selection path');
assert.ok(main.includes("$('#driveTrack').onclick=()=>{closeTrackPicker();$('#play').click()};"),
  'confirmation must leave the picker and use the existing race start button');
assert.match(main, /e\.key==='Escape'[\s\S]*?closeTrackPicker\(\)/,
  'Escape must close the route picker');
assert.match(main, /e\.key!=='Tab'[\s\S]*?trackPicker\.querySelectorAll\('button:not\(\[disabled\]\)/,
  'keyboard focus must remain within the modal');
assert.match(main, /trackReturnFocus[\s\S]*?target\.focus\(\{preventScroll:true\}\)/,
  'closing the picker must restore keyboard focus');
assert.match(layout, /@media\(max-width:760px\)[\s\S]*?\.track-grid\{grid-template-columns:1fr/,
  'route cards must stack on narrow screens');
assert.match(layout, /prefers-reduced-motion:reduce[\s\S]*?\.track-select/,
  'route picker must respect reduced-motion preferences');
assert.ok(build.includes('id="trackSelect"'), 'generated web build must include route picker markup');
assert.ok(main.includes('ВЫБЕРИ ЛОКАЦИЮ') && build.includes('SELECT A STAGE') && build.includes('trackControls'),
  'source and generated build must contain localized route-picker labels');

console.log('UI smoke assertions passed: 7 cars, 3 routes, modal focus handling, responsive layout, reduced motion, generated web build.');
