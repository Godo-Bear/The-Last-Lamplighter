// The torch rules. Whatever the beam touches wakes up (its `amt` rises);
// whatever is left in the dark falls back asleep.
import { abs, hypot, clamp, segHit } from './util.js';

export const CONE = 0.34; // half angle of the beam (radians)
export const RANGE = 12.5;

export function torchOn(P) { return P.has && P.torch && P.wet <= 0 && !P.dead && !P.climb && !P.noTorch; }

export function hand(P) {
  return { x: P.x + P.dir.x * 0.35 + P.face * 0.05, y: P.y + (P.duck ? 0.42 : 0.7) + P.dir.y * 0.35 };
}

// is the point (x,y) inside the lit cone, with nothing solid in the way?
export function litPoint(P, lv, x, y, r = 0.3) {
  if (!torchOn(P)) return false;
  const h = hand(P), dx = x - h.x, dy = y - h.y, d = hypot(dx, dy);
  if (d > RANGE) return false;
  const al = dx * P.dir.x + dy * P.dir.y;
  if (d > 0.5 && al <= 0) return false;
  const off = abs(dx * P.dir.y - dy * P.dir.x);
  if (d > 0.5 && off > al * Math.tan(CONE - 0.04) + r * 0.65) return false;
  return clearLine(lv, h.x, h.y, x, y, P);
}

export function clearLine(lv, ax, ay, bx, by, P) {
  for (const s of lv.solids) {
    if (!s.on || !s.block) continue;
    if (bx > s.x0 - 0.05 && bx < s.x1 + 0.05 && by > s.y0 && by < s.y1 + 0.2) continue; // the target sits in/on this block
    if (P && P.ground === s && ay > s.y1 && by >= s.y1) continue;
    if (segHit(ax, ay, bx, by, s) != null) return false;
  }
  return true;
}

// Called each step: raise or lower every wakeable's amount.
export function updateWakes(P, lv, dt) {
  for (const l of lv.wakes) {
    if (l.disabled) { l.lit = false; l.amt = Math.max(0, l.amt - dt * l.down); continue; }
    const lit = litPoint(P, lv, l.x, l.y, l.r) || l.ext > 0;
    if (lit && !l.lit) l.onLit?.();
    l.lit = lit;
    l.amt = clamp(l.amt + (lit ? dt * l.up : -dt * l.down), 0, 1);
    if (l.ext > 0) l.ext -= dt;
  }
}

// a straight beam (from a mirror) that can light wakeables and stops at solids.
export function castBeam(lv, x, y, ang, maxLen = 18, ignore = null) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  let L = maxLen;
  for (const s of lv.solids) {
    if (!s.on || !s.block || s === ignore) continue;
    if (x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1) continue;
    const h = segHit(x, y, x + dx * maxLen, y + dy * maxLen, s);
    if (h != null) L = Math.min(L, h * maxLen);
  }
  return { x, y, dx, dy, len: L };
}
export function beamHits(b, tx, ty, r = 0.6) {
  const vx = tx - b.x, vy = ty - b.y, al = vx * b.dx + vy * b.dy, off = abs(vx * b.dy - vy * b.dx);
  return al > 0 && al < b.len + r && off < r ? al : null;
}
