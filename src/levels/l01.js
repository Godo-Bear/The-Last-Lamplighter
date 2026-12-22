// Level 1 · The Laundry · "Lost and Found"
// Waking up, finding the torch, the first wake, the first shadow step.
export default {
  id: 'l01', name: 'Lost and Found', area: 'laundry', areaName: 'The Laundry',
  len: 92, pre: 36, fog: 0x0a1514, fogDensity: 0.03, hemi: 0x7fa49a, hemiI: 0.1, startsWithTorch: false,
  build(k, cp) {
    const { props, M, P, C, box, cyl, ball, group, torus } = k;
    const wall = P('#4f6e65', '#3d5a52', 'tile', { stain: 6, peel: 5, plaster: '#9aa894' });
    const fl = P('#5d5a4a', '#353329', 'check', { rough: 0.55 });
    k.shell({ len: 92, wall, wainscot: P('#2f4740', '#1a2925', 'wainscot'), trim: M.darkwood });
    k.floor(-6, 40, fl); k.floor(48, 98, fl);
    k.prelude(fl);
    k.darkPit(40, 48);

    // ---- lights: a few weak practicals to read the room by
    k.lamp(6.5, 6.8, { flicker: true, i: 0.9 });
    k.lamp(19, 6.2, { i: 1.0 });
    k.lamp(33, 9.5, { i: 0.8 });
    k.lamp(54, 8.4, { i: 0.75, flicker: true });
    k.lamp(73, 11, { i: 0.7 });
    k.window(3, 8.5, 3.2, 5, { moon: true });
    k.window(60, 9, 3, 4.6);
    k.window(86, 8.5, 3.6, 5, { i: 0.4, shaft: 0.03 });

    // ---- 0-14: waking up, first jumps
    props.laundryPile(-3.2, 0, -0.2, 7, 1.1);
    k.solid(-4.3, -2.1, 0, 0.75, { soft: true }); // you climb over the laundry, not through it
    props.basket(-1, 0, -3.6, 1.6, 2.4);
    props.basket(5.5, 0, -4.2, 1.3, 2);
    const soap1 = P('#a8573f', '#d9c08f', 'stripe'), soap2 = P('#c2a75a', '#7d3f2f', 'damask');
    k.block(9, 11, 0, 1.0, soap1, { d: 2.4 });
    k.block(11, 13.6, 0, 2.0, soap2, { d: 2.6 });
    props.bottle(12.8, 2, -0.6, 1.4, 0x3a5a6a);
    props.cobweb(-0.2, 9, -6.2, 4, 0);

    // ---- 14-24: the torch
    const tg = group(19, 0.35, 0);
    const tt = cyl(0.06, 0.06, 0.4, M.brass, 0, 0, 0, tg); tt.rotation.z = Math.PI / 2;
    const tl = ball(0.12, k.E(0xffe9b0, 2.5), 0.25, 0, 0, tg);
    props.laundryPile(15.5, 0, -2.5, 5);
    props.basket(22.5, 0, -4, 1.5, 2.2);

    // ---- 24-40: the basket lift and the big shelf
    k.block(27.2, 40, 1.0, 3.6, M.wood, { d: 3.2 });
    for (const x of [27.6, 33.5, 39.6]) box(0.4, 1.0, 0.4, M.darkwood, x, 0.5, 1.2);
    k.block(39.4, 40, 0, 1.0, M.darkwood, { d: 3.2 }); // closes the crawlspace
    for (let i = 0; i < 6; i++) box(1.8, 2.0, 0.1, P('#7d8f82', '#48584f', 'plank'), 28.4 + i * 2.05, 2.4, 1.62);
    props.laundryPile(36, 0, -0.6, 4, 0.6);
    const liftVis = group(26, 0.3, 0);
    box(2.0, 0.2, 1.8, M.wicker, 0, -0.1, 0, liftVis);
    for (const z of [-0.9, 0.9]) box(2.0, 0.6, 0.08, M.wicker, 0, 0.2, z, liftVis);
    for (const q of [-1, 1]) cyl(0.02, 0.02, 12, M.black, q * 0.8, 6, 0, liftVis, 5);
    const wheel = group(26, 7.2, 0);
    torus(0.42, 0.08, M.brass, 0, 0, 0, wheel);
    box(0.06, 0.8, 0.06, M.brass, 0, 0, 0, wheel); box(0.8, 0.06, 0.06, M.brass, 0, 0, 0, wheel);
    box(14, 0.12, 0.12, M.iron, 26, 7.85, 0);
    const lw = k.wake(26, 7.2, { r: 0.5, up: 4, down: 1.5 });
    k.ride({ from: [26, 0.3], to: [26, 3.6], w: 2.0, wake: lw, speed: 1.8, back: 1.6, vis: liftVis, onMove: (r, dt) => { wheel.rotation.z += r.moving * dt * 3; } });

    // ---- 40-48: the first shadow step over the drop
    k.line(36, 52, 7.0, 0);
    k.shadowStep(43.5, 6.2, [[40.4, 47.2, 3.5]], (g) => {
      for (const x of [-0.13, 0.13]) { const q = box(0.17, 0.85, 0.2, M.wood, x, 0, 0, g); q.rotation.z = x * 0.5; }
      torus(0.17, 0.03, M.iron, 0, 0.2, 0, g);
    }, { cord: false });
    k.sheet(51, 5.5, 3.6, 4, -3.4);
    k.block(48, 58, 0, 2.8, P('#5a4a3a', '#2a1e14', 'plank'), { d: 3.4 });
    props.basket(52, 2.8, -0.2, 1.1, 1.4);
    k.solid(50.9, 53.1, 2.8, 4.25);

    // ---- 58-77: two-step shadow, the dresser, a hidden wardrobe top
    k.line(56, 80, 8.3, 0);
    k.shadowStep(62.5, 7.5, [[60.5, 62.8, 1.7], [63.2, 65.6, 3.4]], (g) => {
      const t = box(0.9, 1.4, 0.1, P('#c9c1a8', '#8a8470', 'weave'), 0, -0.2, 0, g); t.rotation.z = 0.05;
      box(0.06, 0.4, 0.15, M.wood, -0.35, 0.55, 0, g); box(0.06, 0.4, 0.15, M.wood, 0.35, 0.55, 0, g);
    }, { cord: false });
    const dresser = P('#5a3a2a', '#2a160e', 'plank');
    k.block(66, 70, 0, 5.2, dresser, { d: 3.2 });
    for (let i = 0; i < 3; i++) { box(3.6, 1.4, 0.08, M.darkwood, 68, 0.9 + i * 1.6, 1.62); ball(0.12, M.brass, 68, 0.9 + i * 1.6, 1.7); }
    k.note(67.4, 5.2, 'tag');
    k.shadowStep(72, 9.8, [[70.3, 73.5, 6.6]], (g) => {
      const s = box(0.5, 0.7, 0.08, P('#9a3a2a', '#5a1a10', 'stripe'), 0, 0, 0, g);
      torus(0.1, 0.02, M.iron, 0, 0.42, 0, g);
    }, { cord: true, r: 0.42 });
    k.block(74, 77, 0, 7.5, P('#3a2a22', '#1a100a', 'wainscot'), { d: 3 });
    props.cobweb(76.8, 7.4, 1.4, 2.4, Math.PI / 2);

    // ---- 77-92: the corridor and something passing
    props.laundryPile(82, 0, -3, 6);
    props.washer(84, 0, -4.4, 4, 4.4);
    props.washer(79, 0, -4.4, 4, 4.4);
    props.fgPost(30, 4.5); props.fgPost(64, 4.2); props.fgSheet(12, 5, 4.4, 3, 7); props.fgSheet(46, 4.5, 4.5, 3, 7);
    props.wallDecor(8, 90, 5.5, -6.3, ['crack', 'frame', 'crack']);
    for (const x of [14, 38, 70]) props.pipe(x - 6, x + 6, 12, -5.8, 0.22);
    const ct = k.caretaker({ x: 100, a: 70, b: 100, z: -5.2, state: 'script', on: false });
    k.exit(89.5);

    // ---- spark 1: in the dark crawlspace under the shelf
    k.spark(37.2, 0.5, 1);
    // ---- spark 2: on top of the old wardrobe
    k.spark(75.6, 8.3, 2);

    k.cps([[2, 0], [22, 0], [30.5, 3.6], [80, 0]]);

    // torch pickup
    const ctx = () => k.ctx;
    k.update(() => {
      const P = k.ctx.P;
      tg.visible = !P.has;
      tg.position.y = 0.45 + Math.sin(k.ctx.t * 2) * 0.04;
      if (!P.has && Math.abs(P.x - 19) < 0.6 && !P.dead) {
        P.has = true; P.torch = true;
        k.lv.flags.torch = true;
        ctx().say('Your torch. Aim it with the mouse. F turns it on and off. Whatever it shines on wakes up.', 7);
        ctx().flash(19, 0.6);
        ctx().progress();
      }
    });

    // story beats
    if (cp === 0) {
      const s0 = k.lv.x0; // the level starts at the far end of the opening stretch
      k.trig(s0 + 2.05, () => ctx().cutscene([
        { cam: { x: s0 + 3, y: 1.6, d: 7 }, dur: 0.1 },
        { wait: 1.4, say: ['Wick woke up alone, in a hotel built for giants.', 4] },
        { cam: { x: s0 + 8, y: 3, d: 15.5 }, dur: 1.3 },
        { release: true, wait: 0.01, lock: false },
      ]));
      k.say(s0 + 3.5, 'It is very dark, and you are very small. Walk with A and D.', 5);
      k.say(s0 + 5.2, 'Space to jump. Hold it to jump higher.', 4);
      k.say(s0 + 11, 'Too tall to jump over? Jump at it and keep pushing to pull yourself up.', 6);
      k.say(8, 'More soap. Up and over.', 3);
    }
    k.say(24, 'A brass ring. Stand in the basket and shine your torch on it.', 6);
    k.say(26.9, 'Something glints in the dark under the shelf. Hold S to duck and creep.', 5, { y1: 1 });
    k.say(38.5, 'Hold your light on the hanging peg. Its shadow is solid enough to walk on.', 6, { y0: 3 });
    k.say(58.5, 'Two steps of shadow. Keep the peg lit while you climb.', 5);
    k.trig(82, () => {
      ct.on = true; ct.x = 100; ct.state = 'script'; ct.tx = 66; ct.scriptSpeed = 2.4;
      ctx().cutscene([
        { cam: { x: 85, y: 4.5, d: 17 }, dur: 1.2 },
        { wait: 2.6, say: ['Something tall walked past. It carried a light that was not its own.', 4] },
        { cam: { x: 84, y: 3, d: 15.5 }, dur: 0.8 },
      ]);
    });
    k.update(() => { if (ct.on && ct.x < 70) ct.on = false; });

    k.hint(k.lv.x0, -2, 'Jump at the edge of anything too tall and keep holding toward it to climb up.');
    k.hint(23, 28, 'Stand in the wicker basket, then aim the torch straight up at the brass ring on the pulley.');
    k.hint(38, 48, 'Aim at the clothes peg over the gap. While it is lit, its shadow is a bridge. Keep aiming as you walk.');
    k.hint(58, 70, 'Light the hanging cloth. Its shadow makes two steps. Jump from one to the next.');
  },
  solution: (S) => [
    S.go(12.4), S.go(19), S.wait(0.3),
    S.go(22.5), S.cp(1), S.torch(true),
    // spark 1 in the crawlspace
    S.go(27.0), S.go(37.2, { creep: true }), S.go(26.2, { creep: true }),
    S.aim(26, 7.2), S.until((g) => g.P.y > 3.5, 8, 'lift up'),
    S.go(30.8), S.cp(2), S.torch(true),
    S.aim(43.5, 6.2), S.go(39.7), S.wait(0.5), S.go(46.6), S.go(50),
    S.go(57.6), S.go(59.6), S.aim(62.5, 7.5), S.wait(0.4),
    S.jump(1, { hold: 0.22 }), S.go(62), S.jump(1, { hold: 0.3 }), S.go(65.2), S.jump(1, { hold: 0.4 }), S.go(69.5),
    S.aim(72, 9.8), S.wait(0.5), S.jump(1, { hold: 0.3 }), S.go(73.1), S.jump(1, { hold: 0.45 }), S.go(75.6), S.go(78.5),
    S.go(80.5), S.cp(3), S.torch(true),
    S.go(89.8),
  ],
};
