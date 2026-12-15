import { delta, width } from "./routes.js";
import { files as F } from "./audioFiles.js";
import { createMusicEngine } from "./musicEngine.js";

const min = Math.min,
  max = Math.max,
  abs = Math.abs,
  unit = (x) => min(1, max(0, x));

const engines = ["engine_idle", "engine_mid", "engine_high", "engine_electric"];
const beds = ["pass_air", "forest_air", "city_air", "fans"];
const loops = [
  ...beds,
  ...engines,
  "tire_skid_loop",
  "rail_scrape",
  "nitro_loop",
  "wind_loop",
];
const cues = {
  warning: "warning",
  tick: "countdown_beep",
  go: "countdown_go",
  boost: "nitro_start",
  win: "finish",
  click: "ui_click",
  buy: "ui_buy",
  pad: "boost_pad",
};

// Distinct synthesized character layer per vehicle (blended subtly with CC0 loops)
// [baseHz, wave, filterHz, turboChirp, label]
const CAR_SIGNATURES = [
  [82, "sawtooth", 760, true],   // 0 Strada GT — crisp V10/I6 exotic scream
  [64, "sawtooth", 560, true],   // 1 Kuro RS   — deep turbocharged tuner rumble
  [70, "square",   610, true],   // 2 Ravine X  — rally boxer / turbo bark
  [92, "sawtooth", 840, false],  // 3 Vetra 84  — sharp classic wedge GT rasp
  [58, "triangle", 470, false],  // 4 Lume 62   — warm vintage grand tourer purr
  [68, "triangle", 520, false],  // 5 Rivvo 27  — torquey off-road utility hum
  [240, "sine",   2400, false],  // 6 Aeris E   — futuristic dual-motor EV harmonic whine
];

export const levels = ["master", "effects", "musicVolume", "ambient"];

async function read(id, c) {
  const name = F[id];
  if (!name) return null;
  return readFile(id, c, name);
}

async function readFile(id, c, name) {
  if (!F[id]) return null;
  const embedded = globalThis.RIDGE_EMBEDDED?.[name];
  if (!embedded && !["http:", "https:"].includes(location.protocol)) return null;
  const cancel = new AbortController();
  let timer;
  try {
    return await Promise.race([
      (async () => {
        if (embedded) {
          if (id === "credits") return embedded;
          const bytes = Uint8Array.from(atob(embedded), (ch) => ch.charCodeAt(0));
          return c.decodeAudioData(bytes.buffer);
        }
        const r = await fetch("audio/" + name, { signal: cancel.signal });
        if (!r.ok) return null;
        if (id === "credits") return r.text();
        const data = await r.arrayBuffer();
        if (!data.byteLength) return null;
        return c.decodeAudioData(data);
      })(),
      new Promise(
        (resolve) =>
          (timer = setTimeout(() => {
            cancel.abort();
            resolve(null);
          }, F.timeout)),
      ),
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function authors() {
  return (await read("credits")) || "";
}

// Short equal-ended blend: the end approaches the sample just before loopStart.
function seam(buf) {
  const n = Math.min(Math.floor(buf.length / 8), Math.floor(buf.sampleRate * 0.015));
  if (n < 2) return 0;
  for (let k = 0; k < buf.numberOfChannels; k++) {
    const a = buf.getChannelData(k);
    for (let j = 0; j < n; j++) {
      const x = j / (n - 1),
        i = a.length - n + j;
      a[i] = a[i] * (1 - x) + a[j] * x;
    }
  }
  return n / buf.sampleRate;
}

export function sound(opts = {}) {
  let c,
    bus,
    master,
    musicBus,
    musicEngine,
    ambience,
    stands,
    hiss,
    gravelGain,
    wetGain,
    charOsc,
    charSub,
    charFilter,
    charGain,
    cheer = 0,
    muted = false,
    crashAt = -1,
    variant = 0,
    lightCount = 0,
    heavyCount = 0,
    prevContact = 0,
    prevSim = -1,
    prevGear = 1,
    shiftDuckUntil = 0,
    lastCar = -1,
    duckUntil = 0;

  const samples = new Map(),
    loading = new Set(),
    layers = new Map(),
    fallback = new Map();

  const level = (k) => unit((opts[k] ?? F[k]) / 100);

  function gain(dest, v = 0) {
    const node = c.createGain();
    node.gain.value = v;
    node.connect(dest);
    return node;
  }

  function ramp(param, value, d = 0.04) {
    if (!Number.isFinite(value)) return;
    param.setTargetAtTime(value, c.currentTime, d);
  }

  function volume() {
    if (!master) return;
    ramp(bus.gain, level("effects"));
    ramp(ambience.gain, level("ambient"));
    ramp(musicBus.gain, level("musicVolume"));
    if (!muted) ramp(master.gain, level("master") * 0.78, 0.015);
  }

  function mute() {
    muted = true;
    if (master) {
      master.gain.cancelScheduledValues(c.currentTime);
      master.gain.setValueAtTime(0, c.currentTime);
    }
    musicEngine?.stop();
  }

  function stream(id, src, dest, collection = layers) {
    const node = gain(dest);
    src.connect(node);
    src.start();
    collection.set(id, { src, node });
    return node.gain;
  }

  function noise(id, type, hz) {
    const src = c.createBufferSource(),
      filter = c.createBiquadFilter();
    src.buffer = hiss;
    src.loop = true;
    filter.type = type;
    filter.frequency.value = hz;
    src.connect(filter);
    const node = gain(bus);
    filter.connect(node);
    src.start();
    fallback.set(id, { src, node });
    return node.gain;
  }

  function ensure(id) {
    if (loading.has(id) || !F[id]) return;
    loading.add(id);
    read(id, c)
      .then((buf) => {
        if (!buf || !buf.duration) return;
        if (loops.includes(id)) {
          const src = c.createBufferSource();
          src.loopStart = seam(buf);
          src.buffer = buf;
          src.loop = true;
          stream(id, src, beds.includes(id) ? ambience : bus);
        } else samples.set(id, buf);
      })
      .catch(() => {});
  }

  function unlock() {
    if (!window.AudioContext) return;
    try {
      if (!c) {
        c = new AudioContext();
        master = gain(c.destination);
        bus = gain(master);
        ambience = gain(master);
        musicBus = gain(master);
        musicEngine = createMusicEngine(c, musicBus);
        volume();

        hiss = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
        const a = hiss.getChannelData(0);
        for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;

        stands = noise("stands", "bandpass", 1020);
        noise("wind_loop", "lowpass", 640);
        noise("tire_skid_loop", "bandpass", 1850);
        noise("rail_scrape", "highpass", 2400);
        noise("nitro_loop", "bandpass", 880);

        // Surface-specific road textures: gravel crunch (Forest Rally) & wet sizzle (Night City / puddles)
        gravelGain = noise("surface_gravel", "bandpass", 1320);
        wetGain = noise("surface_wet", "highpass", 2650);

        // Per-car harmonic signature layer
        charOsc = c.createOscillator();
        charSub = c.createOscillator();
        charSub.type = "triangle";
        charFilter = c.createBiquadFilter();
        charFilter.type = "lowpass";
        charFilter.Q.value = 1.4;
        charGain = gain(bus, 0);
        charOsc.connect(charFilter);
        charSub.connect(charFilter);
        charFilter.connect(charGain);
        charOsc.start();
        charSub.start();

        engines.forEach((id, i) => {
          const o = c.createOscillator();
          o.type = ["triangle", "sawtooth", "triangle", "sine"][i];
          o.frequency.value = [56, 103, 176, 313][i];
          stream(id, o, bus, fallback);
        });

        for (const id of [
          ...loops,
          ...Object.values(cues),
          "crash_light",
          "crash_heavy",
          "crash_light_2",
          "crash_heavy_2",
        ]) {
          if (id) ensure(id);
        }
      }
      if (c.state === "suspended") c.resume().catch(() => {});
    } catch {
      mute();
    }
  }

  function tone(f, end, t, d, g, wave = "sine") {
    if (!c) return;
    const o = c.createOscillator(),
      v = c.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(end, t + d);
    v.gain.setValueAtTime(0.0001, t);
    v.gain.linearRampToValueAtTime(g, t + 0.009);
    v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(v).connect(bus);
    o.start(t);
    o.stop(t + d + 0.02);
  }

  function gearShift(up, car) {
    if (!c || muted || car === 6) return;
    const t = c.currentTime;
    const sig = CAR_SIGNATURES[car] || CAR_SIGNATURES[0];
    shiftDuckUntil = t + (up ? 0.09 : 0.065);
    if (up) {
      // Crisp exhaust upshift bark + subtle turbo blow-off flutter
      tone(130, 56, t, 0.085, 0.14, "triangle");
      if (sig[3] && hiss) {
        const src = c.createBufferSource(),
          bp = c.createBiquadFilter(),
          g = gain(bus, 0.001);
        src.buffer = hiss;
        bp.type = "bandpass";
        bp.Q.value = 3.2;
        bp.frequency.setValueAtTime(3400, t + 0.015);
        bp.frequency.exponentialRampToValueAtTime(1150, t + 0.16);
        g.gain.linearRampToValueAtTime(0.075, t + 0.028);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        src.connect(bp).connect(g);
        src.start(t + 0.015, Math.random());
        src.stop(t + 0.19);
      }
    } else {
      // Downshift rev-match blip
      tone(98, 175, t, 0.075, 0.09, "sawtooth");
    }
  }

  function shot(id, vol = 0.55, pitch = 1) {
    const buffer = samples.get(id);
    if (!buffer) return false;
    const src = c.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = pitch;
    src.connect(gain(bus, vol));
    src.start();
    return true;
  }

  function splash(power) {
    if (!c || muted || !hiss || power < 0.025) return;
    const t = c.currentTime,
      src = c.createBufferSource(),
      f = c.createBiquadFilter(),
      env = gain(bus, 0.001);
    src.buffer = hiss;
    f.type = "bandpass";
    f.Q.value = 0.58;
    f.frequency.setValueAtTime(800 + power * 3100, t);
    f.frequency.exponentialRampToValueAtTime(440, t + 0.32);
    env.gain.linearRampToValueAtTime(0.57 * power, t + 0.022);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.24 + 0.23 * power);
    src.connect(f);
    f.connect(env);
    src.start(t, Math.random());
    src.stop(t + 0.5);
  }

  function impact(force) {
    if (!c || muted || c.currentTime - crashAt < 0.13) return;
    crashAt = c.currentTime;
    const heavy = force >= 0.35,
      pitch = [1, 0.93, 1.08][variant++ % 3];
    const name = heavy ? "crash_heavy" : "crash_light",
      alternate = (heavy ? heavyCount++ : lightCount++) % 2;
    const vol = 0.32 + unit(force) * 0.29;
    if (shot(name + (alternate ? "_2" : ""), vol, pitch) || shot(name + (alternate ? "" : "_2"), vol, pitch)) return;
    const t = c.currentTime,
      d = heavy ? 0.39 : 0.17;
    const src = c.createBufferSource(),
      g = gain(bus, 0.1 + unit(force) * 0.25);
    src.buffer = hiss;
    src.connect(g);
    src.playbackRate.value = pitch;
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    src.start();
    src.stop(t + d);
    tone((heavy ? 136 : 275) * pitch, 36, t, d, 0.25, "triangle");
  }

  function cue(id) {
    if (!c || muted) return;
    const t = c.currentTime;
    if (id === "tick" || id === "go") duckUntil = t + (id === "go" ? 0.7 : 0.45);
    if (id === "win") duckUntil = t + 2.4;
    if (shot(cues[id], id === "click" ? 0.32 : 0.49)) return;
    if (id === "warning") {
      tone(810, 980, t, 0.16, 0.14);
      return tone(980, 1250, t + 0.19, 0.16, 0.13);
    }
    if (["pass", "near", "draft", "drift", "broken"].includes(id)) {
      const [a, b, d] = {
        pass: [540, 880, 0.17],
        near: [1230, 480, 0.24],
        draft: [230, 760, 0.36],
        drift: [390, 585, 0.16],
        broken: [215, 86, 0.19],
      }[id];
      tone(a, b, t, d, 0.15, "triangle");
      return tone(b, b * 1.18, t + d * 0.52, d * 0.78, 0.09);
    }
    if (id === "click") return tone(770, 350, t, 0.052, 0.08);
    if (id === "buy") {
      tone(570, 610, t, 0.16, 0.11);
      return tone(880, 990, t + 0.1, 0.26, 0.14);
    }
    if (id === "tick") tone(520, 520, t, 0.16, 0.18);
    else if (id === "boost" || id === "pad") tone(94, 420, t, 0.46, 0.099, "triangle");
    else {
      cheer = t + 1.75;
      for (let j = 0; j < 15; j++) {
        const f = 260 + Math.random() * 480;
        tone(f, f * (1.11 + Math.random() * 0.49), t + 0.17 * Math.random(), 0.51 + Math.random() * 0.93, 0.013, "triangle");
      }
      if (id === "pass" || id === "near") tone(1190, 210, t, 0.35, 0.145);
      else if (id === "go") tone(998, 998, t, 0.5, 0.22);
      else for (let i = 0; i < 5; i++) tone([330, 415, 494, 660, 830][i], 660, t + i * 0.12, 0.49, 0.17, "triangle");
    }
  }

  function layer(id, vol, rate, scale = 1) {
    const real = layers.get(id),
      old = fallback.get(id);
    if (!old) return;
    ramp(old.node.gain, real ? 0 : vol * scale, 0.065);
    if (real) {
      ramp(real.node.gain, vol, 0.065);
      ramp(real.src.playbackRate, rate, 0.06);
    } else if (old.src.frequency) {
      ramp(old.src.frequency, [56, 103, 176, 313][engines.indexOf(id)] * rate, 0.06);
    } else {
      ramp(old.src.playbackRate, rate, 0.06);
    }
  }

  function tick(sim, active, music, final, zone, garage, car, gas, contact = 0) {
    if (!c || !stands) return;
    if (!active || document.hidden) return mute();
    if (muted) {
      muted = false;
      volume();
    }
    const t = c.currentTime,
      drive = !!sim,
      speed = drive ? abs(sim.speed) : 0,
      r = drive ? unit((sim.rpm - 950) / 6700) : 0,
      x = r * 2,
      pitch = F.pitch[car] || 1,
      shiftCut = t < shiftDuckUntil ? 0.36 : 1,
      load = drive ? (gas ? 1 : 0.62) * shiftCut : 0;

    if (drive) {
      if (sim.time < prevSim) {
        prevContact = 0;
        prevGear = sim.gear || 1;
      }
      if (contact > prevContact) impact(Math.max(sim.bump || 0, 0.12));
      if (sim.gear > 0 && prevGear > 0 && sim.gear !== prevGear && speed > 5) {
        gearShift(sim.gear > prevGear, car);
      }
      prevGear = sim.gear;
      prevContact = contact;
      prevSim = sim.time;
    } else {
      prevContact = 0;
    }

    // Blend CC0 sample engine layers
    for (let i = 0; i < 4; i++) {
      const electric = i === 3,
        mix = electric ? 1 : unit(1 - abs(i - x));
      layer(
        engines[i],
        (electric === (car === 6) ? load : 0) * mix * (electric ? 0.24 : 0.36),
        pitch * (electric ? 0.61 + r * 1.19 : 1 + (x - i) * 0.29 + (gas ? 0.05 : 0)),
        [0.36, 0.14, 0.24, 0.22][i],
      );
    }

    // Per-car harmonic voice signature
    if (charOsc && charGain) {
      const sig = CAR_SIGNATURES[car] || CAR_SIGNATURES[0];
      if (car !== lastCar) {
        lastCar = car;
        charOsc.type = sig[1];
      }
      const baseHz = sig[0];
      const hz = car === 6 ? baseHz * (0.48 + (speed / 72) * 1.9) : baseHz * (0.85 + r * 2.15 + (gas ? 0.08 : 0));
      ramp(charOsc.frequency, hz, 0.05);
      ramp(charSub.frequency, hz * (car === 6 ? 1.5 : 0.5), 0.05);
      ramp(charFilter.frequency, sig[2] * (0.55 + r * 0.95 + (gas ? 0.25 : 0)), 0.08);
      ramp(charGain.gain, drive ? load * (car === 6 ? 0.08 : 0.068) : 0, 0.06);
    }

    layer("wind_loop", min(0.54, speed ** 2 * 0.00029), 0.84 + speed * 0.008);
    layer(
      "tire_skid_loop",
      drive ? unit((sim.slip - 0.118) * 4) * unit((speed - 4) * 0.14) * (zone === 1 ? 0.22 : 0.38) : 0,
      0.92 + speed * 0.004,
      0.53,
    );
    // Surface-specific gravel & wet road texture beds
    if (gravelGain) {
      const offRoad = drive && (zone === 1 || abs(sim.x) > width(sim.z) * 4.9);
      const amt = offRoad ? unit(speed / 28) * (zone === 1 ? 0.11 : 0.065) * (1 + unit(sim.slip) * 0.7) : 0;
      ramp(gravelGain, amt, 0.08);
    }
    if (wetGain) {
      const wetRoad = drive && (zone === 2 || sim.wet);
      const amt = wetRoad ? unit(speed / 30) * (sim.wet ? 0.12 : 0.048) : 0;
      ramp(wetGain, amt, 0.08);
    }

    layer("nitro_loop", sim?.boost ? 0.43 : 0, 1, 0.58);
    const atRail = drive && abs(sim.x) + 1.13 + abs(Math.sin(sim.yaw)) * 2.12 > width(sim.z) * 5.65;
    layer("rail_scrape", atRail ? unit(speed / 20) * 0.39 : 0, 0.8 + speed * 0.01, 0.36);

    const roar = drive ? max(0, 1 - abs(delta(sim.z - 23)) / 79) * 0.29 + max(0, cheer - t) * 0.34 : 0;
    ramp(stands, layers.has("fans") ? 0 : roar * level("ambient"), 0.05);
    for (const [i, id] of beds.entries()) {
      const track = layers.get(id);
      if (!track) continue;
      const near = drive ? unit(1 - Math.min(abs(delta(sim.z - 15)), abs(delta(sim.z - 37))) / 61) : 0;
      ramp(track.node.gain, i === 3 ? near * 0.84 + roar * 0.23 : zone === i && !garage ? (drive ? 0.41 : 0.33) : 0, i === 3 ? 0.085 : 0.29);
    }

    // Drive original procedural adaptive soundtrack — zero 404s, zero unconfirmed rights!
    if (musicEngine) {
      const trackKey = drive ? ["pass", "forest", "city"][zone] || "pass" : "menu";
      const amount = music ? (garage ? 0.42 : drive ? 0.72 : 0.54) : 0;
      const duckAmt = t < duckUntil ? 0.32 : 1;
      musicEngine.update({
        track: trackKey,
        volume: amount,
        speedRatio: drive ? unit(speed / 58) : 0,
        boost: !!sim?.boost,
        paused: !active,
        garage,
        duckAmt,
      });
    }
  }

  return {
    unlock,
    mute,
    cue,
    splash,
    impact,
    tick,
    volume,
    get musicState() {
      return musicEngine ? { track: musicEngine.track, running: musicEngine.running } : null;
    },
  };
}
