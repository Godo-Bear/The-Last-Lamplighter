// Level 3 · The Laundry · "Lights Out"
// The first Caretaker encounter: hiding in the dark, lighting only when it's
// far away, and a short chase to the laundry chute.
import { ctx } from '../ctx.js';

export default {
  id: 'l03', name: 'Lights Out', area: 'laundry', areaName: 'The Laundry',
  len: 104, pre: 36, fog: 0x0a1314, fogDensity: 0.03, hemi: 0x7f9aa4, hemiI: 0.1,
  build(k, cp) {
    const { props, M, P, C, box, cyl, ball, group, torus } = k;
    const wall = P('#4a5f60', '#3a4c4d', 'pinstripe', { stain: 8, peel: 6, plaster: '#a4a898' });
    const fl = P('#4a4a42', '#2a2a24', 'bigtile', { rough: 0.6 });
    k.shell({ len: 104, wall, wainscot: P('#2a3a3a', '#141e1e', 'wainscot') });
    k.floor(-6, 110, fl);
    k.prelude(fl);

    k.lamp(5, 6.5, { i: 0.8 });
    k.lamp(30, 10, { i: 0.45, flicker: true });
    k.lamp(52, 10, { i: 0.45, flicker: true });
    k.lamp(70, 12, { i: 0.6 });
    k.lamp(92, 9, { i: 0.7, flicker: true });
    k.window(18, 8.5, 6, 6, { moon: true, i: 0.65 });
    k.window(44, 9, 3, 5, { i: 0.4 });

    // ---- 0-24
    props.basket(1.5, 0, -3.6, 1.5, 2.2);
    k.block(7, 9, 0, 1.2, P('#a8573f', '#d9c08f', 'stripe'), { d: 2.4 });
    k.note(8.2, 1.2, 'drawing');
    props.laundryPile(13, 0, -3, 5);

    // ---- 24-60: the drying room
    for (const x of [27, 35, 43, 51]) k.sheet(x, 6.5, 3.2, 4.6, -3.6, 0xa8b0a8);
    k.line(20, 62, 9, -3.6);
    // ironing board: hide beneath it
    const ib = group(30, 0, -0.2);
    box(4, 0.15, 1.3, P('#c8c0b0', '#8a8070', 'stripe'), 0, 1.6, 0, ib);
    for (const q of [-1, 1]) { const l = box(0.08, 2.2, 0.08, M.iron, q * 0.9, 0.8, 0, ib); l.rotation.z = q * 0.6; }
    k.cover(28.4, 31.6);
    k.block(34, 35.5, 0, 1.8, P('#7a5c3c', '#2c1c10', 'plank'), { d: 1.6 });
    k.block(36, 39, 0, 3.6, P('#5a4a3a', '#2a1e14', 'plank'), { d: 2.6 });
    k.spark(37.6, 4.5, 1);
    // a big empty basket: climb in to hide, climb out the far side
    props.basket(44.8, 0, 0.2, 1.6, 2.3, false);
    props.laundryPile(44.8, 0, 0.2, 3, 0.5);
    k.solid(43.2, 43.68, 0, 2.3, { soft: true }); k.solid(45.92, 46.4, 0, 2.3, { soft: true });
    k.cover(43.2, 46.4);
    props.washer(55, 0, -4.4, 4, 4.4);

    // ---- 60-76: the lift behind the partition
    k.block(60.2, 61, 2.6, 18, wall, { d: 4 });
    box(1.2, 0.3, 4.2, M.darkwood, 60.6, 2.6, 0);
    const liftVis = group(62.5, 0.2, 0);
    box(2.2, 0.2, 1.8, M.darkwood, 0, -0.1, 0, liftVis);
    for (const q of [-1, 1]) cyl(0.02, 0.02, 12, M.black, q * 0.9, 6, 0, liftVis, 5);
    const lw = k.wake(62.5, 8.6, { r: 0.5, up: 4, down: 1.2 });
    torus(0.38, 0.08, M.brass, 62.5, 8.6, -0.1);
    k.ride({ from: [62.5, 0.2], to: [62.5, 5.0], w: 2.2, wake: lw, speed: 1.8, back: 1.5, vis: liftVis });
    k.block(64, 76, 0, 5, M.enamel, { d: 3.6 });
    for (let i = 0; i < 3; i++) { const w = group(66 + i * 4, 2.3, 1.82); torus(1.2, 0.16, M.iron, 0, 0, 0, w); }
    k.shadowStep(70, 10.4, [[67, 70, 6.6]], (g) => { box(0.7, 0.9, 0.06, P('#7a8a5a', '#3a4a2a', 'stripe'), 0, 0, 0, g); }, { r: 0.45 });
    k.spark(68.5, 7.5, 2);

    // ---- 76-104: the chase to the chute
    k.block(85, 86.6, 0, 1.2, P('#7a5c3c', '#2c1c10', 'plank'), { d: 1.6 });
    k.block(91, 92.5, 0, 1.8, P('#7a5c3c', '#2c1c10', 'plank'), { d: 1.6 });
    props.laundryPile(96, 0, -3, 6);
    const chute = group(100.5, 0, -1);
    box(3, 0.4, 3, M.iron, 0, 3.4, 0, chute);
    k.exit(100.5, 0, { c: 0x2a2018, i: 0.3 });

    props.fgSheet(25, 5, 4.6, 3, 7); props.fgPost(58, 5.5); props.fgSheet(88, 4.5, 4.4, 3, 6);
    props.wallDecor(4, 100, 5.5, -6.3, ['crack', 'crack', 'frame']);
    props.pipe(0, 104, 13, -5.8);

    // ---- the Caretaker
    const ct = k.caretaker({ x: cp >= 1 ? 50 : 66, a: 26, b: 58, dirn: -1, state: cp >= 1 ? 'patrol' : 'script', on: cp >= 1, range: 14, speed: 1.7 });
    k.flag('ct', ct);
    if (cp === 0) {
      k.trig(14, () => {
        ct.on = true; ct.x = 64; ct.state = 'script'; ct.tx = 52; ct.scriptSpeed = 2;
        ctx.cutscene([
          { cam: { x: 52, y: 5, d: 19 }, dur: 1.4, fn: () => k.sfx.slam(60) },
          { wait: 2.6, say: ['It is coming. It cannot see you, but it can see your light.', 4] },
          { cam: { x: 20, y: 3, d: 15.5 }, dur: 1.0, fn: () => { ct.state = 'patrol'; } },
        ]);
      });
      k.say(20, 'Press F to put your light out. Hide under things. Wait for it to pass.', 7);
    }
    k.say(61.5, 'Behind the wall it cannot see you. Light the pulley.', 5);
    if (cp < 3) k.trig(79.5, () => { ctx.say('RUN! Hold Shift.', 3); ct.on = true; ct.x = 60; ct.state = 'hunt'; ct.chaseSpeed = 4.3; k.sfx.sting(); ctx.shake = 0.5; });
    else k.trig(79.5, () => { ctx.say('RUN!', 2); ct.on = true; ct.x = 62; ct.state = 'hunt'; ct.chaseSpeed = 4.3; k.sfx.sting(); });
    k.update(() => { if (ct.state === 'hunt' && ctx.P.x > 99) ct.chaseSpeed = 0; });

    k.cps([[2, 0], [22.5, 0], [63, 0], [78, 0]]);
    k.hint(20, 60, 'Torch off (F). Hide under the ironing board or behind the basket while it walks past, then follow it at a distance. It hears footsteps up close: creep with S.');
    k.hint(60, 66, 'Wait until the Caretaker is far away, then light the brass ring above the lift.');
    k.hint(76, 100, 'Run with Shift and jump the crates.');
  },
  solution: (S) => {
    const ct = () => ctx.lv.flags.ct;
    return [
      S.go(12), S.go(22.6), S.cp(1), S.torch(true),
      S.torch(false), S.go(30),
      S.until(() => ct().state === 'patrol' && ct().x < 28.4 && ct().dirn === -1, 40, 'caretaker passes left'),
      S.until(() => ct().x < 26.5 || ct().dirn === 1, 10, 'caretaker at the far end'),
      S.go(33.6), S.jump(1, { hold: 0.3 }), S.go(35.2), S.jump(1, { hold: 0.35 }), S.go(37.6), S.go(40),
      S.go(63.0), S.cp(2), S.torch(true),
      S.until(() => ct().x < 48 || ct().state !== 'patrol', 30, 'caretaker far'),
      S.aim(62.5, 8.6), S.until((g) => g.P.y > 4.9, 10, 'lift up'),
      S.go(66.4), S.aim(70, 10.4), S.wait(0.4), S.jump(1, { hold: 0.3 }), S.go(68.6), S.go(70.6), S.go(76.8),
      S.go(78.4), S.cp(3), S.torch(true), S.aimRel(3, 0),
      S.go(101, { run: true, timeout: 40 }),
    ];
  },
};
