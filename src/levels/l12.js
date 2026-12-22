// Level 12 · The Flooded Basement · "Still Water"
// Two rafts drift through the cistern. Something below follows ripples:
// keep still, duck under the ducts, and throw bottles to lure it away
// before you make a splash. Then a plank walk you must creep across.
import * as THREE from 'three';
import { ctx } from '../ctx.js';
import { moveSolid } from '../physics.js';

export default {
  id: 'l12', name: 'Still Water', area: 'basement', areaName: 'The Flooded Basement',
  len: 108, pre: 36, fog: 0x07100f, fogDensity: 0.036, hemi: 0x6a9aa0, hemiI: 0.085, rim: 0x6a90a8,
  build(k, cp) {
    const { props, M, P, C, E, box, cyl, ball, group, torus, mesh } = k;
    const wall = P('#34423f', '#22302c', 'brick', { stain: 14, peel: 2 });
    const stone = P('#4a4e4a', '#2e322e', 'stone');
    const wood = P('#5e4630', '#2e2014', 'plank');
    k.shell({ len: 108, wall, wainscot: P('#1e2a28', '#0e1614', 'wainscot') });
    k.floor(-6, 12, wood); k.floor(94, 114, stone);
    k.prelude(wood);
    k.water(12, 94, -0.3, { color: 0x102624, msg: 'Something pulled you under.' });

    k.lamp(4, 6.5, { i: 0.55, c: 0xbfe0ff, flicker: true });
    k.lamp(30, 10, { i: 0.3 });
    k.lamp(43, 7, { i: 0.5, c: 0xbfe0ff });
    k.lamp(62, 10, { i: 0.3, flicker: true });
    k.lamp(76, 7, { i: 0.5 });
    k.lamp(100, 8, { i: 0.7 });

    const thing = k.waterThing({ x: 30, y: -0.3, minX: 12.5, maxX: 93.5, speed: 2.4 });
    k.flag('thing', thing);
    const thing2 = k.waterThing({ x: 88, y: -0.3, minX: 80.5, maxX: 93.5, speed: 3.2 });
    k.flag('thing2', thing2);
    thing.maxX = 79;

    // ---- bottles: take a few from a rack, throw where you aim
    const B = { n: 0, flying: [] };
    k.flag('bottles', B);
    const bottleM = C(0x3a6a4a, 0.15, 0.1);
    const rack = (x, y) => {
      const g = group(x, y, -0.9);
      box(1.2, 0.08, 0.5, M.wood, 0, 0.9, 0, g); box(1.2, 0.08, 0.5, M.wood, 0, 0.45, 0, g);
      for (const q of [-0.55, 0.55]) box(0.08, 1.0, 0.5, M.wood, q, 0.5, 0, g);
      for (let i = 0; i < 5; i++) cyl(0.07, 0.08, 0.32, bottleM, -0.4 + i * 0.2, 0.65 + (i % 2) * 0.45, 0, g, 8);
      k.use(x, y, 'Take bottles', () => { B.n = 3; k.sfx.click(x); ctx.say('Three empty bottles. Aim where you want one to land, and press E to throw.', 3.5); });
    };
    rack(8, 0); rack(43, 0); rack(76.5, 0);

    // ---- rafts
    const raft = (x0, end, label) => {
      const w = 3, s = k.solid(x0, x0 + w, -0.35, 0, { one: true, noClimb: true });
      s.onWater = true;
      const g = group(x0 + w / 2, 0, 0);
      for (let i = 0; i < 6; i++) box(w / 6 - 0.03, 0.14, 1.9, wood, -w / 2 + w / 12 + (i * w) / 6, -0.07, 0, g);
      for (const q of [-0.6, 0.6]) box(w, 0.1, 0.16, M.darkwood, 0, -0.02, q, g);
      for (const q of [-1, 1]) { const b = cyl(0.3, 0.3, 1.7, C(0x3a2a1a, 0.7), q * 1.0, -0.38, 0, g, 12); b.rotation.x = Math.PI / 2; }
      cyl(0.04, 0.04, 1.6, M.darkwood, -1.2, 0.8, -0.7, g, 6);
      const r = { s, g, x: x0, end, go: false, rt: 0, w };
      r.u = k.use(x0 + 1.5, 0, label, () => { r.go = true; r.u.on = false; k.sfx.creak(r.x); ctx.say('The rope slips free. The raft drifts.', 2.5); });
      k.update((dt) => {
        if (r.go && r.x < end) {
          r.x = Math.min(end, r.x + 1.1 * dt);
          r.rt -= dt; if (r.rt <= 0) { r.rt = 0.7; k.ripple(r.x + w / 2, 0.12); }
          if (r.x >= end) { k.sfx.thud(r.x + w); ctx.shake = 0.15; }
        }
        const bob = Math.sin(ctx.t * 1.3 + x0) * 0.03;
        moveSolid(s, r.x, bob);
        g.position.set(r.x + w / 2, bob, 0); g.rotation.z = Math.sin(ctx.t * 0.9 + x0) * 0.015;
        r.u.x = r.x + 1.5;
      });
      return r;
    };
    const r1 = raft(12.1, 38, 'Untie the raft');
    const r2 = raft(44.6, 70, 'Untie the raft');
    k.flag('r1', r1); k.flag('r2', r2);
    if (cp >= 1) r1.x = 38;
    if (cp >= 2) r2.x = 70;

    const throwU = k.use(0, 0, 'Throw a bottle', () => {
      if (B.n <= 0) return;
      B.n--; const Pp = ctx.P;
      const tx = Math.max(12.6, Math.min(93.4, Pp.x + Pp.dir.x * 10));
      const m = cyl(0.07, 0.08, 0.32, bottleM, Pp.x, Pp.y + 1, 0.3, undefined, 8);
      B.flying.push({ m, x0: Pp.x, y0: Pp.y + 1, tx, t: 0 });
      k.sfx.whoosh?.(Pp.x);
    });
    k.update((dt) => {
      const Pp = ctx.P;
      throwU.on = B.n > 0; throwU.x = Pp.x; throwU.y = Pp.y; throwU.label = `Throw a bottle (${B.n})`;
      for (const b of B.flying) {
        b.t += dt; const T = 0.9, u = Math.min(1, b.t / T);
        b.m.position.set(b.x0 + (b.tx - b.x0) * u, b.y0 + 3.2 * u * (1 - u) * 2 - (b.y0 + 0.3) * u, 0.3);
        b.m.rotation.z += dt * 12;
        if (u >= 1 && !b.done) {
          b.done = true; b.m.visible = false;
          k.ripple(b.tx, 1.25); k.sfx.splash(b.tx, 1);
          ctx.particles?.burst(b.tx, -0.2, 0.3, 0x9fd0cf, 18, 2.2, 0.7, { gravity: 7, up: 2 });
        }
      }
    });
    // a drip that keeps it company
    let drip = 0;
    k.update((dt) => { drip -= dt; if (drip <= 0) { drip = 2.6; k.ripple(66, 0.18); ctx.particles?.burst(66, -0.2, 0.1, 0x9fd0cf, 5, 1, 0.5, { gravity: 6 }); } });
    props.pipe(60, 72, 11.2, -0.6);
    cyl(0.12, 0.12, 0.6, M.iron, 66, 10.9, -0.6, undefined, 8);

    // ---- 0-12: the boatman's dock
    k.note(3.4, 0, 'boatman');
    box(1.8, 2.2, 1.4, wood, 1.4, 1.1, -2.6);
    for (const x of [11.6, 41.2, 44.3, 73.2]) cyl(0.12, 0.12, 2.4, M.darkwood, x, 0.2, 0.95, undefined, 8);

    // ducts to duck under
    const duct = (x0, x1) => {
      k.block(x0, x1, 0.86, 1.6, P('#5a5e5c', '#3a3e3c', 'metal'), { d: 1.8 });
      for (let x = x0 + 0.3; x < x1; x += 1.1) box(0.06, 0.8, 1.84, M.iron, x, 1.23, 0);
      cyl(0.1, 0.1, 9.4, M.iron, (x0 + x1) / 2, 6.2, -0.5, undefined, 6);
    };
    duct(23, 27.5); duct(50.4, 54.6);

    // spark 1: hangs over the channel
    cyl(0.015, 0.015, 9, M.black, 34.6, 7.2, 0.2, undefined, 3);
    k.spark(34.6, 2.45, 1);

    // ---- the snag dock
    k.block(41, 44.5, -3, 0, wood, { d: 2.4 });

    // spark 2: a beam above the second channel
    k.shelf(59.4, 62.6, 1.75, M.darkwood, { d: 1.2 }); // low enough to reach from the raft at any bob
    for (const x of [59.6, 62.4]) cyl(0.08, 0.08, 9.6, M.iron, x, 7.0, -0.5, undefined, 6);
    k.spark(61.4, 2.4, 2);

    // ---- the end dock and the plank walk
    k.block(73, 80, -3, 0, wood, { d: 2.4 });
    for (let i = 0; i < 14; i++) {
      const x = 80 + i, s = k.solid(x + 0.02, x + 0.98, -0.12, 0, { one: true }); s.onWater = true;
      box(0.94, 0.1, 1.2, wood, x + 0.5, -0.06, 0, undefined).rotation.z = (i % 3 - 1) * 0.02;
    }
    for (let x = 80; x <= 94; x += 3.5) cyl(0.09, 0.09, 1.2, M.darkwood, x, -0.3, 0.7, undefined, 6);
    k.exit(104, 0);

    props.fgPost(18, 5.5); props.fgPost(48, 5.5); props.fgPost(86, 5.5);
    props.wallDecor(2, 106, 7.5, -6.3, ['crack', 'crack', 'frame']);

    k.cps([[2, 0], [42, 0], [74.4, 0], [95.5, 0]]);
    k.say(9.6, 'Something moves under the water. It follows ripples, not light. Keep still on the raft.', 6);
    k.say(42.5, 'Splashes draw it. Throw a bottle far away first, then make your noise.', 5);
    k.say(80, 'Old planks. Every step ripples. Creep (S).', 4, { y0: -0.5 });
    k.hint(12, 41, 'Take bottles, untie the raft and stand still. Duck under the duct. For the spark, throw a bottle far back, then jump.');
    k.hint(44, 73, 'Creep onto the raft and untie it. From the high beam, throw a bottle far away before dropping back onto the raft.');
    k.hint(80, 94, 'Hold S and creep across the planks. Walking or running makes ripples it will follow.');
  },
  solution: (S) => {
    const f = () => ctx.lv.flags;
    const mid = (r) => () => f()[r].x + 1.5;
    const ride = (r, until, desc, o = {}) => S.until(until, 40, desc, { track: mid(r), tol: 0.7, creepTrack: true, ...o });
    return [
      S.go(8), S.use(), S.go(13.4, { creep: true }), S.go(13.6, { creep: true }), S.use(),
      ride('r1', () => f().r1.x + 1.5 > 21.2, 'raft to duct'),
      ride('r1', () => f().r1.x + 1.5 > 29.4, 'under the duct', { duck: true }),
      ride('r1', () => f().r1.x + 1.5 > 31.6, 'raft to spark'),
      S.aimRel(-6, 0), S.use(), S.until(() => f().thing.x < 27.5, 5, 'lured away'),
      ride('r1', () => ctx.P.x > 34.3, 'under spark'), S.jump(0, { hold: 0.4 }),
      ride('r1', () => f().r1.x >= 38, 'raft 1 docks'),
      S.go(42), S.cp(1), S.go(43), S.use(),
      S.go(45.6, { creep: true }), S.go(46.0, { creep: true }), S.use(),
      ride('r2', () => f().r2.x + 1.5 > 48.6, 'raft to duct 2'),
      ride('r2', () => f().r2.x + 1.5 > 56.4, 'under duct 2', { duck: true }),
      ride('r2', () => ctx.P.x > 59.9, 'raft to beam'), S.jump(0, { hold: 0.45 }),
      S.until((g) => g.P.ground && g.P.y > 1.6, 2, 'on the beam'), S.go(61.4),
      S.aimRel(-6, 0), S.use(), S.wait(1.2),
      S.until(() => f().r2.x + 1.5 > 62.3, 10, 'raft below'), S.go(63.1),
      ride('r2', () => f().r2.x >= 70, 'raft 2 docks'),
      S.go(74.4), S.cp(2),
      S.go(94.6, { creep: true }), S.go(95.5), S.cp(3), S.go(104.4),
    ];
  },
};
