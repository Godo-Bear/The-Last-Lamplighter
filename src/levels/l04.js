// Level 4 · The Kitchen · "Supper Service"
// Stoves you must NOT light, a toaster launch, aiming high to miss a burner.
import * as THREE from 'three';
import { ctx } from '../ctx.js';

// a gas burner: if the torch wakes it, it roars into flame for a while
export function burner(k, x, y, o = {}) {
  const { M, torus, group, mesh, cone, E } = k;
  for (const r of [0.35, 0.65, 0.95]) torus(r, 0.05, M.iron, x, y + 0.05, 0, undefined, Math.PI * 2, 6, 28).rotation.x = Math.PI / 2;
  const fg = group(x, y, 0), fs = [];
  for (let i = 0; i < 14; i++) {
    const q = (i / 14) * Math.PI * 2;
    const f = mesh(new THREE.ConeGeometry(0.17, 1.7, 7), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff7a2c : 0xffc15a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }), Math.cos(q) * 0.7, 0.8, Math.sin(q) * 0.7, fg, false);
    fs.push(f);
  }
  const l = k.wake(x, y + 0.12, { r: 0.5, noring: true, up: 4, down: 2 });
  const glow = mesh(new THREE.CircleGeometry(0.95, 28), E(0xff3b12, 0), x, y + 0.03, 0, undefined, false); glow.rotation.x = -Math.PI / 2;
  const lamp = k.practical(x, y + 1.2, 0.6, 0, 0xff7a2c, { prio: 1 });
  let hot = 0, lit = false;
  k.update((dt) => {
    if (l.amt > 0.9) { if (hot <= 0) k.sfx.ignite(x); hot = 1.8; }
    hot -= dt;
    glow.material.emissiveIntensity = Math.max(l.amt, Math.min(1, Math.max(0, hot))) * 2;
    fg.visible = hot > 0;
    fs.forEach((f, i) => (f.scale.y = Math.min(1, Math.max(0, hot * 2)) * (0.7 + 0.4 * Math.sin(ctx.t * 17 + i * 2))));
    lamp.i = hot > 0 ? 1.6 : l.amt * 0.4;
    const P = ctx.P;
    if (hot > 0.1 && Math.abs(P.x - x) < 1.05 && P.y > y - 0.3 && P.y < y + 3) ctx.die('The stove woke up hungry.');
  });
  return l;
}

// a toaster: stand on it and wake its lever to be thrown high into the air
export function toaster(k, x, y, o = {}) {
  const { C, box, M } = k;
  const s = k.block(x - 1, x + 1, y, y + 1.2, C(0x9aa3a3, 0.25, 0.8), { d: 1.9 });
  box(1.5, 0.05, 0.25, M.black, x, y + 1.21, -0.35); box(1.5, 0.05, 0.25, M.black, x, y + 1.21, 0.35);
  const br = [-0.35, 0.35].map((z) => box(1.35, 1.1, 0.18, C(0xb07b3d, 1), x, y + 0.75, z));
  const l = k.wake(x, y + 0.6, { r: 0.5, z: 1.02, up: 1.25, down: 1 });
  let pop = 0;
  k.update((dt) => {
    pop -= dt;
    if (l.amt >= 1) {
      l.amt = 0; pop = 0.7; k.sfx.boing(x);
      const P = ctx.P;
      if (Math.abs(P.x - x) < 1.35 && P.y < y + 1.6 && P.y > y + 0.9) { P.vy = o.power ?? 16; P.ground = null; P.launched = true; ctx.shake = 0.2; }
    }
    br.forEach((b) => (b.position.y = y + 0.7 + Math.max(0, pop) * 1.8 - l.amt * 0.2));
  });
  return { s, l };
}

export default {
  id: 'l04', name: 'Supper Service', area: 'kitchen', areaName: 'The Kitchen',
  len: 100, pre: 36, fog: 0x140e0a, fogDensity: 0.028, hemi: 0xb09a80, hemiI: 0.1, rim: 0x8a9ab8,
  build(k, cp) {
    const { props, M, P, C, box, cyl, ball, group, torus } = k;
    const wall = P('#8f7a4c', '#6f5f3a', 'tile', { stain: 8, peel: 4, plaster: '#c8bc98' });
    const fl = P('#7a3a2c', '#c0ac80', 'check', { rough: 0.5 });
    const cup = P('#5f6e64', '#38443d', 'plank');
    k.shell({ len: 100, wall, wainscot: P('#4a2a20', '#2a140f', 'wainscot') });
    k.floor(-6, 106, fl);
    k.prelude(fl);

    k.lamp(3, 6, { i: 0.7, flicker: true });
    k.lamp(26, 11, { i: 0.45, c: 0xffa860 });
    k.lamp(46, 14.5, { i: 0.7 });
    k.lamp(70, 10, { i: 0.55 });
    k.lamp(92, 9.5, { i: 0.75 });
    k.window(58, 13, 3, 4, { moon: true });

    // ---- 0-13: the cold old range (spark 1 in its oven)
    k.block(4.6, 12.4, 2.0, 2.8, C(0x2a2626, 0.5, 0.5), { d: 3 });
    k.block(12, 12.4, 0, 2.0, C(0x2a2626, 0.5, 0.5), { d: 3 });
    box(7.8, 2, 0.1, C(0x151313, 0.8), 8.5, 1.0, -1.5);
    const oven = k.gate(4.6, 2, cp >= 1, { lift: 2.2, w: 0.4 });
    const ow = k.wake(4.2, 1.4, { r: 0.4, z: 0.4 });
    k.update(() => { if (ow.amt >= 1 && !oven.open) { oven.open = true; ctx.flash(4.2, 2); } });
    k.spark(10.4, 0.6, 1);

    // ---- 13-36: drawers, counter, three burners
    k.block(13, 15, 0, 1.5, cup, { d: 2.8 }); k.block(15, 17, 0, 3.0, cup, { d: 2.8 });
    for (const [x, h] of [[14, 0.75], [16, 2.2]]) ball(0.12, M.brass, x, h, 1.5);
    k.block(17, 37, 0, 4.5, cup, { d: 3.2 });
    box(20.4, 0.24, 3.4, C(0x3b3430, 0.4), 27, 4.38, 0.05);
    props.stove(26, 0, 1.7, 14, 4.1);
    const burners = [21, 26, 31].map((x) => burner(k, x, 4.5));
    k.flag('burners', burners);
    // hanging pans
    for (let i = 0; i < 5; i++) { cyl(0.6 + i * 0.1, 0.4 + i * 0.07, 0.25, M.iron, 20 + i * 3, 10.6 - i * 0.1, -4); box(0.07, 1.2, 0.07, M.iron, 20 + i * 3, 11.4, -4); }
    // the Cook, asleep in the background. Best not to wake him yet.
    const cook = k.cook({ x: 44, z: -5.2, follow: false, active: () => false, scale: 1 });
    k.update((dt) => { if (Math.random() < dt * 0.25) k.sfx.creak(44); });

    // ---- 36-50: the toaster
    k.block(37, 40, 0, 4.5, cup, { d: 3.2 });
    toaster(k, 38.5, 4.5);
    k.block(40, 50, 0, 9.3, cup, { d: 3.2 });
    for (let i = 0; i < 4; i++) { box(2, 3.8, 0.08, P('#7d8f82', '#48584f', 'plank'), 41.2 + i * 2.35, 7, 1.62); ball(0.12, M.brass, 41.9 + i * 2.35, 6.9, 1.72); }
    props.jar(43, 9.3, -1.9, 0.9, 2.2, 0x7a3b2c);

    // ---- 50-54: soup pot under a ladle's shadow
    cyl(2.2, 2.0, 7, M.iron, 52.1, 3.5, 0);
    const soup = k.mesh(new THREE.CircleGeometry(2.1, 30), k.E(0x8e4a12, 1), 52.1, 7.02, 0, undefined, false); soup.rotation.x = -Math.PI / 2;
    k.practical(52, 8.2, 0.6, 0.8, 0xff8a3c);
    k.hazard(49.9, 54.3, -5, 7.3, 'Something small fell in the soup.');
    k.shadowStep(52, 13.2, [[49.9, 54.3, 9.35]], (g) => { box(0.1, 1.2, 0.1, M.iron, 0, 0.4, 0, g); const b = ball(0.36, M.iron, 0, -0.25, 0, g); b.scale.y = 0.7; });
    k.block(54.3, 64, 0, 9.3, cup, { d: 3.2 });
    k.note(60, 9.3, 'menu');

    // ---- 64-100: the burner under the ring, plates, the way out
    k.block(64, 100, 0, 4.5, cup, { d: 3.2 });
    box(36, 0.24, 3.4, C(0x3b3430, 0.4), 82, 4.38, 0.05);
    props.stove(72, 0, 1.7, 5, 4.1);
    const b2 = burner(k, 72, 4.5);
    const gate = k.gate(76, 7.5, cp >= 4, { y: 4.5 });
    const gw = k.wake(72, 7.6, { r: 0.45 });
    k.update(() => { if (gw.amt >= 1 && !gate.open) { gate.open = true; ctx.flash(72, 7.6); } });
    k.flag('gate', gate);
    k.block(79, 80.5, 4.5, 6.3, C(0xd8d0c0, 0.4), { d: 1.6 }); // a stack of plates
    for (let i = 0; i < 8; i++) cyl(0.75, 0.7, 0.18, C(0xe0d8c8, 0.3), 79.75, 4.6 + i * 0.22, 0);
    k.shelf(81, 87, 8.1, M.wood);
    k.spark(85.2, 8.9, 2);
    props.bottle(82, 8.1, -0.6, 1.4, 0x5a2a2a); props.bottle(83.2, 8.1, -0.6, 1.1, 0x2a4a3a);
    k.exit(96, 4.5);

    props.fgChairLeg(12, 5); props.fgChairLeg(58, 5.5); props.fgChairLeg(88, 5);
    props.wallDecor(2, 98, 6.5, -6.3, ['crack', 'frame']);
    props.pipe(0, 100, 15, -5.8);

    k.cps([[2, 0], [18.2, 4.5], [47, 9.3], [66, 4.5]]);
    k.say(2.5, 'A cold oven with a brass ring on its door.', 4);
    k.say(18, 'Not everything should be woken. Keep your light off the stove.', 6, { y0: 4 });
    k.say(36.5, 'Stand on the toaster and shine straight down.', 5, { y0: 4 });
    k.say(48, 'The ladle\'s shadow will carry you over the soup.', 5, { y0: 9 });
    k.say(66, 'The gate needs light. The burner beneath it does not.', 5, { y0: 4 });
    k.hint(17, 36, 'Turn your torch off (F) while you cross the burners, or aim it high above them.');
    k.hint(36, 40, 'Climb onto the toaster, aim straight down at the brass ring on its side, and hold right while it throws you.');
    k.hint(66, 78, 'Stand back and aim high at the ring above the burner: the beam then misses the burner. Cross with your torch off.');
  },
  solution: (S) => [
    S.go(3.0), S.aim(4.2, 1.4), S.until(() => ctx.lv.wakes[0].amt >= 1, 5, 'oven ring'), S.wait(1.2),
    S.go(10.6), S.go(3.6), S.jump(1, { hold: 0.4 }), S.go(12.8), S.go(14.2), S.go(18.4), S.cp(1), S.torch(true),
    S.torch(false), S.go(36.7), S.torch(true),
    S.go(38.4), S.aim(38.5, 3.5), S.until((g) => !g.P.ground && g.P.vy > 5, 6, 'toaster pops'), S.hold({ right: true }, 1.0), S.go(47.2),
    S.cp(2), S.torch(true),
    S.aim(52, 13.2), S.go(49.6), S.wait(0.4), S.go(55.2), S.go(60), S.go(63.8), S.go(66.4),
    S.cp(3), S.torch(true),
    S.go(68.4), S.aim(72, 7.6), S.until(() => ctx.lv.flags.gate.open, 6, 'gate'), S.torch(false), S.wait(1.2),
    S.go(78.4), S.go(80.1), S.jump(1, { hold: 0.3 }), S.go(85.2), S.go(88.5), S.torch(true), S.go(96.4),
  ],
};
