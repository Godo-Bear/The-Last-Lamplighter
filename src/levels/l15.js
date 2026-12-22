// Level 15 · The Roof · "The Great Lantern"
// Up the tower to the lantern that holds every stolen light. The Caretaker
// sits beside it, guttering. The drainpipe leads away into the rain; the
// lantern opens only for one who lets go of their light.
import * as THREE from 'three';
import { ctx } from '../ctx.js';
import { sparkCount } from '../save.js';
import { rain } from './l14.js';

export default {
  id: 'l15', name: 'The Great Lantern', area: 'roof', areaName: 'The Roof',
  len: 80, pre: 36, fog: 0x0c0c14, fogDensity: 0.022, hemi: 0x8a8090, hemiI: 0.1, rim: 0xb0a080,
  endingFade: 9,
  build(k, cp) {
    const { props, M, P, C, E, box, cyl, ball, group, torus, mesh } = k;
    const brick = P('#4a3830', '#2a1c18', 'brick', { stain: 8 });
    k.shell({ len: 80, wall: brick, ceil: 24, railY: 15 });
    const stoneFl = P('#3a3634', '#22201e', 'stone');
    k.floor(-6, 14.8, stoneFl);
    k.prelude(stoneFl, { theme: 'lamps' });
    k.block(14.8, 17.3, -4, -0.6, P('#2a2624', '#161412', 'stone'), { d: 2.4 });
    rain(k, 80);

    k.lamp(4, 6, { i: 0.5, flicker: true });
    k.lamp(26, 14, { i: 0.35 });
    k.lamp(64, 14, { i: 0.35 });

    // tall windows with the storm beyond
    for (const x of [8, 30, 50, 68]) {
      box(2.2, 6, 0.1, new THREE.MeshBasicMaterial({ color: 0x18243a }), x, x < 20 ? 4.5 : 13, -6.3);
      box(0.12, 6, 0.2, M.iron, x, x < 20 ? 4.5 : 13, -6.2); box(2.2, 0.12, 0.2, M.iron, x, x < 20 ? 4.5 : 13, -6.2);
    }

    // ---- 0-20: the tower lift
    const lw = k.wake(0, 0, { r: 0.45, up: 3, down: 2.5 });
    const lg = group(16, 0, 0);
    box(2.4, 0.2, 2, M.darkwood, 0, -0.1, 0, lg);
    for (const q of [-1.1, 1.1]) cyl(0.03, 0.03, 30, M.black, q, 15, 0, lg, 4);
    const lo = { from: [16, 0], to: [16, 9.0], w: 2.4, h: 0.3, wake: lw, wakeFollow: [1.0, 1.7], speed: 1.5, back: 0, vis: lg, threshold: 0.3 };
    const lift = k.ride(lo);
    k.use(14.2, 0, 'Pull the bell-rope', () => { lo.back = 2.5; k.sfx.chime?.(1); });
    k.update(() => { if (lift.p <= 0) lo.back = 0; });
    cyl(0.02, 0.02, 8, M.black, 14.3, 4.5, 0.6, undefined, 4); ball(0.12, M.brass, 14.3, 0.6, 0.6, undefined, 8, 6);
    torus(0.32, 0.05, M.brass, 1.0, 1.7, 0.2, lg);
    if (cp >= 1) lift.p = 1;
    k.flag('lift', lift);
    k.shelf(11.6, 14.4, 5.2, M.darkwood, { d: 1.6 });
    k.spark(12.6, 5.9, 1);
    cyl(0.25, 0.25, 9, M.iron, 18.4, 4.5, -1.6, undefined, 10);

    // ---- 17-72: the lantern gallery
    k.block(17.3, 72.4, 0, 9.0, brick, { d: 3 });
    for (let x = 18; x < 72; x += 2) cyl(0.04, 0.04, 1.0, M.iron, x, 9.5, 1.3, undefined, 5);
    box(54.4, 0.08, 0.08, M.iron, 45.2, 10.0, 1.3);

    // the great lantern
    const LX = 40, LY = 9;
    const lan = group(LX, LY, -1.2);
    cyl(2.8, 3.1, 1.0, M.brass, 0, 0.5, 0, lan, 24);
    cyl(2.5, 2.5, 6, new THREE.MeshStandardMaterial({ color: 0xd0c8a0, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }), 0, 4, 0, lan, 24, true);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; cyl(0.07, 0.07, 6, M.brass, Math.cos(a) * 2.5, 4, Math.sin(a) * 2.5, lan, 6); }
    torus(2.5, 0.1, M.brass, 0, 7, 0, lan).rotation.x = Math.PI / 2;
    k.cone(2.9, 2.2, M.brass, 0, 8.1, 0, lan, 24);
    ball(0.3, M.brass, 0, 9.4, 0, lan, 10, 8);
    const inner = [];
    const cols = [0xffc070, 0xff9050, 0xfff0c0, 0x9fd8ff, 0xffb0e0, 0xc0ffb0];
    for (let i = 0; i < 46; i++) {
      const m = E(cols[i % cols.length], 1.4);
      const b = ball(0.09 + (i % 4) * 0.03, m, 0, 0, 0, lan, 8, 6); b.castShadow = false;
      inner.push({ b, m, r: 0.4 + (i * 0.37) % 1.9, a: i * 2.4, y: 1.6 + (i * 0.71) % 4.8, s: 0.3 + (i % 5) * 0.12, vy: 0, free: false });
    }
    const lanL = k.practical(LX, LY + 4, 0, 0.7, 0xffc080, { prio: 3 });
    k.note(LX - 3.6, LY, 'lantern');
    const plate = box(1.2, 0.6, 0.05, M.brass, LX - 2.2, LY + 0.5, 1.95);

    // the Caretaker, sitting, guttering
    const ct = k.caretaker({ x: 52.5, y: 9, state: 'calm', on: true, z: -2.2, dirn: -1 });
    k.flag('ct', ct);
    k.trig(47, () => ctx.say('The Caretaker sits by the lantern, bulb guttering. He turns his shade toward you... and does nothing.', 5), { y0: 8 });

    // spark 2, up among the lantern's chains
    k.block(55.6, 57, 9, 10.4, M.darkwood, { d: 1.4 });
    k.block(57, 58.4, 9, 11.6, M.darkwood, { d: 1.4 });
    k.shelf(59.2, 61.8, 13, M.darkwood, { d: 1.2 });
    for (const x of [59.4, 61.6]) cyl(0.02, 0.02, 10, M.black, x, 18, 0, undefined, 4);
    k.spark(60.6, 13.65, 2);

    // the drainpipe
    cyl(0.16, 0.16, 12, M.iron, 72.9, 4, 0.9, undefined, 10);
    box(0.5, 0.25, 0.4, M.iron, 72.7, 9.6, 0.9);
    k.floor(72.4, 86, P('#2a2a2e', '#18181c', 'stone'));

    // ---- the choice
    const end = { kind: null, t: 0, carry: null };
    k.flag('end', end);
    const giveU = k.use(LX - 0.4, LY, 'Give your light to the lantern', () => {
      if (end.kind) return;
      end.kind = sparkCount() >= 30 ? 'secret' : 'free';
      const h = ctx.P;
      end.carry = ball(0.18, E(0xffd890, 3), h.x + 0.4, h.y + 0.9, 0.4, undefined, 10, 8);
      ctx.ending(end.kind);
      ctx.cutscene([{ cam: { x: LX, y: LY + 4.5, d: 24 }, dur: 3.5 }, { wait: 30 }]);
    }, { w: 1.8 });
    const leaveU = k.use(72.1, 9, 'Climb down the drainpipe', () => {
      if (end.kind) return;
      end.kind = 'leave';
      ctx.ending('leave');
      ctx.cutscene([{ cam: { x: 66, y: 6, d: 20 }, dur: 3 }, { wait: 30 }]);
    });
    k.update((dt) => {
      const t = ctx.t;
      // the trapped lights circle slowly, until they are freed
      for (const q of inner) {
        if (!q.free) { q.a += dt * q.s; q.b.position.set(Math.cos(q.a) * q.r, q.y + Math.sin(t * q.s * 2 + q.a) * 0.2, Math.sin(q.a) * q.r); }
        else { q.vy += dt * (1.5 + q.s); q.b.position.y += q.vy * dt; q.b.position.x += Math.sin(t * 2 + q.a) * dt * 1.4; }
      }
      if (!end.kind) { lanL.i = 0.6 + Math.sin(t * 1.7) * 0.15; return; }
      end.t += dt;
      const Pp = ctx.P;
      if (end.kind === 'leave') {
        // slide down the pipe and away; the lantern dims behind you
        if (end.t > 0.6 && Pp.x < 72.85) { Pp.x = Math.min(72.85, Pp.x + dt * 2.5); Pp.vy = 0; }
        else if (end.t > 0.6) { Pp.vy = Math.max(Pp.vy, -2.4); Pp.face = -1; }
        lanL.i = Math.max(0.05, lanL.i - dt * 0.08);
        for (const q of inner) q.m.emissiveIntensity = Math.max(0.1, q.m.emissiveIntensity - dt * 0.15);
        ct.lamp && (ct.lamp.i *= 1 - dt * 0.2);
      } else {
        if (end.carry && end.t < 1.6) {
          const u = end.t / 1.6;
          end.carry.position.set(Pp.x + 0.4 + (LX - Pp.x - 0.4) * u, Pp.y + 0.9 + (LY + 4 - Pp.y - 0.9) * u + Math.sin(u * Math.PI) * 1.5, 0.4 - 1.6 * u);
          if (end.kind === 'free') Pp.noTorch = true;
        } else if (end.carry) {
          end.carry.visible = false; end.carry = null; k.sfx.puzzle(); ctx.flash(LX, LY + 4); ctx.shake = 0.4;
          for (const q of inner) q.free = true;
        }
        if (end.t > 1.6) {
          lanL.i = Math.min(end.kind === 'secret' ? 6 : 4.5, lanL.i + dt * 2);
          if (Math.random() < dt * 12) ctx.particles?.burst(LX + (Math.random() - 0.5) * 4, LY + 6 + Math.random() * 3, 0.2, cols[(Math.random() * cols.length) | 0], 4, 2.5, 1.6, { gravity: -3, up: 3 });
          if (end.kind === 'secret' && Math.random() < dt * 8) ctx.particles?.burst(Pp.x, Pp.y + 1, 0.3, 0xffe0a0, 3, 1.5, 1.2, { gravity: -2, up: 1.5 });
        }
      }
    });


    k.cps([[2, 0], [20, 9], [46, 9]]);
    k.say(13.5, 'Light the ring on the lift to ride it up. It stops when the light leaves it.', 5);
    k.say(21, 'The great lantern. Every light the hotel ever took is inside, circling, trying to get out.', 6, { y0: 8 });
    k.say(64, 'The drainpipe goes down into the rain, and out. Or there is the lantern.', 5, { y0: 8 });
    k.hint(12, 20, 'Stand on the lift and keep your light on its brass ring. Look away to stop it level with the shelf for the spark.');
    k.hint(20, 76, 'Two ways out. Press E at the lantern to give it your light, or at the drainpipe to climb down alone.');
  },
  solution: (S) => base(S, [S.go(40), S.go(39.8), S.use(), S.wait(1)]),
  solutions: {
    leave: (S) => base(S, [S.go(71.8), S.use(), S.wait(1)]),
  },
};

function base(S, choice) {
  const lift = () => ctx.lv.flags.lift;
  const ring = () => { const r = lift().wake; return { x: r.x, y: r.y }; };
  return [
    S.torch(true), S.aimRel(2, -2.5), S.go(15.9), S.aimAt(ring), S.until(() => lift().s.y1 > 5.15, 12, 'lift to the shelf'),
    S.aimRel(3, -3), S.wait(0.5), S.go(15.3), S.jump(-1, { hold: 0.35 }), S.go(12.6), S.go(14.0), S.jump(1, { hold: 0.3 }), S.go(16),
    S.aimAt(ring), S.until(() => lift().p >= 1, 12, 'lift to the top'), S.aimRel(3, 0), S.go(20.4), S.cp(1),
    S.go(46.2), S.cp(2),
    S.go(55.2), S.jump(1, { hold: 0.25 }), S.go(56.6), S.jump(1, { hold: 0.3 }), S.go(58.1), S.jump(1, { hold: 0.4 }), S.go(60.6), S.go(54),
    ...choice,
  ];
}
