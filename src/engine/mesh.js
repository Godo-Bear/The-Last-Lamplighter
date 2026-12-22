// Geometry helpers. Objects go into `target` (the level being built) unless a
// parent is given. Box UVs are scaled to world size so textures don't stretch.
import * as THREE from 'three';

let target = null;
export const setTarget = (g) => { target = g; };
export const getTarget = () => target;

const geoCache = new Map();
function cachedGeo(key, make) { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); }

export function place(obj, x = 0, y = 0, z = 0, parent = target) {
  obj.position.set(x, y, z);
  if (parent) parent.add(obj);
  return obj;
}
export function mesh(geo, material, x, y, z, parent, shadows = true) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = m.receiveShadow = shadows;
  return place(m, x, y, z, parent);
}
export function boxGeo(w, h, d, s = 4) {
  const g = new THREE.BoxGeometry(w, h, d);
  const u = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < 24; i++) { const q = dims[i >> 2]; u.setXY(i, (u.getX(i) * q[0]) / s, (u.getY(i) * q[1]) / s); }
  return g;
}
export const box = (w, h, d, m, x, y, z, p, s) => mesh(boxGeo(w, h, d, s), m, x, y, z, p);
export const cyl = (a, b, h, m, x, y, z, p, n = 18, open = false) =>
  mesh(cachedGeo(`c${a},${b},${h},${n},${open}`, () => new THREE.CylinderGeometry(a, b, h, n, 1, open)), m, x, y, z, p);
export const ball = (r, m, x, y, z, p, ws = 18, hs = 12) => mesh(cachedGeo(`s${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs)), m, x, y, z, p);
export const cone = (r, h, m, x, y, z, p, n = 16) => mesh(cachedGeo(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n)), m, x, y, z, p);
export const torus = (r, t, m, x, y, z, p, arc = Math.PI * 2, rs = 8, ts = 24) =>
  mesh(cachedGeo(`t${r},${t},${arc},${rs},${ts}`, () => new THREE.TorusGeometry(r, t, rs, ts, arc)), m, x, y, z, p);
export const lathe = (pts, m, x, y, z, p, n = 24) => mesh(new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(q[0], q[1])), n), m, x, y, z, p);
export const plane = (w, h, m, x, y, z, p, sx = 1, sy = 1) => mesh(new THREE.PlaneGeometry(w, h, sx, sy), m, x, y, z, p, false);
export const group = (x = 0, y = 0, z = 0, p = target) => place(new THREE.Group(), x, y, z, p);
export const capsule = (r, l, m, x, y, z, p) => mesh(cachedGeo(`cap${r},${l}`, () => new THREE.CapsuleGeometry(r, l, 4, 10)), m, x, y, z, p);

export function noShadow(o) { o.traverse((c) => { c.castShadow = false; }); return o; }

// free everything a level made except cached/shared geometry
export function disposeTree(root) {
  const shared = new Set(geoCache.values());
  root.traverse((o) => {
    if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose();
  });
}
