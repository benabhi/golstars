// Sound: background music and effects, all synthesized with the Web Audio API (no files).
// -----------------------------------------------------------------------------
// Browsers only allow audio after a user gesture, so the audio context is created on the
// first click or key press. Music and effects have their own switch, kept per browser.
// -----------------------------------------------------------------------------
import { storage } from '../state/storage';
import { startMusicLoop, type MusicLoop } from './music';

export const sound = {
  music: storage.get('music', true),
  sfx: storage.get('sfx', true),
};

let ctx: AudioContext | null = null;
let master: GainNode;
let musicBus: GainNode;
let sfxBus: GainNode;
let noise: AudioBuffer;
let loop: MusicLoop | null = null;

const MUSIC_VOLUME = 0.32;
const SFX_VOLUME = 0.55;

/** Creates the audio graph on the first user gesture (browsers block audio before that). */
function ensure(): AudioContext | null {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }
  const AC =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(comp).connect(ctx.destination);
  musicBus = ctx.createGain();
  musicBus.gain.value = 0;
  musicBus.connect(master);
  sfxBus = ctx.createGain();
  sfxBus.gain.value = SFX_VOLUME;
  sfxBus.connect(master);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return ctx;
}

/** Hooks the first gesture (to unlock audio) and the click sound of every button. */
export function installSound(): void {
  const unlock = () => {
    if (!ensure()) return;
    if (sound.music) startMusic();
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
  document.addEventListener(
    'click',
    (e) => {
      const el = (e.target as Element | null)?.closest('button, [role="button"]');
      if (el && !(el as HTMLButtonElement).disabled) sfx.click();
    },
    true,
  );
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend();
    else void ctx.resume();
  });
}

function startMusic(): void {
  if (!ctx) return;
  if (!loop) loop = startMusicLoop(ctx, musicBus, noise);
  const now = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(now);
  musicBus.gain.setTargetAtTime(MUSIC_VOLUME, now, 0.6);
}

function stopMusic(): void {
  if (!ctx || !loop) return;
  const now = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(now);
  musicBus.gain.setTargetAtTime(0, now, 0.25);
  const l = loop;
  loop = null;
  setTimeout(() => l.stop(), 1500);
}

export function toggleMusic(): void {
  sound.music = !sound.music;
  storage.set('music', sound.music);
  ensure();
  if (sound.music) startMusic();
  else stopMusic();
}

export function toggleSfx(): void {
  sound.sfx = !sound.sfx;
  storage.set('sfx', sound.sfx);
  if (sound.sfx) sfx.click();
}

/** Lowers the music for a moment (goal celebration). */
function duck(seconds: number): void {
  if (!ctx || !loop || !sound.music) return;
  const now = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(now);
  musicBus.gain.setTargetAtTime(MUSIC_VOLUME * 0.25, now, 0.08);
  musicBus.gain.setTargetAtTime(MUSIC_VOLUME, now + seconds, 0.8);
}

// ------------------------------------------------------------ building blocks
function tone(
  freq: number,
  start: number,
  dur: number,
  {
    type = 'sine',
    vol = 0.3,
    attack = 0.005,
    to,
  }: { type?: OscillatorType; vol?: number; attack?: number; to?: number } = {},
): void {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (to) o.frequency.exponentialRampToValueAtTime(to, start + dur);
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(vol, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(sfxBus);
  o.start(start);
  o.stop(start + dur + 0.05);
}

function noiseBurst(
  start: number,
  dur: number,
  {
    vol = 0.3,
    type = 'bandpass',
    freq = 1200,
    to,
    q = 1,
    attack = 0.005,
  }: { vol?: number; type?: BiquadFilterType; freq?: number; to?: number; q?: number; attack?: number } = {},
): void {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, start);
  if (to) f.frequency.exponentialRampToValueAtTime(to, start + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(vol, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(f).connect(g).connect(sfxBus);
  src.start(start, Math.random());
  src.stop(start + dur + 0.05);
}

/** Referee whistle: two close tones with a fast trill. */
function whistle(start: number, dur: number): void {
  if (!ctx) return;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(0.16, start + 0.02);
  g.gain.setValueAtTime(0.16, start + dur - 0.05);
  g.gain.linearRampToValueAtTime(0, start + dur);
  const trill = ctx.createOscillator();
  const depth = ctx.createGain();
  trill.frequency.value = 28;
  depth.gain.value = 90;
  trill.connect(depth);
  for (const f of [2650, 2790]) {
    const o = ctx.createOscillator();
    o.frequency.value = f;
    depth.connect(o.frequency);
    o.connect(g);
    o.start(start);
    o.stop(start + dur + 0.02);
  }
  g.connect(sfxBus);
  trill.start(start);
  trill.stop(start + dur + 0.02);
}

/** Runs an effect only when effects are on and audio is unlocked. */
function play(fn: (t: number) => void): void {
  if (!sound.sfx || !ensure() || !ctx) return;
  fn(ctx.currentTime + 0.01);
}

// ------------------------------------------------------------ effects
export const sfx = {
  /** Button press. */
  click: () =>
    play((t) => {
      tone(1350, t, 0.06, { type: 'triangle', vol: 0.12, to: 900 });
      noiseBurst(t, 0.03, { vol: 0.05, freq: 4000, type: 'highpass' });
    }),
  /** A card flies to the table. */
  card: () =>
    play((t) => {
      noiseBurst(t, 0.22, { vol: 0.22, freq: 700, to: 3200, q: 0.8, attack: 0.04 });
      tone(180, t + 0.16, 0.08, { vol: 0.12, to: 90 });
    }),
  /** Turn banner sweeping in. */
  banner: () =>
    play((t) => {
      noiseBurst(t, 0.5, { vol: 0.18, freq: 300, to: 2600, q: 0.6, attack: 0.12 });
      tone(110, t + 0.05, 0.35, { type: 'sine', vol: 0.22, to: 70 });
    }),
  /** Good news for you (duel won). */
  good: () =>
    play((t) => {
      tone(784, t, 0.18, { type: 'triangle', vol: 0.14 });
      tone(1175, t + 0.09, 0.28, { type: 'triangle', vol: 0.14 });
    }),
  /** Bad news (duel lost). */
  bad: () =>
    play((t) => {
      tone(523, t, 0.2, { type: 'triangle', vol: 0.13 });
      tone(392, t + 0.1, 0.32, { type: 'triangle', vol: 0.13 });
    }),
  /** Kick-off whistle. */
  kickOff: () => play((t) => whistle(t, 0.55)),
  /** Final whistle: short, short, long. */
  finalWhistle: () =>
    play((t) => {
      whistle(t, 0.22);
      whistle(t + 0.34, 0.22);
      whistle(t + 0.68, 0.9);
    }),
  /** Goal: the crowd roars and a horn chord. */
  goal: () => {
    duck(2.8);
    play((t) => {
      noiseBurst(t, 2.8, { vol: 0.5, type: 'lowpass', freq: 900, to: 1600, q: 0.4, attack: 0.35 });
      noiseBurst(t + 0.1, 2.4, { vol: 0.18, freq: 2400, q: 0.7, attack: 0.4 });
      for (const f of [233, 294, 349]) tone(f, t + 0.05, 1.1, { type: 'sawtooth', vol: 0.05, attack: 0.04 });
    });
  },
};
