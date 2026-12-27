// Lightweight Web Audio API sound effects (zero external audio downloads, APK-ready!)
let ctx = null;
let muted = false;

function getCtx() {
  if (muted) return null;
  if (!ctx && typeof window !== 'undefined') {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, duration = 0.12, type = 'sine', gainVal = 0.14, delay = 0) {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const sfx = {
  tap: () => tone(520, 0.06, 'triangle', 0.1),
  dice: () => {
    for (let i = 0; i < 5; i++) {
      tone(280 + Math.random() * 420, 0.045, 'square', 0.06, i * 0.055);
    }
  },
  move: () => {
    tone(420, 0.07, 'sine', 0.12, 0);
    tone(560, 0.08, 'sine', 0.1, 0.05);
  },
  capture: () => {
    tone(660, 0.08, 'sawtooth', 0.1, 0);
    tone(440, 0.09, 'sawtooth', 0.1, 0.06);
    tone(880, 0.16, 'triangle', 0.12, 0.13);
  },
  chitFlip: () => {
    tone(740, 0.05, 'triangle', 0.09, 0);
    tone(980, 0.07, 'sine', 0.08, 0.04);
  },
  slap: () => {
    tone(190, 0.11, 'square', 0.16, 0);
    tone(120, 0.15, 'triangle', 0.18, 0.03);
    tone(880, 0.18, 'sine', 0.1, 0.08);
  },
  correct: () => {
    tone(523.25, 0.1, 'triangle', 0.13, 0);
    tone(659.25, 0.1, 'triangle', 0.13, 0.09);
    tone(783.99, 0.18, 'triangle', 0.14, 0.18);
  },
  wrong: () => {
    tone(290, 0.14, 'sine', 0.11, 0);
    tone(220, 0.22, 'sine', 0.11, 0.12);
  },
  win: () => {
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => {
      tone(f, i === 5 ? 0.42 : 0.14, 'triangle', 0.14, i * 0.11);
    });
  },
};
