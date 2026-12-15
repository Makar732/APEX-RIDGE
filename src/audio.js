import { delta, width } from "./routes.js";
import { files as F } from "./audioFiles.js";
import { musicSynth } from "./music.js";
const min = Math.min,
  max = Math.max,
  abs = Math.abs,
  unit = (x) => min(1, max(0, x));
const songs = ["music_menu", "music_pass", "music_forest", "music_city"];
const engines = ["engine_idle", "engine_mid", "engine_high", "engine_electric"];
const beds=["pass_air","forest_air","city_air","fans"];
const loops = [...beds,
  ...engines,
  "tire_skid_loop",
  "rail_scrape",
  "nitro_loop",
  "wind_loop",
];
const cues = {
  warning:"warning",tick: "countdown_beep",
  go: "countdown_go",
  boost: "nitro_start",
  win: "finish",
  click: "ui_click",
  buy: "ui_buy",
  pad: "boost_pad",
};
export const levels = ["master", "effects", "musicVolume","ambient"];
// Only user-supplied files can feed the music bus. A missing track stays silent.
async function read(id,c){
  const name=F[id];if(!name)return null;
  const buf=await readFile(id,c,name);
  if(buf||!songs.includes(id)||!name.endsWith('.ogg'))return buf;
  return readFile(id,c,name.slice(0,-4)+'.mp3');
}
async function readFile(id,c,name) {
  if(!F[id])return null;
  const embedded=globalThis.RIDGE_EMBEDDED?.[name];
  if(!embedded&&!['http:','https:'].includes(location.protocol))return null;
  const cancel = new AbortController();
  let timer;
  try {
    return await Promise.race([
      (async () => {
        if(embedded){if(id==='credits')return embedded;
          const bytes=Uint8Array.from(atob(embedded),ch=>ch.charCodeAt(0));return c.decodeAudioData(bytes.buffer)}
        const r = await fetch("audio/" + name, { signal: cancel.signal });
        if (!r.ok) return null;
        if (id === "credits") return r.text();
        const data = await r.arrayBuffer();
        if (!data.byteLength) return null;
        return c.decodeAudioData(data);
      })(),
      new Promise(
        (resolve) =>
          (timer = setTimeout(
            () => {
              cancel.abort();
              resolve(null);
            },
            songs.includes(id) ? F.musicTimeout : F.timeout,
          )),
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
  const n = Math.min(
    Math.floor(buf.length / 8),
    Math.floor(buf.sampleRate * 0.015),
  );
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
    musicBus,ambience,
    synth,
    stands,
    hiss,
    cheer = 0,
    muted = false,
    crashAt = -1,
    variant = 0, lightCount=0, heavyCount=0,
    prevContact = 0,
    prevSim = -1;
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
    ramp(bus.gain, level("effects"));ramp(ambience.gain,level("ambient"));
    ramp(musicBus.gain, level("musicVolume"));
    if (!muted) ramp(master.gain, level("master") * 0.78, 0.015);
  }
  function mute() {
    muted = true;
    if (master) {
      master.gain.cancelScheduledValues(c.currentTime);
      master.gain.setValueAtTime(0, c.currentTime);
    }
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
    if (loading.has(id)) return;
    loading.add(id);
    read(id, c)
      .then((buf) => {
        if (!buf || !buf.duration) return;
        if (loops.includes(id) || songs.includes(id)) {
          const src = c.createBufferSource();
          src.loopStart = seam(buf);
          src.buffer = buf;
          src.loop = true;
          stream(id, src, songs.includes(id) ? musicBus : beds.includes(id)?ambience:bus);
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
        bus = gain(master);ambience=gain(master);
        musicBus = gain(master);
        synth = musicSynth(musicBus);
        volume();
        hiss = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
        const a = hiss.getChannelData(0);
        for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
        stands = noise("stands", "bandpass", 1020);
        noise("wind_loop", "lowpass", 640);
        noise("tire_skid_loop", "bandpass", 1850);
        noise("rail_scrape", "highpass", 2400);
        noise("nitro_loop", "bandpass", 880);
        engines.forEach((id, i) => {
          let o = c.createOscillator();
          o.type = ["triangle", "sawtooth", "triangle", "sine"][i];
          o.frequency.value = [56, 103, 176, 313][i];
          stream(id, o, bus, fallback);
        });
        for (let id of [
          ...loops,
          ...Object.values(cues),
          "crash_light",
          "crash_heavy", "crash_light_2", "crash_heavy_2",
        ])
          ensure(id);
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
  function splash(power){
    if(!c||muted||!hiss||power<.025)return;
    const t=c.currentTime,src=c.createBufferSource(),f=c.createBiquadFilter(),env=gain(bus,.001);
    src.buffer=hiss;f.type='bandpass';f.Q.value=.58;f.frequency.setValueAtTime(800+power*3100,t);f.frequency.exponentialRampToValueAtTime(440,t+.32);
    env.gain.linearRampToValueAtTime(.57*power,t+.022);env.gain.exponentialRampToValueAtTime(.001,t+.24+.23*power);
    src.connect(f);f.connect(env);src.start(t,Math.random());src.stop(t+.5);
  }
  function impact(force) {
    if (!c || muted || c.currentTime - crashAt < 0.13) return;
    crashAt = c.currentTime;
    const heavy = force >= 0.35,
      pitch = [1, 0.93, 1.08][variant++ % 3];
    const name=heavy?'crash_heavy':'crash_light',alternate=(heavy?heavyCount++:lightCount++)%2;
    const vol=.32+unit(force)*.29;
    if(shot(name+(alternate?'_2':''),vol,pitch)||shot(name+(alternate?'':'_2'),vol,pitch))return;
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
    if (!c || muted || shot(cues[id], id === "click" ? 0.32 : 0.49)) return;
    let t = c.currentTime;
    if(id==='warning'){tone(810,980,t,.16,.14);return tone(980,1250,t+.19,.16,.13)}
    if(['pass','near','draft','drift','broken'].includes(id)){
      const [a,b,d]={pass:[540,880,.17],near:[1230,480,.24],draft:[230,760,.36],drift:[390,585,.16],broken:[215,86,.19]}[id];
      tone(a,b,t,d,.15,'triangle');return tone(b,b*1.18,t+d*.52,d*.78,.09);
    }
    if (id === "click") return tone(770, 350, t, 0.052, 0.08);
    if (id === "buy") {
      tone(570, 610, t, 0.16, 0.11);
      return tone(880, 990, t + 0.1, 0.26, 0.14);
    }
    if (id === "tick") tone(520, 520, t, 0.16, 0.18);
    else if (id === "boost" || id === "pad")
      tone(94, 420, t, 0.46, 0.099, "triangle");
    else {
      cheer = t + 1.75;
      for (let j = 0; j < 15; j++) {
        let f = 260 + Math.random() * 480;
        tone(
          f,
          f * (1.11 + Math.random() * 0.49),
          t + 0.17 * Math.random(),
          0.51 + Math.random() * 0.93,
          0.013,
          "triangle",
        );
      }
      if (id === "pass" || id === "near") tone(1190, 210, t, 0.35, 0.145);
      else if (id === "go") tone(998, 998, t, 0.5, 0.22);
      else
        for (let i = 0; i < 5; i++)
          tone(
            [330, 415, 494, 660, 830][i],
            660,
            t + i * 0.12,
            0.49,
            0.17,
            "triangle",
          );
    }
  }
  function layer(id, vol, rate, scale = 1) {
    const real = layers.get(id),
      old = fallback.get(id);
    ramp(old.node.gain, real ? 0 : vol * scale, 0.065);
    if (real) {
      ramp(real.node.gain, vol, 0.065);
      ramp(real.src.playbackRate, rate, 0.06);
    } else if (old.src.frequency)
      ramp(
        old.src.frequency,
        [56, 103, 176, 313][engines.indexOf(id)] * rate,
        0.06,
      );
    else ramp(old.src.playbackRate, rate, 0.06);
  }
  function tick(
    sim,
    active,
    music,
    final,
    zone,
    garage,
    car,
    gas,
    contact = 0,
  ) {
    if (!c || !stands) return;
    if (!active || document.hidden) return mute();
    if (muted) {
      muted = false;
      volume();
    }
    let t = c.currentTime,
      drive = !!sim,
      speed = drive ? abs(sim.speed) : 0,
      r = drive ? unit((sim.rpm - 950) / 6700) : 0,
      x = r * 2,
      pitch = F.pitch[car] || 1,
      load = drive ? (gas ? 1 : 0.65) : 0;
    if (drive) {
      if (sim.time < prevSim) prevContact = 0;
      if (contact > prevContact) impact(Math.max(sim.bump || 0, 0.12));
      prevContact = contact;
      prevSim = sim.time;
    } else prevContact = 0;
    for (let i = 0; i < 4; i++) {
      let electric = i === 3,
        mix = electric ? 1 : unit(1 - abs(i - x));
      layer(
        engines[i],
        (electric === (car === 6) ? load : 0) * mix * (electric ? 0.24 : 0.36),
        pitch *
          (electric ? 0.61 + r * 1.19 : 1 + (x - i) * 0.29 + (gas ? 0.05 : 0)),
        [0.36, 0.14, 0.24, 0.22][i],
      );
    }
    layer("wind_loop", min(0.54, speed ** 2 * 0.00029), 0.84 + speed * 0.008);
    layer(
      "tire_skid_loop",
      drive
        ? unit((sim.slip - 0.118) * 4) * unit((speed - 4) * 0.14) * 0.36
        : 0,
      0.92 + speed * 0.004,
      0.53,
    );
    layer("nitro_loop", sim?.boost ? 0.43 : 0, 1, 0.58);
    const atRail =
      drive &&
      abs(sim.x) + 1.13 + abs(Math.sin(sim.yaw)) * 2.12 > width(sim.z) * 5.65;
    layer(
      "rail_scrape",
      atRail ? unit(speed / 20) * 0.39 : 0,
      0.8 + speed * 0.01,
      0.36,
    );
    const roar = drive
      ? max(0, 1 - abs(delta(sim.z - 23)) / 79) * 0.29 +
        max(0, cheer - t) * 0.34
      : 0;
    ramp(stands, layers.has('fans')?0:roar*level('ambient'),.05);
    for(const [i,id] of beds.entries()){
      const track=layers.get(id);if(!track)continue;
      const near=drive?unit(1-Math.min(abs(delta(sim.z-15)),abs(delta(sim.z-37)))/61):0;
      ramp(track.node.gain,i===3?near*.84+roar*.23:zone===i&&!garage?(drive?.41:.33):0,i===3?.085:.29);
    }
    const track = songs[drive ? zone + 1 : 0],
      amount = music ? (garage ? 0.3 : drive ? 0.68 : 0.55) : 0;
    if (amount && level("musicVolume") > 0) ensure(track);
    for (let k of songs)
      if (layers.has(k))
        ramp(layers.get(k).node.gain, k === track ? amount : 0, F.fade / 3);
    // The procedural score fills the music bus when the player supplies no track file.
    if (synth) {
      const fileMusic = layers.has(track);
      synth.fade(fileMusic || !amount ? 0 : amount);
      if (amount && !fileMusic) {
        synth.theme(track);
        synth.intensity(drive ? unit(speed / 44) : garage ? 0.16 : 0.3);
      }
    }
  }
  return { unlock, mute, cue, splash, impact, tick, volume };
}
