// APEX RIDGE · original procedural score. Synthesized live from oscillators
// and noise — no samples, no external recordings, no third-party rights.
// Four themes: menu/garage, Sunset Pass, Forest Rally, Neon City.
const A4 = 440;
const semi = (n) => A4 * Math.pow(2, n / 12);
const rng = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
// Scale degrees relative to A4 in semitones.
const THEMES = {
  music_menu: {
    bpm: 84, root: -12, wave: 'triangle',
    chords: [[0, 3, 7], [-4, 0, 3], [-9, -5, -2], [-2, 2, 5]], // Am F C G
    bass: [0, -4, -9, -2], lead: [7, 10, 12, 10, 7, 5, 7, 3],
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    clap: [], hat: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
    arp: 2, drive: 0, seed: 11,
  },
  music_pass: {
    bpm: 112, root: -14, wave: 'sawtooth',
    chords: [[0, 3, 7], [-4, 0, 3], [-9, -5, -1], [-2, 2, 5]], // Dm Bb F C
    bass: [0, -4, -9, -2], lead: [3, 7, 10, 12, 10, 7, 8, 7],
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    clap: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat: [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1],
    arp: 4, drive: 1, seed: 23,
  },
  music_forest: {
    bpm: 96, root: -9, wave: 'triangle',
    chords: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -2, 2]], // Em D C Bm
    bass: [0, -2, -4, -5], lead: [7, 10, 12, 14, 12, 10, 7, 5],
    kick: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
    clap: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    hat: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1],
    arp: 3, drive: .55, seed: 37,
  },
  music_city: {
    bpm: 126, root: -16, wave: 'square',
    chords: [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]], // F#m F#m D E
    bass: [0, 0, -4, -2], lead: [12, 15, 12, 10, 12, 17, 15, 12],
    kick: [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0],
    clap: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1],
    arp: 6, drive: 1, seed: 53,
  },
};
export function musicSynth(dest) {
  const c = dest.context;
  const out = c.createGain();
  out.gain.value = 0;
  out.connect(dest);
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 4;
  comp.connect(out);
  let current = null, pending = null, gain = null, step = 0, bar = 0, next = 0, timer = 0, level = 0, want = 0, running = false;
  const noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  function env(t, peak, a, d, node, floor = 0.0001) {
    const g = c.createGain();
    g.gain.setValueAtTime(floor, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(floor, t + a + d);
    g.connect(node);
    return g;
  }
  function noiseHit(t, dur, hz, peak, type = 'bandpass', q = 1) {
    const s = c.createBufferSource(), f = c.createBiquadFilter();
    s.buffer = noise;
    s.loop = true;
    f.type = type; f.frequency.value = hz; f.Q.value = q;
    const g = env(t, peak, 0.002, dur, comp);
    s.connect(f); f.connect(g);
    s.start(t, Math.random() * 1.4); s.stop(t + dur + 0.06);
  }
  function tone(t, freq, dur, peak, type, dest2, glideTo = 0, a = 0.004) {
    const o = c.createOscillator(), f = c.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur * .92);
    f.type = 'lowpass'; f.frequency.value = Math.min(9000, freq * 6 + 900);
    const g = env(t, peak, a, dur, dest2 || comp);
    o.connect(f); f.connect(g);
    o.start(t); o.stop(t + dur + 0.08);
  }
  function kick(t, hard = 1) {
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(128, t);
    o.frequency.exponentialRampToValueAtTime(41, t + 0.11);
    const g = env(t, .62 * hard, 0.002, 0.17, comp);
    o.connect(g); o.start(t); o.stop(t + 0.24);
    noiseHit(t, 0.015, 1800, .09 * hard, 'highpass');
  }
  function hat(t, open, hard = 1) {
    noiseHit(t, open ? 0.11 : 0.028, 8600, (open ? .08 : .055) * hard, 'highpass', 1.2);
  }
  function clap(t, hard = 1) {
    noiseHit(t, 0.09, 1750, .17 * hard, 'bandpass', 1.6);
    noiseHit(t + 0.012, 0.12, 2400, .1 * hard, 'bandpass', 1.2);
  }
  function bassNote(t, freq, dur, drive) {
    const o = c.createOscillator(), f = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = freq;
    f.type = 'lowpass'; f.Q.value = drive > .8 ? 7 : 2.4;
    f.frequency.setValueAtTime(freq * 2.2 + 180, t);
    f.frequency.exponentialRampToValueAtTime(freq * 1.15 + 90, t + dur * .8);
    const g = env(t, .21, 0.008, dur, comp);
    o.connect(f); f.connect(g);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function padChord(t, freqs, dur) {
    for (const f0 of freqs) for (const det of [-5, 4]) {
      const o = c.createOscillator(), f = c.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.value = f0;
      o.detune.value = det;
      f.type = 'lowpass'; f.frequency.value = 760; f.Q.value = .7;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(.026, t + dur * .3);
      g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.02);
      g.connect(comp);
      o.connect(f); f.connect(g);
      o.start(t); o.stop(t + dur * 1.05);
    }
  }
  function pluck(t, freq, dur, peak, type = 'triangle', vibrato = 0) {
    const o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), f = c.createBiquadFilter();
    o.type = type; o.frequency.value = freq;
    if (vibrato) { v.frequency.value = 5.2; vg.gain.value = vibrato; v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(t + dur + .1); }
    f.type = 'lowpass'; f.frequency.value = Math.min(7200, freq * 4.2 + 700);
    const g = env(t, peak, 0.006, dur, comp);
    o.connect(f); f.connect(g);
    o.start(t); o.stop(t + dur + 0.06);
  }
  // Schedule one 16th note of the pattern.
  function cell(theme, s, t) {
    const T = theme, i = s % 16, four = Math.floor(s / 16) % 4, root = T.root;
    const beat = 60 / T.bpm, step16 = beat / 4;
    const hard = .82 + .34 * level;
    if (T.kick[i] && (level > .05 || i % 8 === 0)) kick(t, hard * (T.drive ? 1 : .55));
    if (T.hat[i] && level > .02) hat(t, i % 8 === 7, hard);
    if (T.clap[i]) clap(t, hard);
    if (i % 8 === 0) bassNote(t, semi(root - 24 + T.bass[four]), beat * .92, T.drive);
    if (i === 8 && T.drive > .8) bassNote(t, semi(root - 24 + T.bass[four] + 12), beat * .42, T.drive);
    if (i === 0) padChord(t, T.chords[four].map(d => semi(root + d)), beat * 4);
    if (i % T.arp === 0 && (level > .12 || T === THEMES.music_menu)) {
      const seq = [0, 7, 12, 10, 7, 3, 5, 7];
      const n = seq[(s / T.arp | 0) % seq.length] + T.chords[four][((s / T.arp | 0) + 1) % 3];
      pluck(t, semi(root + 12 + n), step16 * (T.arp + .6), T.wave === 'square' ? .05 : .062, T.wave === 'square' ? 'square' : 'triangle');
    }
    if (level > .34 && i % 2 === (T.drive ? 0 : 1)) {
      const mel = T.lead[(s >> 1) % T.lead.length];
      if ((s >> 1) % 2 === 0 || T.drive > .8) pluck(t, semi(root + 12 + mel), beat * .46, .07, T.wave === 'sawtooth' ? 'triangle' : 'sine', T === THEMES.music_forest ? 4.5 : 0);
    }
  }
  function schedule(horizon) {
    if (!running) return;
    if (!Number.isFinite(horizon)) horizon = c.currentTime + 0.22;
    while (next < horizon) {
      if (pending && pending !== current) {
        // Bar-line switch: start the incoming theme on the next downbeat.
        if (step % 16 === 0) { current = pending; step = 0; bar = 0; }
      }
      if (current) cell(THEMES[current], step, next);
      const bpm = (THEMES[current || pending || 'music_menu']).bpm;
      next += 60 / bpm / 4;
      step++;
      if (step % 16 === 0) bar++;
    }
  }
  function theme(id) {
    if (!THEMES[id] || pending === id) return;
    pending = id;
    if (!current) { current = id; pending = id; }
    if (!running) start();
  }
  function start() {
    running = true;
    if (!next) next = c.currentTime + 0.08;
    if (!timer) timer = setInterval(schedule, 55);
    schedule();
  }
  function fade(target, d = 1.15) {
    want = target;
    if (target > 0 && !running) start();
    out.gain.setTargetAtTime(target, c.currentTime, d / 3);
  }
  return {
    theme,
    fade,
    intensity(x) { level = Math.max(0, Math.min(1, x)); },
    stop() { fade(0); },
    // Deterministic scheduling for offline render tests.
    _pump(t) { running = true; if (!next) next = 0.05; schedule(t); },
  };
}
