// Ashen Banner Tactics — synthesized sound: every effect is WebAudio
// oscillators and filtered noise, so the game ships with zero audio files.

let ctx = null;
let enabled = true;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setSoundEnabled(on) { enabled = on; }
export function soundEnabled() { return enabled; }

function tone(freq, dur, { type = 'sine', gain = 0.16, slideTo = null, delay = 0 } = {}) {
  if (!enabled) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, { gain = 0.14, freq = 1200, q = 0.8, delay = 0, sweepTo = null } = {}) {
  if (!enabled) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  filter.Q.value = q;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.07, { type: 'triangle', gain: 0.1 }); },
  step() { noise(0.05, { gain: 0.05, freq: 500, q: 1.4 }); },
  confirm() { tone(523, 0.09, { type: 'triangle', gain: 0.12 }); tone(784, 0.12, { type: 'triangle', gain: 0.12, delay: 0.07 }); },
  cancel() { tone(392, 0.1, { type: 'triangle', gain: 0.1, slideTo: 300 }); },
  slash() { noise(0.16, { gain: 0.16, freq: 2600, sweepTo: 700, q: 1.1 }); },
  bow() { noise(0.12, { gain: 0.1, freq: 1800, sweepTo: 3200, q: 2 }); tone(220, 0.08, { type: 'triangle', gain: 0.06, slideTo: 160 }); },
  fire() { noise(0.4, { gain: 0.18, freq: 600, sweepTo: 2400, q: 0.7 }); tone(140, 0.35, { type: 'sawtooth', gain: 0.05, slideTo: 320 }); },
  hit() { tone(150, 0.14, { type: 'square', gain: 0.12, slideTo: 70 }); noise(0.1, { gain: 0.12, freq: 900 }); },
  crit() { tone(880, 0.16, { type: 'square', gain: 0.1, slideTo: 1760 }); tone(120, 0.22, { type: 'square', gain: 0.14, slideTo: 55, delay: 0.03 }); },
  miss() { noise(0.18, { gain: 0.09, freq: 1400, sweepTo: 500, q: 1.6 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, { type: 'sine', gain: 0.11, delay: i * 0.09 })); },
  death() { tone(330, 0.5, { type: 'triangle', gain: 0.13, slideTo: 82 }); },
  drum() { tone(82, 0.32, { type: 'sine', gain: 0.3, slideTo: 48 }); noise(0.08, { gain: 0.06, freq: 300 }); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.15, delay: i * 0.14 })); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, { type: 'triangle', gain: 0.14, delay: i * 0.18 })); },
};
