// Renderer, scene, camera and the fixed set of real lights. The number of
// lights never changes at runtime (that would recompile every shader); lamps
// in the level borrow lights from a small pool instead.
import * as THREE from 'three';
import { setAnisotropy } from './textures.js';

export const POOL = 4; // practical lights shared by all lamps in a level

export function createRenderer(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  setAnisotropy(Math.min(4, renderer.capabilities.getMaxAnisotropy()));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020304);
  scene.fog = new THREE.FogExp2(0x05080a, 0.03);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  camera.position.set(0, 3, 15);

  // very low ambient: rooms are black shapes until the torch finds them
  const hemi = new THREE.HemisphereLight(0x8aa0b0, 0x1a120e, 0.12);
  // cold moonlight from behind: gives silhouettes a thin readable rim
  const rim = new THREE.DirectionalLight(0x7f9cc4, 0.35);
  rim.position.set(-4, 12, -14);
  scene.add(hemi, rim, rim.target);

  // the torch: the one shadow-casting light
  const torch = new THREE.SpotLight(0xffd9a0, 0, 18, 0.6, 0.6, 1.25);
  torch.castShadow = true;
  torch.shadow.mapSize.set(1024, 1024);
  torch.shadow.camera.near = 0.25;
  torch.shadow.camera.far = 18;
  torch.shadow.bias = -0.0015;
  torch.shadow.normalBias = 0.03;
  scene.add(torch, torch.target);

  // soft glow around Wick so you never lose the character
  const glow = new THREE.PointLight(0xffc98a, 0.6, 4.5, 1.6);
  scene.add(glow);

  const pool = [];
  for (let i = 0; i < POOL; i++) {
    const l = new THREE.PointLight(0xffb872, 0, 12, 1.6);
    scene.add(l); pool.push(l);
  }

  return { renderer, scene, camera, hemi, rim, torch, glow, pool };
}

export function applyQuality(R, settings, opts = {}) {
  const { renderer, torch, scene } = R;
  const mobile = opts.mobile;
  let q = settings.quality;
  if (q === 'auto') q = mobile ? 'low' : 'medium';
  const dpr = window.devicePixelRatio || 1;
  const pr = q === 'low' ? Math.min(dpr, 1) * (mobile ? 0.85 : 0.9) : q === 'medium' ? Math.min(dpr, 1.25) : Math.min(dpr, 2);
  renderer.setPixelRatio(pr * (R.dynScale || 1));
  const sh = settings.shadows;
  const wasOn = renderer.shadowMap.enabled, wasType = renderer.shadowMap.type;
  renderer.shadowMap.enabled = sh !== 'off';
  renderer.shadowMap.type = sh === 'soft' ? THREE.PCFShadowMap : THREE.BasicShadowMap;
  torch.shadow.radius = sh === 'soft' ? 3 : 1;
  torch.castShadow = sh !== 'off';
  const size = q === 'low' ? 512 : q === 'high' ? 2048 : 1024;
  if (torch.shadow.mapSize.x !== size) {
    torch.shadow.mapSize.set(size, size);
    if (torch.shadow.map) { torch.shadow.map.dispose(); torch.shadow.map = null; }
  }
  if (wasOn !== renderer.shadowMap.enabled || wasType !== renderer.shadowMap.type) {
    scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => (m.needsUpdate = true)); });
  }
  renderer.toneMappingExposure = 0.55 + settings.brightness * 0.75;
  R.quality = q;
}
