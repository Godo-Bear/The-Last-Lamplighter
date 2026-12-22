// Level 6 · The Kitchen · "Dumbwaiter"
// A crawl through the pantry, a pair of linked dumbwaiter cars (one ring sends
// the left car up, the other sends it down), then the Cook's cleaver chase.
import * as THREE from 'three';
import { ctx } from '../ctx.js';
import { moveSolid } from '../physics.js';

export default {
  id: 'l06', name: 'Dumbwaiter', area: 'kitchen', areaName: 'The Kitchen',
  len: 100, pre: 36, fog: 0x120c09, fogDensity: 0.03, hemi: 0xa08a70, hemiI: 0.09, rim: 0x8a9ab8,
  build(k, cp) {
    const { props, M, P, C, E, box, cyl, ball, group, torus, mesh } = k;
    const wall = P('#5f4f3a', '#45382a', 'plank', { stain: 9, peel: 3 });
    const fl = P('#4a3a2c', '#2a2018', 'plank', { rough: 0.7 });
    const wood = P('#6a4a30', '#3a2414', 'plank');
    k.shell({ len: 100, wall, wainscot: P('#3a2a1e', '#1a120c', 'wainscot') });
    k.floor(-6, 106, fl);
    k.prelude(fl);

    k.lamp(3, 6.2, { i: 0.65, flicker: true });
    k.lamp(27, 13, { i: 0.5 });
    k.lamp(36, 11, { i: 0.4, c: 0xffc890 });
    k.lamp(60, 9, { i: 0.55, c: 0xff9860, flicker: true });
    k.lamp(80, 9, { i: 0.55, flicker: true });
    k.lamp(94, 7, { i: 0.75 });

    // ---- 0-18: pantry shelves; the low shelf hides a spark
    for (let i = 0; i < 4; i++) box(9, 0.15, 1.2, wood, 4.5, 3 + i * 1.6, -1.6);
    for (let i = 0; i < 8; i++) props.jar(1 + i * 1.1, 3.08 + (i % 4) * 1.6, -1.6, 0.35 + (i % 3) * 0.1, 0.8 + (i % 2) * 0.3, [0x6a3a1a, 0x3a5a2a, 0x8a6a2a, 0x5a2a3a][i % 4]);
    k.note(5, 0, 'receipt');
    k.block(10, 16, 1.0, 3.4, wood, { d: 2.6 });
    for (let i = 0; i < 4; i++) props.jar(10.6 + i * 1.5, 3.4, -1.0, 0.5, 1.2, [0x8a3a2a, 0x4a6a3a, 0x7a5a2a, 0x3a3a5a][i]);
    k.spark(14.6, 0.45, 1);

    // ---- 20-40: the dumbwaiter
    const H = 7;
    const shaftM = C(0x1c1612, 0.9);
    box(2.6, 12, 0.2, shaftM, 25, 6, -1.3); box(2.6, 12, 0.2, shaftM, 31, 6, -1.3);
    for (const x of [23.7, 26.3, 29.7, 32.3]) box(0.12, 12, 0.12, M.iron, x, 6, -1.1);
    // the alcove above the left shaft
    k.block(19, 23.8, H - 0.4, H, wood, { d: 2.6 });
    box(4.8, 3, 0.2, C(0x241a12, 0.9), 21.4, H + 1.5, -1.3);
    k.spark(21.3, H + 0.6, 2);
    // the pulley and the cars
    const wheel = group(28, 11.2, -0.2);
    torus(1.0, 0.12, M.iron, 0, 0, 0, wheel, Math.PI * 2, 8, 30);
    for (let i = 0; i < 4; i++) { const sp = box(2, 0.08, 0.08, M.iron, 0, 0, 0, wheel); sp.rotation.z = (i * Math.PI) / 4; }
    const mkCar = (x) => {
      const s = k.solid(x - 1.1, x + 1.1, -0.3, 0, { one: false, block: false, noClimb: true });
      const g = group(x, 0, 0);
      box(2.2, 0.25, 2, M.darkwood, 0, -0.12, 0, g);
      box(2.2, 0.12, 2, M.darkwood, 0, 2.6, 0, g);
      for (const q of [-1, 1]) box(0.1, 2.6, 0.1, M.darkwood, q * 1.05, 1.3, -0.95, g);
      cyl(0.02, 0.02, 14, M.black, 0, 9.6, -0.6, g, 4);
      return { s, g, x };
    };
    const A = mkCar(25), B = mkCar(31);
    const dw = { a: cp >= 2 ? 0 : 0 };
    k.flag('dw', dw);
    const up = k.wake(28, 11.2, { r: 0.5, up: 4, down: 3 });
    const down = k.wake(28.3, 1.7, { r: 0.42, up: 4, down: 3, z: -0.6 });
    torus(0.42, 0.07, M.brass, 28.3, 1.7, -0.7);
    box(0.2, 0.5, 0.2, M.iron, 28.3, 0.9, -0.7);
    const place = () => {
      moveSolid(A.s, A.x - 1.1, dw.a * H); A.g.position.y = dw.a * H;
      moveSolid(B.s, B.x - 1.1, (1 - dw.a) * H); B.g.position.y = (1 - dw.a) * H;
    };
    place();
    k.update((dt) => {
      const before = dw.a;
      if (up.amt >= 1) dw.a = Math.min(1, dw.a + dt * 0.32);
      else if (down.amt >= 1) dw.a = Math.max(0, dw.a - dt * 0.32);
      if (dw.a !== before) { wheel.rotation.z -= (dw.a - before) * 14; if (Math.random() < dt * 5) k.sfx.creak(28); }
      place();
    });
    k.block(32.2, 40, 0, H, wood, { d: 3 });
    props.basket(37, H, -0.4, 1, 1.2);
    k.solid(36, 38, H, H + 1.35);

    // ---- 40-88: the cleaver chase
    for (const [x, h, w] of [[52, 1.0, 1.2], [61, 1.4, 1.4], [70, 1.0, 1.2], [78, 1.3, 1.4]]) {
      k.block(x, x + w, 0, h, P('#7a5c3c', '#2c1c10', 'plank'), { d: 1.6 });
    }
    for (let i = 0; i < 6; i++) box(6, 0.15, 1.2, wood, 48 + i * 7, 5 + (i % 2), -1.8);
    const cook = k.cook({ x: 50, z: -5.6, minX: 46, maxX: 86, follow: true, active: () => false, on: cp >= 3 });
    // the cleaver
    const cl = group(0, 30, 0.3);
    box(0.14, 3.2, 2.0, C(0xaab0ae, 0.2, 0.9), 0, 0, 0, cl);
    box(0.3, 1.4, 0.3, C(0x3a2416), 0, 2.2, 0, cl);
    const warn = mesh(new THREE.CircleGeometry(0.75, 20), new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: 0, depthWrite: false }), 0, 0.03, 0, undefined, false);
    warn.rotation.x = -Math.PI / 2;
    const blade = { on: false, st: 'idle', t: 0, x: 0 };
    k.flag('blade', blade);
    k.update((dt) => {
      const P = ctx.P;
      if (!blade.on) { cl.position.y = 30; warn.material.opacity = 0; return; }
      blade.t -= dt;
      if (P.x > 86.5 && blade.st === 'idle') { blade.on = false; return; }
      if (blade.st === 'idle' && blade.t <= 0) { blade.st = 'warn'; blade.t = 0.75; blade.x = Math.min(86, Math.max(46, P.x)); k.sfx.clash(blade.x); }
      else if (blade.st === 'warn' && blade.t <= 0) { blade.st = 'drop'; blade.t = 0.12; }
      else if (blade.st === 'drop' && blade.t <= 0) { blade.st = 'stuck'; blade.t = 0.45; k.sfx.thud(blade.x); ctx.shake = 0.35; ctx.particles.burst(blade.x, 0.1, 0, 0xb89a70, 12, 3, 0.6, { gravity: 10, up: 3 }); }
      else if (blade.st === 'stuck' && blade.t <= 0) { blade.st = 'rise'; blade.t = 0.35; }
      else if (blade.st === 'rise' && blade.t <= 0) { blade.st = 'idle'; blade.t = 0.5; }
      const top = 11, low = 1.6;
      const y = blade.st === 'warn' ? top : blade.st === 'drop' ? low + (top - low) * (blade.t / 0.12) : blade.st === 'stuck' ? low : blade.st === 'rise' ? top - (top - low) * (blade.t / 0.35) : top;
      cl.position.set(blade.x, y, 0.3);
      warn.position.x = blade.x;
      warn.material.opacity = blade.st === 'warn' ? 0.35 + 0.25 * Math.sin(ctx.t * 30) : 0;
      if ((blade.st === 'drop' || blade.st === 'stuck') && Math.abs(P.x - blade.x) < 0.75 && P.y < y - 1.4 + 0.2) ctx.die('The cleaver came down.');
    });
    k.trig(45, () => {
      cook.on = true; cook.x = 40; blade.on = true; blade.t = 0.3;
      ctx.say('He found you. RUN, and don\'t stop!', 3); k.sfx.scream(50); ctx.shake = 0.6;
    });
    const door = k.door(87.2, 5, true);
    k.trig(88.4, () => { door.open = false; blade.on = false; ctx.say('Slam.', 2); });

    // ---- 88-100
    props.laundryPile(92, 0, -3, 4);
    k.exit(96, 0);

    props.fgChairLeg(18, 5.3); props.fgPost(43, 5.5); props.fgChairLeg(74, 5.4);
    props.wallDecor(2, 98, 8, -6.3, ['crack', 'frame']);
    props.pipe(0, 100, 14.5, -5.8);

    k.cps([[2, 0], [20.5, 0], [35, H], [42.5, 0]]);
    k.say(9, 'Duck under the shelf. Something shines in there.', 4);
    k.say(22.5, 'A dumbwaiter. Two cars on one rope: when one goes up, the other comes down.', 6);
    k.say(29, 'The big wheel lifts the left car. The little ring beside it lowers it again.', 6);
    k.hint(20, 33, 'Ride the left car up by lighting the big wheel (spark above). Then stand in the right car while it\'s down and light the little ring: the right car rises to the ledge.');
    k.hint(42, 88, 'Run (Shift) and keep running. The cleaver strikes where you stand.');
  },
  solution: (S) => {
    const dw = () => ctx.lv.flags.dw;
    return [
      S.go(9.4), S.go(16.6, { creep: true }), S.go(20.6), S.cp(1), S.torch(true),
      S.go(25), S.aim(28, 11.2), S.until(() => dw().a >= 1, 8, 'left car up'),
      S.aim(20, 8), S.jump(-1, { hold: 0.5 }), S.go(21.2), S.go(26.6), S.until((g) => g.P.ground && g.P.y < 0.1, 4),
      S.go(31), S.aim(28.3, 1.7), S.until(() => dw().a <= 0, 8, 'right car up'), S.go(35), S.cp(2), S.torch(true),
      S.go(40.6), S.go(42.6), S.cp(3), S.torch(true), S.aimRel(3, 0),
      S.go(89, { run: true, autoJump: true, timeout: 30 }), S.go(96.4),
    ];
  },
};
