// Senses shared by the monsters.
import { ctx } from '../ctx.js';
import { torchOn, litPoint, clearLine, hand } from '../light.js';
import { abs, hypot } from '../util.js';

export function playerHidden() {
  const { P, lv } = ctx;
  if (torchOn(P)) return false;
  return lv.covers.some((c) => P.x > c.x0 && P.x < c.x1 && P.y >= (c.y0 ?? -99) && P.y <= (c.y1 ?? 99));
}

// how strongly a monster with eyes at (x,y) perceives the torch: 0, 1, or 2.5 when the beam is on it
export function seesLight(x, y, range) {
  const { P, lv } = ctx;
  if (!torchOn(P) || P.dead) return 0;
  const h = hand(P);
  const d = hypot(h.x - x, h.y - y);
  if (d > range) return 0;
  // the glow around the child counts too, so a torch pushed into a crate does not hide them
  if (!clearLine(lv, h.x, h.y, x, y, null) && !clearLine(lv, P.x, P.y + 0.75, x, y, null)) return 0;
  return litPoint(P, lv, x, y, 0.8) ? 2.5 : 1;
}

// the player's current noise radius (0 when creeping or still)
export function noiseAt(x) {
  const { P } = ctx;
  if (P.dead || !P.noise) return 0;
  return P.noise >= abs(P.x - x) ? P.noise : 0;
}

export function distTo(x, y) { const { P } = ctx; return hypot(P.x - x, (P.y + 0.6) - y); }
