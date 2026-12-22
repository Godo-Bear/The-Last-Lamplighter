// Level 14 · The Roof · "Rooftops"
// Rain, chimneys and gaps, and the Caretaker behind you the whole way.
import * as THREE from 'three';
import { ctx } from '../ctx.js';

// a night sky, a moon and far roofs behind the playfield (shared with level 15)
export function roofBackdrop(k, len) {
  const { box, ball, mesh, C } = k;
  const sky = mesh(new THREE.PlaneGeometry(len + 220, 90), new THREE.MeshBasicMaterial({ color: 0x0b1220, fog: false }), len / 2, 20, -60, undefined, false);
  sky.castShadow = false;
  const moon = ball(3.2, new THREE.MeshBasicMaterial({ color: 0xcfd8e0, fog: false }), len * 0.7, 26, -58, undefined, 20, 14);
  moon.castShadow = false;
  const far = C(0x05070b, 1);
  const x0 = k.lv.x0 || 0;
  for (let x = x0 - 40, i = 0; x < len + 40; i++) {
    const w = 6 + ((i * 37) % 9), h = 4 + ((i * 53) % 11);
    const b = box(w, h, 2, far, x + w / 2, h / 2 - 6, -34 - (i % 3) * 4); b.castShadow = false;
    if (i % 3 === 0) { const c = box(0.8, 2, 0.8, far, x + w * 0.3, h - 5, -34 - (i % 3) * 4); c.castShadow = false; }
    for (let j = 0; j < 3; j++) if ((i * 7 + j * 3) % 5 === 0) box(0.5, 0.7, 0.05, new THREE.MeshBasicMaterial({ color: 0xffb060, fog: false, transparent: true, opacity: 0.5 }), x + 1 + j * 1.6, h - 7.5 - j, -32.9 - (i % 3) * 4).castShadow = false;
    x += w + 1 + ((i * 13) % 4);
  }
  k.solid(x0 - 6, x0, -6, 40, { block: true });
  k.solid(len, len + 6, -6, 40, { block: true });
  box(6, 30, 10, far, x0 - 3, 11, -1.6).castShadow = false;
  box(6, 30, 10, far, len + 3, 11, -1.6).castShadow = false;
  k.lv.len = len;
}

export function rain(k, len) {
  const N = 700, pos = new Float32Array(N * 6), vel = [];
  for (let i = 0; i < N; i++) {
    const x = Math.random() * (len + 20) - 10, y = Math.random() * 20 - 2, z = Math.random() * 14 - 8;
    pos.set([x, y, z, x - 0.05, y + 0.5, z], i * 6); vel.push(16 + Math.random() * 6);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x8aa0b8, transparent: true, opacity: 0.35, depthWrite: false }));
  lines.frustumCulled = false;
  k.lv.group.add(lines);
  k.update((dt) => {
    const P = ctx.P, a = geo.attributes.position.array;
    for (let i = 0; i < N; i++) {
      const o = i * 6; let y = a[o + 1] - vel[i] * dt;
      if (y < -2) { y += 22; const x = P.x + Math.random() * 40 - 20; a[o] = x; a[o + 3] = x - 0.05; }
      a[o + 1] = y; a[o + 4] = y + 0.5;
    }
    geo.attributes.position.needsUpdate = true;
  });
  k.sfx.rain?.();
}

export default {
  id: 'l14', name: 'Rooftops', area: 'roof', areaName: 'The Roof',
  len: 108, pre: 36, fog: 0x0a1018, fogDensity: 0.022, hemi: 0x6a7a9a, hemiI: 0.12, rim: 0x8a9ac0,
  build(k, cp) {
    const { props, M, P, C, E, box, cyl, ball, group } = k;
    roofBackdrop(k, 108);
    rain(k, 108);
    const slate = P('#3a3e46', '#22252a', 'tile', { stain: 4 });
    const brick = P('#5a3a30', '#3a2420', 'brick', { stain: 6 });
    const roof = (x0, x1, top) => { k.block(x0, x1, -6, top, slate, { d: 4 }); box(x1 - x0, 0.15, 4.2, M.iron, (x0 + x1) / 2, top - 0.04, 0); };
    k.prelude(null, { ground: (a, b) => roof(a, b, 0) });
    const chimney = (x0, x1, top) => {
      k.block(x0, x1, top - 4, top, brick, { d: 1.6 });
      box(x1 - x0 + 0.3, 0.2, 1.9, C(0x2a2a2a, 0.8), (x0 + x1) / 2, top + 0.05, 0);
      for (const dx of [-0.3, 0.3]) cyl(0.14, 0.14, 0.5, C(0x6a4030, 0.8), (x0 + x1) / 2 + dx, top + 0.3, 0, undefined, 8);
    };
    const gap = (x0, x1) => k.hazard(x0, x1, -99, -1.4, 'You fell from the roof.');

    roof(-6, 26, 0); gap(26, 29);
    roof(29, 47.8, 0.8); gap(47.8, 55.6);
    roof(55.6, 66, 0.8); gap(66, 68.4);
    roof(68.4, 78, 0.8); gap(78, 81);
    roof(81, 108, 2.0);

    k.lamp(3, 5, { i: 0.6, c: 0xffd0a0, top: 7 });
    box(1.6, 1.4, 1.6, C(0x2a2622, 0.8), 2.2, 0.7, -1.6);
    const hatch = box(1.6, 0.1, 1.6, M.darkwood, 2.2, 1.45, -1.6);

    // ---- 0-15: the letter and a chimney spark
    k.note(6, 0, 'caretaker');
    k.block(8.4, 9.6, 0, 1.1, M.darkwood, { d: 1.2 });
    chimney(10, 11.6, 2.2);
    k.spark(10.8, 2.9, 1);

    const ct = k.caretaker({ x: -12, state: 'calm', on: false, chaseSpeed: 4.4, maxX: 98, z: -1.6, reach: 1.2 });
    k.flag('ct', ct);
    const huntFrom = (x) => { ct.on = true; ct.state = 'hunt'; ct.x = x; };
    const starts = [null, 17.5, 44, 69];
    if (cp >= 1) huntFrom(starts[cp]);
    k.trig(15, () => {
      if (ct.on) return;
      hatch.rotation.x = -1.4; hatch.position.y = 2.2;
      huntFrom(1.5); k.sfx.slam(2); k.sfx.sting(); ctx.shake = 0.8;
      ctx.say('The hatch bursts open. RUN!', 3);
    });
    k.update(() => {
      const Pp = ctx.P;
      if (ct.state === 'hunt' && ct.x < Pp.x - 14) ct.x = Pp.x - 14;
      if (Pp.x > 98.5 && ct.on) { ct.state = 'calm'; }
    });

    // ---- 15-48
    chimney(18, 19.4, 1.3);
    chimney(33, 34.4, 2.0);
    chimney(39, 40, 2.1);
    props.vpipe(36, -4, 0.8, 1.4, 0.12);

    // ---- the gap, and a weathervane whose shadow bridges it
    const vane = (g) => {
      cyl(0.03, 0.03, 1.6, M.iron, 0, -0.4, 0, g, 6);
      const a = box(1.8, 0.08, 0.08, M.iron, 0, 0.2, 0, g);
      const tail = box(0.5, 0.5, 0.04, M.iron, -0.8, 0.35, 0, g); tail.rotation.z = 0.78;
      k.cone(0.12, 0.4, M.iron, 0.95, 0.2, 0, g, 4).rotation.z = -Math.PI / 2;
      ball(0.1, M.brass, 0, 0.55, 0, g, 8, 6);
    };
    const vs = k.shadowStep(51.7, 6.6, [[47.6, 55.8, 0.8]], vane, { r: 0.8, cord: false });
    cyl(0.06, 0.06, 7.6, M.iron, 51.7, 2.6, -1.6, undefined, 6);
    k.flag('vane', vs);

    // ---- 55-81
    for (let x = 66.2; x < 68.3; x += 0.7) box(0.6, 0.04, 2.6, new THREE.MeshStandardMaterial({ color: 0x9ab0c0, transparent: true, opacity: 0.25, roughness: 0.1 }), x + 0.3, 0.6, 0);
    k.block(70.4, 71.6, 0.8, 1.9, P('#5a5e5c', '#3a3e3c', 'metal'), { d: 1.4 });
    chimney(72, 73.4, 3.2);
    cyl(0.03, 0.03, 2.4, M.iron, 72.7, 4.4, -0.3, undefined, 4);
    k.spark(72.7, 3.95, 2);

    // ---- 81-108: the lantern tower
    chimney(88, 89.4, 3.4);
    k.block(100.4, 108, 6, 30, brick, { d: 4 });
    const door = k.door(99.8, 4, true, { y: 2 });
    k.trig(100.6, () => { door.open = false; k.sfx.slam(99.8); ctx.shake = 0.5; ctx.say('You slam the tower door. His fingers scrape the wood, then nothing.', 4); }, { y0: 1.5 });
    k.lamp(104, 5.4, { i: 0.8, c: 0xffc070, top: 6 });
    k.exit(104.5, 2);


    k.cps([[2, 0], [30, 0.8], [57, 0.8], [83, 2]]);
    k.hint(15, 100, 'Run (Shift) and keep running. Light the weathervane as you reach the wide gap: its shadow is your bridge.');
  },
  solution: (S) => {
    const f = () => ctx.lv.flags;
    return [
      S.torch(true), S.aimRel(3, 0), S.go(7.9), S.jump(1, { hold: 0.25 }), S.go(9.3), S.jump(1, { hold: 0.3 }), S.go(10.8), S.go(13.6),
      S.go(16.6, { run: true }), S.jump(1, { run: true }), S.go(25.2, { run: true }), S.jump(1, { run: true }),
      S.go(30.2, { run: true }), S.cp(1),
      S.go(31.6, { run: true }), S.jump(1, { run: true }), S.go(37.6, { run: true }), S.jump(1, { run: true }),
      S.aim(51.7, 6.6), S.go(56.6, { run: true }), S.cp(2),
      S.aimRel(3, 0), S.go(65.2, { run: true }), S.jump(1, { run: true }), S.go(69.6, { run: true }), S.jump(1, { run: true, hold: 0.25 }), S.go(71.2), S.jump(1, { hold: 0.3 }), S.go(72.8),
      S.go(77.1, { run: true }), S.jump(1, { run: true }), S.go(83.4, { run: true }), S.cp(3),
      S.go(86.6, { run: true }), S.jump(1, { run: true }), S.go(104.8, { run: true }),
    ];
  },
};
