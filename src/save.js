import { career } from "./career.js";
import { balance as B } from "./balance.js";
import { catalog, zeros } from "./economy.js";
const key = "apex.progress";
let write = true;
export function fresh() {
  return {
    version: 3,
    form: [],
    unlocked: [],
    career: career(),
    credits: 0,
    races: 0,
    daily: 0,
    day: "",
    best: {},
    owned: catalog.map((_, i) => i === B.start),
    tune: catalog.map(zeros),
    index: B.start,
    zone: 0,
    colors: [
      0xff5408, 0x1680ff, 0xecf2f6, 0xffbb00, 0xd30c24, 0x1680ff, 0xecf2f6,
    ],
    options: {},
    hint: false,
  };
}
const int = (x, max = 1e10) =>
  Number.isSafeInteger(x) && x >= 0 && x <= max ? x : 0;
export function load() {
  let p = fresh();
  try {
    let d = JSON.parse(localStorage.getItem(key));
    if (!d) {
      let prev = JSON.parse(localStorage.getItem("ridgeGarage.v1")) || {};
      d = {
        ...prev,
        index: B.start,
        options: {
          ...JSON.parse(localStorage.getItem("ridgeSound")),
          q: Number(localStorage.getItem("ridgeQ2") ?? 1),
          en: localStorage.ridgeLang === "en",
          assist:
            localStorage.getItem("assist") == null
              ? null
              : localStorage.assist === "true",
        },
      };
    }
    if (d.version > p.version) {
      write = false;
      return p;
    }
    for (let k of ["credits", "races", "daily"]) p[k] = int(d[k]);
    p.career = career(d.career);
    if (Array.isArray(d.unlocked))p.unlocked=[...new Set(d.unlocked.filter(x=>B.fun.paints.includes(x)))];
    if(Number.isFinite(d.progressUnits)&&d.progressUnits>=0)p.progressUnits=d.progressUnits;
    // Расширение v3. Старые времена без машины и тюнинга не идут в выборку.
    if (Array.isArray(d.form))
      p.form = d.form
        .filter(
          (r) =>
            r &&
            Number.isFinite(r.time) &&
            r.time > 0 &&
            r.time <= 3600 &&
            [0, 1, 2].includes(r.zone) &&
            Number.isInteger(r.car) &&
            catalog[r.car] &&
            Array.isArray(r.lv) &&
            r.lv.length === 4 &&
            r.lv.every((n) => Number.isInteger(n) && n >= 0 && n <= 3),
        )
        .slice(-5);
    p.zone = int(d.zone, 2);
    p.day = String(d.day || "");
    p.hint = d.hint === true;
    for (let i in p.owned) {
      p.owned[i] ||= d.owned?.[i] === true;
      if (p.owned[i])
        p.tune[i] = zeros().map((_, k) => int(d.tune?.[i]?.[k], 3));
      if (
        Number.isInteger(d.colors?.[i]) &&
        d.colors[i] >= 0 &&
        d.colors[i] <= 0xffffff
      )
        p.colors[i] = d.colors[i];
    }
    if (Number.isInteger(d.index) && p.owned[d.index]) p.index = d.index;
    for (let [k, v] of Object.entries(d.best || {}))
      if (/^[012][rf]$/.test(k) && Number.isFinite(v) && v > 0) p.best[k] = v;
    for (let [k, v] of Object.entries(d.options || {}))
      if (typeof v === "boolean" || Number.isFinite(v)) p.options[k] = v;
  } catch {}
  return p;
}
export function save(p) {
  try {
    if (!write) return false;
    localStorage.setItem(key, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
export function resetSave() {
  const p = fresh();
  write = true;
  try {
    for (let k of [
      key,
      "ridgeGarage.v1",
      "ridgeQ2",
      "ridgeSound",
      "ridgeLang",
      "assist",
    ])
      localStorage.removeItem(k);
  } catch {}
  save(p);
  return p;
}
export function safeMode(set = false) {
  try {
    if (set) {
      sessionStorage.ridgeSafe = "1";
      return;
    }
    let flag = sessionStorage.ridgeSafe;
    sessionStorage.removeItem("ridgeSafe");
    return !!flag;
  } catch {
    return false;
  }
}
if (typeof window !== "undefined")
  window.ridgeSafeRestart = () => safeMode(true);
