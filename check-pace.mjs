import { step, Vehicle } from "./src/physics.js";
import { Heat } from "./src/race.js";
import { route, useRoute } from "./src/routes.js";
import { build } from "./src/economy.js";
import { fresh, load, save } from "./src/save.js";
import { targets, reference, record } from "./src/pace.js";
import { contact } from "./src/contact.js";
import { driver } from "./feel-driver.mjs";
import assert from "node:assert/strict";
const fixed = (x) => +x.toFixed(3),
  eq = (a, b) => assert(Math.abs(a - b) < 1e-6),
  db = new Map();
globalThis.localStorage = {
  getItem: (k) => db.get(k),
  setItem: (k, v) => db.set(k, v),
};
let p = fresh();
delete p.form;
p.credits = 7421;
p.career.rivals.NIKA.up = 4;
p.career.records["0:4"] = { rank: 3, time: 66, path: [0, 1, 2, 3, 4, 5] };
save(p);
p = load();
assert.equal(p.credits, 7421);
assert.equal(p.career.rivals.NIKA.up, 4);
assert.equal(p.form.length, 0);
assert.equal(p.career.records["0:4"].rank, 3);
const L = build(4),
  K = build(1),
  T = build(1, [3, 3, 3, 3]);
for (let time of [190, 216, 210, 214, 205, 213]) {
  const r = { time, zone: 0, paceSetup: L };
  record(p, r);
  record(p, r);
  save(p);
  assert.deepEqual(p, load());
  p = load();
}
assert.deepEqual(
  p.form.map((r) => r.time),
  [216, 210, 214, 205, 213],
);
for (let d = 0; d < 3; d++) {
  let factor = [1.06, 1.01, 0.98][d],
    t = targets(0, L, d, p.form);
  eq(t.leader, 205 * factor);
  let better = targets(0, K, d, p.form);
  eq(
    better.leader,
    (205 * factor * (1 + reference(0, K) / reference(0, L))) / 2,
  );
  let faster = targets(0, T, d, p.form);
  eq(
    better.leader - faster.leader,
    (reference(0, K) - reference(0, T)) * t.skill * factor * 0.5,
  );
  console.error(
    "targets",
    d,
    ...[t.leader, better.leader, faster.leader].map(fixed),
  );
}
let multi = [
  { time: 200, car: 4, lv: L.lv, zone: 1 },
  { time: 210, car: 4, lv: L.lv, zone: 0 },
];
eq(targets(0, L, 1, multi).leader, 212.1);
useRoute(0);
let a = new Heat(4, 1, true, 19265),
  b = new Heat(4, 1, true, 19265);
a.match(L, p.form);
b.match(L, p.form);
let snapshot = a.ai.map((x) => x.target);
for (let j = 0; j < 120 * 35; j++) {
  a.bots(step, null);
  b.bots(step, { x: -3, z: -19, speed: 0 });
}
assert.deepEqual(
  a.ai.map((x) => x.z),
  b.ai.map((x) => x.z),
);
a.match(T, []);
assert.deepEqual(
  snapshot,
  a.ai.map((x) => x.target),
);
let delta = [];
for (const i of [1, 4, 2]) {
  let v = new Vehicle();
  v.setup = build(i);
  let other = { mass: 1380, x: 0, z: -4.3, v: 13, vx: 0, spin: 0 };
  contact(other, v, step);
  delta.push(fixed(v.speed));
}
assert(delta[0] > delta[1] && delta[1] > delta[2]);
console.error("hit", delta);
const series = process.argv.includes("--series");
for (let m = 0; m < 3; m++) {
  const history = fresh();
  useRoute(m);
  for (let d = series ? 2 : 0; d < 3; d++)
    for (let j = 0; j < (series ? 7 : 4); j++) {
      const seed = 82019 + 97843 * (m + d * 3 + j * 9),
        car = series ? (j ? 1 : 4) : j === 3 ? 1 : 4,
        mode = series ? "calibrate" : ["keys", "keys", "ideal", "calibrate"][j],
        setup = build(car, undefined, m),
        hist = j
          ? [
              {
                zone: m,
                car: 4,
                lv: L.lv,
                time: reference(m, L) * (j === 1 ? 1.09 : 1),
              },
            ]
          : [];
      const h = new Heat(car, d, true, seed),
        v = new Vehicle(),
        drive = driver(mode, seed, m);
      v.laps = 3;
      v.reset(-19);
      v.x = -2;
      v.setup = setup;
      h.match(setup, series ? history.form : hist);
      const goals = [...h.plan.goals];
      for (let n = 0; n < 120 * 400 && !v.done; n++) {
        let input = drive(v, h);
        h.input(v, input, step);
        v.boost = h.boost;
        if (v.time < 0.65 && input.gas) input.boost = true;
        v.tick(input, 1);
        h.tick(v, step);
      }
      assert(v.done);
      if (series) record(history, { zone: m, time: v.time, paceSetup: setup });
      const order = h.results(v);
      assert.deepEqual(goals, h.plan.goals);
      const ai = h.ai
        .slice()
        .sort((a, b) => a.slot - b.slot)
        .map((a) => {
          assert(a.finish > 0);
          eq(a.target, goals[a.slot]);
          return [
            a.name,
            a.car,
            fixed(a.target),
            fixed(a.finish),
            fixed((a.finish / a.target - 1) * 100),
            fixed(a.minimum),
            a.errors,
          ];
        });
      console.log(
        JSON.stringify({
          m,
          d,
          j,
          seed,
          car,
          tune: 0,
          request: fixed(h.plan.requested),
          time: fixed(v.time),
          rank: order.findIndex((x) => x.player) + 1,
          hits: v.impacts,
          contacts: h.contacts,
          ai,
        }),
      );
    }
}
