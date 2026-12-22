// The Toy Room: dolls that only move while lit, the Doll Keeper who chases in
// the dark and flinches from the light, and the great jack-in-the-box.
import * as THREE from 'three';
import { box, cyl, ball, cone, torus, lathe, group, mesh } from '../engine/mesh.js';
import { C, E, P as paintM, mat } from '../engine/materials.js';
import { glowSpriteOwn } from '../engine/fx.js';
import { ctx } from '../ctx.js';
import { sfxs } from '../audio.js';
import { litPoint, torchOn } from '../light.js';
import { clamp, lerp, min, max, sin, cos, PI, abs, sign } from '../util.js';

const DRESS = [0x8a3a4a, 0x3f5f7a, 0x6a5a2a, 0x5a3a6a];

// ---- porcelain doll ------------------------------------------------------
export function createDoll(o) {
  const g = group(o.x, o.y ?? 0, o.z ?? 0.1);
  const dress = C(DRESS[(o.i || 0) % 4], 0.85), por = C(0xe8ddd0, 0.3);
  const body = group(0, 0, 0, g);
  lathe([[0.32, 0], [0.3, 0.2], [0.18, 0.5], [0.1, 0.62]], dress, 0, 0, 0, body, 16);
  const head = group(0, 0.78, 0, body);
  ball(0.2, por, 0, 0, 0, head, 16, 12);
  ball(0.22, C(0x3a2418, 0.9), -0.04, 0.06, 0, head, 14, 10).scale.set(1, 0.9, 1.05); // hair
  const eyeM = E(0x6ad0ff, 0.2);
  for (const q of [-0.07, 0.07]) ball(0.035, eyeM, 0.18, 0.01, q, head, 8, 6);
  const crack = box(0.01, 0.12, 0.01, C(0x2a2020), 0.19, 0.08, 0.04, head); crack.rotation.z = 0.4;
  const armsD = [-1, 1].map((q) => { const a = group(0, 0.5, q * 0.17, body); cyl(0.035, 0.03, 0.34, por, 0, -0.17, 0, a, 6); return a; });
  const glow = glowSpriteOwn(0x6ad0ff, 0.6, 0); glow.position.set(0.2, 0.8, 0); body.add(glow);
  const d = {
    kind: 'doll', g, x: o.x, y: o.y ?? 0, minX: o.minX ?? o.x - 6, maxX: o.maxX ?? o.x + 6, speed: o.speed ?? 2.4,
    alert: 0, on: true, moving: 0, face: -1, t: 0,
  };
  d.update = (dt) => {
    const { P, lv } = ctx;
    const lit = litPoint(P, lv, d.x, d.y + 0.7, 0.35);
    d.moving = lit ? min(1, d.moving + dt * 6) : max(0, d.moving - dt * 10);
    const dx = P.x - d.x;
    if (d.moving > 0.2) {
      d.face = sign(dx) || d.face;
      d.x = clamp(d.x + d.face * d.speed * d.moving * dt, d.minX, d.maxX);
      d.t += dt;
      if (sin(d.t * 14) * sin((d.t - dt) * 14) < 0) sfxs.clash(d.x);
    }
    const near = abs(dx) < 0.55 && P.y < d.y + 1 && P.y > d.y - 0.6;
    if (near && !P.dead) ctx.die('The doll wanted to play.');
    d.alert = d.moving > 0.2 ? 0.8 : abs(dx) < 5 ? 0.15 : 0;
    g.position.x = d.x;
    body.rotation.y = d.face > 0 ? 0 : PI;
    body.rotation.z = d.moving * sin(d.t * 14) * 0.15;
    head.rotation.z = d.moving ? sin(d.t * 7) * 0.3 : 0.2;
    armsD.forEach((a, i) => { a.rotation.z = d.moving ? 1.4 + sin(d.t * 14 + i * PI) * 0.4 : 0.2; });
    eyeM.emissiveIntensity = 0.2 + d.moving * 2.4;
    glow.material.opacity = 0.1 + d.moving * 0.6;
  };
  return d;
}

// ---- the Doll Keeper ------------------------------------------------------
// Chases in the dark. When the torch is on her she shields her porcelain face
// and slows to a crawl, but light pointed backwards can't wake the way ahead.
export function createKeeper(o) {
  const g = group(o.x, o.y ?? 0, -0.6);
  const dress = paintM('#2a1e26', '#3a2a34', 'damask', { bump: 0.3 }), por = C(0xe6dccc, 0.28), lace = C(0xcfc6b0, 0.9);
  const body = group(0, 0, 0, g);
  lathe([[1.3, 0], [1.2, 0.8], [0.7, 2.6], [0.45, 3.4], [0.3, 3.7]], dress, 0, 0, 0, body, 20);
  torus(0.42, 0.12, lace, 0, 3.6, 0, body).rotation.x = PI / 2;
  const head = group(0.15, 4.2, 0, body);
  ball(0.48, por, 0, 0, 0, head, 18, 14).scale.set(0.9, 1.15, 0.9);
  ball(0.52, C(0x1a1012), -0.1, 0.18, 0, head, 16, 12).scale.set(1, 0.95, 1.05);
  const eyeM = E(0xff3a2a, 2.5);
  ball(0.07, eyeM, 0.42, 0.06, 0.12, head, 8, 6);
  ball(0.07, C(0x0a0808), 0.42, 0.06, -0.12, head, 8, 6);
  for (let i = 0; i < 3; i++) { const cr = box(0.01, 0.25, 0.01, C(0x2a1a1a), 0.44, 0.15 - i * 0.12, -0.05 + i * 0.08, head); cr.rotation.z = 0.3 * i; }
  const eyeGlow = glowSpriteOwn(0xff4030, 1.4, 0.6); eyeGlow.position.set(0.5, 0.06, 0.12); head.add(eyeGlow);
  // the big wind-up key in her back
  const key = group(-0.9, 2.6, 0, body);
  cyl(0.08, 0.08, 0.7, C(0x9a7440, 0.4, 0.7), -0.3, 0, 0, key, 8).rotation.z = PI / 2;
  for (const q of [-0.35, 0.35]) torus(0.3, 0.07, C(0x9a7440, 0.4, 0.7), -0.7, q, 0, key);
  const arms = [-1, 1].map((q) => {
    const a = group(0.1, 3.4, q * 0.45, body);
    cyl(0.07, 0.06, 1.6, dress, 0, -0.8, 0, a, 8);
    const f = group(0, -1.6, 0, a);
    cyl(0.05, 0.04, 1.4, por, 0, -0.7, 0, f, 8);
    for (let i = 0; i < 4; i++) { const fg = cyl(0.015, 0.01, 0.45, por, 0.03 * i - 0.04, -1.55, 0, f, 5); fg.rotation.z = (i - 1.5) * 0.15; }
    return { a, f };
  });
  const k = {
    kind: 'keeper', g, x: o.x, y: o.y ?? 0, v: 0, speed: o.speed ?? 4.4, slow: o.slow ?? 0.5, on: o.on ?? false,
    alert: 0, lit: 0, step: 0, maxX: o.maxX ?? 1e9, lamp: { x: o.x, y: 4.2, z: 0.6, i: 0, c: 0xff4a30, prio: 2 },
  };
  k.update = (dt) => {
    const { P, lv } = ctx;
    g.visible = k.on;
    k.lamp.i = 0;
    if (!k.on) { k.alert = 0; return; }
    const lit = litPoint(P, lv, k.x + 0.2, k.y + 3.6, 1.2) || litPoint(P, lv, k.x, k.y + 2, 1.2);
    k.lit = lit ? min(1, k.lit + dt * 8) : max(0, k.lit - dt * 3);
    const d = P.x - k.x;
    let want = k.speed;
    if (d > 13) want = k.speed * 1.6; // she never falls far behind
    if (k.lit > 0.5) want = k.slow;
    k.v = lerp(k.v, want, min(1, dt * 5));
    k.x = min(k.maxX, k.x + k.v * dt);
    k.alert = 1;
    if (abs(d) < 1.15 && P.y < k.y + 3 && !P.dead) ctx.die('She put you on the shelf with the others.');
    g.position.x = k.x;
    const ph = (k.step += k.v * dt * 1.4);
    body.rotation.z = -0.15 - sin(ph * 2) * 0.04;
    body.position.y = abs(sin(ph)) * 0.1;
    key.rotation.x += dt * (1 + k.v);
    arms.forEach((a, i) => {
      const shield = k.lit;
      a.a.rotation.z = lerp(1.3 + sin(ph + i * PI) * 0.3, 2.6, shield);
      a.f.rotation.z = lerp(0.3, 1.6, shield);
    });
    head.rotation.z = -k.lit * 0.4;
    eyeM.emissiveIntensity = 2.5 - k.lit * 1.8;
    eyeGlow.material.opacity = 0.6 - k.lit * 0.4;
    k.lamp.x = k.x + 0.4; k.lamp.y = k.y + 4.2; k.lamp.i = 1.2;
    if (sin(ph) * sin(ph - k.v * dt * 1.4) < 0) { sfxs.thud(0.5, k.x); ctx.shake = max(ctx.shake, 0.08); }
  };
  return k;
}

// ---- the great jack-in-the-box -------------------------------------------
// Light it and it springs at where you are. Get clear, and while its head is
// stuck in the shelf, drop the hanging block on it. Three times.
export function createJackBoss(o) {
  const x0 = o.x, y0 = o.y ?? 0;
  const g = group(x0, y0, -0.3);
  const boxM = paintM('#7a2a2a', '#d6b25c', 'stripe', { bump: 0.4 }), boxM2 = paintM('#2a4a6a', '#d6b25c', 'stars', { bump: 0.4 });
  box(3.4, 3.2, 3, boxM, 0, 1.6, 0, g);
  box(3.5, 0.2, 3.1, C(0xd6b25c, 0.4, 0.6), 0, 3.25, 0, g);
  box(3.42, 1, 3.02, boxM2, 0, 0.5, 0, g);
  const lid = group(-1.7, 3.3, 0, g);
  box(3.4, 0.18, 3, boxM, 1.7, 0.09, 0, lid);
  const crank = group(1.75, 1.8, 0.8, g);
  cyl(0.1, 0.1, 0.6, C(0x9a7440, 0.4, 0.7), 0.3, 0, 0, crank, 8).rotation.z = PI / 2;
  box(0.08, 0.9, 0.08, C(0x9a7440, 0.4, 0.7), 0.6, 0.4, 0, crank);
  const neck = group(0, 3.3, 0, g);
  const coils = [];
  for (let i = 0; i < 12; i++) { const r = torus(0.35, 0.06, C(0xb08840, 0.35, 0.8), 0, 0, 0, neck, PI * 2, 6, 18); r.rotation.x = PI / 2; coils.push(r); }
  const head = group(0, 0, 0, neck);
  ball(0.9, C(0xe6d8c0, 0.4), 0, 0, 0, head, 20, 14);
  const hatM = C(0x6a2a7a, 0.7);
  for (const q of [-1, 0, 1]) { const h = cone(0.3, 1.1, hatM, q * 0.5, 0.9, 0, head, 10); h.rotation.z = -q * 0.6; ball(0.13, C(0xd6b25c), q * 0.95, 1.35 - abs(q) * 0.25, 0, head, 8, 6); }
  const eyeM = E(0xffe080, 1);
  for (const q of [-0.3, 0.3]) ball(0.13, eyeM, 0.72, 0.2, q, head, 10, 8);
  const mouth = torus(0.4, 0.07, C(0x7a1a1a), 0.7, -0.25, 0, head, PI, 6, 16); mouth.rotation.set(0, PI / 2, PI);
  ball(0.16, C(0xb02a2a), 0.88, 0, 0, head, 10, 8);
  const collar = torus(0.75, 0.15, C(0xd8d0c0, 0.9), 0, -0.8, 0, head, PI * 2, 6, 16); collar.rotation.x = PI / 2;
  const glow = glowSpriteOwn(0xffd070, 2.2, 0.3); glow.position.set(0.8, 0.2, 0); head.add(glow);
  const ring = torus(0.6, 0.06, E(0xffc46a, 0.4), 0, 2.4, 1.55, g); // brass ring on the box: light here to provoke it

  const j = {
    kind: 'jack', g, x: x0, y: y0, state: 'sleep', t: 0, hits: 0, alert: 0, on: true, tx: x0, ty: y0 + 5,
    hx: x0, hy: y0 + 3.3, targets: o.targets, stuckAt: -1, defeated: o.defeated || false,
    lamp: { x: x0, y: y0 + 4, z: 1, i: 0, c: 0xffc060, prio: 2 }, ringM: ring.material,
    wake: { x: x0, y: y0 + 2.4, r: 1.2, amt: 0, up: 2.5, down: 1.2, z: 1.5 },
  };
  j.hit = () => {
    if (j.state !== 'stuck') return false;
    j.hits++; j.state = 'hurt'; j.t = 0; sfxs.boing(j.x); sfxs.scream(j.x); ctx.shake = 0.5;
    ctx.particles?.burst(j.hx, j.hy, 0.5, 0xffd080, 40, 4, 1);
    if (j.hits >= 3) { j.state = 'broken'; j.defeated = true; ctx.bus.emit('jack-defeated'); }
    return true;
  };
  j.update = (dt) => {
    const { P } = ctx;
    j.t += dt;
    let ext = 0; // 0 in the box, 1 at target
    if (j.defeated && j.state !== 'broken') j.state = 'broken';
    if (j.state === 'sleep') {
      j.alert = 0.2;
      lid.rotation.z = 0;
      if (j.wake.amt >= 1) { j.state = 'wind'; j.t = 0; j.tx = P.x; j.ty = P.y + 0.6; sfxs.jackTune(j.x); j.wake.amt = 0; }
    } else if (j.state === 'wind') {
      j.alert = 0.8;
      crank.rotation.x += dt * 12;
      lid.rotation.z = sin(j.t * 30) * 0.05;
      if (j.t > 1.15) { j.state = 'lunge'; j.t = 0; sfxs.pop(j.x); }
    } else if (j.state === 'lunge') {
      j.alert = 1;
      ext = min(1, j.t / 0.22);
      if (ext >= 1) {
        // did it hit the player?
        if (abs(P.x - j.tx) < 1.05 && abs(P.y + 0.6 - j.ty) < 1.3 && !P.dead) ctx.die('Pop.');
        const tgt = j.targets.findIndex((q) => abs(q.x - j.tx) < 2.2 && abs(q.y - j.ty) < 2.6 && !q.used);
        j.stuckAt = tgt;
        j.state = tgt >= 0 ? 'stuck' : 'retract'; j.t = 0;
        ctx.shake = 0.4; sfxs.slam(j.tx);
      }
    } else if (j.state === 'stuck') {
      j.alert = 0.4; ext = 1;
      if (j.t > 3.2) { j.state = 'retract'; j.t = 0; }
    } else if (j.state === 'hurt') {
      j.alert = 0.6; ext = 1 - min(1, j.t / 0.8);
      if (j.t > 1.4) { j.state = 'sleep'; j.t = 0; }
    } else if (j.state === 'retract') {
      j.alert = 0.4; ext = 1 - min(1, j.t / 0.6);
      if (j.t > 1) { j.state = 'sleep'; j.t = 0; }
    } else if (j.state === 'broken') {
      j.alert = 0; ext = 0.15; lid.rotation.z = 1.2;
    }
    if (j.state === 'lunge' || j.state === 'stuck' || j.state === 'hurt' || j.state === 'retract') lid.rotation.z = 1.9;
    // position the spring and head between the box and the target
    const bx = x0, by = y0 + 3.3;
    const hx = lerp(bx, j.tx, ext), hy = lerp(by + 0.6, j.ty, ext) + (j.state === 'broken' ? 0.6 : 0);
    j.hx = hx; j.hy = hy;
    const dx = hx - bx, dy = hy - by, L = Math.hypot(dx, dy);
    neck.rotation.z = Math.atan2(dy, dx) - PI / 2;
    coils.forEach((c, i) => { c.position.set(0, (L * (i + 0.5)) / coils.length, 0); c.visible = L > 0.3; });
    head.position.set(0, L + 0.2, 0);
    head.rotation.z = -neck.rotation.z + (j.state === 'stuck' ? sin(j.t * 20) * 0.15 : j.state === 'broken' ? 0.7 : sin(ctx.t * 2) * 0.1);
    head.visible = j.state !== 'sleep' || true;
    if (j.state === 'sleep') head.position.y = 0.1;
    eyeM.emissiveIntensity = j.state === 'broken' ? 0.05 : 1 + j.alert * 2;
    glow.material.opacity = j.state === 'broken' ? 0 : 0.2 + j.alert * 0.4;
    j.ringM.emissiveIntensity = j.state === 'sleep' ? 0.4 + j.wake.amt * 2.5 + sin(ctx.t * 2) * 0.15 : 0.1;
    j.lamp.x = hx; j.lamp.y = hy; j.lamp.i = j.state === 'broken' ? 0 : 0.6 + j.alert;
  };
  return j;
}
