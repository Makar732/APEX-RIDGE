import { balance as B } from "./balance.js";
export const catalog = Object.values(B.cars),
  zeros = () => [0, 0, 0, 0];
const price = (i) => catalog[i][0];
export function build(i, lv = zeros(), map = 0) {
  const [cost, a, v, h, g, n, dirt, roll, kg] = catalog[i],
    [e, t, b, w] = lv.map((z, k) => z * B.gains[k]);
  const mass = Math.round(kg / (1 + w));
  // Удельная тяга: 1380 кг — базовое шасси. У Lume оставлена исходная кривая улучшения.
  const traction =
    i === B.start ? a * (1 + e + w) : (a * (1 + e) * 1380) / mass;
  const stats = [
      traction,
      v * (1 + e),
      h * (1 + t + w),
      g * (1 + t),
      n * (1 + b),
    ],
    rating = Math.round(stats.reduce((x, y) => x + y) / 5);
  const f = (k, j) => 1 + (stats[k] / 100 - 1) * j;
  const grip = f(3, B.gripFactor) * (map === 1 ? dirt : 1),
    turn = f(2, B.steerFactor),
    acc = f(0, B.accelerationFactor),
    speed = f(1, B.speedFactor);
  return {
    i,
    cost,
    mass,
    stats,
    rating,
    rank: "CBAS"[B.classes.filter((x) => rating >= x).length],
    grip,
    turn,
    acc,
    speed,
    roll,
    capacity: stats[4] / 100,
    power: 1 + b,
    limit: (B.maxKmh * speed) / 3.6,
    corner: Math.sqrt(grip * turn),
    lv: [...lv],
  };
}
export function tuneCost(i, l) {
  return Math.round((price(i) || B.starterValue) * B.tunePrices[l]);
}
export function buy(p, i, k = -1, expected = 0) {
  if (!catalog[i] || !Number.isInteger(k)) return false;
  if (k === -1) {
    if (p.owned[i] || p.credits < price(i)) return false;
    p.credits -= price(i);
    p.owned[i] = true;
    return true;
  }
  const l = p.tune[i][k];
  if (!p.owned[i] || k < 0 || k >= 4 || l !== expected || l >= 3) return false;
  let cost = tuneCost(i, l);
  if (p.credits < cost) return false;
  p.credits -= cost;
  p.tune[i][k]++;
  return true;
}
export function settle(p, r, now = new Date()) {
  if (r.receipt) return r.receipt;
  let rows = [],
    mult = 1;
  if (r.race) {
    mult = B.difficulty[r.level]*(r.format?.scale??1);
    const base = (p.progressUnits??p.races) < B.introRaces ? B.introPrize : B.prize;
    rows.push(Math.round(base * B.places[Math.round((r.place-1)*5/(r.format?.opponents||5))]));
    let left = B.maxBonus;
    for (const n of [
      Math.min(B.pass[1], r.clean * B.pass[0]),
      Math.min(B.drift[1], r.score * B.drift[0]),
      r.worst < B.careful[1] ? B.careful[0] : 0,
      Math.min(B.push[1], r.pushes * B.push[0]),
    ]) {
      const x = Math.min(Math.floor(n), left);
      rows.push(x);
      left -= x;
    }
    if(r.format)p.progressUnits=(p.progressUnits??p.races)+Math.min(1,r.format.scale);
    p.races++;
  } else {
    let day = now.toDateString();
    if (p.day !== day) {
      p.day = day;
      p.daily = 0;
    }
    const n = Math.max(0, Math.min(B.free, B.dailyLimit - p.daily));
    p.daily += n;
    rows.push(n);
  }
  let key = r.zone + (r.race ? "r" : "f");
  // Результаты прежних трёхкруговых гонок не сравниваем со спринтами.
  const lapBest=r.race&&r.format?p.career.records[r.zone+':'+r.car]?.time:null;
  if(!lapBest)p.best[key] = Math.min(p.best[key] || Infinity, r.time);
  const total = Math.round(rows.reduce((x, y) => x + y, 0) * mult);
  p.credits += total;
  return (r.receipt = { rows, total, mult, best: lapBest||p.best[key] });
}
export function repair(p, r, v) {
  if (r.until || r.next > v.time || v.done || !v.damage) return false;
  const paid = Math.min(B.repair, p.credits);
  p.credits -= paid;
  r.lastPaid = paid;
  r.paid += paid;
  r.until = v.time + B.repairSeconds;
  r.next = r.until + B.cooldown;
  return true;
}
export function service(r, v) {
  if (!r.until || v.time < r.until) return false;
  r.until = 0;
  v.damage = v.motor = v.toe = 0;
  v.wreck = false;
  return true;
}
