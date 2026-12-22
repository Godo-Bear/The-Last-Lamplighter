// Level 2 · The Laundry · "Wash Day"
// Basket rides, swaying sheet shadows, and the Laundress who listens.
import { ctx } from '../ctx.js';

export default {
  id: 'l02', name: 'Wash Day', area: 'laundry', areaName: 'The Laundry',
  len: 112, pre: 36, fog: 0x0b1615, fogDensity: 0.03, hemi: 0x7fa49a, hemiI: 0.1,
  build(k, cp) {
    const { props, M, P, C, box, cyl, ball, group, torus } = k;
    const wall = P('#56705f', '#43594b', 'bigtile', { stain: 7, peel: 6, plaster: '#a3ad96' });
    const fl = P('#5d5a4a', '#353329', 'check', { rough: 0.55 });
    k.shell({ len: 112, wall, wainscot: P('#2f4740', '#1a2925', 'wainscot') });
    k.floor(-6, 14, fl); k.floor(30, 38, fl); k.floor(56, 118, fl);
    k.prelude(fl);

    // lights
    k.lamp(4, 6.5, { i: 0.8, flicker: true });
    k.lamp(22, 9.5, { i: 0.7 });
    k.lamp(47, 10, { i: 0.65, c: 0xc8d8ff, shade: 0x2a3a3a });
    k.lamp(70, 9.8, { i: 0.6, flicker: true });
    k.lamp(88, 10.4, { i: 0.6 });
    k.lamp(104, 9, { i: 0.8 });
    k.window(12, 9, 3, 4.5, { moon: true });
    k.window(64, 9, 3.4, 5);

    // ---- 0-14: up the boxes
    props.basket(1.5, 0, -3.6, 1.5, 2.2);
    k.block(6, 8, 0, 1.3, P('#a8573f', '#d9c08f', 'stripe'), { d: 2.4 });
    k.block(8, 14, 0, 2.5, P('#6a5a3a', '#3a2a1a', 'plank'), { d: 3 });
    props.bottle(10, 2.5, -0.8, 1.6, 0x4a3a5a); props.bottle(11.2, 2.5, -0.6, 1.2, 0x3a5a4a);

    // ---- 14-30: the basket ride over the soap vat
    k.water(14, 30, -0.5, { color: 0x3a4a44, msg: 'The soap vat swallowed you.' });
    box(16, 0.12, 0.12, M.iron, 22, 6.9, 0); // rail
    const bvis = group(15.2, 2.5, 0);
    box(2.2, 0.22, 1.9, M.wicker, 0, -0.11, 0, bvis);
    for (const z of [-0.95, 0.95]) box(2.2, 0.55, 0.08, M.wicker, 0, 0.18, z, bvis);
    for (const q of [-1, 1]) { const r = cyl(0.02, 0.02, 4.1, M.black, q * 0.55, 2.05, 0, bvis, 5); r.rotation.z = q * 0.25; }
    const wh = torus(0.34, 0.08, M.brass, 0, 4.2, 0, bvis);
    const r1 = k.wake(15.2, 6.7, { r: 0.42, up: 5, down: 4 });
    k.flag('r1', r1);
    k.ride({ from: [15.2, 2.5], to: [28.8, 2.5], w: 2.2, wake: r1, speed: 2.1, back: 2.4, vis: bvis, wakeFollow: [0, 4.2], onMove: (r, dt) => { wh.rotation.z -= r.moving * dt * 6; } });
    k.block(30, 38, 0, 2.5, P('#6a5a3a', '#3a2a1a', 'plank'), { d: 3 });
    k.spark(22.6, 4.95, 1);
    props.laundryPile(34, 2.5, -0.4, 4, 0.7);
    k.solid(33.3, 34.7, 2.5, 3.05, { soft: true });

    // ---- 38-56: three swaying sheets, three moving shadows
    k.darkPit(38, 53.8);
    k.line(36, 58, 7.6, 0);
    const sheets = [[41.2, 0], [45.9, 2.1], [50.6, 4.2]];
    const L = sheets.map(([x, ph], i) => k.shadowStep(x, 6.3, [[x - 1.3, x + 1.3, 2.6]], (g) => {
      const s = box(2.2, 2.4, 0.05, P('#d9d6c4', '#a5a493', 'weave'), 0, -0.2, 0, g);
      box(0.1, 0.3, 0.12, M.wood, -0.9, 1.05, 0, g); box(0.1, 0.3, 0.12, M.wood, 0.9, 1.05, 0, g);
    }, { cord: false, sway: 0.9, swaySpeed: 1.1, swayPh: ph, r: 0.75, down: 0.35 }));
    k.flag('sheets', L);
    k.block(53.8, 64, 0, 2.6, P('#6a5a3a', '#3a2a1a', 'plank'), { d: 3 });
    props.basket(60, 2.6, -0.3, 1.1, 1.3);
    k.solid(58.9, 61.1, 2.6, 4.05);

    // ---- 64-100: the Laundress listens
    k.line(60, 104, 8.6, -0.4);
    const laund = k.laundress({ x: cp >= 3 ? 70 : 78, a: 66, b: 98, railY: 8.6, speed: 0.8 });
    k.block(78, 80, 0, 1.6, P('#7a5c3c', '#2c1c10', 'plank'), { d: 1.8 });
    k.block(80, 82.2, 0, 0.55, C(0x8a7a6a, 1), { d: 2, soft: true }); // soft laundry heap: lands silently
    props.laundryPile(81.1, 0.2, 0, 4, 0.6);
    for (const x of [68, 74, 92]) k.sheet(x, 5.2, 3, 5, -3.2, 0xa8b0a8);
    props.washer(72, 0, -4.4, 4, 4.4); props.washer(96, 0, -4.4, 4, 4.4);
    // a shirt whose shadow is a silent staircase
    k.shadowStep(87.6, 8, [[85.2, 87.4, 1.6], [87.8, 89.8, 3.1]], (g) => {
      box(1.0, 1.2, 0.06, P('#9a3a2a', '#5a1a10', 'stripe'), 0, 0, 0, g);
      box(1.6, 0.35, 0.06, P('#9a3a2a', '#5a1a10', 'stripe'), 0, 0.45, 0, g);
    }, { cord: false, r: 0.55 });
    k.block(90, 112, 0, 4.4, P('#5a4a3a', '#2a1e14', 'plank'), { d: 3.2 });
    // spark 2 above the shelf, on another shadow
    k.shadowStep(97, 10.2, [[93.6, 96.6, 6.2]], (g) => { box(0.6, 0.8, 0.05, P('#4a6a8a', '#2a3a4a', 'stripe'), 0, 0, 0, g); }, { cord: true, r: 0.42 });
    k.spark(95.2, 7.1, 2);
    k.note(100, 4.4, 'list');
    k.exit(108, 4.4);

    props.fgPost(44, 5.5); props.fgSheet(70, 4.5, 4.6, 3.5, 7); props.fgSheet(100, 5, 4.5, 3, 7);
    props.wallDecor(4, 108, 5.5, -6.3, ['crack', 'frame']);
    props.pipe(0, 40, 12.5, -5.8); props.pipe(60, 112, 13, -5.8);

    k.cps([[2, 0], [31.5, 2.5], [57.5, 2.6], [84, 0]]);
    k.say(14.2, 'Stand in the basket and light the wheel above it. It rolls while the light holds.', 6, { y0: 2 });
    k.say(19, 'If the light leaves the wheel, the basket stops.', 4, { y0: 2 });
    k.say(37, 'The sheets sway. So do their shadows. Light one, cross, light the next.', 6);
    k.trig(64, () => ctx.say('Something is hanging from the rail. It cannot see. It listens. Hold S to creep.', 7));
    k.say(80, 'Land on something soft.', 3, { y0: 1 });
    k.say(85, 'Shadows make no sound at all.', 4);
    k.hint(14, 30, 'Light the brass wheel on the basket to roll it. Turn the light away (or off) over the floating spark, jump up for it, then light the wheel again.');
    k.hint(37, 56, 'Light the nearest sheet; jump when its shadow swings close. Then aim at the next sheet before you leave the first.');
    k.hint(64, 92, 'Creep (hold S) whenever the sheets are near. Walking is loud, running is louder, a hard landing is loudest.');
  },
  solution: (S) => {
    const fl = () => ctx.lv.flags;
    const part = (i) => fl().sheets[i].parts[0].s;
    return [
      S.go(14.3), S.go(15.3),
      S.aimAt(() => ({ x: fl().r1.x, y: fl().r1.y })),
      S.until((g) => g.P.x > 22.45, 12, 'basket under spark'),
      S.aim(15, -3), S.wait(0.6), S.jump(0, { jh: 0.5 }), S.wait(0.2),
      S.aimAt(() => ({ x: fl().r1.x, y: fl().r1.y })),
      S.until((g) => g.P.x > 28.6, 12, 'basket at far side'), S.go(32), S.cp(1), S.torch(true),
      S.go(37.6), S.aim(41.2, 6.3), S.wait(0.4),
      S.until(() => part(0).x0 < 39.3 && part(0).on, 10, 'sheet 1 near'), S.jump(1, { hold: 0.42, run: true }),
      ...[1, 2].flatMap((i) => [
        S.aimAt(() => ({ x: part(i - 1).x0 + 1.3, y: 6.3 })),
        S.go(() => part(i - 1).x1 - 0.4, { tol: 0.25, vtol: 9, until: (g) => part(i).x0 - g.P.x < 2.4 && part(i).x0 - g.P.x > 0.4 }),
        S.until((g) => part(i).x0 - g.P.x < 2.4 && part(i).x0 - g.P.x > 0.4, 10, `sheet ${i + 1} near`, { keepAim: true }),
        S.aimAt(() => ({ x: part(i).x0 + 1.3, y: 6.3 })), S.wait(0.15),
        S.jump(1, { hold: 0.38, run: true }),
      ]),
      S.aimAt(() => ({ x: part(2).x0 + 1.3, y: 6.3 })),
      S.go(() => part(2).x1 - 0.4, { tol: 0.25, vtol: 9, until: (g) => 53.8 - g.P.x < 2.4 }),
      S.jump(1, { hold: 0.6, run: true }),
      S.go(58), S.cp(2), S.torch(true),
      S.go(64.6),
      S.until((g, c) => c.lv.monsters[0].x > 74, 40, 'laundress drifts away'),
      S.go(77.4, { creep: true }), S.jump(1, { hold: 0.3 }), S.go(79.6, { creep: true }), S.jump(1, { hold: 0.25, jh: 0.1 }),
      S.go(84.5, { creep: true }), S.cp(3), S.torch(true),
      S.until((g, c) => Math.abs(c.lv.monsters[0].x - g.P.x) > 4, 30, 'laundress clear'),
      S.aim(87.6, 8), S.wait(0.4), S.go(84.8, { creep: true }), S.jump(1, { hold: 0.25 }), S.go(86.9, { creep: true }), S.jump(1, { hold: 0.35 }), S.go(89.4, { creep: true }), S.jump(1, { hold: 0.4 }), S.go(92),
      S.aim(97, 10.2), S.wait(0.5), S.go(93.2), S.jump(1, { hold: 0.25 }), S.go(95.2), S.go(97.5), S.go(108.5),
    ];
  },
};
