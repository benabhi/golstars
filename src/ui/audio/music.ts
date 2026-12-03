// Background music: a short stadium-anthem loop synthesized on the fly
// (pad chords, syncopated bass, drums, an arpeggio every other pass and a soft crowd bed).
// Notes are scheduled a little ahead of time with the usual Web Audio lookahead pattern.

export interface MusicLoop {
  stop(): void;
}

const BPM = 100;
const STEP = 60 / BPM / 4; // a sixteenth note, in seconds
const STEPS_PER_BAR = 16;

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

// vi - IV - I - V in C major, with close voice leading
const CHORDS: { bass: number; pad: number[] }[] = [
  { bass: 45, pad: [57, 60, 64] }, // Am
  { bass: 41, pad: [57, 60, 65] }, // F
  { bass: 48, pad: [55, 60, 64] }, // C
  { bass: 43, pad: [55, 59, 62] }, // G
];
const BASS_STEPS = [0, 3, 6, 8, 11, 14];
const ARP = [0, 1, 2, 1, 0, 1, 2, 3];

export function startMusicLoop(ctx: AudioContext, out: AudioNode, noise: AudioBuffer): MusicLoop {
  const bus = ctx.createGain();
  bus.gain.value = 1;
  bus.connect(out);

  // a soft echo for the pad and the arpeggio
  const echo = ctx.createDelay(1);
  echo.delayTime.value = STEP * 3;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.28;
  const echoOut = ctx.createGain();
  echoOut.gain.value = 0.35;
  echo.connect(feedback).connect(echo);
  echo.connect(echoOut).connect(bus);

  const padFilter = ctx.createBiquadFilter();
  padFilter.type = 'lowpass';
  padFilter.frequency.value = 1100;
  padFilter.Q.value = 0.7;
  padFilter.connect(bus);
  padFilter.connect(echo);

  // crowd bed: filtered noise that breathes slowly
  const crowd = ctx.createBufferSource();
  crowd.buffer = noise;
  crowd.loop = true;
  const crowdFilter = ctx.createBiquadFilter();
  crowdFilter.type = 'bandpass';
  crowdFilter.frequency.value = 650;
  crowdFilter.Q.value = 0.5;
  const crowdGain = ctx.createGain();
  crowdGain.gain.value = 0.045;
  const swell = ctx.createOscillator();
  const swellDepth = ctx.createGain();
  swell.frequency.value = 0.07;
  swellDepth.gain.value = 0.02;
  swell.connect(swellDepth).connect(crowdGain.gain);
  crowd.connect(crowdFilter).connect(crowdGain).connect(bus);
  crowd.start();
  swell.start();

  const env = (g: GainNode, t: number, vol: number, attack: number, dur: number) => {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  };

  const pad = (notes: number[], t: number, dur: number) => {
    for (const n of notes)
      for (const detune of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = midi(n);
        o.detune.value = detune;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.03, t + 0.35);
        g.gain.setValueAtTime(0.03, t + dur - 0.3);
        g.gain.linearRampToValueAtTime(0, t + dur);
        o.connect(g).connect(padFilter);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
  };

  const bass = (n: number, t: number) => {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = midi(n);
    const sub = ctx.createOscillator();
    sub.frequency.value = midi(n - 12);
    const g = ctx.createGain();
    env(g, t, 0.2, 0.01, STEP * 2.6);
    o.connect(g);
    sub.connect(g);
    g.connect(bus);
    for (const x of [o, sub]) {
      x.start(t);
      x.stop(t + STEP * 3);
    }
  };

  const kick = (t: number) => {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    const g = ctx.createGain();
    env(g, t, 0.55, 0.003, 0.28);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + 0.3);
  };

  const hit = (t: number, freq: number, type: BiquadFilterType, vol: number, dur: number) => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    env(g, t, vol, 0.002, dur);
    src.connect(f).connect(g).connect(bus);
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + 0.02);
  };

  const pluck = (n: number, t: number) => {
    const o = ctx.createOscillator();
    o.type = 'square';
    o.frequency.value = midi(n);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(3200, t);
    f.frequency.exponentialRampToValueAtTime(600, t + 0.2);
    const g = ctx.createGain();
    env(g, t, 0.045, 0.004, 0.22);
    o.connect(f).connect(g);
    g.connect(bus);
    g.connect(echo);
    o.start(t);
    o.stop(t + 0.25);
  };

  let step = 0;
  let next = ctx.currentTime + 0.1;
  const tick = () => {
    while (next < ctx.currentTime + 0.3) {
      const bar = Math.floor(step / STEPS_PER_BAR);
      const s = step % STEPS_PER_BAR;
      const chord = CHORDS[bar % CHORDS.length];
      const pass = Math.floor(bar / CHORDS.length) % 2;
      if (s === 0) pad(chord.pad, next, STEP * STEPS_PER_BAR);
      if (BASS_STEPS.includes(s)) bass(s === 8 ? chord.bass + 12 : chord.bass, next);
      if (s === 0 || s === 8 || (pass === 1 && s === 10)) kick(next);
      if (s === 4 || s === 12) {
        hit(next, 1700, 'bandpass', 0.2, 0.16);
        hit(next, 5200, 'highpass', 0.05, 0.09);
      }
      if (s % 2 === 0) hit(next, 7500, 'highpass', s % 4 === 2 ? 0.06 : 0.03, 0.04);
      if (pass === 1 && s % 2 === 0) {
        const notes = [...chord.pad, chord.pad[0] + 12];
        pluck(notes[ARP[(s / 2) % ARP.length]] + 12, next);
      }
      next += STEP;
      step++;
    }
  };
  tick();
  const timer = setInterval(tick, 50);

  return {
    stop() {
      clearInterval(timer);
      crowd.stop();
      swell.stop();
      bus.disconnect();
    },
  };
}
