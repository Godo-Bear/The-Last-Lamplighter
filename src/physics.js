// 2D side-view physics on the gameplay plane (z = 0). Solids are boxes:
//   {x0,x1,y0,y1, on, one (one-way from above), block (blocks light), dx,dy (moved this step),
//    soft (silent landing), shadow (made of shadow), crate (pushable)}
import { abs, clamp, max, min } from './util.js';

export const PW = 0.27; // player half width
export const PH = 1.2, PH_DUCK = 0.68;
export const GRAV = 24, JUMP_V = 9.6, MAX_FALL = 17;
export const WALK = 3.6, RUN = 5.6, CREEP = 1.6, PUSH = 1.7;

export function overlaps(s, x, y, w, h) { return s.on && x + w > s.x0 && x - w < s.x1 && y + h > s.y0 && y < s.y1; }

// Moves a solid to a new top-left position, recording how far it moved so
// anything standing on it is carried along.
export function moveSolid(s, x0, y1) {
  const w = s.x1 - s.x0, h = s.y1 - s.y0;
  s.dx += x0 - s.x0; s.dy += y1 - s.y1;
  s.x0 = x0; s.x1 = x0 + w; s.y1 = y1; s.y0 = y1 - h;
}

// Crates: pushable boxes with gravity that also act as solids.
export function updateCrate(c, solids, dt, water) {
  const s = c.s;
  if (c.ground && c.ground.on) { moveSolid(s, s.x0 + c.ground.dx, s.y1 + c.ground.dy); }
  // floating in water
  let inWater = false;
  if (water && c.floats) {
    for (const w of water) if (s.x1 > w.x0 && s.x0 < w.x1 && s.y0 < w.y) {
      inWater = true;
      const target = w.y + (c.floatOffset ?? 0.35) - (c.load || 0) * 0.25 + Math.sin(c.t * 1.3 + c.ph) * 0.06;
      c.vy += (target - s.y1) * 14 * dt; c.vy *= 1 - 3 * dt;
    }
  }
  c.t = (c.t || 0) + dt;
  if (!inWater) c.vy = max(-MAX_FALL, c.vy - GRAV * dt);
  const w = s.x1 - s.x0, h = s.y1 - s.y0;
  // horizontal
  let nx = s.x0 + c.vx * dt;
  for (const o of solids) {
    if (o === s || !o.on || o.one) continue;
    if (nx + w > o.x0 && nx < o.x1 && s.y1 - 0.02 > o.y0 && s.y0 + 0.03 < o.y1) {
      nx = c.vx > 0 ? o.x0 - w : o.x1; c.vx = 0;
    }
  }
  if (c.minX != null) nx = max(c.minX, nx);
  if (c.maxX != null) nx = min(c.maxX - w, nx);
  // vertical
  let ny1 = s.y1 + c.vy * dt, gr = null;
  if (c.vy <= 0) {
    for (const o of solids) {
      if (o === s || !o.on || nx + w <= o.x0 + 0.02 || nx >= o.x1 - 0.02) continue;
      const oy0 = s.y0;
      if (ny1 - h <= o.y1 && oy0 >= o.y1 - 0.15) { ny1 = o.y1 + h; gr = o; c.vy = 0; }
    }
  }
  c.ground = gr;
  if (inWater) c.ground = null;
  moveSolid(s, nx, ny1);
  c.vx *= 1 - min(1, dt * 12);
  if (abs(c.vx) < 0.02) c.vx = 0;
}

// The player controller. ctl: {move -1..1, run, duck, jump (pressed buffer), jumpHeld}
export function stepPlayer(P, lv, ctl, dt, hooks) {
  const solids = lv.solids;
  if (P.climb) { // ledge climb animation owns the body
    const c = P.climb; c.t += dt / c.dur;
    const k = min(1, c.t);
    const ky = min(1, k * 1.6), kx = clamp((k - 0.35) / 0.65, 0, 1);
    P.x = c.fx + (c.tx - c.fx) * kx; P.y = c.fy + (c.ty - c.fy) * ky;
    if (c.solid && c.solid.on) { c.fx += c.solid.dx; c.tx += c.solid.dx; c.fy += c.solid.dy; c.ty += c.solid.dy; }
    if (k >= 1) { P.climb = null; P.ground = c.solid; P.vy = 0; P.vx = 0; hooks.land?.(false); }
    return;
  }
  const g0 = P.ground;
  if (g0 && g0.on) { P.x += g0.dx; P.y += g0.dy; }
  const can = !P.dead && !P.locked;
  const mv = can ? ctl.move : 0;
  // duck: stay ducked under low ceilings
  let duck = can && ctl.duck && !!P.ground;
  if (P.duck && !duck) for (const s of solids) if (!s.one && overlaps(s, P.x, P.y + 0.01, PW * 0.95, PH)) { duck = true; break; }
  P.duck = duck;
  const speed = P.push ? PUSH : P.duck ? CREEP : ctl.run ? RUN : WALK;
  const acc = P.ground ? 40 : 24;
  P.vx += clamp(mv * speed * (P.speedMul ?? 1) - P.vx, -dt * acc, dt * acc);
  if (mv && !P.aimFace) P.face = mv;
  P.coy = P.ground ? 0.1 : P.coy - dt;
  P.buf -= dt;
  if (P.buf > 0 && P.coy > 0 && can && !P.duck) {
    P.vy = P.jumpV ?? JUMP_V; P.coy = P.buf = 0; P.ground = null; P.launched = false; P.jumped = true;
    hooks.jump?.();
  }
  if (P.vy > 4 && !ctl.jumpHeld && !P.launched) P.vy -= dt * 40; // short hop when released early
  P.vy = max(-MAX_FALL, P.vy - GRAV * dt);
  const h = P.duck ? PH_DUCK : PH;

  // horizontal
  let nx = P.x + P.vx * dt;
  P.push = null;
  for (const s of solids) {
    if (s.one || !overlaps(s, nx, P.y + 0.03, PW, h - 0.05)) continue;
    const fromLeft = P.x <= s.x0 - PW + 0.15, fromRight = P.x >= s.x1 + PW - 0.15;
    if (!fromLeft && !fromRight) continue; // inside: resolved by depenetration
    // pushing a crate
    if (s.crate && P.ground && mv && !s.crate.locked && ((fromLeft && mv > 0) || (fromRight && mv < 0))) {
      s.crate.vx = mv * PUSH; P.push = s.crate;
    }
    nx = fromLeft ? s.x0 - PW - 0.001 : s.x1 + PW + 0.001;
    // ledge climb: airborne, pushing into a wall whose top is just above
    if (!P.ground && can && mv && ((fromLeft && mv > 0) || (fromRight && mv < 0)) && P.vy < 4.5 && !s.noClimb) {
      const top = s.y1, rise = top - P.y;
      if (rise > 0.25 && rise < 1.05 && !s.crate?.moving) {
        const tx = fromLeft ? s.x0 + PW + 0.06 : s.x1 - PW - 0.06;
        let clear = true;
        for (const o of solids) if (o !== s && !o.one && overlaps(o, tx, top + 0.02, PW, PH - 0.05)) { clear = false; break; }
        if (clear && s.x1 - s.x0 > PW * 1.6) {
          P.climb = { t: 0, dur: 0.34, fx: nx, fy: P.y, tx, ty: top, solid: s };
          P.vx = 0; P.vy = 0; P.ground = null;
          hooks.climb?.();
          return;
        }
      }
    }
    if (!s.crate) P.vx = 0;
  }
  // pulling a crate (hold use while walking away from it)
  if (ctl.use && P.ground && mv && !P.push) {
    for (const s of solids) {
      if (!s.crate || s.crate.locked) continue;
      const beside = mv > 0 ? abs(P.x - PW - s.x1) < 0.12 : abs(P.x + PW - s.x0) < 0.12;
      if (beside && P.y < s.y1 - 0.2 && P.y + h > s.y0) { s.crate.vx = mv * PUSH; P.push = s.crate; P.pulling = true; break; }
    }
  } else P.pulling = false;
  if (P.push) nx = P.x + clamp(nx - P.x, -PUSH * dt, PUSH * dt);
  if (lv.minX != null) nx = max(lv.minX, nx);
  P.x = nx;

  // vertical
  const oy = P.y;
  let ny = P.y + P.vy * dt, gr = null;
  for (const s of solids) {
    if (!s.on || P.x + PW <= s.x0 || P.x - PW >= s.x1) continue;
    const stuck = g0 === s && P.vy <= 0;
    if (P.vy <= 0 && ny <= s.y1 + 0.001 && (oy >= s.y1 - (g0 ? 0.5 : 0.12) || stuck)) {
      if (s.one && ctl.dropThrough && s.canDrop) continue;
      if (ny <= s.y1 + 0.001 && (gr === null || s.y1 > gr.y1)) { ny = s.y1; gr = s; }
    } else if (!s.one && P.vy > 0 && ny + h > s.y0 && oy + h <= s.y0 + 0.05) {
      ny = s.y0 - h; P.vy = 0;
    }
  }
  if (gr) {
    if (!P.ground) hooks.land?.(gr.soft || gr.shadow, -P.vy, gr);
    P.vy = 0; P.launched = false;
  }
  P.ground = gr; P.y = ny;

  // depenetration: something moved into us
  for (const s of solids) {
    if (s.one || !overlaps(s, P.x, P.y + 0.02, PW, h - 0.04)) continue;
    const pl = P.x + PW - s.x0, pr = s.x1 - (P.x - PW), pd = P.y + h - s.y0, pu = s.y1 - P.y;
    const m = min(pl, pr, pd, pu);
    if (m === pu && pu < 0.6) { P.y = s.y1; P.ground = s; P.vy = max(0, P.vy); }
    else if (m === pl) P.x -= pl + 0.001;
    else if (m === pr) P.x += pr + 0.001;
    else if (m === pd) { P.y -= pd; if (P.ground) hooks.crush?.(s); }
  }
}
