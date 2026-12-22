// Level 10 · The Flooded Basement · "Leaks"
// Floating crates on a slow current, drips that soak the torch (and take your
// shadow platform with it), and a valve that floods the room while lit.
import { ctx } from '../ctx.js';

export default {
  id: 'l10', name: 'Leaks', area: 'basement', areaName: 'The Flooded Basement',
  len: 108, pre: 36, fog: 0x081214, fogDensity: 0.034, hemi: 0x6a9aa0, hemiI: 0.09, rim: 0x6a90a8,
  build(k, cp) {
    const { props, M, P, C, E, box, cyl, ball, group, torus } = k;
    const wall = P('#3c4a48', '#2a3634', 'brick', { stain: 12, peel: 3 });
    const stone = P('#4a4e4a', '#2e322e', 'stone');
    k.shell({ len: 108, wall, wainscot: P('#22302e', '#121a18', 'wainscot') });
    k.floor(-6, 10.2, stone); k.floor(84, 114, stone);
    k.prelude(stone);

    k.lamp(4, 6.5, { i: 0.6, c: 0xbfe0ff, flicker: true });
    k.lamp(24, 9.5, { i: 0.4 });
    k.lamp(48, 10, { i: 0.4, c: 0xbfe0ff, flicker: true });
    k.lamp(72, 11, { i: 0.5 });
    k.lamp(98, 9, { i: 0.7 });

    // ---- 0-16: steps down, a crate on the ledge
    k.note(4, 0, 'flood');
    k.block(10, 16, 0, 2, stone, { d: 3 });
    const c1 = k.crate(12.4, 2, 1.5, 1.4, { floats: true, label: true });
    k.flag('c1', c1);
    // ---- 16-30: the first channel, with a slow current
    k.water(16, 30, 0.4, { color: 0x1a3a34 });
    k.update(() => { const s = c1.s; if (s.x0 > 15.5 && s.x1 < 30.2 && s.y0 < 0.6) c1.vx = 0.9; });
    k.block(30, 36, 0, 1.7, stone, { d: 3 });
    k.spark(23.2, 3.2, 1);
    props.pipe(14, 34, 9.5, -1.2);

    // ---- 36-60: two valves cast shadow bridges; drips soak your torch
    k.water(36, 60, 0.2, { color: 0x173431 });
    const valve = (x, y) => (g) => { torus(0.7, 0.12, M.iron, 0, 0, 0, g, Math.PI * 2, 8, 20); for (let i = 0; i < 3; i++) { const sp = box(1.4, 0.1, 0.1, M.iron, 0, 0, 0, g); sp.rotation.z = (i * Math.PI) / 3; } };
    const vA = k.shadowStep(41.5, 7.6, [[36.6, 47.8, 1.7]], valve(), { r: 0.6 });
    const vB = k.shadowStep(52.8, 7.6, [[46.0, 59.8, 1.7]], valve(), { r: 0.6 });
    k.flag('vA', vA); k.flag('vB', vB);
    const jets = [k.jet(44, 0, { top: 9, bot: 0.3, period: 3.4, onFor: 1.3 }), k.jet(50.5, 1.2, { top: 9, bot: 0.3, period: 3.4, onFor: 1.3 }), k.jet(56, 2.3, { top: 9, bot: 0.3, period: 3.4, onFor: 1.3 })];
    k.flag('jets', jets);
    props.pipe(36, 60, 9.4, 0);
    k.block(59.6, 66, 0, 1.4, stone, { d: 3 });

    // ---- 66-96: the flood valve
    const ch = k.water(66, 84, 0.2, { color: 0x173431, deadly: false });
    const fl = { y: 0.2 };
    k.flag('flood', fl);
    k.block(66, 68.2, 0, 2.6, stone, { d: 2.4 });
    const vw = group(74, 5.2, -1.0);
    torus(0.6, 0.12, C(0x8a2a22, 0.5, 0.4), 0, 0, 0, vw, Math.PI * 2, 8, 20);
    for (let i = 0; i < 3; i++) { const sp = box(1.2, 0.1, 0.1, M.iron, 0, 0, 0, vw); sp.rotation.z = (i * Math.PI) / 3; }
    cyl(0.25, 0.25, 9, M.iron, 74, 9.7, -1.2, undefined, 10);
    const fw = k.wake(74, 5.2, { r: 0.5, z: -0.8, up: 4, down: 1.5 });
    const c2 = k.crate(69.2, -2.2, 1.5, 1.4, { floats: true, label: true, maxX: 84 });
    k.flag('c2', c2);
    k.block(66, 84, -2.6, -2.2, stone, { d: 3 });
    k.update((dt) => {
      const before = fl.y;
      fl.y = Math.max(0.2, Math.min(4.6, fl.y + (fw.amt >= 1 ? 0.65 : -0.35) * dt));
      ch.y = fl.y; ch.mesh.position.y = fl.y; ch.deep.position.y = fl.y - 3.2;
      vw.rotation.z -= (fl.y - before) * 3;
      if (fl.y !== before && Math.random() < dt * 4) k.sfx.gurgle(72);
      const s = c2.s; if (s.y0 < fl.y && fl.y > 2.4 && s.x1 < 83.9) c2.vx = 0.8;
      const P = ctx.P;
      if (P.x > 68.2 && P.x < 84 && P.y < fl.y - 0.7 && !(P.ground && P.ground.crate) && !P.dead) ctx.die('The water snuffed you out.');
    });
    k.block(84, 108, 0, 5.6, stone, { d: 3 });
    props.pipe(66, 108, 11, -1.2);
    
    k.spark(78.4, 5.5, 2);
    k.exit(104, 5.6);

    props.fgPost(20, 5.5); props.fgPost(62, 5.5); props.fgPost(92, 5.5);
    props.wallDecor(2, 106, 7.5, -6.3, ['crack', 'crack', 'frame']);

    k.cps([[2, 0], [11, 2], [61.4, 1.4], [87, 5.6]]);
    k.say(9.6, 'Push the crate (hold E and walk into it). Crates float.', 5);
    k.say(36, 'Light a valve and its shadow bridges the water. Watch the drips: a soaked torch goes out.', 7, { y0: 1 });
    k.say(66.5, 'A red valve. It lets the water in for as long as it\'s lit.', 5, { y0: 2 });
    k.hint(10, 30, 'Push the crate off the ledge, jump on, and let the current carry you. Jump for the spark on the way.');
    k.hint(36, 60, 'Light the first valve, wait for a drip to stop, cross it, then aim at the second valve before you step off the first shadow.');
    k.hint(66, 96, 'Stand on the pillar and light the red valve. Ride the crate as the water rises, keep the valve lit, and jump to the high ledge.');
  },
  solution: (S) => {
    const f = () => ctx.lv.flags;
    const c1 = () => f().c1.s;
    const jetSafe = (i, need = 1.0) => { const j = f().jets[i]; const ph = (ctx.t + j.off) % j.period; return ph > j.onFor + 0.05 && j.period - ph > need; };
    return [
      S.go(11.4), S.cp(1), S.torch(true), S.go(11.7),
      S.hold({ right: true, use: true }, 5, () => c1().x0 > 16.02), S.go(14.4),
      S.until(() => c1().x0 > 15.7 && c1().y1 < 1.4 && c1().y1 > 0.4, 6, 'crate floats'),
      S.go(15.6), S.until(() => c1().y1 > 0.6 && Math.abs(f().c1.vy) < 0.6, 4, 'crate settles'), S.jump(1, { hold: 0.85 }),
      S.until((g) => g.P.ground === c1(), 2, 'on crate'),
      S.until(() => (c1().x0 + c1().x1) / 2 > 22.9, 12, 'ride to spark', { track: () => (c1().x0 + c1().x1) / 2 }), S.jump(0, { jh: 0.45 }),
      S.until(() => c1().x1 > 29.6, 12, 'ride to far side', { track: () => (c1().x0 + c1().x1) / 2 + 0.3 }),
      S.jump(1, { hold: 0.4 }), S.go(33), S.go(36.2),
      S.aim(41.5, 7.6), S.wait(0.5), S.jump(1, { hold: 0.3 }), S.go(42.8),
      S.until(() => jetSafe(0, 1.1), 6, 'drip 1 off'), S.go(46.9, { run: true }),
      S.aim(52.8, 7.6), S.wait(0.4),
      S.until(() => jetSafe(1, 1.1), 6, 'drip 2 off'), S.go(52.2, { run: true }),
      S.until(() => jetSafe(2, 1.1), 6, 'drip 3 off'), S.go(58.6, { run: true }), S.jump(1, { hold: 0.3 }), S.go(61.4), S.cp(2), S.aim(58, 9), S.torch(true),
      S.go(65.6), S.jump(1, { hold: 0.3 }), S.go(67.4), S.until(() => Math.abs(f().c2.vy) < 0.3 && f().c2.s.y1 > 0.4, 6, 'crate afloat'), S.go(68.0), S.jump(1, { hold: 0.4 }),
      S.until((g) => g.P.ground === f().c2.s, 2, 'on the crate'), S.aim(74, 5.2),
      S.until(() => f().c2.s.x1 > 83.6 && f().flood.y > 4.3, 40, 'ride the flood', { track: () => (f().c2.s.x0 + f().c2.s.x1) / 2 + 0.3, keep: true }),
      S.jump(1, { hold: 0.5 }), S.go(87.2), S.cp(3), S.torch(true), S.go(104.4),
    ];
  },
};
