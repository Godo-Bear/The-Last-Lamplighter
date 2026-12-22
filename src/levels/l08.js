// Level 8 · The Toy Room · "Music Box"
// Light the dancers in the order the card shows to open the toy chest, then
// steer a balloon by warming it with the torch (lit: it rises, dark: it sinks).
import { ctx } from '../ctx.js';
import { moveSolid } from '../physics.js';

export default {
  id: 'l08', name: 'Music Box', area: 'toys', areaName: 'The Toy Room',
  len: 100, pre: 36, fog: 0x0f0b16, fogDensity: 0.028, hemi: 0x9a88b0, hemiI: 0.1, rim: 0xa090c0,
  build(k, cp) {
    const { props, M, P, C, E, box, cyl, ball, cone, group, torus, lathe } = k;
    const wall = P('#40355a', '#c0a858', 'moons', { stain: 6, peel: 5, plaster: '#a8a090' });
    const fl = P('#5a3e2a', '#3a2818', 'plank');
    k.shell({ len: 100, wall, wainscot: P('#2a2238', '#16101e', 'wainscot') });
    k.floor(-6, 106, fl);
    k.prelude(fl);

    k.lamp(4, 8, { i: 0.65, c: 0xffc0a0 });
    k.lamp(26, 11.5, { i: 0.7 });
    k.lamp(46, 9, { i: 0.45, flicker: true });
    k.lamp(62, 13, { i: 0.5, c: 0xc0a0ff });
    k.lamp(86, 13, { i: 0.65 });

    // ---- 0-16
    props.rockingHorse(6, 0, -3.4, 1.5);
    for (let i = 0; i < 4; i++) props.toyBlock(10 + i * 1.3, 0, -2.6 + (i % 2) * 0.4, 1.1, i);
    k.note(12, 0, 'keeper');

    // ---- 16-37: the music box and its three dancers
    const boxM = P('#5a2a3a', '#d8b060', 'damask');
    k.block(16, 18, 0, 1.3, boxM, { d: 2.4 });
    k.block(18, 37, 0, 2.6, boxM, { d: 3.4 });
    box(19.2, 0.12, 3.6, M.brass, 27.5, 2.62, 0);
    const COLS = { red: 0xc8403a, blue: 0x4a7ac8, gold: 0xe0b040 };
    const dancers = [[21, 'red', 0.6], [25.5, 'blue', 2.4], [30, 'gold', 0.6]].map(([x, c, ph]) => {
      const g = group(x, 2.7, -0.3);
      cyl(0.06, 0.06, ph, M.brass, 0, ph / 2, 0, g, 8);
      const fig = group(0, ph, 0, g);
      lathe([[0.45, 0], [0.3, 0.1], [0.1, 0.2], [0.12, 0.55], [0.08, 0.7]], C(COLS[c], 0.5), 0, 0, 0, fig, 18);
      ball(0.13, C(0xe8ddd0, 0.35), 0, 0.85, 0, fig, 12, 10);
      for (const q of [-1, 1]) { const a = cyl(0.025, 0.025, 0.45, C(0xe8ddd0, 0.35), 0, 0.85, q * 0.18, fig, 6); a.rotation.x = q * 2.4; }
      const l = k.wake(x, 3.2 + ph, { r: 0.42, up: 3.5, down: 0.7 });
      return { x, c, g, fig, l, spin: 0, was: false };
    });
    const ORDER = ['gold', 'red', 'blue'];
    // the card on the wall shows the order
    const card = group(27.5, 7.6, -6.1);
    box(4.6, 2.2, 0.08, C(0xd8ccb0, 0.9), 0, 0, 0, card);
    box(4.9, 2.5, 0.06, M.darkwood, 0, 0, -0.04, card);
    ORDER.forEach((c, i) => { const b = ball(0.38, E(COLS[c], 0.5), -1.4 + i * 1.4, 0, 0.1, card, 12, 8); b.scale.z = 0.3; });
    for (let i = 0; i < 2; i++) { const a = cone(0.12, 0.3, C(0x3a2a1a), -0.7 + i * 1.4, 0, 0.1, card, 6); a.rotation.z = -Math.PI / 2; }
    const mb = { seq: [], solved: cp >= 2 };
    k.flag('mb', mb);
    const gate = k.gate(35, 5, mb.solved, { y: 2.6 });
    k.block(35, 36.2, 7.6, 16, P('#5a2a3a', '#d8b060', 'damask'), { d: 3 });
    k.update((dt) => {
      for (const d of dancers) {
        const lit = d.l.amt >= 1;
        if (lit && !d.was && !mb.solved) {
          k.sfx.chime(1 + ORDER.indexOf(d.c));
          mb.seq.push(d.c);
          const ok = mb.seq.every((c, i) => c === ORDER[i]);
          if (!ok) { mb.seq = []; k.sfx.wrong(); ctx.say('The tune falls apart. Start again.', 2.5); ctx.shake = 0.15; }
          else if (mb.seq.length === ORDER.length) { mb.solved = true; gate.open = true; k.sfx.musicBox(27); k.sfx.puzzle(); ctx.flash(27.5, 4); ctx.progress?.(); }
        }
        d.was = lit;
        d.spin = Math.max(d.l.amt, mb.solved ? 1 : 0);
        d.fig.rotation.y += d.spin * dt * 5;
      }
    });
    k.spark(33.4, 3.4, 1);
    k.block(36.2, 37, 0, 2.6, boxM, { d: 3.4 });

    // ---- 44-76: the balloon
    const bal = { x: 47, y: 0.35, on: false };
    k.flag('bal', bal);
    const bs = k.solid(bal.x - 1.1, bal.x + 1.1, bal.y - 0.3, bal.y, { one: true, block: false, noClimb: true });
    const bv = group(bal.x, bal.y, 0);
    box(2.2, 0.5, 1.6, M.wicker, 0, -0.25, 0, bv);
    const bunch = group(0, 3.2, 0, bv);
    const bcol = [0xc83a3a, 0x3a6ac8, 0xd8b040, 0x3aa86a, 0xa83aa8, 0xe07a3a];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, r = i ? 0.55 : 0;
      ball(0.48, C(bcol[i % 6], 0.35), Math.cos(a) * r, (i % 3) * 0.3, Math.sin(a) * r * 0.6, bunch, 14, 10);
      cyl(0.008, 0.008, 2.8, M.black, Math.cos(a) * r * 0.5, -1.6, 0, bunch, 3);
    }
    const bw = k.wake(bal.x, bal.y + 2.4, { r: 0.7, up: 5, down: 2.2 });
    torus(0.3, 0.05, M.brass, 0, 2.4, 0.6, bv);
    k.update((dt) => {
      const P = ctx.P;
      const riding = P.ground === bs;
      if (riding) bal.on = true;
      if (bal.on && bal.x < 74.2) {
        const warm = bw.amt > 0.5;
        bal.y = Math.min(10.6, Math.max(0.35, bal.y + (warm ? 1.35 : -0.9) * dt));
        if (bal.y > 0.6 || warm) bal.x = Math.min(74.2, bal.x + 1.4 * dt);
        if (!riding && P.y < bal.y - 2) { /* drifts on alone */ }
      }
      moveSolid(bs, bal.x - 1.1, bal.y);
      bv.position.set(bal.x, bal.y, 0);
      bw.x = bal.x; bw.y = bal.y + 2.4;
      bunch.rotation.z = Math.sin(ctx.t * 0.9) * 0.05;
    });
    // a tower of toy blocks and a pin mobile to steer between
    for (let i = 0; i < 4; i++) props.toyBlock(54.5, i * 1.1, 0.2, 1.1, i);
    for (let i = 0; i < 9; i++) k.cone(0.05, 0.2, M.iron, 54.1 + (i % 3) * 0.4, 4.45, -0.3 + Math.floor(i / 3) * 0.3);
    k.hazard(53.7, 55.3, 0, 4.5, 'Pins on the tower.');
    const mob = group(61.8, 13, 0);
    for (let i = 0; i < 7; i++) { cyl(0.01, 0.01, 5.4, M.black, -1.5 + i * 0.5, -2.7, 0, mob, 3); cone(0.06, 0.4, M.iron, -1.5 + i * 0.5, -5.6, 0, mob, 6).rotation.z = Math.PI; }
    box(3.6, 0.1, 0.1, M.wood, 0, 0, 0, mob);
    k.hazard(60, 63.6, 7.2, 14, 'Pins on the mobile.');
    k.spark(69.4, 7.0, 2);
    k.block(75.4, 100, 0, 9.0, P('#6a4a8a', '#d8c070', 'check'), { d: 3 });
    props.toySoldierProp(86, 9, -0.8, 1.6);
    k.exit(96, 9);

    props.fgPost(14, 5.5); props.fgChairLeg(42, 5.4); props.fgPost(66, 5.5);
    props.wallDecor(2, 98, 8.5, -6.3, ['frame', 'crack']);

    k.cps([[2, 0], [17, 1.3], [40, 0], [77, 9]]);
    k.say(16.5, 'Three dancers. The card on the wall shows who dances first.', 6, { y0: 1 });
    k.say(43, 'A balloon basket. Warm the balloons with your light to rise; let them cool to sink.', 7);
    k.hint(16, 37, 'Light the dancers in the order on the card: gold, then red, then blue.');
    k.hint(43, 76, 'Rise above the block tower, sink below the pin mobile, then rise to the high shelf. The spark floats in between.');
  },
  solution: (S) => {
    const bal = () => ctx.lv.flags.bal;
    const want = () => { const x = bal().x; return x < 56.6 ? 5.4 : x < 64.6 ? 4.8 : x < 68.5 ? 6.6 : 9.6; };
    return [
      S.go(15.4), S.jump(1, { hold: 0.3 }), S.go(17.2), S.cp(1), S.torch(true),
      S.torch(false), S.go(18.6), S.jump(1, { hold: 0.3 }), S.go(27.5), S.wait(1.5),
      S.aim(30, 3.8), S.torch(true), S.until(() => ctx.lv.flags.mb.seq.length === 1, 5, 'gold'), S.aim(27.5, 9), S.wait(0.4),
      S.aim(21, 3.8), S.until(() => ctx.lv.flags.mb.seq.length === 2, 5, 'red'), S.aim(27.5, 9), S.wait(0.4),
      S.aim(25.5, 5.6), S.until(() => ctx.lv.flags.mb.solved, 5, 'blue'), S.wait(1.2),
      S.go(33.4), S.go(39.4), S.go(40), S.cp(2), S.torch(true),
      S.go(47),
      S.aimAt(() => (bal().y < want() ? { x: bal().x, y: bal().y + 2.4 } : { x: ctx.P.x + 3, y: -4 })),
      S.until(() => bal().x >= 74.1 && bal().y > 9.2, 40, 'balloon ride', { keep: true }),
      S.go(77.4), S.cp(3), S.torch(true), S.go(96.4),
    ];
  },
};
