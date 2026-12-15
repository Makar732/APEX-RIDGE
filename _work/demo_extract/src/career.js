import { balance as B } from "./balance.js";
import { catalog, settle } from "./economy.js";
import refs from "../medals.json" with { type: "json" };
const C = B.career,
  { min, max, abs, floor } = Math;
const round = (x) => Math.round(x) || 0;
export const pilots = ["NIKA", "ORION", "REI", "LEO", "ZED"];
const lanes = [
  ["passes", "draft", "drift", "clean", "nitro"],
  ["noWall", "podium", "hard", "starter", "noBoost"],
  ["tours", "places", "passesTotal", "wins", "finish"],
];
const number = (x, cap = 1e8) =>
  Number.isInteger(x) && x >= 0 && x <= cap ? x : 0;
const key = (z, i) => `${z}:${i}`;
export const goalTimes = (z, i) =>
  C.medals.map((f) => (C.reference || refs)[z][i] * f);
export function career(data = {}) {
  const c = {
    lastOvertakenBy: pilots.includes(data?.lastOvertakenBy)
      ? data.lastOvertakenBy
      : null,
    completed: number(data?.completed),
    records: {},
    places: [0, 1, 2].map((z) => number(data?.places?.[z], 6)),
    rivals: {},
    cup: null,
    champ: null,
  };
  for (let name of pilots) {
    const r = data?.rivals?.[name];
    c.rivals[name] = {
      up: number(r?.up),
      down: number(r?.down),
      hits: number(r?.hits),
      last: Math.sign(Number(r?.last) || 0),
      pass: Math.sign(Number(r?.pass) || 0),
    };
  }
  c.active = lanes.map((lane, i) => {
    const a = data?.active?.[i];
    const id = lane.includes(a?.id) ? a.id : lane[0];
    return {
      id,
      value: number(a?.value, C.tasks[id][0] - 1),
      mask: number(a?.mask, 7),
    };
  });
  for (let z = 0; z < 3; z++)
    for (let i = 0; i < 7; i++) {
      const k = key(z, i),
        r = data?.records?.[k];
      if (!(r?.time > 0 && Number.isFinite(r.time))) continue;
      let path = r.path;
      if (
        !Array.isArray(path) ||
        path.length > 48000 ||
        path.length % 6 ||
        !path.every(Number.isFinite)
      )
        path = [];
      c.records[k] = { time: r.time, rank: number(r.rank, 3), path };
    }
  const cup = data?.cup;
  if (
    cup &&
    [0, 1, 2].includes(cup.level) &&
    [0, 1, 2].includes(cup.stage) &&
    Array.isArray(cup.points) &&
    cup.points.length === 6
  )
    c.cup = {
      stage: cup.stage,
      points: cup.points.map((v) => number(v, 30)),
      level: cup.level,
    };
  const record = data?.champ;
  if (record && number(record.place, 6))
    c.champ = {
      place: record.place,
      points: number(record.points, 30),
      level: number(record.level, 2),
    };
  return c;
}
export function showroom(p) {
  const missing = catalog
    .map((a, i) => ({ i, cost: a[0] }))
    .filter((x) => !p.owned[x.i])
    .sort((a, b) => a.cost - b.cost);
  const next = missing.find((x) => x.cost > p.credits);
  return {
    can: missing.filter((x) => x.cost <= p.credits),
    next,
    percent: next ? floor((100 * p.credits) / next.cost) : 100,
  };
}
export function medal(p, z, i, time, path, eligible=true) {
  const k = key(z, i),
    c = p.career,
    old = c.records[k];
  if (!(time > 0) || !Number.isFinite(time))
    return { pb: false, prize: 0, earned: [] };
  const pb=!old||time<old.time;
  const rank = !eligible?0:goalTimes(z, i).filter(
    (limit) => time <= limit + 0.00051,
  ).length;
  const earned = [];
  let prize = 0;
  for (let j = old?.rank || 0; j < rank; j++) {
    prize += C.medalPay[j];
    earned.push(j);
  }
  if(pb)c.records[k] = { time, rank: max(old?.rank || 0, rank), path };else old.rank=max(old.rank,rank);
  p.credits += prize;
  return { pb, prize, earned };
}
// Только наблюдение после шага Heat. Ни одна координата или скорость машин не записывается обратно.
export function watch(z, car, cup = false) {
  return {
    zone: z,
    car,
    cup,
    duels: pilots.map(() => ({ dir: -1, hits: 0, lastHit: -10, pass: 0 })),
    nitro: 0,
    drift: 0,
    draft: 0,
    lap: 0,
    from: null,
    path: [],
    frameAt: 0,
    lapTimes: [],
    earned: [],
    medals: 0,
  };
}
export function sample(p, r, v, h, dt, length) {
  if (h.boost) r.nitro += dt;
  if (h.chain > 0 && h.gap === 0.64) r.drift += dt;
  if (h.draft > 0.22) r.draft += dt;
  for (const a of h.ai) {
    let s = r.duels[a.id];
    if (a.finish) continue;
    const dir = Math.sign(v.z - a.z);
    if (abs(v.z - a.z) > C.passGap && s.dir !== dir) {
      s.dir = dir;
      s.pass = dir;
      if (dir < 0) r.lastOvertakenBy = a.name;
    }
    if (a.touched === h.time) {
      if (h.time - s.lastHit > C.contactBreak) s.hits++;
      s.lastHit = h.time;
    }
  }
  const pos = v.z - r.lap * length;
  if (r.from == null) {
    if (pos < 0) return;
    r.from = v.time - dt;
    r.frameAt = 0;
  }
  const time = v.time - r.from,
    done = pos >= length;
  if ((time + 1e-7 >= r.frameAt || done) && r.path.length < 48000) {
    r.path.push(
      round(pos * 100),
      round(v.x * 100),
      round(v.yaw * 1000),
      round(v.heave * 100),
      round(v.pitch * 1000),
      round(v.roll * 1000),
    );
    r.frameAt += 0.1;
  }
  if (!done) return;
  const prize = medal(
    p,
    r.zone,
    r.car,
    time,
    r.path.length >= 48000 ? [] : r.path,
    !r.format && h.race!==false,
  );
  r.medals += prize.prize;
  r.earned.push(...prize.earned);
  r.lapTimes.push(time);
  r.from = v.time;
  r.lap++;
  // Начальное положение следующего круга — кадр пересечения линии, а не шаг позже.
  r.path = [
    round((pos - length) * 100),
    round(v.x * 100),
    round(v.yaw * 1000),
    round(v.heave * 100),
    round(v.pitch * 1000),
    round(v.roll * 1000),
  ];
  r.frameAt = 0.1;
  return { ...prize, time };
}
export function pose(rec, t) {
  if (!rec || t < 0 || t >= rec.time || !rec.path?.length) return null;
  const a = rec.path,
    n = a.length / 6 - 1,
    i = min(n, floor(t * 10)),
    j = min(i + 1, n),
    f = min(
      1,
      max(0, (t - i / 10) / (j === n ? max(0.0001, rec.time - i / 10) : 0.1)),
    );
  return [100, 100, 1000, 100, 1000, 1000].map((scale, k) => {
    const start = a[6 * i + k] / scale;
    let delta = a[6 * j + k] / scale - start;
    if (k === 2) delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    return start + f * delta;
  });
}
function tasks(c, r) {
  const value = {
    passes: r.passes,
    draft: floor(r.draft),
    drift: floor(r.drift),
    clean: r.clean,
    nitro: floor(r.nitro),
    noWall: +!r.impacts,
    podium: +(r.place <= 3),
    hard: +(r.level === 2 && r.place <= 3),
    starter: +(r.place === 1 && r.car === B.start),
    noBoost: +(r.place <= 3 && !r.nitro),
    places: +(r.place <= 4),
    passesTotal: r.passes,
    finish: 1,
  };
  return c.active.map((a, i) => {
    const id = a.id,
      [goal, reward] = C.tasks[id],
      old = a.value;
    if (id === "tours" || id === "wins") {
      if (id === "tours" || r.place === 1) a.mask |= 1 << r.zone;
      a.value = [1, 2, 4].filter((b) => a.mask & b).length;
    } else a.value = min(goal, i === 2 ? old + value[id] : max(old, value[id]));
    const done = a.value >= goal;
    if (done) {
      c.completed++;
      let lane = lanes[i];
      c.active[i] = {
        id: lane[(lane.indexOf(id) + 1) % lane.length],
        value: 0,
        mask: 0,
      };
    }
    return {
      id,
      goal,
      value: a.value,
      plus: a.value - old,
      prize: done ? reward : 0,
      next: done ? c.active[i].id : null,
    };
  });
}
export function startCup(p, level) {
  return (p.career.cup ??= { stage: 0, level, points: Array(6).fill(0) });
}
function roundCup(c, r, order) {
  const cup = c.cup;
  if (!r.cup || !cup || cup.level !== r.level || cup.stage !== r.zone)
    return null;
  order.forEach((x, i) => (cup.points[x.player ? 5 : x.id] += C.points[i]));
  cup.stage++;
  const ids = order
    .map((x) => (x.player ? 5 : x.id))
    .sort((i, j) => cup.points[j] - cup.points[i]);
  const place = ids.indexOf(5) + 1,
    final = cup.stage === 3,
    summary = {
      ...cup,
      points: [...cup.points],
      ids,
      place,
      final,
      prize: final ? C.podium[place - 1] : 0,
    };
  if (final) {
    let points = cup.points[5];
    if (
      !c.champ ||
      place < c.champ.place ||
      (place === c.champ.place && points > c.champ.points)
    )
      c.champ = { place, points, level: r.level };
    c.cup = null;
  }
  return summary;
}
export function payout(p, r, order) {
  if (r.summary) return r.summary;
  const c = p.career,
    pos = order.findIndex((x) => x.player),
    above = order[pos - 1],
    ahead = above ? r.time - above.finish : 0;
  if(r.format?.standard&&r.lapTimes.length){
    const result=medal(p,r.zone,r.car,min(...r.lapTimes),[]);
    r.medals+=result.prize;r.earned.push(...result.earned);
  }
  const scale=min(1,r.format?.scale??1);
  const base = (p.progressUnits??p.races) < B.introRaces ? B.introPrize : B.prize;
  Object.assign(r, { place: pos + 1, race: true });
  const receipt = settle(p, r);
  const more =
    Math.round(
      (base + receipt.rows.slice(1).reduce((a, b) => a + b, 0)) * receipt.mult,
    ) - receipt.total;
  c.places[r.zone] = min(c.places[r.zone] || 6, r.place);
  let best = -Infinity,
    rival,
    rematch,
    even;
  for (const [idx, a] of order.entries())
    if (!a.player) {
      const x = c.rivals[a.name],
        s = r.duels[a.id],
        win = idx > pos,
        score = s.hits * 3 + 2 / (1 + abs(a.finish - r.time));
      const peer = win && x.up + x.down > 0 && abs(x.up - x.down) <= C.peerGap;
      const revenge = win && x.last === -1;
      if (revenge && (!rematch || score > rematch.score))
        rematch = { name: a.name, score };
      if (peer && (!even || score > even.score)) even = { name: a.name, score };
      x[win ? "up" : "down"]++;
      x.hits += s.hits;
      x.last = win ? 1 : -1;
      if (s.pass) x.pass = s.pass;
      if (s.dir !== x.last) {
        x.pass = x.last;
        if (x.last < 0) r.lastOvertakenBy = a.name;
      }
      if (score > best) {
        best = score;
        rival = { ...x, name: a.name, peer, revenge };
      }
    }
  if (r.lastOvertakenBy) c.lastOvertakenBy = r.lastOvertakenBy;
  rival.peerName = even?.name;
  rival.revName = rematch?.name;
  const equal = even ? min(floor(C.peerCap*scale), floor(receipt.total * C.peerRate)) : 0;
  const rev = rematch ? floor(C.revenge*scale) : 0;
  rival.rev = rev;
  rival.peerPrize = min(equal, max(0, C.rivalCap - rev));
  rival.prize = min(C.rivalCap, rev + equal);
  const goals = tasks(c, r).map(g=>({...g,prize:floor(g.prize*scale)})),
    cup = roundCup(c, r, order),
    extra =
      goals.reduce((s, g) => s + g.prize, 0) + rival.prize + (cup?.prize || 0);
  p.credits += extra;
  return (r.summary = {
    rival,
    goals,
    cup,
    more,
    near: above && ahead >= 0 && ahead < C.near ? ahead : null,
    extra,
    total: receipt.total + extra + r.medals,
  });
}
