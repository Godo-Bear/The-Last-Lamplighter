// Level 5 · The Kitchen · "The Cook's Nose"
// The Cook chops, stops, sniffs. Move while the cleaver falls; be behind
// something (torch off) when he turns. Garlic hides your smell entirely.
import { ctx } from '../ctx.js';

export default {
  id: 'l05', name: "The Cook's Nose", area: 'kitchen', areaName: 'The Kitchen',
  len: 100, pre: 36, fog: 0x150d09, fogDensity: 0.027, hemi: 0xb09078, hemiI: 0.1, rim: 0x8a9ab8,
  build(k, cp) {
    const { props, M, P, C, box, cyl, ball, group, torus, cone } = k;
    const wall = P('#7f6a44', '#5f4f30', 'tile', { stain: 9, peel: 5, plaster: '#c0b490' });
    const fl = P('#6a3428', '#b8a478', 'check', { rough: 0.5 });
    const wood = P('#6a4a30', '#3a2414', 'plank');
    k.shell({ len: 100, wall, wainscot: P('#3f241b', '#22120d', 'wainscot') });
    k.floor(-6, 106, fl);
    k.prelude(fl);

    k.lamp(4, 6.5, { i: 0.7 });
    k.lamp(28, 12.5, { i: 0.35, c: 0xffa860, flicker: true });
    k.lamp(46, 9.5, { i: 0.6 });
    k.lamp(62, 12.5, { i: 0.35, flicker: true });
    k.lamp(78, 8.5, { i: 0.6, c: 0xffd8a0 });
    k.lamp(92, 7.5, { i: 0.75 });

    // ---- 0-13: the doorway
    k.block(6, 9, 0, 1.0, wood, { d: 2.4 });
    k.note(7.5, 1.0, 'apron');
    props.pot(2, 0, -3.5, 1.4);

    // ---- the Cook. He works the length of the kitchen, always near you.
    const cook = k.cook({ x: 22, z: -5.4, minX: 16, maxX: 74, follow: true, active: (P) => P.x > 13 && P.x < 79.5, firstChop: 4 });
    k.flag('cook', cook);
    // the long background counter he works at
    box(70, 3.4, 2.6, wood, 45, 1.7, -3.6);
    box(70.4, 0.2, 2.8, C(0x3b3430, 0.4), 45, 3.45, -3.6);

    // cover 1: under the table
    k.shelf(13.6, 17.6, 2.4, wood, { d: 2.2, brackets: false });
    for (const x of [13.9, 17.3]) for (const z of [-0.9, 0.9]) box(0.14, 2.3, 0.14, M.darkwood, x, 1.15, z);
    box(4.4, 1.4, 0.04, C(0xcfc4a8, 0.9), 15.6, 1.75, 1.13); // tablecloth hanging in front
    k.cover(13.8, 17.4);
    // cover 2: behind the stock pot
    cyl(1.3, 1.2, 2.2, M.iron, 25, 1.1, -1.3); torus(1.3, 0.07, M.iron, 25, 2.2, -1.3).rotation.x = Math.PI / 2;
    k.cover(23.8, 26.2);
    // cover 3: the cupboard (and the spark on top)
    k.block(30.8, 31.8, 0, 1.2, wood, { d: 1.4 }); // stool
    k.shelf(32.6, 36.6, 2.4, wood, { d: 2.4, brackets: false });
    box(4, 2.4, 0.1, C(0x2a1c12, 0.9), 34.6, 1.2, -1.2);
    for (const [x, r] of [[32.7, -1.1], [36.5, 1.1]]) { const d = box(0.08, 2.2, 1.3, wood, x, 1.1, -0.6); d.rotation.y = r; }
    k.cover(32.8, 36.4);
    k.spark(34.6, 3.1, 1);
    // garlic: hang around in here as long as you like
    for (let i = 0; i < 7; i++) {
      const gx = 43.4 + i * 0.95, gy = 6.4 + (i % 2) * 0.6;
      box(0.03, 3, 0.03, C(0x8a7a5a), gx, gy + 1.6, -0.6);
      for (let j = 0; j < 5; j++) ball(0.2, C(0xe8e0cc, 0.8), gx + (j % 2 ? 0.08 : -0.08), gy - j * 0.32, -0.6, undefined, 8, 6);
    }
    k.garlic(43, 49.2);
    k.block(43.4, 44.6, 0, 1.3, P('#7a5c3c', '#2c1c10', 'plank'), { d: 1.4 });
    k.shadowStep(46.6, 7.2, [[45.1, 48.1, 2.8]], (g) => { cyl(0.55, 0.45, 0.2, M.iron, 0, 0, 0, g); box(0.08, 0.9, 0.08, M.iron, 0, 0.5, 0, g); }, { r: 0.45 });
    k.spark(47.2, 3.7, 2);
    // up onto the counter
    k.block(50, 52, 0, 1.5, wood, { d: 2.6 });
    k.block(52, 72, 0, 3.0, wood, { d: 3 });
    box(20, 0.2, 3.2, C(0x3b3430, 0.4), 62, 2.95, 0);
    // cover 4: the bread bin
    box(2.2, 1.6, 1.4, C(0x8a2a22, 0.5), 57, 3.8, -0.8); box(2.3, 0.15, 1.5, C(0x6a1a14, 0.5), 57, 4.6, -0.8);
    k.cover(55.9, 58.1);
    // cover 5: flour sacks
    for (let i = 0; i < 3; i++) { const sk = ball(0.9, P('#d8ccb0', '#a89c80', 'weave'), 66.3 + i * 1.1, 3.7 + (i === 1 ? 0.5 : 0), -0.9); sk.scale.set(0.8, 0.9, 0.7); }
    k.cover(65.4, 69.2);
    // the pantry door, and its brass ring
    const gate = k.gate(75, 4.5, cp >= 3, { lift: 4 });
    k.wake(74.2, 5.4, { r: 0.45, up: 3, onLit: () => { if (!gate.open) { gate.open = true; ctx.flash(74.2, 5.4); } } });
    k.flag('gate', gate);
    // cover 6: inside the pantry
    box(5, 6, 0.2, C(0x241a12, 0.9), 78, 3, -1.4);
    for (let i = 0; i < 3; i++) box(4, 0.15, 1, wood, 78, 2 + i * 1.6, -0.9);
    k.cover(75.6, 79.8);

    // ---- 80-100: past the pantry, quiet again
    k.block(84, 88, 0, 1.2, wood, { d: 2.4 });
    props.jar(86, 1.2, -0.6, 0.6, 1.4, 0x3a5a2a); props.jar(87, 1.2, -0.6, 0.5, 1.1, 0x6a3a1a);
    k.exit(96, 0);

    props.fgChairLeg(20, 5.2); props.fgChairLeg(52, 5.6); props.fgChairLeg(82, 5.3);
    props.wallDecor(2, 98, 7, -6.3, ['crack', 'frame', 'crack']);
    props.pipe(0, 100, 14, -5.8);

    k.cps([[2, 0], [15.6, 0], [44, 1.3], [82, 0]]);
    k.trig(12.5, () => { ctx.say('Chop. Chop. Chop. When the chopping stops, hide. Torch off.', 6); k.sfx.chop(22); });
    k.say(24, 'Only move while he chops.', 3);
    k.say(43, 'Garlic. He cannot smell you here, light or no light.', 5);
    k.say(70, 'The pantry ring takes a moment of light. Time it between sniffs.', 5, { y0: 2.9 });
    k.hint(13, 79, 'Wait in cover with your torch off until you hear chopping start again, then hurry to the next hiding place (table, pot, cupboard, garlic, bread bin, sacks, pantry).');
  },
  solution: (S) => {
    const cook = () => ctx.lv.flags.cook;
    const chop = () => S.until(() => cook().cs === 0 && cook().ct > 3.2, 15, 'chop starts');
    return [
      S.go(15.6), S.torch(false), S.cp(1), S.torch(false),
      chop(), S.go(25),
      chop(), S.go(30.4), S.jump(1, { hold: 0.3, stopAt: 31.3 }), S.go(31.4), S.jump(1, { hold: 0.35, stopAt: 33 }), S.go(34.6),
      chop(), S.go(42.8, { run: true }), S.jump(1, { hold: 0.3, stopAt: 43.9 }), S.go(44), S.cp(2), S.torch(false),
      S.torch(true), S.aim(46.6, 7.2), S.wait(0.5), S.jump(1, { hold: 0.3, stopAt: 46 }), S.go(47.3), S.wait(0.2), S.go(48.8), S.torch(false),
      chop(), S.go(49.6), S.jump(1, { hold: 0.3, stopAt: 50.8 }), S.go(51.3), S.jump(1, { hold: 0.3, stopAt: 53 }), S.go(57),
      chop(), S.go(67.2, { run: true }),
      chop(), S.torch(true), S.aim(74.2, 5.4), S.until(() => ctx.lv.flags.gate.open, 3, 'pantry ring'), S.go(77.6), S.torch(false),
      S.until(() => cook().cs === 0, 10), S.go(82), S.cp(3), S.torch(true), S.go(96.4),
    ];
  },
};
