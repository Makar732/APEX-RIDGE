// Original procedural Web Audio adaptive soundtrack for APEX RIDGE.
// 100% synthesized in real time — zero external recordings, zero unconfirmed rights.

const midiHz = (n) => 440 * Math.pow(2, (n - 69) / 12);

const TRACKS = {
  // Luxury alpine showroom / menu lounge — D Dorian, 98 BPM
  menu: {
    bpm: 98,
    root: 38, // D2
    chords: [
      [0, 3, 7, 10, 14], // Dm9
      [5, 9, 12, 16],    // G7/F -> lush Dorian lift
      [7, 10, 14, 17],   // Am7
      [3, 7, 10, 14],    // Fmaj9
    ],
    arp: [0, 2, 4, 3, 1, 2, 4, 2, 0, 2, 3, 4, 2, 1, 3, 4],
    bass: [0, -1, 0, -1, 0, -1, 0, 7, 0, -1, 0, -1, 0, 3, 5, -1],
    lead: [7, -1, -1, 10, 14, -1, 12, -1, 10, -1, -1, 7, 5, -1, 7, -1],
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0],
    padCutoff: 1100,
    arpWave: 'triangle',
    bassWave: 'triangle',
    energy: 0.48,
  },
  // Sunset Pass — heroic sunset synth-drive, A minor, 126 BPM
  pass: {
    bpm: 126,
    root: 33, // A1
    chords: [
      [0, 3, 7, 10],    // Am7
      [8, 12, 15, 19],  // Fmaj7
      [3, 7, 10, 14],   // Cmaj9
      [10, 14, 17, 21], // G6
    ],
    arp: [0, 1, 2, 3, 2, 1, 3, 2, 0, 1, 2, 3, 2, 3, 2, 1],
    bass: [0, 0, 12, 0, 0, 12, 0, 0, 0, 0, 12, 0, 0, 7, 10, 12],
    lead: [12, -1, 15, 14, -1, 12, -1, 10, 12, -1, 7, -1, 10, -1, 12, -1],
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1],
    padCutoff: 1650,
    arpWave: 'sawtooth',
    bassWave: 'sawtooth',
    energy: 0.85,
  },
  // Forest Rally — kinetic breakbeat & organic pluck, E Dorian, 132 BPM
  forest: {
    bpm: 132,
    root: 40, // E2
    chords: [
      [0, 3, 7, 14],    // Em9
      [5, 9, 12, 16],   // A7
      [10, 14, 17, 21], // Dmaj7
      [7, 10, 14, 19],  // Bm7
    ],
    arp: [0, 2, 1, 3, 0, 2, 3, 1, 2, 0, 3, 1, 2, 3, 0, 2],
    bass: [0, -1, 0, 7, -1, 0, 0, -1, 0, -1, 3, -1, 5, -1, 7, 5],
    lead: [7, 10, -1, 12, -1, 10, 7, -1, 14, -1, 12, 10, -1, 7, -1, -1],
    kick: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0],
    hat: [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1],
    padCutoff: 1350,
    arpWave: 'triangle',
    bassWave: 'square',
    energy: 0.9,
  },
  // Night City — neon outrun electro, F# minor, 138 BPM
  city: {
    bpm: 138,
    root: 30, // F#1
    chords: [
      [0, 3, 7, 10],    // F#m7
      [8, 12, 15, 19],  // Dmaj7
      [3, 7, 10, 14],   // A
      [10, 14, 17, 20], // E
    ],
    arp: [0, 0, 1, 2, 3, 2, 1, 2, 0, 1, 2, 3, 3, 2, 1, 3],
    bass: [0, 0, 0, 12, 0, 0, 12, 0, 0, 0, 12, 0, 0, 10, 12, 15],
    lead: [15, -1, 12, -1, 10, 12, 15, -1, 19, -1, 15, -1, 12, 10, 7, -1],
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0],
    hat: [0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1],
    padCutoff: 2100,
    arpWave: 'sawtooth',
    bassWave: 'sawtooth',
    energy: 1.0,
  },
};

function makeNoiseBuffer(ctx) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function makeReverbIR(ctx, seconds = 1.9, decay = 2.6) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * 0.65;
    }
  }
  return buf;
}

export function createMusicEngine(ctx, destination) {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(destination);

  // Subtle glue compressor so kick/bass/lead sit cleanly without clipping.
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 18;
  comp.ratio.value = 4.5;
  comp.attack.value = 0.006;
  comp.release.value = 0.16;
  comp.connect(master);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 9500;
  filter.Q.value = 0.7;
  filter.connect(comp);

  const dryBus = ctx.createGain();
  dryBus.gain.value = 0.88;
  dryBus.connect(filter);

  const reverb = ctx.createConvolver();
  reverb.buffer = makeReverbIR(ctx);
  const wetBus = ctx.createGain();
  wetBus.gain.value = 0.24;
  reverb.connect(wetBus);
  wetBus.connect(filter);

  const noiseBuf = makeNoiseBuffer(ctx);

  let currentName = 'menu';
  let active = false;
  let stepIndex = 0;
  let barIndex = 0;
  let nextTime = 0;
  let timer = null;
  let intensity = 0.45;
  let targetVol = 0;
  let boosting = false;
  let duck = 1;
  let cutoff = 9000;

  function playKick(t, gainAmt) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(148, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gainAmt, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(env).connect(dryBus);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  function playSnare(t, gainAmt) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    bp.Q.value = 0.85;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gainAmt, t + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    src.connect(bp).connect(env);
    env.connect(dryBus);
    env.connect(reverb);
    src.start(t, Math.random() * 0.5);
    src.stop(t + 0.17);

    // Subtle tonal body
    const body = ctx.createOscillator();
    const bEnv = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(210, t);
    body.frequency.exponentialRampToValueAtTime(118, t + 0.08);
    bEnv.gain.setValueAtTime(gainAmt * 0.45, t);
    bEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    body.connect(bEnv).connect(dryBus);
    body.start(t);
    body.stop(t + 0.11);
  }

  function playHat(t, gainAmt, open = false) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7200;
    const env = ctx.createGain();
    const d = open ? 0.11 : 0.038;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gainAmt, t + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(hp).connect(env).connect(dryBus);
    src.start(t, Math.random() * 0.9);
    src.stop(t + d + 0.02);
  }

  function playBass(t, hz, dur, wave, gainAmt) {
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const env = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, t);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(hz * 0.5, t);
    lp.type = 'lowpass';
    const open = 260 + 950 * intensity + (boosting ? 650 : 0);
    lp.frequency.setValueAtTime(open * 1.45, t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(150, open * 0.45), t + dur);
    lp.Q.value = wave === 'sawtooth' ? 2.1 : 1.0;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gainAmt, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(lp);
    sub.connect(lp);
    lp.connect(env).connect(dryBus);
    osc.start(t);
    sub.start(t);
    osc.stop(t + dur + 0.03);
    sub.stop(t + dur + 0.03);
  }

  function playPad(t, chord, root, dur, padCutoff, gainAmt) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(padCutoff * (0.65 + 0.55 * intensity), t);
    lp.Q.value = 0.8;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gainAmt, t + dur * 0.25);
    env.gain.linearRampToValueAtTime(gainAmt * 0.72, t + dur * 0.78);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.05);
    lp.connect(env);
    env.connect(dryBus);
    env.connect(reverb);

    chord.forEach((semi, idx) => {
      const o = ctx.createOscillator();
      o.type = idx % 2 ? 'triangle' : 'sawtooth';
      o.frequency.setValueAtTime(midiHz(root + 12 + semi), t);
      o.detune.setValueAtTime((idx - chord.length * 0.5) * 7, t);
      o.connect(lp);
      o.start(t);
      o.stop(t + dur * 1.12);
    });
  }

  function playArp(t, hz, dur, wave, gainAmt) {
    const o = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const env = ctx.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(hz, t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400 + intensity * 2600 + (boosting ? 1800 : 0), t);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gainAmt, t + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(env);
    env.connect(dryBus);
    env.connect(reverb);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function playLead(t, hz, dur, gainAmt) {
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const env = ctx.createGain();
    o1.type = 'sawtooth';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(hz, t);
    o2.frequency.setValueAtTime(hz * 2, t);
    o1.detune.setValueAtTime(-5, t);
    o2.detune.setValueAtTime(5, t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1900 + intensity * 1900, t);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gainAmt, t + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o1.connect(lp);
    o2.connect(lp);
    lp.connect(env);
    env.connect(dryBus);
    env.connect(reverb);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.04);
    o2.stop(t + dur + 0.04);
  }

  function scheduleStep(t) {
    const tr = TRACKS[currentName] || TRACKS.menu;
    const sixteenth = 60 / tr.bpm / 4;
    const chord = tr.chords[barIndex % tr.chords.length];
    const barBeat = stepIndex % 16;

    // Pad at bar downbeat
    if (barBeat === 0) {
      playPad(t, chord, tr.root, sixteenth * 16, tr.padCutoff, currentName === 'menu' ? 0.042 : 0.034);
    }

    // Bass
    const b = tr.bass[barBeat];
    if (b >= 0 && (currentName !== 'menu' || barBeat % 4 === 0)) {
      const semi = chord[0] + b;
      playBass(t, midiHz(tr.root + semi), sixteenth * (b === 0 ? 1.8 : 0.9), tr.bassWave, 0.16 * (0.62 + 0.38 * intensity));
    }

    // Arpeggio
    const arpIdx = tr.arp[barBeat] % chord.length;
    const arpOct = currentName === 'menu' ? 24 : barBeat % 8 === 7 ? 36 : 24;
    const arpGain = (currentName === 'menu' ? 0.036 : 0.044) * (0.55 + 0.45 * intensity);
    if (currentName !== 'menu' || barBeat % 2 === 0 || barIndex % 2 === 1) {
      playArp(t, midiHz(tr.root + arpOct + chord[arpIdx]), sixteenth * 1.45, tr.arpWave, arpGain);
    }

    // Lead melody on active bars during driving or every second bar in menu
    const leadSemi = tr.lead[barBeat];
    if (leadSemi >= 0 && ((currentName !== 'menu' && (barIndex % 4 >= 1 || intensity > 0.72)) || (currentName === 'menu' && barIndex % 2 === 1))) {
      playLead(t, midiHz(tr.root + 24 + leadSemi), sixteenth * 2.4, currentName === 'menu' ? 0.025 : 0.042 * (0.5 + 0.5 * intensity));
    }

    // Percussion
    if (tr.kick[barBeat]) {
      playKick(t, currentName === 'menu' ? 0.14 : 0.34 * (0.68 + 0.32 * intensity));
    }
    if (tr.snare[barBeat] && (currentName !== 'menu' || barIndex % 2 === 1)) {
      playSnare(t, currentName === 'menu' ? 0.055 : 0.15 * (0.65 + 0.35 * intensity));
    }
    if (tr.hat[barBeat]) {
      playHat(t, (currentName === 'menu' ? 0.022 : 0.048) * (0.6 + 0.4 * intensity), barBeat === 7 || barBeat === 15);
    }

    stepIndex = (stepIndex + 1) % 16;
    if (stepIndex === 0) barIndex = (barIndex + 1) % 8;
    return sixteenth;
  }

  function pump() {
    if (!active || ctx.state !== 'running') return;
    if (nextTime < ctx.currentTime + 0.01) nextTime = ctx.currentTime + 0.04;
    while (nextTime < ctx.currentTime + 0.16) {
      nextTime += scheduleStep(nextTime);
    }
  }

  function setTrack(name) {
    const key = TRACKS[name] ? name : 'menu';
    if (key === currentName) return;
    currentName = key;
    barIndex = 0;
    stepIndex = 0;
  }

  function update({ track = 'menu', volume = 0, speedRatio = 0, boost = false, paused = false, garage = false, duckAmt = 1 }) {
    setTrack(track);
    boosting = boost;
    duck = duckAmt;
    const base = garage ? 0.44 : 0.5 + speedRatio * 0.48 + (boost ? 0.18 : 0);
    intensity += (Math.min(1, Math.max(0.35, base)) - intensity) * 0.12;
    targetVol = paused ? 0 : Math.min(1, Math.max(0, volume)) * duck;
    cutoff = paused ? 900 : garage ? 3200 : 4200 + speedRatio * 6800 + (boost ? 4500 : 0);

    const now = ctx.currentTime;
    master.gain.setTargetAtTime(targetVol * 0.62, now, targetVol > 0 ? 0.14 : 0.12);
    filter.frequency.setTargetAtTime(cutoff, now, 0.18);

    const shouldRun = targetVol > 0.004 && ctx.state === 'running';
    if (shouldRun && !active) {
      active = true;
      nextTime = now + 0.05;
      timer = setInterval(pump, 55);
      pump();
    } else if (!shouldRun && active) {
      active = false;
      clearInterval(timer);
      timer = null;
    }
  }

  function stop() {
    active = false;
    clearInterval(timer);
    timer = null;
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
  }

  return { update, stop, get track() { return currentName; }, get running() { return active; } };
}
