// Something in the basement water. It cannot see or hear above the surface;
// it follows ripples. Keep still and it loses interest. Throw something and it
// follows that instead.
import * as THREE from 'three';
import { group, mesh, cone, ball, box } from '../engine/mesh.js';
import { C, E } from '../engine/materials.js';
import { glowSpriteOwn } from '../engine/fx.js';
import { ctx } from '../ctx.js';
import { sfxs } from '../audio.js';
import { clamp, lerp, min, max, sin, cos, PI, abs, sign } from '../util.js';

export function createWaterThing(o) {
  const surf = o.y ?? -0.3;
  const g = group(o.x, surf - 0.7, 0.4);
  const skin = C(0x1a2422, 0.4, 0.1);
  const fins = [];
  for (let i = 0; i < 5; i++) { const f = cone(0.18 - i * 0.02, 0.7 - i * 0.08, skin, -i * 0.55, 0.5, 0, g, 6); f.rotation.z = 0.5; f.scale.z = 0.3; fins.push(f); }
  const bodyM = mesh(new THREE.CapsuleGeometry(0.45, 2.4, 4, 10), skin, -1.0, 0, 0, g); bodyM.rotation.z = PI / 2;
  const jaw = group(0.9, 0, 0, g);
  const jawT = cone(0.5, 1.1, skin, 0.4, 0.15, 0, jaw, 8); jawT.rotation.z = -PI / 2;
  const jawB = cone(0.45, 1.0, skin, 0.35, -0.2, 0, jaw, 8); jawB.rotation.z = -PI / 2;
  for (let i = 0; i < 6; i++) cone(0.04, 0.18, C(0xd8d0b8, 0.4), 0.2 + i * 0.12, 0.0, (i % 2 ? 0.15 : -0.15), jaw, 4).rotation.z = PI;
  // the pale lure that gives it away
  const stalk = box(0.03, 0.9, 0.03, skin, 0.7, 0.75, 0, g); stalk.rotation.z = -0.5;
  const lureM = E(0x7fffe0, 2);
  const lure = ball(0.09, lureM, 1.1, 1.1, 0, g, 8, 6);
  const glow = glowSpriteOwn(0x6fffd8, 2.2, 0.7); glow.position.copy(lure.position); g.add(glow);
  const w = {
    kind: 'water', g, x: o.x, y: surf, minX: o.minX, maxX: o.maxX, tx: o.x, v: 0, state: 'roam', t: 0,
    alert: 0, on: o.on ?? true, rise: 0, face: 1, speed: o.speed ?? 2.4, home: o.x, interest: 0,
    lamp: { x: o.x, y: surf + 0.4, z: 0.8, i: 0, c: 0x5fffd0, prio: 1 },
  };
  // ripple(x, strength): something disturbed the water here
  w.ripple = (x, s = 1) => {
    if (x < w.minX - 2 || x > w.maxX + 2) return;
    if (s >= w.interest * 0.7) { w.tx = clamp(x, w.minX, w.maxX); w.interest = max(w.interest, s); }
  };
  w.update = (dt) => {
    const { P } = ctx;
    g.visible = w.on;
    w.lamp.i = 0;
    if (!w.on) { w.alert = 0; return; }
    w.t += dt;
    w.interest = max(0, w.interest - dt * 0.35);
    if (w.interest <= 0) w.tx = w.home + sin(w.t * 0.3) * 3;
    const onWater = P.onWater && !P.dead;
    const dx = P.x - w.x;
    if (w.state === 'roam') {
      const sp = w.interest > 0 ? w.speed : 0.8;
      const want = clamp((w.tx - w.x) * 2, -sp, sp);
      w.v = lerp(w.v, want, min(1, dt * 2));
      w.x = clamp(w.x + w.v * dt, w.minX, w.maxX);
      if (abs(w.v) > 0.1) w.face = sign(w.v);
      w.rise = max(0, w.rise - dt * 2);
      if (onWater && abs(dx) < 1.3 && w.interest > 0.2 && abs(w.tx - P.x) < 2.5) { w.state = 'strike'; w.t = 0; sfxs.gurgle(w.x); }
      w.alert = clamp(w.interest * (onWater ? 1 - abs(dx) / 10 : 0.3), 0, 0.9);
    } else if (w.state === 'strike') {
      w.alert = 1; w.rise = min(1, w.rise + dt * 3);
      if (w.t > 0.45) {
        if (onWater && abs(P.x - w.x) < 1.7) ctx.die('Something pulled you under.');
        w.state = 'sink'; w.t = 0; sfxs.splash(w.x, 1.4); ctx.particles?.burst(w.x, surf + 0.2, 0.3, 0x9fd0cf, 30, 3, 0.8, { gravity: 6, up: 2 });
      }
    } else if (w.state === 'sink') {
      w.rise = max(0, w.rise - dt * 1.5); w.alert = 0.5;
      if (w.t > 1.2) { w.state = 'roam'; w.interest = 0; }
    }
    g.position.set(w.x, surf - 0.75 + w.rise * 1.1 + sin(w.t * 2) * 0.05, 0.4);
    g.rotation.y = w.face > 0 ? 0 : PI;
    g.rotation.z = w.rise * 0.5;
    jaw.rotation.z = w.rise * 0.4 * (0.5 + 0.5 * sin(w.t * 12));
    fins.forEach((f, i) => { f.position.y = 0.45 + sin(w.t * 4 - i) * 0.05; });
    lureM.emissiveIntensity = 1.5 + sin(w.t * 3) * 0.5 + w.alert;
    glow.material.opacity = 0.5 + w.alert * 0.3;
    w.lamp.x = w.x + w.face; w.lamp.y = surf + 0.5; w.lamp.i = 0.4 + w.alert * 0.4;
    if (abs(w.v) > 0.8 && Math.random() < dt * 4) ctx.particles?.burst(w.x - w.face * 0.5, surf + 0.05, 0.4, 0x6fa0a0, 3, 0.6, 0.6);
  };
  return w;
}
