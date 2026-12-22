// Level 7 · The Toy Room · "Wind-Up"
// A wind-up train that runs while its key is lit, jack-in-the-boxes that
// throw you upward, and the first dolls: they only move while lit.
import { ctx } from '../ctx.js';

// a jack-in-the-box: stand on it, light its crank, and it throws you high
export function jackBox(k, x, y, o = {}) {
  const { C, box, ball, cone, cyl, group, torus, P } = k;
  const col = o.col || ['#a8403a', '#e0c070'];
  const s = k.block(x - 1, x + 1, y, y + 1.2, P(col[0], col[1], 'stars'), { d: 1.8 });
  box(2.06, 0.1, 1.86, k.M.brass, x, y + 1.2, 0);
  const crank = group(x + 0.55, y + 0.6, 0.95);
  box(0.06, 0.42, 0.06, k.M.brass, 0, 0.2, 0.05, crank);
  ball(0.07, k.C(0x8a2a22, 0.5), 0, 0.4, 0.1, crank, 6, 5);
  const l = k.wake(x, y + 0.6, { r: 0.5, z: 0.95, up: 1.3, down: 1 });
  const jack = group(x, y + 1.2, -0.2);
  const spring = [];
  for (let i = 0; i < 5; i++) spring.push(torus(0.2, 0.04, k.M.iron, 0, 0.1 + i * 0.18, 0, jack, Math.PI * 2, 5, 14));
  spring.forEach((t) => (t.rotation.x = Math.PI / 2));
  const hd = group(0, 1.0, 0, jack);
  ball(0.34, C(0xe8ddd0, 0.4), 0, 0, 0, hd, 14, 10);
  cone(0.3, 0.6, C(0x3a5a8a, 0.7), -0.05, 0.42, 0, hd, 10).rotation.z = 0.3;
  ball(0.08, C(0xc83a2a, 0.5), 0.33, -0.02, 0, hd, 8, 6);
  for (const q of [-0.12, 0.12]) ball(0.05, k.E(0x101010, 0.1), 0.28, 0.1, q, hd, 6, 4);
  let pop = 0;
  k.update((dt) => {
    pop = Math.max(0, pop - dt);
    crank.rotation.z -= l.amt * dt * 8;
    if (l.amt >= 1) {
      l.amt = 0; pop = 1.6; k.sfx.jackTune(x); k.sfx.boing(x);
      const P = ctx.P;
      if (Math.abs(P.x - x) < 1.35 && P.y < y + 1.6 && P.y > y + 0.9) { P.vy = o.power ?? 16; P.ground = null; P.launched = true; ctx.shake = 0.25; }
    }
    const e = pop > 0 ? Math.min(1, (1.6 - pop) * 10) * Math.min(1, pop * 2) : 0;
    jack.scale.y = 0.05 + e * 1.2; jack.visible = e > 0.02;
    hd.rotation.z = Math.sin(ctx.t * 12) * 0.2 * e;
  });
  return { s, l };
}

export default {
  id: 'l07', name: 'Wind-Up', area: 'toys', areaName: 'The Toy Room',
  len: 100, pre: 36, fog: 0x100c16, fogDensity: 0.028, hemi: 0x9a88b0, hemiI: 0.1, rim: 0xa090c0,
  build(k, cp) {
    const { props, M, P, C, box, cyl, ball, group, torus } = k;
    const wall = P('#3d3658', '#c8b060', 'stars', { stain: 6, peel: 4, plaster: '#a8a090' });
    const fl = P('#5a3e2a', '#3a2818', 'plank');
    k.shell({ len: 100, wall, wainscot: P('#2a2238', '#16101e', 'wainscot') });
    k.floor(-6, 13, fl); k.floor(38, 64, fl); k.floor(72, 106, fl);
    k.prelude(fl);

    k.lamp(4, 9.5, { i: 0.7, c: 0xffc0a0 });
    k.lamp(22, 10, { i: 0.5, flicker: true });
    k.lamp(48, 13, { i: 0.6 });
    k.lamp(68, 11, { i: 0.4, c: 0xc0a0ff, flicker: true });
    k.lamp(88, 9, { i: 0.6 });
    k.window(30, 10, 3, 4, { moon: true });

    // ---- 0-13: the nursery corner; a jack-in-the-box to the high shelf (spark 2)
    jackBox(k, 4.5, 0, { col: ['#3a6a4a', '#e0c070'], power: 17 });
    k.shelf(6, 11.4, 5.8, M.wood);
    k.spark(9.4, 6.5, 2);
    k.note(7.2, 5.8, 'tickets');
    props.rockingHorse(1, 0, -3.2, 1.3);
    k.block(8, 13.4, 0, 1.2, P('#7a3a2a', '#c09a50', 'stripe'), { d: 2.4 });

    // ---- 13-38: the wind-up train over a carpet of tacks
    k.hazard(13, 38, -5, 0.3, 'Tacks. So many tacks.');
    for (let i = 0; i < 60; i++) { const t = k.cone(0.05, 0.18, M.iron, 13.3 + (i * 0.413) % 24.4, 0.09, -0.8 + ((i * 7) % 11) * 0.16); t.castShadow = false; }
    box(25, 0.08, 0.3, M.iron, 25.5, 0.2, -0.45); box(25, 0.08, 0.3, M.iron, 25.5, 0.2, 0.45);
    const tv = group(14.5, 1.2, 0);
    box(3.2, 0.9, 1.5, C(0x8a2a22, 0.5), 0, -0.45, 0, tv);
    cyl(0.5, 0.5, 1.6, C(0x2a2a3a, 0.4, 0.5), 0.7, -0.4, 0, tv, 14).rotation.z = Math.PI / 2;
    for (const wx of [-1.1, 0, 1.1]) for (const z of [-0.75, 0.75]) cyl(0.32, 0.32, 0.1, M.brass, wx, -0.85, z, tv, 12).rotation.x = Math.PI / 2;
    cyl(0.14, 0.2, 0.6, C(0x1a1a1a), 1.3, 0.25, 0, tv, 10);
    const key = group(-1.3, 0.5, 0, tv);
    torus(0.3, 0.07, M.brass, 0, 0, 0, key, Math.PI * 2, 6, 16);
    const kw = k.wake(13.2, 1.7, { r: 0.42, up: 5, down: 4 });
    k.flag('kw', kw);
    const train = k.ride({ from: [14.5, 1.2], to: [36.4, 1.2], w: 3.2, wake: kw, speed: 2.0, back: 0, vis: tv, drive: (r) => r.ridden && kw.amt > 0.3, wakeFollow: [-1.3, 0.5], onMove: (r, dt) => { key.rotation.x += r.moving * dt * 5; if (r.moving && Math.random() < dt * 8) k.sfx.ratchet(tv.position.x); } });
    k.flag('train', train);
    // the tunnel: duck!
    k.block(24, 28, 2.25, 6, P('#5a4a7a', '#c8a050', 'brick'), { d: 2.4 });
    box(4.2, 0.3, 2.6, M.wood, 26, 2.25, 0);
    k.block(37, 44, 0, 1.2, P('#7a3a2a', '#c09a50', 'stripe'), { d: 2.4 });

    // ---- 40-62: two jack-in-the-boxes up the toy shelves
    jackBox(k, 41.8, 1.2);
    k.shelf(43.4, 50.4, 6.2, M.wood, { d: 2.4 });
    jackBox(k, 48.6, 6.2, { col: ['#3a4a8a', '#e0c070'] });
    k.block(52, 62, 0, 10.4, P('#6a4a8a', '#d8c070', 'check'), { d: 3 });
    for (let i = 0; i < 3; i++) props.toyBlock(54 + i * 2.4, 10.4, -0.6, 1, ['#a83a3a', '#3a6aa8', '#c8a83a'][i]);
    k.spark(58.6, 11.4, 1);

    // ---- 62-100: dolls. They only move while you light them.
    k.hazard(64, 72, -5, 0.3, 'Tacks. So many tacks.');
    for (let i = 0; i < 24; i++) { const t = k.cone(0.05, 0.18, M.iron, 64.2 + (i * 0.33) % 7.7, 0.09, -0.8 + ((i * 7) % 11) * 0.16); t.castShadow = false; }
    k.shadowStep(68, 8.4, [[64.6, 71.4, 1.55]], (g) => {
      ball(0.4, C(0xd8c8a8, 0.6), 0, 0, 0, g); cyl(0.02, 0.02, 1.2, M.black, 0, 0.9, 0, g, 4); // a hanging moon toy
    }, { r: 0.5 });
    k.doll({ x: 75.5, minX: 73.2, maxX: 80, i: 0 });
    k.doll({ x: 83.4, minX: 81, maxX: 85, i: 1 });
    jackBox(k, 86.4, 0, { col: ['#8a3a6a', '#e0c070'] });
    k.block(87.6, 89, 0, 5.5, P('#6a4a8a', '#d8c070', 'check'), { d: 2.6 });
    props.toySoldierProp(93, 0, -2.4, 2);
    k.exit(97, 0);

    props.fgPost(20, 5.5); props.fgChairLeg(56, 5.6); props.fgPost(80, 5.5);
    props.wallDecor(2, 98, 8, -6.3, ['frame', 'crack', 'frame']);

    k.cps([[2, 0], [11.6, 1.2], [46.5, 6.2], [62.8, 0]]);
    k.say(3, 'A jack-in-the-box. Stand on it and shine on its crank.', 5);
    k.say(12.4, 'The train runs while its key is lit. Stand at the front, aim back at the key.', 6, { y0: 1 });
    k.say(21, 'Tunnel! Hold S.', 3, { y0: 1 });
    k.say(63, 'Dolls. They only move while your light is on them.', 5);
    k.hint(12, 38, 'Stand at the front of the train and aim back at the brass key. Duck (S) for the tunnel and keep the key lit.');
    k.hint(40, 62, 'Climb onto each jack-in-the-box, aim at its brass crank, and steer right while it throws you.');
    k.hint(63, 90, 'Light the hanging moon to cross the tacks. Then torch off and jump over the dolls. Light the last box\'s crank, not the doll.');
  },
  solution: (S) => {
    const kw = () => ctx.lv.flags.kw;
    const tr = () => ctx.lv.flags.train;
    return [
      S.go(4.3), S.aim(4.5, 0.6), S.until((g) => !g.P.ground && g.P.vy > 4, 6, 'jack pops'), S.hold({ right: true }, 0.9), S.go(9.4), S.wait(0.2),
      S.go(10.8), S.jump(1, { hold: 0.2 }), S.go(11.8), S.cp(1), S.torch(true),
      S.go(14.9), S.aimAt(() => ({ x: kw().x, y: kw().y })),
      S.until((g) => tr().vis.position.x > 21, 12, 'train to the tunnel', { keep: true }),
      S.until((g) => tr().vis.position.x > 29.5, 12, 'through the tunnel', { duck: true, keep: true }),
      S.until((g) => tr().vis.position.x > 36.2, 12, 'train at the station', { keep: true }),
      S.go(39.5), S.go(41.6), S.aim(41.8, 1.8), S.until((g) => !g.P.ground && g.P.vy > 4, 6, 'jack 1 pops'), S.hold({ right: true }, 0.6), S.go(46.5), S.cp(2), S.torch(true),
      S.go(48.4), S.aim(48.6, 6.8), S.until((g) => !g.P.ground && g.P.vy > 4, 6, 'jack 2 pops'), S.hold({ right: true }, 1.0), S.go(58.6), S.go(61.9), S.go(63), S.cp(3), S.aim(68, 8.4), S.torch(true),
      S.go(63.6), S.wait(0.5), S.jump(1, { hold: 0.35 }), S.go(71.2), S.torch(false), S.go(72.4),
      S.go(80, { run: true, until: (g) => g.P.x > 74.0 }), S.jump(1, { run: true }), S.go(81.2),
      S.go(86, { run: true, until: (g) => g.P.x > 81.9 }), S.jump(1, { run: true, stopAt: 86.2 }), S.go(86.2), S.torch(true), S.aim(86.4, 0.6),
      S.until((g) => !g.P.ground && g.P.vy > 4, 6, 'jack 3 pops'), S.hold({ right: true }, 1.2), S.go(97.4),
    ];
  },
};
