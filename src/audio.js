// All sound is synthesised with the Web Audio API: no audio files needed.
// Every function is safe to call before the context exists (it just does nothing),
// which also keeps the headless test bot quiet.
import { clamp, vrnd, vrand } from './util.js';

let A = null, master, sfx, amb, mus, noiseBuf, ambNodes = [], hum, humGain;
let vol = 0.7, musicVol = 0.6, listenerX = 0;

export function startAudio() {
  if (A) { if (A.state === 'suspended') A.resume(); return; }
  try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { A = null; return; }
  master = A.createGain(); master.gain.value = vol;
  const comp = A.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  master.connect(comp).connect(A.destination);
  sfx = A.createGain(); sfx.connect(master);
  amb = A.createGain(); amb.gain.value = 0.9; amb.connect(master);
  mus = A.createGain(); mus.gain.value = musicVol; mus.connect(master);
  noiseBuf = A.createBuffer(1, A.sampleRate * 2, A.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // the torch's warm electrical hum, faded with torch state
  hum = A.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 60;
  const hf = A.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 180;
  humGain = A.createGain(); humGain.gain.value = 0;
  hum.connect(hf).connect(humGain).connect(sfx); hum.start();
  if (pendingArea) setArea(pendingArea);
}

export function setVolume(v, m) { vol = v; if (m != null) musicVol = m; if (master) master.gain.value = v; if (mus) mus.gain.value = musicVol; }
export const audioReady = () => !!A;

function out(pan) {
  if (pan == null || !A.createStereoPanner) return sfx;
  const p = A.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(sfx); return p;
}
// pan / distance falloff from a world x position
function at(x, range = 14) {
  if (x == null) return { pan: null, v: 1 };
  const d = x - listenerX;
  return { pan: d / range, v: clamp(1 - Math.abs(d) / (range * 1.6), 0, 1) };
}

export function tone(f, dur, type = 'sine', v = 0.2, to = null, x = null, delay = 0, dest = null) {
  if (!A) return;
  const s = at(x); if (s.v <= 0.01) return;
  const o = A.createOscillator(), g = A.createGain(), n = A.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(f, n);
  if (to) o.frequency.exponentialRampToValueAtTime(to, n + dur);
  g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v * s.v, n + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0004, n + dur);
  o.connect(g).connect(dest || out(s.pan)); o.start(n); o.stop(n + dur + 0.05);
}
export function noise(dur, f, v, q = 1, x = null, type = 'bandpass', delay = 0, fTo = null) {
  if (!A) return;
  const s = at(x); if (s.v <= 0.01) return;
  const src = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(), n = A.currentTime + delay;
  src.buffer = noiseBuf; src.loop = true; b.type = type; b.frequency.setValueAtTime(f, n); b.Q.value = q;
  if (fTo) b.frequency.exponentialRampToValueAtTime(fTo, n + dur);
  g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v * s.v, n + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0004, n + dur);
  src.connect(b).connect(g).connect(out(s.pan)); src.start(n, Math.random()); src.stop(n + dur + 0.05);
}

// ---- ambience beds per area -------------------------------------------------
const AREAS = {
  laundry: { drone: [55, 55.3, 82.4], noiseF: 260, noiseV: 0.05, drip: 0.2, tint: 'sine' },
  kitchen: { drone: [49, 49.4, 73.4], noiseF: 400, noiseV: 0.04, drip: 0.05, tint: 'triangle' },
  toys: { drone: [65.4, 65.8, 98], noiseF: 300, noiseV: 0.03, drip: 0, tint: 'sine', box: true },
  basement: { drone: [41.2, 41.5, 61.7], noiseF: 180, noiseV: 0.07, drip: 1, tint: 'sine' },
  lamps: { drone: [46.2, 46.5, 69.3], noiseF: 320, noiseV: 0.045, drip: 0, tint: 'triangle', wind: true },
  roof: { drone: [43.6, 43.9, 65.4], noiseF: 600, noiseV: 0.09, drip: 0, tint: 'sine', wind: true },
  title: { drone: [55, 55.2, 82.4], noiseF: 220, noiseV: 0.04, drip: 0.1, tint: 'sine' },
};
let pendingArea = null, area = null, nextNote = 2, nextDrip = 1;
export function setArea(name) {
  pendingArea = name;
  if (!A || area === name) return;
  area = name;
  const now = A.currentTime;
  for (const n of ambNodes) { try { n.g.gain.setTargetAtTime(0, now, 0.6); n.s.stop(now + 3); } catch (e) { /* already stopped */ } }
  ambNodes = [];
  const cfg = AREAS[name] || AREAS.title;
  cfg.drone.forEach((f, i) => {
    const o = A.createOscillator(), g = A.createGain();
    o.type = cfg.tint; o.frequency.value = f; g.gain.value = 0;
    g.gain.setTargetAtTime(i < 2 ? 0.045 : 0.02, now, 1.5);
    o.connect(g).connect(amb); o.start(); ambNodes.push({ s: o, g });
  });
  const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain();
  s.buffer = noiseBuf; s.loop = true; b.type = 'lowpass'; b.frequency.value = cfg.noiseF; g.gain.value = 0;
  g.gain.setTargetAtTime(cfg.noiseV, now, 1.5);
  s.connect(b).connect(g).connect(amb); s.start(); ambNodes.push({ s, g });
  if (cfg.wind) {
    const w = A.createBufferSource(), wb = A.createBiquadFilter(), wg = A.createGain(), lfo = A.createOscillator(), lg = A.createGain();
    w.buffer = noiseBuf; w.loop = true; wb.type = 'bandpass'; wb.frequency.value = 500; wb.Q.value = 0.7; wg.gain.value = 0;
    wg.gain.setTargetAtTime(name === 'roof' ? 0.07 : 0.025, now, 2);
    lfo.frequency.value = 0.13; lg.gain.value = 260; lfo.connect(lg).connect(wb.frequency); lfo.start();
    w.connect(wb).connect(wg).connect(amb); w.start(); ambNodes.push({ s: w, g: wg }, { s: lfo, g: lg });
  }
  area_cfg = cfg;
}
let area_cfg = AREAS.title;

const SCALE = [220, 246.9, 261.6, 329.6, 349.2, 440, 493.9, 523.3, 659.3, 698.5];
export function tickAudio(dt, ctx) {
  if (!A) return;
  listenerX = ctx.x ?? listenerX;
  humGain.gain.setTargetAtTime(ctx.torch ? 0.012 : 0, A.currentTime, 0.05);
  hum.frequency.setTargetAtTime(60 + (ctx.flicker || 0) * 8, A.currentTime, 0.05);
  nextNote -= dt;
  if (nextNote < 0) {
    nextNote = vrnd(2, 5.5);
    const f = SCALE[Math.floor(vrand() * SCALE.length)];
    if (area_cfg.box) tone(f * 2, 1.6, 'triangle', 0.02, null, null, 0, mus);
    else tone(f * (vrand() < 0.5 ? 1 : 2), 3, 'sine', 0.016, null, null, 0, mus);
  }
  if (area_cfg.drip) {
    nextDrip -= dt * area_cfg.drip;
    if (nextDrip < 0) { nextDrip = vrnd(0.8, 3); const f = vrnd(900, 1800); tone(f, 0.12, 'sine', 0.05, f * 0.5, listenerX + vrnd(-10, 10)); }
  }
}

// ---- one-shot effects ---------------------------------------------------
export const sfxs = {
  step(x, soft, loud) { noise(0.07, soft ? vrnd(180, 260) : vrnd(320, 520), loud ? 0.13 : soft ? 0.03 : 0.08, 1, x); },
  jump() { noise(0.1, 700, 0.06); tone(190, 0.12, 'sine', 0.04, 270); },
  land(soft) { noise(0.12, soft ? 140 : 200, soft ? 0.05 : 0.2); },
  click(on) { noise(0.03, 2600, 0.22, 3); tone(on ? 1400 : 900, 0.04, 'square', 0.03); },
  chime(n = 3) { for (let i = 0; i < n; i++) tone(SCALE[i + 2] * 2, 1.1, 'sine', 0.09, null, null, i * 0.09); },
  spark() { for (let i = 0; i < 5; i++) tone(SCALE[i + 4] * 2, 0.9, 'triangle', 0.06, null, null, i * 0.06); tone(2640, 1.2, 'sine', 0.03); },
  checkpoint() { noise(0.4, 900, 0.06, 0.6, null, 'bandpass', 0, 3000); tone(330, 1.6, 'sine', 0.08); tone(494, 1.6, 'sine', 0.06, null, null, 0.12); },
  puzzle() { tone(392, 0.25, 'triangle', 0.12); tone(587, 0.4, 'triangle', 0.12, null, null, 0.1); tone(784, 1.0, 'sine', 0.1, null, null, 0.22); noise(0.3, 3000, 0.05, 2, null, 'bandpass', 0.22); },
  wake(x) { tone(520, 0.3, 'sine', 0.05, 780, x); },
  note(i, x) { tone(SCALE[i % SCALE.length] * 2, 1.4, 'triangle', 0.14, null, x); tone(SCALE[i % SCALE.length] * 4, 0.8, 'sine', 0.04, null, x); },
  wrong() { tone(233, 0.5, 'sawtooth', 0.05, 180); tone(220, 0.5, 'sawtooth', 0.05, 170); },
  boing(x) { tone(120, 0.35, 'triangle', 0.3, 560, x); noise(0.08, 1500, 0.2, 1, x); },
  thud(v, x) { noise(0.22, 80, v * 0.9, 1, x, 'lowpass'); tone(48, 0.25, 'sine', v * 0.35, 30, x); },
  sting() { for (const f of [196, 207.7, 277.2]) tone(f, 1.6, 'sawtooth', 0.05, f * 1.06); noise(0.8, 300, 0.1, 0.5, null, 'lowpass'); },
  death() { tone(300, 0.8, 'sine', 0.2, 40); noise(0.5, 500, 0.25); tone(90, 1.2, 'sawtooth', 0.06, 45); },
  sniff(x) { noise(0.26, 1500, 0.2, 2, x); noise(0.32, 1900, 0.24, 2, x, 'bandpass', 0.33); },
  chop(x) { noise(0.05, 1200, 0.16, 1, x); tone(160, 0.06, 'square', 0.04, 90, x); },
  clash(x) { noise(0.18, 5200, 0.1, 2, x); },
  ratchet(x) { for (let i = 0; i < 5; i++) noise(0.03, 1700, 0.2, 4, x, 'bandpass', i * 0.055); },
  beat(v = 1) { tone(58, 0.16, 'sine', 0.36 * v, 40); tone(52, 0.14, 'sine', 0.24 * v, 38, null, 0.18); },
  fizz() { noise(0.6, 4200, 0.18, 1); noise(0.4, 900, 0.06); },
  splash(x, v = 1) { noise(0.5, 700, 0.18 * v, 0.6, x, 'bandpass', 0, 200); noise(0.3, 2400, 0.06 * v, 1, x); },
  ripple(x) { tone(vrnd(300, 420), 0.2, 'sine', 0.02, 200, x); },
  gurgle(x) { for (let i = 0; i < 4; i++) tone(vrnd(70, 130), 0.25, 'sine', 0.12, 50, x, i * 0.12); },
  creak(x) { tone(vrnd(180, 240), 0.5, 'sawtooth', 0.025, vrnd(140, 170), x); },
  gate(x) { noise(1.1, 220, 0.12, 0.8, x, 'lowpass'); for (let i = 0; i < 6; i++) noise(0.04, 1200, 0.08, 3, x, 'bandpass', i * 0.15); },
  slam(x) { noise(0.5, 120, 0.5, 0.7, x, 'lowpass'); tone(55, 0.5, 'sine', 0.3, 35, x); noise(0.1, 2000, 0.1, 1, x); },
  rustle(x) { noise(0.5, 2200, 0.06, 0.5, x, 'bandpass', 0, 1200); },
  whisper(x) { noise(0.9, 3200, 0.05, 6, x, 'bandpass', 0, 2600); },
  buzz(x, v = 1) { tone(110, 0.25, 'sawtooth', 0.025 * v, 108, x); },
  ignite(x) { noise(0.6, 600, 0.25, 0.5, x, 'lowpass', 0, 2400); tone(90, 0.6, 'sawtooth', 0.05, 60, x); },
  pop(x) { noise(0.06, 2500, 0.2, 1, x); tone(700, 0.12, 'square', 0.06, 240, x); },
  wind(x) { for (let i = 0; i < 8; i++) noise(0.03, 3000 + i * 200, 0.05, 6, x, 'bandpass', i * 0.04); },
  jackTune(x) { const m = [0, 2, 4, 2, 5, 4, 2, 0]; m.forEach((s, i) => tone(SCALE[s + 2] * 2, 0.22, 'square', 0.035, null, x, i * 0.14)); },
  musicBox(x) { const m = [7, 5, 4, 5, 2, 4, 0]; m.forEach((s, i) => tone(SCALE[s] * 4, 0.9, 'triangle', 0.05, null, x, i * 0.28)); },
  bulb(x) { tone(1800, 0.05, 'square', 0.02, null, x); noise(0.08, 5000, 0.04, 2, x); },
  scream(x) { tone(700, 0.9, 'sawtooth', 0.06, 300, x); tone(740, 0.9, 'sawtooth', 0.05, 310, x); noise(0.9, 2500, 0.08, 1, x); },
  pageTurn() { noise(0.25, 3500, 0.07, 0.6, null, 'bandpass', 0, 1800); },
  ui() { tone(660, 0.06, 'triangle', 0.05); },
  lanternSwell() { [220, 277, 330, 440, 554].forEach((f, i) => tone(f, 4, 'sine', 0.05, null, null, i * 0.3)); },
  ending(kind) {
    const seqs = { free: [0, 2, 4, 7, 9], leave: [5, 4, 2, 0], secret: [0, 4, 7, 9, 8, 9] };
    (seqs[kind] || seqs.leave).forEach((s, i) => tone(SCALE[s] * 2, 2.5, 'sine', 0.08, null, null, i * 0.5));
  },
};
