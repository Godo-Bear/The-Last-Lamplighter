// Level 9 · The Toy Room · "The Doll Keeper"
// She chases; your light on her face slows her to a crawl, even while you
// crawl. Then the great jack-in-the-box: make it lunge under a hanging weight,
// and drop the weight while its head is stuck. Three times.
import { ctx } from '../ctx.js';

export default {
  id: 'l09', name: 'The Doll Keeper', area: 'toys', areaName: 'The Toy Room',
  len: 108, pre: 36, fog: 0x0e0a14, fogDensity: 0.03, hemi: 0x9080b0, hemiI: 0.09, rim: 0xa090c0,
  build(k, cp) {
    const { props, M, P, C, E, box, cyl, ball, cone, group, torus } = k;
    const wall = P('#3a3050', '#b8a058', 'stars', { stain: 8, peel: 6, plaster: '#a8a090' });
    const fl = P('#5a3e2a', '#3a2818', 'plank');
    k.shell({ len: 108, wall, wainscot: P('#2a2238', '#16101e', 'wainscot') });
    k.floor(-6, 34, fl); k.floor(37, 114, fl);
    k.prelude(fl);

    k.lamp(4, 7.5, { i: 0.6, c: 0xffc0a0, flicker: true });
    k.lamp(26, 10, { i: 0.4, flicker: true });
    k.lamp(44, 10, { i: 0.4 });
    k.lamp(66, 13, { i: 0.55, c: 0xc0a0ff });
    k.lamp(86, 13, { i: 0.55, c: 0xc0a0ff });
    k.lamp(104, 8, { i: 0.7 });

    // ---- 0-12: the dark nursery; the guest book; a spark under the cot
    k.note(3.6, 0, 'guestbook', { prop: 'book' });
    k.block(6, 10, 1.0, 1.4, M.wood, { d: 2.4 });
    for (const x of [6.2, 9.8]) box(0.15, 1, 0.15, M.wood, x, 0.5, 0.9);
    for (let i = 0; i < 9; i++) box(0.06, 1.6, 0.06, M.wood, 6.2 + i * 0.45, 2.2, 1.0);
    k.spark(8, 0.45, 1);

    // ---- 12-50: the chase
    const keeper = k.keeper({ x: -80, on: false, speed: 4.4, slow: 0.5 });
    k.flag('keeper', keeper);
    k.trig(14, () => {
      keeper.on = true; keeper.x = ctx.P.x - 9; keeper.state = 'chase';
      k.sfx.scream(keeper.x); ctx.shake = 0.6;
      ctx.say('The Doll Keeper! Run! Your light on her face slows her down.', 5);
    });
    k.block(18, 19.2, 0, 1.1, P('#a83a3a', '#e0c070', 'stars'), { d: 1.4 });
    // a long cot to crawl under
    k.block(24, 31, 1.0, 3.2, P('#d8ccb0', '#a89c80', 'weave'), { d: 2.6 });
    for (const x of [24.2, 30.8]) box(0.2, 1.0, 0.2, M.wood, x, 0.5, 1.1);
    k.hazard(34, 37, -5, 0.2, 'Down among the lost marbles.');
    for (let i = 0; i < 14; i++) ball(0.16, k.E([0x3a8ac8, 0xc83a3a, 0x3ac86a, 0xe0b040][i % 4], 0.3), 34.2 + (i * 0.21) % 2.6, -0.2 + (i % 3) * 0.12, -0.6 + ((i * 5) % 7) * 0.2, undefined, 8, 6);
    k.block(42, 48, 0, 1.4, P('#6a4a8a', '#d8c070', 'check'), { d: 2.4 });
    const door = k.door(49.6, 5, true);
    k.trig(50.6, () => {
      door.open = false; keeper.on = false; keeper.state = 'gone';
      k.sfx.slam(49.6); ctx.say('Slam. She hammers on the door, then goes quiet.', 4);
    });

    // ---- 54-100: the great jack-in-the-box
    const targets = [{ x: 66, y: 0.6, used: false }, { x: 86, y: 0.6, used: false }, { x: 66, y: 6.1, used: false }];
    const jack = k.jackBoss({ x: 76, y: 0, targets });
    k.flag('jack', jack); k.flag('targets', targets);
    k.shelf(61.4, 68.4, 5.5, M.wood, { d: 2.4 });
    k.block(58.6, 60, 0, 1.9, P('#3a8a5a', '#e0c070', 'stars'), { d: 1.6 });
    k.block(61.4, 62.4, 0, 1.9, P('#a83a3a', '#e0c070', 'stars'), { d: 1.6 });
    k.block(60, 61.4, 0, 3.8, P('#3a6aa8', '#e0c070', 'stars'), { d: 1.6 });
    k.spark(64.2, 6.2, 2);
    // the hanging weights, each on a cord with a pull-handle nearby
    const levers = [[66, 63.2, 0], [86, 89.4, 0], [66, 60.7, 3.8]];
    const weights = targets.map((q, i) => {
      const [wx, lx, ly] = levers[i];
      const wy = q.y + (i === 0 ? 3.3 : 3.6);
      const g = group(wx, wy, 0.3);
      box(1.4, 1.1, 1.4, P('#5a5a5a', '#3a3a3a', 'metal'), 0, 0, 0, g);
      box(0.6, 0.3, 0.3, C(0x3a3a3a, 0.5, 0.6), 0, 0.7, 0, g);
      const cord = cyl(0.015, 0.015, 12, k.M.black, wx, wy + 6.6, 0.3, undefined, 3);
      const handle = group(lx, ly + 1.4, 0.4);
      cyl(0.015, 0.015, 9, k.M.black, 0, 4.5, 0, handle, 3);
      torus(0.15, 0.04, M.brass, 0, -0.1, 0, handle);
      const w = { g, y: wy, drop: 0, dropping: false, done: false };
      k.use(lx, ly, 'Pull', () => {
        if (w.done) return;
        if (jack.state === 'stuck' && jack.stuckAt === i) {
          w.dropping = true; w.done = true; q.used = true; jack.hit(); k.sfx.thud(wx); ctx.flash(wx, q.y + 1);
          if (jack.defeated) ctx.say('The jack-in-the-box sags, its spring broken.', 4);
        } else { k.sfx.creak(wx); ctx.say(jack.state === 'stuck' ? 'Its head is under a different weight.' : 'The weight swings. Nothing under it.', 2.5); }
      });
      return w;
    });
    k.update((dt) => {
      for (const w of weights) {
        if (w.dropping) { w.drop = Math.min(1, w.drop + dt * 4); w.g.position.y = w.y - w.drop * 2.4; }
      }
    });
    const gate = k.gate(98, 6, cp >= 4);
    k.update(() => { if (jack.defeated && !gate.open) { gate.open = true; ctx.progress?.(); } });
    props.toySoldierProp(60, 0, -3.4, 2.2); props.toySoldierProp(93, 0, -3.4, 2.2);
    k.exit(104.5, 0);

    props.fgPost(20, 5.5); props.fgPost(56, 5.5); props.fgChairLeg(96, 5.4);
    props.wallDecor(2, 106, 8.5, -6.3, ['frame', 'crack', 'crack']);

    k.cps([[2, 0], [11.4, 0], [54.5, 0]]);
    k.say(55.5, 'Something big sleeps in that box. Its ring wakes it, and it strikes where you stood.', 6);
    k.say(60, 'Stand under a weight, wake it, get clear... then pull the cord while it\'s stuck.', 6);
    k.hint(12, 50, 'Run (Shift). Under the cot you must crawl: aim your light back at her face so she slows down.');
    k.hint(54, 100, 'Stand beneath a hanging weight, light the box\'s ring, then move away before it lunges. While its head is stuck, pull that weight\'s cord (E). Do all three, the last from the high shelf.');
  },
  solution: (S) => {
    const kp = () => ctx.lv.flags.keeper;
    const jack = () => ctx.lv.flags.jack;
    const round = (stand, lever, standY = 0, after = []) => [
      S.go(stand), ...after, S.aim(76, 2.4),
      S.until(() => jack().state === 'wind', 6, 'jack winds'),
      S.aimRel(3, 0), S.go(lever, { run: true }),
      S.until(() => jack().state === 'stuck', 4, 'jack stuck'), S.use(), S.until(() => jack().state === 'sleep' || jack().defeated, 6, 'jack recovers'),
    ];
    return [
      S.go(7.4, { creep: true }), S.go(9.4, { creep: true }), S.go(11.6), S.cp(1), S.torch(true), S.aimRel(3, 0),
      S.go(17.6, { run: true }), S.jump(1, { run: true }), S.go(23.6, { run: true }),
      S.aimAt(() => ({ x: kp().x + 0.2, y: 3.6 })), S.go(31.4, { creep: true }),
      S.aimRel(3, 0), S.go(33.6, { run: true, until: (g) => g.P.x > 33.4 }), S.jump(1, { run: true }), S.go(41.2, { run: true }), S.jump(1, { run: true }), S.go(51.2, { run: true }),
      S.go(54.6), S.cp(2), S.torch(true),
      ...round(66, 63.2),
      ...round(86, 89.4),
      S.go(63.0), S.jump(-1, { hold: 0.3 }), S.go(61.9), S.jump(-1, { hold: 0.3 }), S.go(60.8), S.jump(1, { hold: 0.4 }), S.go(64.2), S.go(66),
      S.aim(76, 2.4), S.until(() => jack().state === 'wind', 6, 'jack winds'), S.aimRel(-3, 0), S.go(61.6), S.go(60.7),
      S.until(() => jack().state === 'stuck', 4, 'jack stuck'), S.use(), S.until(() => jack().defeated, 3, 'jack defeated'),
      S.wait(1.5), S.go(104.8),
    ];
  },
};
