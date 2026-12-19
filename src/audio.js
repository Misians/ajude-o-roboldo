// Procedural Web Audio SFX. No audio files.
let ctx = null;
let master = null;
let muted = localStorage.getItem('eco-muted') === '1';

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  localStorage.setItem('eco-muted', muted ? '1' : '0');
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.55, ctx.currentTime, 0.02);
  return muted;
}

function tone(freq, { at = 0, dur = 0.15, type = 'sine', vol = 0.25, to = freq } = {}) {
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.03);
}

function noise({ at = 0, dur = 0.25, vol = 0.3, from = 1200, to = 200, type = 'lowpass' } = {}) {
  const t = ctx.currentTime + at;
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

const SFX = {
  ui: () => tone(660, { dur: 0.07, type: 'triangle', vol: 0.15 }),
  grab: () => {
    tone(260, { to: 720, dur: 0.16, type: 'triangle' });
    tone(520, { to: 1040, at: 0.05, dur: 0.12, vol: 0.1 });
  },
  throw: () => {
    noise({ dur: 0.2, vol: 0.22, from: 500, to: 2600, type: 'bandpass' });
    tone(420, { to: 160, dur: 0.16, type: 'triangle', vol: 0.16 });
  },
  correct: (combo = 1) => {
    const k = 2 ** (Math.min(combo - 1, 5) / 12);
    [523, 659, 784, 1047].forEach((f, i) => tone(f * k, { at: i * 0.07, dur: 0.3, type: 'triangle', vol: 0.22 }));
  },
  wrong: () => {
    tone(150, { dur: 0.2, type: 'sawtooth', vol: 0.2 });
    tone(112, { at: 0.2, dur: 0.32, type: 'sawtooth', vol: 0.2 });
  },
  pulse: () => {
    tone(1500, { to: 130, dur: 0.38, type: 'sawtooth', vol: 0.16 });
    noise({ dur: 0.32, vol: 0.2, from: 5000, to: 500, type: 'bandpass' });
  },
  soothe: () => [392, 523, 659, 880].forEach((f, i) => tone(f, { at: i * 0.11, dur: 0.7, vol: 0.16 })),
  telegraph: () => tone(90, { to: 520, dur: 0.95, type: 'sawtooth', vol: 0.15 }),
  shockwave: () => {
    noise({ dur: 0.65, vol: 0.4, from: 900, to: 60 });
    tone(130, { to: 38, dur: 0.6, vol: 0.4 });
  },
  damage: () => {
    tone(170, { to: 44, dur: 0.32, vol: 0.5 });
    noise({ dur: 0.18, vol: 0.32, from: 1600, to: 120 });
  },
  step: () => noise({ dur: 0.07, vol: 0.05, from: 420, to: 130 }),
  talk: () => tone(170 + Math.random() * 130, { dur: 0.05, type: 'square', vol: 0.045 }),
  ready: () => tone(880, { to: 1320, dur: 0.12, vol: 0.12 }),
  act: () => [196, 262, 330, 392].forEach((f, i) => tone(f, { at: i * 0.1, dur: 0.4, type: 'triangle', vol: 0.2 })),
  victory: () => {
    [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * 0.14, dur: 0.35, type: 'triangle', vol: 0.26 }));
    [262, 330, 392, 523].forEach((f) => tone(f, { at: 0.98, dur: 1.4, vol: 0.12 }));
  },
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, { at: i * 0.2, dur: 0.4, type: 'triangle', vol: 0.22 })),
};

export function sfx(name, arg) {
  if (ctx && !muted) SFX[name](arg);
}
