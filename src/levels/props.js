// Set dressing: giant furniture and story props. Purely visual unless a level
// also adds solids for them.
import * as THREE from 'three';
import { box, cyl, ball, cone, torus, lathe, group, mesh, plane, noShadow } from '../engine/mesh.js';
import { C, E, P, M, mat, basic } from '../engine/materials.js';
import { cobwebTexture, paperTexture, photoTexture, paint } from '../engine/textures.js';
import { glowSprite } from '../engine/fx.js';
import { vrand, vrnd, PI, sin, cos } from '../util.js';

const tint = [0x9c4a3a, 0xb7b39f, 0x4f7081, 0x7d7a54, 0xa88d6a, 0x6a4a5a, 0x5a6a4a];

export function cobweb(x, y, z, s = 2, rot = 0) {
  const m = new THREE.MeshBasicMaterial({ map: cobwebTexture(), transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  const p = plane(s, s, m, x, y, z); p.rotation.z = rot; return p;
}

export function laundryPile(x, y, z, n = 6, spread = 1) {
  for (let i = 0; i < n; i++) {
    const b = ball(vrnd(0.45, 0.8) * spread, C(tint[i % tint.length], 0.95), x + vrnd(-0.8, 0.8) * spread, y + vrnd(0.1, 0.4), z + vrnd(-0.5, 0.5), undefined, 12, 8);
    b.scale.set(vrnd(1, 1.5), vrnd(0.45, 0.7), vrnd(0.8, 1.2)); b.rotation.y = vrand() * 3;
  }
}

export function basket(x, y, z, r = 1.4, h = 2.1, full = true) {
  const g = group(x, y, z);
  lathe([[r * 0.75, 0], [r, h * 0.95], [r * 1.05, h], [r * 0.95, h], [r * 0.72, 0.1]], M.wicker, 0, 0, 0, g, 22);
  torus(r * 1.0, 0.06, M.wicker, 0, h, 0, g, PI * 2, 6, 28).rotation.x = PI / 2;
  if (full) for (let i = 0; i < 5; i++) { const b = ball(vrnd(0.4, 0.7) * r, C(tint[i], 0.95), vrnd(-0.4, 0.4) * r, h + vrnd(0, 0.3), vrnd(-0.3, 0.3) * r, g, 12, 8); b.scale.y = 0.55; }
  return g;
}

export function washer(x, y, z, w = 4.4, h = 4.6) {
  const g = group(x, y, z);
  box(w, h, 3.6, M.enamel, 0, h / 2, 0, g);
  box(w + 0.1, 0.25, 3.7, C(0x8a8678, 0.4), 0, h, 0, g);
  const door = group(0, h * 0.45, 1.81, g);
  torus(w * 0.3, 0.18, M.iron, 0, 0, 0, door, PI * 2, 10, 32);
  mesh(new THREE.CircleGeometry(w * 0.29, 30), C(0x14262b, 0.1, 0.5), 0, 0, 0.02, door);
  box(w * 0.9, 0.6, 0.05, C(0x55675f), 0, h * 0.42, 0.02, door);
  for (let i = 0; i < 3; i++) cyl(0.17, 0.17, 0.12, M.brass, -w * 0.35 + i * 0.55, h * 0.87 - h * 0.45, 0.06, door).rotation.x = PI / 2;
  return g;
}

export function chair(x, y, z, s = 1, col = 0x5a3a28) {
  const g = group(x, y, z); g.scale.setScalar(s);
  const w = P('#6a4630', '#22130c', 'plank');
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(0.25, 3, 0.25, w, a * 1.3, 1.5, b * 1.2, g);
  box(3, 0.3, 2.8, w, 0, 3, 0, g);
  for (const a of [-1, 1]) box(0.25, 3.4, 0.25, w, -1.3, 4.7, a * 1.2, g);
  box(0.2, 2.4, 2.4, P('#7a2a2a', '#3a1010', 'damask'), -1.35, 4.8, 0, g);
  return g;
}

export function table(x, y, z, w = 7, h = 4.5, d = 3.5) {
  const g = group(x, y, z);
  const wd = M.darkwood;
  box(w, 0.35, d, wd, 0, h, 0, g);
  for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(0.18, 0.13, h, wd, a * (w / 2 - 0.4), h / 2, b * (d / 2 - 0.4), g, 10);
  return g;
}

export function bottle(x, y, z, h = 1.2, col = 0x2a4a3a) {
  const g = group(x, y, z);
  lathe([[0.22 * h, 0], [0.24 * h, 0.05], [0.24 * h, 0.6 * h], [0.08 * h, 0.8 * h], [0.07 * h, h]], mat({ color: col, rough: 0.15, metal: 0.1, transparent: true, opacity: 0.8 }), 0, 0, 0, g, 12);
  box(0.3 * h, 0.25 * h, 0.02, C(0xd8c8a0), 0, 0.35 * h, 0.245 * h, g);
  return g;
}

export function books(x, y, z, n = 6, h = 1.2) {
  let px = x;
  for (let i = 0; i < n; i++) {
    const w = vrnd(0.18, 0.32), hh = h * vrnd(0.75, 1);
    const b = box(w, hh, 0.9, C(tint[(i * 3) % tint.length], 0.8), px, y + hh / 2, z);
    if (vrand() < 0.15) b.rotation.z = 0.2;
    px += w + 0.02;
  }
}

export function frame(x, y, z, w = 1.4, h = 1.8, seed = 0, wood = 0x5a3a20) {
  const g = group(x, y, z);
  box(w + 0.25, h + 0.25, 0.1, C(wood, 0.5, 0.2), 0, 0, 0, g);
  const p = plane(w, h, mat({ map: photoTexture(seed), rough: 0.9 }), 0, 0, 0.06, g);
  g.rotation.z = vrnd(-0.06, 0.06);
  return g;
}

export function paperProp(x, y, z, seed, w = 0.6, h = 0.75, rot = 0) {
  const p = plane(w, h, mat({ map: paperTexture(seed), rough: 1, side: THREE.DoubleSide }), x, y, z);
  p.rotation.set(-PI / 2 + 0.25, 0, rot);
  return p;
}

export function guestBook(x, y, z, s = 1) {
  const g = group(x, y, z); g.scale.setScalar(s);
  box(2.4, 0.3, 1.7, C(0x4a1a1a, 0.6), 0, 0.15, 0, g);
  for (const q of [-0.6, 0.6]) {
    const pg = plane(1.1, 1.55, mat({ map: paperTexture(7 + q, 11, '#ddd0b0'), rough: 1 }), q, 0.32, 0, g);
    pg.rotation.set(-PI / 2, 0, 0); pg.rotation.z = q > 0 ? -0.04 : 0.04;
  }
  box(0.05, 0.02, 1.4, C(0x7a1a1a), 0.1, 0.34, 0, g); // ribbon
  return g;
}

export function jar(x, y, z, r = 1.2, h = 2.8, col = 0x7a3b2c) {
  const g = group(x, y, z);
  lathe([[r * 0.8, 0], [r, 0.3], [r, h * 0.72], [r * 0.7, h * 0.88], [r * 0.7, h]], mat({ color: col, rough: 0.25, metal: 0.05 }), 0, 0, 0, g, 18);
  cyl(r * 0.76, r * 0.76, 0.35, M.wood, 0, h + 0.15, 0, g);
  box(r * 1.1, h * 0.25, 0.02, C(0xd8c8a0, 0.9), 0, h * 0.45, r * 0.99, g);
  return g;
}

export function pot(x, y, z, r = 1.5, h = 2, col = 0x34383a) {
  const g = group(x, y, z);
  cyl(r, r * 0.95, h, C(col, 0.45, 0.6), 0, h / 2, 0, g, 20);
  torus(r, 0.08, C(col, 0.45, 0.6), 0, h, 0, g, PI * 2, 6, 24).rotation.x = PI / 2;
  for (const q of [-1, 1]) torus(0.35, 0.07, M.iron, q * (r + 0.2), h * 0.75, 0, g).rotation.y = PI / 2;
  return g;
}

export function toyBlock(x, y, z, s = 1.6, i = 0) {
  const cols = [0xa9483a, 0xc49a45, 0x4c7a78, 0x7b5a86, 0x8a9a5b];
  const b = box(s, s, s, C(cols[i % 5], 0.7), x, y + s / 2, z);
  b.rotation.y = ((i * 37) % 10 - 5) * 0.05;
  const letter = 'ABCWLX'[i % 6];
  box(s * 0.6, s * 0.6, 0.03, C(0xe2d2ae), 0, 0, s / 2 + 0.01, b);
  return b;
}

export function rockingHorse(x, y, z, s = 1) {
  const g = group(x, y, z); g.scale.setScalar(s);
  const w = C(0xd8c8b0, 0.6), red = C(0x8a2a2a, 0.6);
  const rock = torus(3, 0.15, red, 0, 3, 0, g, PI * 0.5, 6, 20); rock.rotation.z = PI * 1.25;
  const body = ball(1.3, w, 0, 2.8, 0, g, 16, 10); body.scale.set(1.6, 0.8, 0.7);
  const neck = cyl(0.4, 0.55, 1.6, w, 1.6, 3.6, 0, g, 10); neck.rotation.z = -0.6;
  const head = ball(0.6, w, 2.2, 4.3, 0, g, 12, 8); head.scale.set(1.5, 0.8, 0.7);
  for (const q of [-0.6, 0.6]) for (const r of [-1, 1]) { const l = cyl(0.15, 0.15, 1.6, w, q * 1.3, 1.6, r * 0.5, g, 6); l.rotation.z = q * 0.4; }
  box(1, 0.2, 1.1, red, -0.2, 3.45, 0, g);
  return g;
}

export function toySoldierProp(x, y, z, s = 1) {
  const g = group(x, y, z); g.scale.setScalar(s);
  cyl(0.3, 0.32, 1, C(0x8a1a1a, 0.6), 0, 1.4, 0, g, 10);
  for (const q of [-0.15, 0.15]) cyl(0.12, 0.12, 0.9, C(0x1a1a3a), 0, 0.45, q, g, 8);
  ball(0.25, C(0xe0c8a8, 0.5), 0, 2.15, 0, g, 10, 8);
  cyl(0.24, 0.24, 0.6, C(0x111111), 0, 2.6, 0, g, 10);
  return g;
}

export function pipe(x0, x1, y, z, r = 0.25) {
  const p = cyl(r, r, x1 - x0, M.iron, (x0 + x1) / 2, y, z, undefined, 10); p.rotation.z = PI / 2;
  for (let x = x0 + 2; x < x1; x += 7) { const q = cyl(r * 1.35, r * 1.35, 0.3, M.oldBrass, x, y, z, undefined, 10); q.rotation.z = PI / 2; }
  return p;
}
export function vpipe(x, y0, y1, z, r = 0.2) { return cyl(r, r, y1 - y0, M.iron, x, (y0 + y1) / 2, z, undefined, 10); }

// a hanging bulb seen in the far background (no real light: emissive + glow)
export function farBulb(x, y, z, c = 0xffb070, s = 1.5) {
  cyl(0.02, 0.02, 30 - y, M.black, x, (30 + y) / 2, z, undefined, 4);
  const b = ball(0.12, E(c, 2), x, y, z, undefined, 8, 6); b.castShadow = false;
  const gl = glowSprite(c, s, 0.35); gl.position.set(x, y, z); b.parent.add(gl);
}

// a large dark shape between the camera and the action, for depth
export function fgPost(x, z = 5.5, h = 30, w = 0.32, col = 0x050505) {
  z = Math.max(z, 5.5);
  const b = box(w, h, w, C(col, 1), x, h / 2 - 3, z); b.castShadow = false; b.receiveShadow = false; return b;
}
export function fgSheet(x, y, z, w = 3, h = 6) {
  const p = plane(w, h, mat({ color: 0x0b0c0c, rough: 1, side: THREE.DoubleSide }), x, y, z, undefined, 6, 6);
  p.rotation.y = vrnd(-0.3, 0.3);
  return p;
}
export function fgChairLeg(x, z = 4.5) { const b = cyl(0.5, 0.35, 12, C(0x080605, 1), x, 3, z, undefined, 10); b.castShadow = false; return b; }

export function curtain(x, y, z, w = 4, h = 9, col = 0x5a1a1a) {
  const geo = new THREE.PlaneGeometry(w, h, 24, 2);
  const a = geo.attributes.position;
  for (let i = 0; i < a.count; i++) a.setZ(i, sin(a.getX(i) * 3.2) * 0.25);
  geo.computeVertexNormals();
  return mesh(geo, mat({ color: col, rough: 1, side: THREE.DoubleSide }), x, y, z, undefined, true);
}

export function clock(x, y, z, s = 1) {
  const g = group(x, y, z); g.scale.setScalar(s);
  box(1.8, 6, 1.1, M.darkwood, 0, 3, 0, g);
  cyl(0.75, 0.75, 0.1, C(0xd8ccaa, 0.6), 0, 5, 0.56, g, 24).rotation.x = PI / 2;
  const h1 = box(0.06, 0.5, 0.02, M.black, 0, 5.2, 0.63, g); h1.rotation.z = 0.8;
  const h2 = box(0.04, 0.65, 0.02, M.black, 0.15, 5.1, 0.64, g); h2.rotation.z = -1.9;
  cyl(0.3, 0.3, 0.05, M.brass, 0, 2.3, 0.56, g, 16).rotation.x = PI / 2;
  return g;
}

export function crack(x, y, z, len = 2, rot = 0) {
  const g = group(x, y, z); g.rotation.z = rot;
  let px = 0, py = 0;
  for (let i = 0; i < 6; i++) {
    const nx = px + vrnd(0.2, 0.45) * len / 2, ny = py + vrnd(-0.25, 0.25);
    const l = Math.hypot(nx - px, ny - py);
    const b = box(l, 0.03, 0.01, C(0x0a0806, 1), (px + nx) / 2, (py + ny) / 2, 0, g);
    b.rotation.z = Math.atan2(ny - py, nx - px);
    px = nx; py = ny;
  }
  return g;
}

export function wallDecor(x0, x1, y, z, kinds = ['frame', 'crack', 'frame']) {
  let i = 0;
  for (let x = x0; x < x1; x += vrnd(5, 9)) {
    const k = kinds[i++ % kinds.length];
    if (k === 'frame') frame(x, y + vrnd(-0.5, 1), z, vrnd(1.1, 2), vrnd(1.4, 2.4), i);
    else if (k === 'crack') crack(x, y + vrnd(-2, 2), z + 0.02, vrnd(2, 4), vrnd(-1, 1));
  }
}

export function candle(x, y, z, h = 0.5, lit = true) {
  const g = group(x, y, z);
  cyl(0.08, 0.09, h, C(0xe8e0c8, 0.6), 0, h / 2, 0, g, 8);
  if (lit) { const f = cone(0.05, 0.16, E(0xffb040, 3), 0, h + 0.08, 0, g, 6); f.castShadow = false; const gl = glowSprite(0xffa040, 0.7, 0.5); gl.position.set(0, h + 0.1, 0); g.add(gl); }
  return g;
}

export function stove(x, y, z, w = 10, h = 4.2) {
  const g = group(x, y, z);
  box(w, h, 3.4, C(0x1e1e1e, 0.5, 0.5), 0, h / 2, 0, g);
  for (let i = 0; i < 3; i++) { box(2.6, 1.6, 0.06, C(0x2a2a2a, 0.4, 0.6), -w / 3 + i * (w / 3), 1.4, 1.72, g); cyl(0.12, 0.12, 0.2, M.brass, -w / 3 + i * (w / 3), 2.4, 1.78, g, 8).rotation.x = PI / 2; }
  for (let i = 0; i < 5; i++) cyl(0.24, 0.24, 0.18, M.enamel, -w / 2 + 1 + i * (w - 2) / 4, h - 0.5, 1.75, g, 12).rotation.x = PI / 2;
  return g;
}

export function lampCage(x, y, z, lit, c = 0xffb95e) {
  const g = group(x, y, z);
  cyl(0.015, 0.015, 14 - y, M.black, 0, (14 - y) / 2 + 0.2, 0, g, 4);
  cyl(0.08, 0.11, 0.16, M.iron, 0, 0.18, 0, g, 8);
  const b = ball(0.15, lit ? E(c, 1.4) : C(0x3a3428, 0.3, 0.2), 0, 0, 0, g, 10, 8); b.castShadow = false;
  return g;
}
