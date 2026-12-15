// Regression: a 1-lap race must record exactly one finite lap time in
// stage.lapTimes (NaN here would corrupt the results screen).
import { step, Vehicle } from './src/physics.js';
import { Heat } from './src/race.js';
import { useRoute, route } from './src/routes.js';
import { build } from './src/economy.js';
import { fresh } from './src/save.js';
import { watch, sample } from './src/career.js';
import { format } from './src/fun.js';
import assert from 'node:assert/strict';
const db = new Map();
globalThis.localStorage = { getItem: (k) => db.get(k), setItem: (k, v) => db.set(k, v) };
useRoute(0);
const p = fresh();
const rules = format(1, 1, false);
for (const patched of [false, true]) {
  const origMin = Math.min;
  if (patched) Math.min = (...args) => (args.length ? origMin(...args) : Infinity);
  const sim = new Vehicle();
  sim.laps = 1;
  sim.setup = build(4);
  const heat = new Heat(4, 1, true, undefined, rules);
  heat.match(sim.setup, []);
  const stage = { format: rules, ...watch(0, 4, false), next: 0, paid: 0, worst: 0, count: 0, slow: 0, finish: 0 };
  for (let i = 0; i < 120 * 400 && !sim.done; i++) {
    sim.tick({ gas: true }, 2);
    heat.bots(step, sim);
    heat.tick(sim, step);
    sample(p, stage, sim, heat, step, route.length);
  }
  assert.equal(sim.done, true);
  assert.equal(stage.lapTimes.length, 1);
  assert(Number.isFinite(stage.lapTimes[0]) && stage.lapTimes[0] > 10);
  Math.min = origMin;
  console.error('lap', patched ? 'patched-min' : 'vanilla', stage.lapTimes[0].toFixed(2));
}
console.error('check-lapnan ok');
