// Small shared helpers: math, seeded randomness, an event bus.
export const { min, max, abs, sin, cos, PI, hypot, atan2, floor, sqrt, sign } = Math;
export const TAU = PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
export const smooth = (t) => t * t * (3 - 2 * t);
export const approach = (v, target, step) => (v < target ? min(target, v + step) : max(target, v - step));

// Deterministic randomness, so a level builds and plays the same way every time
// (the test bot depends on that). Visual-only jitter may use vrand().
let seed = 1;
export function reseed(s) { seed = s >>> 0 || 1; }
export function rand() {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rnd = (a, b) => a + rand() * (b - a);
export const vrand = Math.random;
export const vrnd = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[floor(rand() * arr.length)];

// Segment (ax,ay)->(bx,by) against an axis-aligned box. Returns the entry
// fraction 0..1 or null.
export function segHit(ax, ay, bx, by, s) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay;
  if (abs(dx) < 1e-6) { if (ax < s.x0 || ax > s.x1) return null; }
  else {
    let u = (s.x0 - ax) / dx, v = (s.x1 - ax) / dx;
    if (u > v) [u, v] = [v, u];
    t0 = max(t0, u); t1 = min(t1, v); if (t0 > t1) return null;
  }
  if (abs(dy) < 1e-6) { if (ay < s.y0 || ay > s.y1) return null; }
  else {
    let u = (s.y0 - ay) / dy, v = (s.y1 - ay) / dy;
    if (u > v) [u, v] = [v, u];
    t0 = max(t0, u); t1 = min(t1, v); if (t0 > t1) return null;
  }
  return t0;
}

export class Bus {
  constructor() { this.h = {}; }
  on(e, f) { (this.h[e] ||= []).push(f); return () => this.off(e, f); }
  off(e, f) { this.h[e] = (this.h[e] || []).filter((x) => x !== f); }
  emit(e, ...a) { for (const f of this.h[e] || []) f(...a); }
}
