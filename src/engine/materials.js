// Shared, cached materials. Reusing materials keeps shader programs few.
import * as THREE from 'three';
import { paint } from './textures.js';

const cache = new Map();
const col = (h) => new THREE.Color(h);

export function mat(opts) {
  const key = JSON.stringify(opts, (k, v) => (v && v.isTexture ? v.uuid : v));
  if (cache.has(key)) return cache.get(key);
  const o = { ...opts };
  const m = new THREE.MeshStandardMaterial({
    color: col(o.color ?? 0xffffff), roughness: o.rough ?? 0.85, metalness: o.metal ?? 0,
    map: o.map || null, side: o.side || THREE.FrontSide,
  });
  if (o.bump && o.map) { m.bumpMap = o.map; m.bumpScale = o.bump; }
  if (o.emissive != null) { m.emissive = col(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
  if (o.transparent) { m.transparent = true; m.opacity = o.opacity ?? 1; m.depthWrite = o.depthWrite ?? false; }
  cache.set(key, m);
  return m;
}

// a solid color
export const C = (color, rough = 0.8, metal = 0) => mat({ color, rough, metal });
// a painted texture
export const P = (base, ink, kind, o = {}) => mat({ map: paint(base, ink, kind, o), rough: o.rough ?? 0.85, metal: o.metal ?? 0, color: o.color ?? 0xffffff, bump: o.bump ?? 0.6 });
// glowing (uncached: emissive intensity is often animated per object)
export const E = (color, i = 1) => new THREE.MeshStandardMaterial({ color: 0x0a0a0a, emissive: col(color), emissiveIntensity: i, roughness: 1 });
export const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color: col(color), ...o });
export const additive = (color, opacity = 0.5) => new THREE.MeshBasicMaterial({ color: col(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });

// The common palette of the hotel
export const M = {
  get brass() { return C(0xa87b3c, 0.35, 0.8); },
  get oldBrass() { return C(0x7d5f33, 0.5, 0.65); },
  get iron() { return C(0x34383a, 0.55, 0.7); },
  get black() { return C(0x0b0a0a, 0.95); },
  get enamel() { return C(0xcfcab8, 0.35, 0.05); },
  get porcelain() { return C(0xe6ded0, 0.3, 0.02); },
  get glass() { return mat({ color: 0x9fb6b8, rough: 0.08, metal: 0.2, transparent: true, opacity: 0.25 }); },
  get wood() { return P('#6a4630', '#22130c', 'plank'); },
  get darkwood() { return P('#43291f', '#150b08', 'plank'); },
  get paleWood() { return P('#9a7a55', '#4a3420', 'plank'); },
  get cloth() { return P('#d9d6c4', '#a5a493', 'weave', { bump: 0.3 }); },
  get wicker() { return P('#8f6f45', '#4c3520', 'weave'); },
  get rust() { return P('#5a4a40', '#2a1f1a', 'metal', { rough: 0.7, metal: 0.4 }); },
};
