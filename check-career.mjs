import assert from "node:assert/strict";
import {
  watch,
  pose,
  sample,
  payout,
  startCup,
  showroom,
  goalTimes,
  medal,
  pilots,
} from "./src/career.js";
import { load, fresh, save, resetSave } from "./src/save.js";
import { catalog, buy, settle, build } from "./src/economy.js";
import { balance as B } from "./src/balance.js";
import { driver } from "./feel-driver.mjs";
import { Vehicle, step } from "./src/physics.js";
import { useRoute, route } from "./src/routes.js";
import { Heat } from "./src/race.js";
const db = new Map();
globalThis.localStorage = {
  getItem: (k) => db.get(k),
  setItem: (k, v) => db.set(k, v),
  removeItem: (k) => db.delete(k),
};
let p = fresh();
p.credits = 7200;
p.races = 22;
p.best = { "0r": 161.87, "2f": 80.1 };
p.options = { ghost: false, assistMode: 2, master: 0.6 };
p.zone = 2;
p.colors[4] = 0;
p.daily = 180;
p.day = "test";
assert.equal(showroom(p).can[0].i, 5);
assert(buy(p, 5));
assert(!buy(p, 5));
assert.equal(p.credits, 1200);
assert(buy(p, 5, 0));
p.index = 5;
assert.equal(p.credits, 600);
const old = { ...p, version: 2 };
delete old.career;
save(old);
assert.deepEqual(load(), p);
save(load());
assert.deepEqual(load(), p);
resetSave();
assert.deepEqual(load(), fresh());
console.log("save v2→3 / shop / reset OK");
for (let z = 0; z < 3; z++)
  for (let i = 0; i < 7; i++) {
    let x = fresh();
    for (const [k, t] of goalTimes(z, i).entries()) {
      assert.equal(medal(x, z, i, t, []).prize, [200, 400, 800][k]);
      save(x);
      x = load();
      assert.equal(medal(x, z, i, t - 0.01, []).prize, 0);
    }
    assert.equal(x.credits, 1400);
    assert.equal(medal(fresh(), z, i, goalTimes(z, i)[2], []).prize, 1400);
  }
console.log("medals 21×3, repeated 0");
const mock = (place, passes = 4, impacts = 1) => {
  let r = {
    ...watch(0, 4),
    time: 100,
    level: 1,
    clean: 1,
    pushes: 1,
    score: 500,
    worst: 0.2,
    passes,
    impacts,
  };
  let o = pilots.map((name, id) => ({
    name,
    id,
    finish: 99.7 + (id - place + 2),
  }));
  o.splice(place - 1, 0, { player: true, finish: 100 });
  r.duels[0].hits = 2;
  return [r, o];
};
p = fresh();
let [r, o] = mock(2);
let a = payout(p, r, o);
assert.equal(a.goals[0].plus, 4);
assert.equal(a.goals[0].prize, 0);
assert.equal(a.goals[1].prize, 0);
assert(Math.abs(a.near - 0.3) < 1e-6);
assert.equal(a.more, 795);
save(p);
p = load();
[r, o] = mock(1, 5, 0);
a = payout(p, r, o);
assert.equal(a.goals[0].prize, 400);
assert.equal(a.goals[1].prize, 350);
assert.equal(a.rival.rev, 100);
assert.equal(a.rival.prize, 180);
assert.equal(a.rival.hits, 4);
assert.equal(p.career.active.length, 3);
let prev = JSON.stringify(p);
payout(p, r, o);
assert.equal(JSON.stringify(p), prev);
console.log("rival + goals", JSON.stringify(a));
let seen = new Set();
for (let i = 0; i < 80; i++) {
  [r, o] = mock(1, 5, 0);
  Object.assign(r, {
    zone: i % 3,
    level: 2,
    clean: 4,
    draft: 11,
    drift: 51,
    nitro: i % 2 ? 16 : 0,
  });
  let a = payout(p, r, o);
  for (const g of a.goals) if (g.prize) seen.add(g.id);
  save(p);
  p = load();
  assert.equal(new Set(p.career.active.map((x) => x.id)).size, 3);
}
assert.equal(seen.size, 15);
console.log("tasks", seen.size);
let avg = Object.values(B.career.tasks).reduce((n, v) => n + v[1], 0) / 15;
console.log("mean", avg);
for (const place of [2, 3, 0, 4])
  for (const plus of [0, 1, 2]) {
    console.log(
      "prices",
      place,
      plus,
      catalog
        .map(([cost]) => {
          let p = fresh();
          while (p.credits < cost) {
            settle(p, {
              race: true,
              level: 1,
              zone: 0,
              time: 180,
              place: place || 2 + (p.races % 2),
              score: 0,
              clean: 2,
              pushes: 0,
              worst: 0.1,
            });
            if (plus && !(p.races % 3)) p.credits += avg;
            if (plus === 2) {
              if (p.races <= 3) p.credits += 600;
              if (p.races > 1) p.credits += 60;
            }
          }
          return p.races;
        })
        .join(","),
    );
  }
for (let d of [1, 0, 2]) {
  p = fresh();
  let pts = [0, 0, 0, 0, 0, 0];
  for (let m = 0; m < 3; m++) {
    const seed = 82019 + 97843 * (m + d * 3);
    if (d === 1) startCup(p, d);
    useRoute(m);
    let v = new Vehicle(),
      h = new Heat(4, d, true, seed),
      drive = driver("keys", seed, m);
    v.laps = 3;
    v.reset(-19);
    v.x = -2;
    v.setup = build(4, undefined, m);
    h.match(v.setup);
    let r = { ...watch(m, 4, d === 1), level: d, worst: 0, next: 6 },
      before = p.credits,
      err = 0,
      frames = 0,
      traces = [[], [], []];
    for (let j = 0; j < 43200 && !v.done; j++) {
      let b = drive(v, h);
      h.input(v, b, step);
      v.boost = h.boost;
      if (v.time < 0.65 && b.gas) b.boost = true;
      v.tick(b, 1);
      h.tick(v, step);
      r.worst = Math.max(v.damage, r.worst);
      let z = v.z - r.lap * route.length;
      if (z >= 0)
        traces[r.lap].push([
          v.time - (r.from ?? v.time - step),
          z,
          v.x,
          v.heave,
        ]);
      sample(p, r, v, h, step, route.length);
    }
    assert.equal(r.next, 6);
    assert(v.done);
    assert.equal(r.lap, 3);
    Object.assign(r, {
      time: v.time,
      clean: h.clean,
      passes: h.passes,
      impacts: v.impacts,
      pushes: h.pushes,
      score: h.score + Math.floor(h.combo),
    });
    const order = h.results(v);
    let a = payout(p, r, order);
    assert.equal(p.credits - before, a.total);
    assert.equal(order.length, 6);
    assert(order.every((x) => x.finish > 0));
    let ids = order.map((x) => (x.player ? 5 : x.id));
    ids.forEach((id, i) => (pts[id] += [10, 8, 6, 4, 2, 1][i]));
    if (d === 1) {
      assert.deepEqual(a.cup.points, pts);
      assert.equal(
        a.cup.prize,
        m < 2 ? 0 : [3000, 2000, 1200, 500, 500, 500][a.cup.place - 1],
      );
    }
    save(p);
    assert.deepEqual(load(), p);
    p = load();
    const rec = p.career.records[m + ":4"];
    assert.equal(rec.time, Math.min(...r.lapTimes));
    for (let [t, z, x, y] of traces[r.lapTimes.indexOf(rec.time)])
      if (t < rec.time) {
        let [rz, rx, , ry] = pose(rec, t);
        err = Math.max(err, Math.hypot(z - rz, x - rx, y - ry));
        frames++;
      }
    assert(err < 0.55);
    console.log(
      "race",
      m,
      d,
      v.time.toFixed(3),
      r.place,
      ids.join(""),
      r.receipt.total,
      r.medals,
      a.extra,
      p.credits,
      "ghost",
      frames,
      err.toFixed(4),
      "cup",
      a.cup?.points.join(","),
      a.cup?.place,
      a.cup?.prize,
    );
  }
  if (d === 1) {
    assert.equal(p.career.cup, null);
    assert.equal(p.career.champ.points, pts[5]);
    console.log("record", p.career.champ, JSON.stringify(p.career.rivals));
  }
}
