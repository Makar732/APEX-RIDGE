import { balance as B } from "./balance.js";
import { build, catalog } from "./economy.js";
import refs from "../medals.json" with { type: "json" };
import trace from "../pace.json" with { type: "json" };
import { route, bend, ford } from "./routes.js";
const P = B.pace,
  gold = B.career.reference || refs;
const { min, max, sqrt, floor, abs } = Math;
// Сравниваем финиши, не лучшие круги. Поправка на старт общая.
export function reference(z, s) {
  const [engine, tyres, nitro, weight] = s.lv;
  const gain =
    engine * P.tune[0] +
    tyres * P.tune[1] +
    nitro * P.tune[2] +
    weight * P.tune[3];
  return 3 * gold[z][s.i] * (1 - gain) + P.launch;
}
export function targets(z, s, d, history = []) {
  // Лучший результат окна переносим на текущую трассу вместе с его комплектацией.
  let previous = build(B.start, undefined, z),
    skill = Infinity;
  for (const entry of history.slice(-5)) {
    const spec = build(entry.car, entry.lv, entry.zone);
    const ratio = entry.time / reference(entry.zone, spec);
    if (ratio < skill) {
      skill = ratio;
      previous = spec;
    }
  }
  const base = reference(z, previous),
    car = reference(z, s);
  if (!Number.isFinite(skill)) skill = P.first[z] / P.level[1] / base;
  // При переходе на более слабую машину не оставляем новичка против темпа спорткара.
  const adjusted = car < base ? base + P.share * (car - base) : car;
  const leader = skill * adjusted * P.level[d];
  return {
    skill,
    car,
    base,
    requested: leader,
    leader,
    goals: P.gaps.map((g) => leader * (1 + g)),
  };
}
export function record(p, r) {
  if (
    r.paceSaved ||
    !r.paceSetup ||
    !Number.isFinite(r.time) ||
    r.time <= 0 ||
    r.time > 3600
  )
    return;
  p.form = [
    ...(p.form || []),
    { time:r.format&&r.format.laps!==3?P.launch+3*(r.time-P.launch)/r.format.laps:r.time, zone: r.zone, car: r.paceSetup.i, lv: [...r.paceSetup.lv] },
  ].slice(-5);
  r.paceSaved = true;
}
function shuffle(list, rng) {
  for (let j = list.length - 1; j > 0; j--) {
    const k = floor(rng() * (j + 1));
    [list[j], list[k]] = [list[k], list[j]];
  }
  return list;
}
export function grid(heat, setup, history, seed) {
  const rng = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const ids = shuffle([0, 1, 2, 3, 4], rng),
    rank = "CBAS".indexOf(setup.rank);
  const pool = shuffle(
    catalog
      .map((_, i) => build(i, undefined, route.id))
      .filter((s) => [rank, rank + 1].includes("CBAS".indexOf(s.rank))),
    rng,
  );
  const plan = (heat.plan = targets(route.id, setup, heat.difficulty, history));
  // Меняем только дистанцию: старт — один на гонку, прежние коэффициенты остаются.
  const gaps=P.gaps.slice(0,heat.opponents);
  if(heat.laps!==3)plan.requested=plan.leader=P.launch+(plan.leader-P.launch)*heat.laps/3;
  plan.goals=gaps.map(g=>plan.leader*(1+g));
  ids.length=heat.opponents;
  // Assign stagger before preparing the distance-indexed speed curve.
  const slots=[0,1,2,3,4].slice(0,heat.opponents);
  if(slots.length>=3){[slots[1],slots[2]]=[2,1];if(slots.length===5&&heat.seed%2)[slots[3],slots[4]]=[4,3]}
  ids.forEach((id, k) => {
    const a = heat.ai[id],
      s = pool[k % pool.length];
    a.spec = s;
    a.car = s.i;
    a.mass = s.mass;
    const row=a.grid=slots[k];
    a.lane = row % 2 ? -1 : 1;
    a.x = row % 2 ? 0.44 : 3.15;
    a.z = B.startGrid[row];
    a.slot = k;
    a.acc = B.aiDrive[heat.difficulty] * s.acc;
    a.target = plan.goals[k];
    a.start += row * 0.14;
    a.nextError += a.z - B.startGrid[id];
    prepare(a, heat.end);
  });
  heat.ai=heat.ai.filter(a=>a.slot!==undefined);
  // Если физический минимум выше запроса — сдвигаем всю сетку, а не подменяем время финиша.
  plan.leader = max(
    plan.requested,
    ...heat.ai.map((a) => a.minimum / (1 + P.gaps[a.slot])),
  );
  if (plan.leader > plan.requested) {
    plan.goals = gaps.map((g) => plan.leader * (1 + g));
    for (const a of heat.ai) {
      a.target = plan.goals[a.slot];
      prepare(a, heat.end);
    }
  }
}
// Профиль в метрах. Ограничители — двигатель, сцепление на дуге, торможение перед поворотом и разгон после него.
const paths = new Map();
function path() {
  if (!paths.has(route.id)) {
    const p = trace[route.id].profile;
    paths.set(
      route.id,
      Array.from({ length: route.length }, (_, z) => {
        const i = floor(z / 5),
          j = (i + 1) % p.length,
          f = (z - 5 * i) / (j ? 5 : route.length - 5 * i);
        return {
          v: 0.1 * (p[i] + (p[j] - p[i]) * f),
          k: abs(bend(z)),
          mu:
            route.id === 1
              ? ford(z)
                ? 0.68
                : 0.978
              : route.id === 2
                ? 0.918
                : 1.13,
        };
      }),
    );
  }
  return paths.get(route.id);
}
function prepare(a, end) {
  const line = path(),
    L = line.length,
    limit = line.map(({ k, mu }) =>
      min(a.spec.limit, sqrt((9.81 * mu * a.spec.grip) / max(0.0001, k))),
    );
  const offset = Math.ceil(-a.z),
    n = end + offset,
    curve = new Float32Array(n + 1),
    brake = 0.94 * B.aiBrake;
  a.offset = offset;
  const opening = Float32Array.from(
    { length: n + 1 },
    (_, j) => 1 - P.opening * a.slot * max(0, 1 - j / 250),
  );
  function simulate(scale) {
    let v = limit[0];
    for (let j = n; j >= 0; j--) {
      const m = (j + L - offset) % L;
      curve[j] = v = min(
        limit[m],
        line[m].v * scale * opening[j],
        sqrt(v * v + 2 * brake),
      );
    }
    let t = 0;
    v = 0;
    for (let j = 1; j <= n; j++) {
      const acc =
        0.96 * a.acc * (1 - 0.009 * v) + (t < B.aiStartTime ? B.aiStart : 0);
      const next = min(curve[j], sqrt(v * v + 2 * acc));
      t += 2 / (v + next);
      v = next;
    }
    return t + a.start;
  }
  let lo = 0.01,
    hi = 2.4;
  a.minimum = simulate(hi);
  for (let j = 0; j < 13; j++) {
    let mid = (lo + hi) / 2;
    if (simulate(mid) > a.target) lo = mid;
    else hi = mid;
  }
  a.estimate = simulate(hi);
  a.curve = curve;
}
export function plannedSpeed(a) {
  const z = max(0, min(a.curve.length - 1.001, a.z + a.offset)),
    i = floor(z);
  return a.curve[i] + (z - i) * (a.curve[i + 1] - a.curve[i]);
}
