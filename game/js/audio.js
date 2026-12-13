// Synthesized night-water audio: no files, no network. WebAudio only.
let ctx = null, master = null, muted = false, ambienceOn = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    startAmbience();
  } catch { ctx = null; }
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, filterFreq, type = 'lowpass', delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
function startAmbience() {
  if (!ctx || ambienceOn) return; ambienceOn = true;
  // slow water lap: filtered noise breathing on an LFO
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.03 * w) / 1.03; d[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.055;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.14;
  const lfoG = ctx.createGain(); lfoG.gain.value = 0.03;
  lfo.connect(lfoG); lfoG.connect(g.gain);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(); lfo.start();
  // crickets, very far away
  const chirp = () => {
    if (!muted) tone(4200 + Math.random() * 600, 0.06, 'sine', 0.012);
    setTimeout(chirp, 700 + Math.random() * 2400);
  };
  setTimeout(chirp, 900);
}
export const sfx = {
  cast() { noise(0.35, 0.10, 2400, 'bandpass'); tone(620, 0.3, 'sine', 0.05, 180); },
  plip() { tone(880, 0.16, 'sine', 0.14, 320); noise(0.12, 0.06, 900); },
  nibble() { tone(1150, 0.07, 'sine', 0.07, 700); },
  bite() { tone(1560, 0.12, 'triangle', 0.18, 980); tone(1560, 0.12, 'triangle', 0.14, 980, 0.13); noise(0.25, 0.14, 1100); },
  hook(perfect) { noise(0.3, 0.18, 800); tone(perfect ? 1320 : 740, 0.22, 'triangle', 0.16, perfect ? 1760 : 520); },
  reelClick() { noise(0.03, 0.05, 3400, 'highpass'); },
  surge() { tone(196, 0.4, 'sawtooth', 0.06, 130); noise(0.4, 0.10, 600); },
  leap() { noise(0.45, 0.20, 1300); tone(520, 0.35, 'sine', 0.08, 1180); },
  snap() { noise(0.08, 0.3, 3800, 'highpass'); tone(2100, 0.3, 'sawtooth', 0.10, 240, 0.02); },
  escape() { tone(660, 0.5, 'sine', 0.12, 220); noise(0.5, 0.10, 700); },
  land(rarity) {
    noise(0.5, 0.22, 1000);
    const base = [523, 587, 784, 1046][rarity] || 523;
    [0, 4, 7, 12].forEach((s, i) => tone(base * Math.pow(2, s / 12), 0.34, 'triangle', 0.15, null, i * 0.09));
    if (rarity >= 2) [16, 19, 24].forEach((s, i) => tone(base * Math.pow(2, s / 12), 0.5, 'sine', 0.12, null, 0.36 + i * 0.11));
  },
  coin() { tone(1568, 0.1, 'square', 0.05); tone(2093, 0.22, 'square', 0.05, null, 0.08); },
  buy() { sfx.coin(); tone(1046, 0.2, 'triangle', 0.1, null, 0.05); },
  denied() { tone(220, 0.18, 'square', 0.06, 185); },
  page() { noise(0.14, 0.07, 2600, 'bandpass'); },
  quest() { [784, 988, 1175].forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, null, i * 0.1)); },
  dawn() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.7, 'sine', 0.1, null, i * 0.16)); },
};
