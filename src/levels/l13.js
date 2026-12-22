// Level 13 · The Lamp Room · "The Collection"
// The Caretaker's hoard. A lit sconce draws him to snuff it: use that to get
// him far enough away to use your torch. Then a tower of sconces, each one
// lit unfolding a bracket to climb. And an empty hook with your name on it.
import { ctx } from '../ctx.js';

export default {
  id: 'l13', name: 'The Collection', area: 'lamps', areaName: 'The Lamp Room',
  len: 104, pre: 36, fog: 0x140c06, fogDensity: 0.03, hemi: 0xb08a60, hemiI: 0.09, rim: 0xc09060,
  build(k, cp) {
    const { props, M, P, C, E, box, cyl, ball, group, torus } = k;
    const wall = P('#4a3426', '#d0a060', 'damask', { stain: 8, peel: 4, plaster: '#b09878' });
    const fl = P('#4a3020', '#2a1a10', 'plank');
    k.shell({ len: 104, wall, wainscot: P('#2e1e14', '#160e08', 'wainscot') });
    k.floor(-6, 110, fl);
    k.prelude(fl);

    k.lamp(4, 7, { i: 0.5, flicker: true });
    k.lamp(60, 12, { i: 0.35 });
    k.lamp(84, 12.5, { i: 0.5, c: 0xffc080 });

    // the collection: shelves of dead lamps all along the back wall
    const lampShelf = (x0, x1, y) => {
      box(x1 - x0, 0.1, 0.7, M.darkwood, (x0 + x1) / 2, y, -5.6);
      for (let x = x0 + 0.4; x < x1; x += 0.7 + ((x * 7) % 3) * 0.15) {
        const kind = Math.floor(x * 3.7) % 3, gl = C(0x8a7a5a, 0.2, 0.1);
        if (kind === 0) { cyl(0.16, 0.2, 0.5, M.brass, x, y + 0.3, -5.6, undefined, 8); ball(0.12, gl, x, y + 0.65, -5.6, undefined, 8, 6); }
        else if (kind === 1) { cyl(0.12, 0.12, 0.35, gl, x, y + 0.22, -5.6, undefined, 8); torus(0.12, 0.02, M.iron, x, y + 0.5, -5.6); }
        else { cyl(0.05, 0.08, 0.5, M.brass, x, y + 0.25, -5.6, undefined, 6); }
      }
    };
    for (const y of [1.6, 3.4, 5.2, 7.0]) { lampShelf(-2, 14, y); lampShelf(56, 106, y + 2); }

    // ---- 0-14: the empty hook
    const hook = group(7.2, 3.2, -5.2);
    torus(0.18, 0.04, M.brass, 0, 0, 0, hook, Math.PI); cyl(0.03, 0.03, 0.4, M.brass, 0.18, 0.2, 0, hook, 6);
    box(0.4, 0.26, 0.03, M.brass, 0, -0.45, 0.05, hook);
    k.note(7.2, 0, 'hook');
    k.say(5.5, 'Every hook holds a light. Except one.', 4);
    const c0 = k.crate(4.4, 0, 1.4, 1.4, { label: true });
    k.flag('c0', c0);
    k.shelf(9, 12.4, 2.5, M.darkwood, { d: 1.6 });
    k.spark(11.4, 3.1, 1);

    // ---- 14-54: the hall. Sconce on the left, a stair of shadows on the right.
    const ct = k.caretaker({ x: cp >= 2 ? 30 : 40, a: 20, b: 47, dirn: 1, range: 12, speed: 1.6, maxX: 52, minX: 15 });
    k.flag('ct', ct);
    const sx = 16.4, sy = 4.6;
    const sg = group(sx, sy, -5.9);
    box(0.3, 0.5, 0.15, M.brass, 0, -0.3, 0, sg); cyl(0.12, 0.08, 0.3, M.brass, 0, 0.05, 0.12, sg, 8);
    const flameM = E(0xffb050, 0);
    const flame = k.cone(0.07, 0.22, flameM, 0, 0.32, 0.12, sg, 6);
    const sw = k.wake(sx, sy, { r: 0.5, z: -5.6, up: 3, down: 0.6 });
    const sl = k.practical(sx, sy + 0.4, -5, 0, 0xffa050, { prio: 2, flicker: true });
    const sc = { lit: false, snuff: 0 };
    k.flag('sconce', sc);
    k.update((dt) => {
      if (!sc.lit && sw.amt >= 1 && ct.state !== 'chase' && ct.state !== 'hunt') {
        sc.lit = true; ct.state = 'lure'; ct.tx = sx + 0.8; ct.wait = 6; k.sfx.click(sx);
        ctx.say('The sconce flares. Far off, the Caretaker turns toward it.', 3);
      }
      if (sc.lit && ct.state === 'lure' && Math.abs(ct.x - ct.tx) < 0.3) sc.snuff = 1;
      if (sc.lit && (ct.state !== 'lure') && sc.snuff) { sc.lit = false; sc.snuff = 0; sw.amt = 0; k.sfx.fizz?.(); }
      const want = sc.lit ? 1 : 0;
      sl.i += ((want ? 1.6 : 0) - sl.i) * Math.min(1, dt * 6);
      flameM.emissiveIntensity = sl.i * 2; flame.visible = sl.i > 0.05;
    });
    // a table to hide under on the way
    k.block(28.5, 31.5, 1.1, 1.3, M.darkwood, { d: 2 });
    for (const x of [28.7, 31.3]) box(0.12, 1.1, 0.12, M.darkwood, x, 0.55, 0.8);
    box(3.2, 0.9, 0.05, C(0x6a2a22, 0.9), 30, 0.75, 1.05);
    k.cover(28.6, 31.4);
    // the shadow stair, cast by a hanging rack of lanterns
    const rack = (g) => {
      box(2.2, 0.08, 0.5, M.iron, 0, 0.5, 0, g);
      for (let i = 0; i < 4; i++) { cyl(0.13, 0.16, 0.42, M.brass, -0.8 + i * 0.53, 0.15, 0, g, 8); cyl(0.01, 0.01, 0.3, M.black, -0.8 + i * 0.53, 0.42, 0, g, 3); }
    };
    const st = k.shadowStep(41, 8, [[36.8, 39.6, 1.85], [40.1, 42.9, 3.65]], rack, { r: 0.8 });
    k.flag('stair', st);
    k.shelf(43.4, 55.4, 5.4, M.darkwood, { d: 1.6 });
    for (const x of [44, 50]) box(0.16, 5.4, 0.16, M.darkwood, x, 2.7, 0.7);
    k.block(53.8, 54.4, 0, 5.1, wall, { d: 3 });
    box(0.6, 7, 3, wall, 54.1, 10.1, -1.5);

    // ---- 54-70: the sconce tower
    const tower = [
      { s: [60.2, 3.3], b: [59, 61.5, 1.7] },
      { s: [63.9, 5.0], b: [62.5, 65.2, 3.4] },
      { s: [59.2, 6.7], b: [58.4, 61.6, 5.1] },
    ];
    const brackets = tower.map((t) => {
      const [x, y] = t.s, [a, b, by] = t.b;
      const g = group(x, y, -5.9);
      box(0.3, 0.5, 0.15, M.brass, 0, -0.3, 0, g); cyl(0.12, 0.08, 0.3, M.brass, 0, 0.05, 0.12, g, 8);
      const fm = E(0xffb050, 0); const fla = k.cone(0.07, 0.22, fm, 0, 0.32, 0.12, g, 6);
      const w = k.wake(x, y, { r: 0.5, z: -5.6, up: 3, down: 0.6 });
      const l = k.practical(x, y + 0.4, -5, 0, 0xffa050, { prio: 1, flicker: true });
      const s = k.solid(a, b, by - 0.2, by, { one: true }); s.on = cp >= 3;
      const bg = group(a, by - 0.1, 0);
      const plank = box(b - a, 0.2, 1.4, M.darkwood, (b - a) / 2, 0, 0, bg);
      const arm = box(0.1, 1.0, 0.1, M.iron, 0.2, -0.5, -0.5, bg); arm.rotation.z = 0.6;
      const o = { w, l, s, bg, on: cp >= 3, t: cp >= 3 ? 1 : 0, fm, fla };
      k.update((dt) => {
        if (!o.on && w.amt >= 1) { o.on = true; s.on = true; k.sfx.creak(x); ctx.flash(x, y); ctx.progress?.(); }
        o.t = Math.min(1, o.t + (o.on ? dt * 3 : 0));
        bg.scale.set(Math.max(0.02, o.t), 1, 1);
        l.i = o.on ? 1.1 : 0; fm.emissiveIntensity = o.on ? 2.2 : 0; fla.visible = o.on;
      });
      return o;
    });
    k.flag('brackets', brackets);
    k.shelf(55, 57.2, 5.5, M.darkwood, { d: 1.2 });
    k.spark(56, 6.15, 2);
    // the gallery to the roof stairs
    k.shelf(61.5, 66.7, 6.8, M.darkwood, { d: 2.6 });
    k.block(66.6, 106, 6.4, 6.8, fl, { d: 2.6 });
    k.block(66.6, 106, 0, 6.4, wall, { d: 3 });
    for (let x = 64; x < 104; x += 4.5) {
      const g = group(x, 10.4, 0.6);
      cyl(0.015, 0.015, 2.4, M.black, 0, 0.9, 0, g, 3);
      const cage = cyl(0.3, 0.3, 0.6, M.iron, 0, -0.5, 0, g, 8, true); cage.material = M.iron;
      ball(0.16, E(0xffa040, 0.25), 0, -0.5, 0, g, 8, 6);
    }
    k.trig(76, () => ctx.say('Through the grating: the Caretaker, climbing to the roof with an armful of lights.', 4), { y0: 6 });
    k.exit(100, 6.8);

    props.fgPost(22, 5.5); props.fgPost(46, 5.5); props.fgChairLeg(70, 5.4); props.fgPost(92, 5.5);

    k.cps([[2, 0], [13, 0], [56.5, 0], [64, 6.8]]);
    k.say(14.5, 'His lamp sees yours. But he cannot bear a lit sconce: he goes to snuff it out.', 6);
    k.hint(14, 54, 'Keep your torch off. When he is far to the right, light the sconce at the left and hide under the table as he passes. Then, while he is busy, light the lantern rack for a shadow stair.');
    k.hint(54, 70, 'Each sconce you light unfolds a bracket. Light them from the bottom up.');
  },
  solution: (S) => {
    const f = () => ctx.lv.flags;
    const ct = () => f().ct;
    const lightB = (i, x, y) => [S.aim(x, y), S.until(() => f().brackets[i].on, 4, `bracket ${i}`), S.wait(0.3)];
    return [
      S.torch(false), S.go(3.6), S.hold({ right: true, use: true }, 5, () => f().c0.s.x0 > 7.4), S.go(6.4),
      S.jump(1, { hold: 0.3 }), S.go(8.3), S.jump(1, { hold: 0.35 }), S.go(11.4), S.go(12.8), S.cp(1),
      S.until(() => ct().x > 38 && ct().dirn > 0, 70, 'caretaker far right'), S.go(24.6, { creep: true }),
      S.until(() => ct().x > 37.2, 20, 'far enough'),
      S.aim(16.4, 4.6), S.torch(true), S.until(() => f().sconce.lit, 3, 'sconce lit'), S.torch(false),
      S.go(30, { creep: true }), S.until(() => ct().x < 27.5, 15, 'he passes', { duck: true }),
      S.go(37.4, { creep: true }), S.until(() => ct().x < 25.6, 15, 'he is far'),
      S.aim(41, 8), S.torch(true), S.until(() => f().stair.amt > 0.6, 3, 'shadow stair'),
      S.go(37.8), S.jump(1, { hold: 0.3 }), S.go(39.0), S.jump(1, { hold: 0.45 }), S.go(42.4), S.jump(1, { hold: 0.4 }), S.go(44.6), S.torch(false),
      S.go(55.6), S.go(56.6), S.cp(2), S.torch(true),
      ...lightB(0, 60.2, 3.3), S.go(58.6), S.jump(1, { hold: 0.3 }), S.go(60.4),
      ...lightB(1, 63.9, 5.0), S.go(61.2), S.jump(1, { hold: 0.35 }), S.go(63.8),
      ...lightB(2, 59.2, 6.7), S.go(62.7), S.jump(-1, { hold: 0.3 }), S.go(59.2),
      S.go(58.7), S.jump(-1, { hold: 0.45 }), S.go(56), S.go(57.0), S.jump(1, { hold: 0.5 }), S.go(60.3), S.log(() => 'q ' + ctx.P.x.toFixed(2) + ',' + ctx.P.y.toFixed(2)),
      S.jump(1, { hold: 0.45 }), S.go(64), S.cp(3), S.torch(true), S.go(100.4),
    ];
  },
};
