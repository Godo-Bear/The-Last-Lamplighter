// The Laundress: a figure made of hanging sheets that glides along a ceiling
// rail. She cannot see; she listens. Walk softly (hold S to creep).
import * as THREE from 'three';
import { group, mesh, ball, box, cyl, torus } from '../engine/mesh.js';
import { C, mat } from '../engine/materials.js';
import { paint } from '../engine/textures.js';
import { glowSpriteOwn } from '../engine/fx.js';
import { ctx } from '../ctx.js';
import { sfxs } from '../audio.js';
import { clamp, lerp, min, max, sin, cos, PI, abs, sign } from '../util.js';

function model(railY) {
  const g = group(0, railY, -0.4);
  const clothM = new THREE.MeshStandardMaterial({ map: paint('#d6d2c2', '#a19c8a', 'weave', { stain: 5 }), color: 0xc9c6b6, side: THREE.DoubleSide, roughness: 1, emissive: 0x1a1c22, emissiveIntensity: 0.6 });
  cyl(0.04, 0.04, 0.5, C(0x2a2a2a, 0.5, 0.6), 0, -0.25, 0, g, 6);
  torus(0.12, 0.025, C(0x2a2a2a, 0.5, 0.6), 0, -0.05, 0, g);
  const hanger = box(1.6, 0.06, 0.06, C(0x3a2a1e), 0, -0.5, 0, g);
  const sheets = [];
  const L = 4.6;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    const geo = new THREE.PlaneGeometry(1.3, L, 6, 12); geo.translate(0, -L / 2, 0);
    const s = mesh(geo, clothM, cos(a) * 0.45, -0.5, sin(a) * 0.45, g, true);
    s.rotation.y = -a + PI / 2;
    s.userData.base = geo.attributes.position.array.slice();
    s.userData.ph = i * 1.3;
    sheets.push(s);
  }
  // the face: a pale sheet with two hollow eyes
  const face = group(0.55, -1.25, 0.3, g);
  const fm = mesh(new THREE.CircleGeometry(0.42, 18), mat({ color: 0xe8e4d6, rough: 1, emissive: 0x2a2c34, ei: 0.8 }), 0, 0, 0, face, false);
  fm.rotation.y = 0.5;
  for (const q of [-0.13, 0.13]) { const e = mesh(new THREE.CircleGeometry(0.07, 10), new THREE.MeshBasicMaterial({ color: 0x000000 }), q, 0.05, 0.02, face, false); e.scale.y = 1.6; e.rotation.y = 0.5; }
  const eyes = glowSpriteOwn(0xa8c8ff, 1.2, 0.2); eyes.position.set(0, 0.05, 0.1); face.add(eyes);
  // long cloth arms
  const arms = [-1, 1].map((q) => {
    const geo = new THREE.PlaneGeometry(0.35, 2.6, 2, 8); geo.translate(0, -1.3, 0);
    const a = mesh(geo, clothM, 0.6, -1.6, q * 0.55, g, true);
    return a;
  });
  return { g, sheets, face, eyes, arms, L };
}

export function createLaundress(o) {
  const railY = o.railY ?? 8;
  const m = model(railY);
  const c = {
    kind: 'laundress', m, x: o.x, a: o.a, b: o.b, dirn: 1, speed: o.speed ?? 0.9, state: 'drift', t: 0,
    tx: o.x, drop: 0, alert: 0, on: o.on ?? true, floorY: o.floorY ?? 0, hearMul: o.hearMul ?? 1,
    lamp: { x: o.x, y: railY - 2, z: 0.5, i: 0, c: 0x9fb8e0, prio: 1 }, catchR: o.catchR ?? 1.2,
  };
  c.update = (dt) => {
    const { P } = ctx;
    m.g.visible = c.on;
    if (!c.on) { c.alert = 0; return; }
    c.t += dt;
    const ad = abs(P.x - c.x);
    const heard = !P.dead && P.noise * c.hearMul >= ad && P.y < c.floorY + 6;
    if (c.state === 'drift') {
      c.x += c.dirn * c.speed * dt;
      if (c.x > c.b) { c.x = c.b; c.dirn = -1; }
      if (c.x < c.a) { c.x = c.a; c.dirn = 1; }
      c.alert = max(0, c.alert - dt * 0.5);
      if (ad < 7) c.alert = max(c.alert, 0.1 + (1 - ad / 7) * 0.15);
      if (heard) { c.state = 'listen'; c.t = 0; c.tx = P.x; sfxs.whisper(c.x); }
    } else if (c.state === 'listen') {
      c.alert = 0.75;
      if (heard) c.tx = P.x;
      if (c.t > 0.55) { c.state = 'swoop'; c.t = 0; sfxs.rustle(c.x); sfxs.scream(c.x); }
    } else if (c.state === 'swoop') {
      c.alert = 1;
      c.x += clamp(c.tx - c.x, -7 * dt, 7 * dt);
      c.x = clamp(c.x, c.a - 1, c.b + 1);
      c.drop = min(1, c.drop + dt * 3);
      if (c.drop > 0.6 && abs(P.x - c.x) < c.catchR && P.y < c.floorY + 2.5 && !P.dead) ctx.die('The sheets wrapped around you.');
      if (c.t > 1.5) { c.state = 'rise'; c.t = 0; }
    } else if (c.state === 'rise') {
      c.alert = 0.4;
      c.drop = max(0, c.drop - dt * 1.2);
      if (c.drop <= 0) { c.state = 'drift'; c.alert = 0.2; }
    }
    // animation
    const sw = c.state === 'swoop' ? 1 : c.state === 'listen' ? 0.4 : 0.15;
    m.g.position.set(c.x, railY - c.drop * (railY - c.floorY - m.L - 0.2), -0.4 + c.drop * 0.4);
    m.g.rotation.z = c.state === 'listen' ? sign(c.tx - c.x) * -0.15 : sin(c.t * 0.8) * 0.04;
    for (const s of m.sheets) {
      const a = s.geometry.attributes.position, base = s.userData.base;
      for (let i = 0; i < a.count; i++) {
        const X = base[i * 3], Y = base[i * 3 + 1];
        const k = -Y / m.L;
        a.setZ(i, sin(X * 2.4 + ctx.t * (1.2 + sw * 4) + s.userData.ph) * (0.1 + sw * 0.25) * k + sin(Y * 1.3 + ctx.t * 1.7) * 0.08 * k);
      }
      a.needsUpdate = true;
    }
    m.arms.forEach((a, i) => { a.rotation.z = c.state === 'swoop' ? -1.1 : -0.15 + sin(ctx.t * 1.1 + i) * 0.1; });
    m.eyes.material.opacity = 0.25 + c.alert * 0.6;
    m.face.rotation.z = c.state === 'listen' ? sin(ctx.t * 9) * 0.08 : 0;
    c.lamp.x = c.x; c.lamp.y = m.g.position.y - 1.5; c.lamp.i = 0.25 + c.alert * 0.6;
  };
  return c;
}
