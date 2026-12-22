// Dev tool (not part of the game build): renders Wick on a neutral backdrop
// from several angles, in a few poses, so the model can be checked against
// the character sheet. Open /tools/charview.html on the dev server.
// URL params: views=front,side,back  pose=idle|walk|run|creep|jump|push|fear|climb
//             t=<seconds of animation>  lit=studio|game  dist=<camera distance>  torch=0|1
import * as THREE from 'three';
import { createWick } from '../src/player/wick.js';

const q = new URLSearchParams(location.search);
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
const game = q.get('lit') === 'game';
scene.background = new THREE.Color(game ? 0x07090a : 0x45423d);
renderer.toneMappingExposure = game ? 1.0 : 1.15;
if (game) {
  scene.add(new THREE.HemisphereLight(0x7fa49a, 0x101010, 0.12));
  const spot = new THREE.SpotLight(0xffd9a0, 40, 18, 0.6, 0.6, 1.25); spot.position.set(1.5, 1.2, 2.5); spot.target.position.set(0, 0.7, 0); scene.add(spot, spot.target);
  const rim = new THREE.DirectionalLight(0x8aa0c0, 0.6); rim.position.set(-3, 3, -4); scene.add(rim);
} else {
  scene.add(new THREE.HemisphereLight(0xe8e4dc, 0x3a3630, 1.4));
  const key = new THREE.DirectionalLight(0xfff4e6, 2.4); key.position.set(2, 4, 5); key.castShadow = true; scene.add(key);
  const fill = new THREE.DirectionalLight(0xc8d8ff, 0.8); fill.position.set(-4, 2, 2); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.2); rim.position.set(0, 3, -5); scene.add(rim);
}
const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshStandardMaterial({ color: game ? 0x15130f : 0x3a3833, roughness: 1 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

const views = (q.get('views') || 'front,side,back').split(',');
const yaw = { front: -Math.PI / 2, side: 0, back: Math.PI / 2, q34: -0.42, q34l: Math.PI + 0.42, sideL: Math.PI, top: -Math.PI / 2 };
const poseName = q.get('pose') || 'idle';
const T = +(q.get('t') || 0);
const dist = +(q.get('dist') || 3.2);
document.getElementById('l').innerHTML = views.map((v) => `<span>${v.toUpperCase()} · ${poseName}</span>`).join('');

const wicks = views.map(() => createWick(scene));
const P0 = () => ({ x: 0, y: 0, face: 1, vx: 0, vy: 0, ground: {}, duck: false, push: false, pulling: false, climb: null, dir: { x: 1, y: -0.25 }, has: true, torch: q.get('torch') === '1' });
const ctx = { t: 0, fear: 0, landSpeed: 0, hidden: false, torchI: q.get('torch') === '1' ? 1 : 0, eyeBoost: 0 };
function setPose(P, name) {
  if (name === 'walk') P.vx = 2.6;
  if (name === 'run') P.vx = 5.6;
  if (name === 'creep') { P.vx = 1.6; P.duck = true; }
  if (name === 'jump') { P.ground = null; P.vy = 5; P.vx = 3; }
  if (name === 'fall') { P.ground = null; P.vy = -5; P.vx = 2; }
  if (name === 'push') { P.push = true; P.vx = 1.5; }
  if (name === 'climb') { P.climb = { t: 0.4 }; }
  if (name === 'fear') ctx.fear = 1;
  if (name === 'aimup') P.dir = { x: 0.5, y: 0.85 };
}
// simulate up to T seconds so springs and gait settle
const dt = 1 / 60;
const Ps = wicks.map(() => { const P = P0(); setPose(P, poseName); return P; });
for (let s = 0; s <= Math.max(1, T) * 60; s++) { ctx.t = s * dt; wicks.forEach((w, i) => w.pose(Ps[i], dt, ctx)); }
wicks.forEach((w, i) => { w.g.rotation.y = yaw[views[i]] + (Ps[i].face > 0 ? 0.42 : -0.42 - Math.PI); w.g.position.set(0, 0, 0); });

const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
function render() {
  const W = innerWidth, H = innerHeight, n = views.length, w = Math.floor(W / n);
  renderer.setScissorTest(true);
  views.forEach((v, i) => {
    wicks.forEach((wk, j) => (wk.g.visible = i === j));
    renderer.setViewport(i * w, 0, w, H); renderer.setScissor(i * w, 0, w, H);
    cam.aspect = w / H; cam.updateProjectionMatrix();
    const cy = +(q.get('cy') || 0.62);
    if (v === 'top') { cam.position.set(0, cy + dist * 0.6, dist * 0.8); }
    else cam.position.set(0, cy + 0.05, dist);
    cam.lookAt(0, cy, 0);
    renderer.render(scene, cam);
  });
  window.ready = true;
}
render();
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); render(); });
