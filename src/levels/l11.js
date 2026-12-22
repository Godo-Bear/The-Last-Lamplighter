// Level 11 · The Flooded Basement · "Looking Glass"
// A projector's beam and three mirrors (light a mirror to flip it) to wake a
// crystal; then a fixed mirror that bends your own torch around a wall.
import * as THREE from 'three';
import { ctx } from '../ctx.js';
import { castBeam, beamHits, torchOn, hand } from '../light.js';

export default {
  id: 'l11', name: 'Looking Glass', area: 'basement', areaName: 'The Flooded Basement',
  len: 104, pre: 36, fog: 0x081214, fogDensity: 0.032, hemi: 0x6a9aa0, hemiI: 0.09, rim: 0x6a90a8,
  build(k, cp) {
    const { props, M, P, C, E, box, cyl, ball, group, torus, mesh } = k;
    const wall = P('#3c4a48', '#2a3634', 'brick', { stain: 12, peel: 3 });
    const stone = P('#4a4e4a', '#2e322e', 'stone');
    k.shell({ len: 104, wall, wainscot: P('#22302e', '#121a18', 'wainscot') });
    k.floor(-6, 110, stone);
    k.prelude(stone);
    k.water(-6, 110, -0.02, { deadly: false, color: 0x10282a });

    k.lamp(4, 6.5, { i: 0.55, c: 0xbfe0ff });
    k.lamp(30, 12, { i: 0.35, flicker: true });
    k.lamp(56, 11, { i: 0.4, c: 0xbfe0ff });
    k.lamp(80, 10, { i: 0.4, flicker: true });
    k.lamp(98, 8, { i: 0.65 });

    // beam drawing: a pool of thin glowing segments
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
    const segPool = [];
    const seg = (i) => {
      if (!segPool[i]) { const m = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6, 1, true), beamMat, 0, 0, 0.2, undefined, false); segPool[i] = m; }
      return segPool[i];
    };
    const up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
    const drawSeg = (i, x0, y0, x1, y1) => {
      const m = seg(i); const L = Math.hypot(x1 - x0, y1 - y0);
      m.visible = true; m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.2); m.scale.set(1, L, 1);
      m.quaternion.setFromUnitVectors(up, tmp.set(x1 - x0, y1 - y0, 0).normalize());
    };
    const reflect = (dx, dy, th) => { const mx = Math.cos(th), my = Math.sin(th), d = dx * mx + dy * my; return [2 * d * mx - dx, 2 * d * my - dy]; };

    // ---- 0-16
    k.note(6, 0, 'mirror');
    props.pipe(0, 104, 11.5, -1.6);

    // ---- 16-40: the projector, three mirrors and the crystal
    k.block(17.6, 20.4, 0, 1.6, stone, { d: 2.4 });
    const proj = group(19.6, 2.2, 0);
    k.solid(19.0, 20.1, 1.6, 2.65); // the projector is solid: climb over it
    cyl(0.4, 0.3, 1.2, M.brass, 0, 0, 0, proj, 14).rotation.z = Math.PI / 2;
    const lensP = mesh(new THREE.CircleGeometry(0.32, 16), E(0xdff0ff, 2), 0.61, 0, 0, proj, false); lensP.rotation.y = Math.PI / 2;
    k.practical(20.3, 2.2, 0.5, 0.6, 0xcfe8ff);
    const SL = '/', BS = '\\';
    const mirrorDefs = [{ x: 28, y: 2.2, st: BS, want: SL }, { x: 28, y: 7, st: SL, want: BS }, { x: 23, y: 7, st: SL, want: BS }];
    const mirrors = mirrorDefs.map((m, i) => {
      const g = group(m.x, m.y, -0.1);
      const pane = group(0, 0, 0, g);
      box(0.12, 1.3, 0.9, M.brass, 0, 0, 0, pane);
      box(0.13, 1.15, 0.75, new THREE.MeshStandardMaterial({ color: 0xcfe0e8, roughness: 0.05, metalness: 1 }), 0.01, 0, 0, pane);
      if (m.y > 3) box(0.15, 0.15, 1.6, M.iron, 0, 0, -0.9, g); else cyl(0.07, 0.07, m.y, M.iron, 0, -m.y / 2, 0, g, 6);
      const l = k.wake(m.x, m.y, { r: 0.5, up: 4, down: 1.2 });
      const o = { ...m, g, pane, l, was: false, th: 0 };
      o.th = o.st === SL ? Math.PI / 4 : (3 * Math.PI) / 4;
      return o;
    });
    k.flag('mirrors', mirrors);
    const crystal = group(23, 10.6, -0.2);
    const cm = E(0x9fd8ff, 0.4);
    const cr = k.cone(0.4, 1.1, cm, 0, 0, 0, crystal, 6); k.cone(0.4, 0.6, cm, 0, -0.85, 0, crystal, 6).rotation.z = Math.PI;
    k.practical(23, 10.6, 0, 0.4, 0x9fd8ff, { prio: 1 });
    const A = { hit: 0, solved: cp >= 2 };
    k.flag('A', A);
    const gateA = k.gate(38, 6, A.solved);
    k.block(38, 38.6, 6, 16, stone, { d: 3 });
    k.update((dt) => {
      // flip a mirror each time light first lands on it
      for (const m of mirrors) {
        const lit = m.l.amt >= 1;
        if (lit && !m.was && !A.solved) { m.st = m.st === SL ? BS : SL; k.sfx.click(m.x); }
        m.was = lit;
        const want = m.st === SL ? Math.PI / 4 : (3 * Math.PI) / 4;
        m.th += (want - m.th) * Math.min(1, dt * 10);
        m.pane.rotation.z = m.th - Math.PI / 2;
      }
      // trace the projector beam
      let x = 20.25, y = 2.2, dx = 1, dy = 0, last = null, n = 0, hitT = false;
      for (; n < 6; n++) {
        const b = castBeam(ctx.lv, x, y, Math.atan2(dy, dx), 22);
        let best = null, bt = 1e9;
        for (const m of mirrors) { if (m === last) continue; const t = beamHits(b, m.x, m.y, 0.3); if (t != null && t < bt) { bt = t; best = m; } }
        const ct = beamHits(b, 23, 10.6, 0.55);
        if (ct != null && (!best || ct < bt)) { drawSeg(n, x, y, 23, 10.6); hitT = true; n++; break; }
        if (!best) { drawSeg(n, x, y, x + dx * b.len, y + dy * b.len); n++; break; }
        drawSeg(n, x, y, best.x, best.y);
        [dx, dy] = reflect(dx, dy, best.st === SL ? Math.PI / 4 : (3 * Math.PI) / 4);
        x = best.x; y = best.y; last = best;
      }
      for (let i = n; i < segPool.length; i++) if (segPool[i] && i < 6) segPool[i].visible = false;
      A.hit = hitT ? Math.min(1, A.hit + dt * 1.5) : Math.max(0, A.hit - dt);
      cm.emissiveIntensity = 0.4 + A.hit * 3;
      crystal.rotation.y += dt * (0.3 + A.hit * 3);
      if (A.hit >= 1 && !A.solved) { A.solved = true; gateA.open = true; k.sfx.puzzle(); ctx.flash(23, 10.6); ctx.progress?.(); }
    });
    k.shelf(29.6, 33.4, 4.7, M.wood, { d: 1.6 });
    k.block(32, 33.4, 0, 2.6, stone, { d: 1.6 });
    k.spark(32.4, 5.4, 1);

    // ---- 44-76: bend your own light around the wall
    const MA = { x: 61, y: 9, th: (33 * Math.PI) / 180 };
    const mg = group(MA.x, MA.y, -0.1);
    const pa = group(0, 0, 0, mg); pa.rotation.z = MA.th - Math.PI / 2;
    box(0.12, 1.5, 0.9, M.brass, 0, 0, 0, pa);
    box(0.13, 1.35, 0.75, new THREE.MeshStandardMaterial({ color: 0xcfe0e8, roughness: 0.05, metalness: 1 }), 0.01, 0, 0, pa);
    box(0.15, 0.15, 1.6, M.iron, 0, 0, -0.9, mg);
    const ring = { x: 70, y: 8.6 };
    const rm = E(0xffc46a, 0.4);
    torus(0.55, 0.08, rm, ring.x, ring.y, 0, undefined, Math.PI * 2, 8, 24);
    const B = { amt: 0, solved: cp >= 3 };
    k.flag('B', B);
    k.block(64.4, 65.6, 4.5, 8.4, stone, { d: 3 });
    const gateB = k.gate(64.7, 4.5, B.solved);
    k.update((dt) => {
      const P = ctx.P; let lit = false;
      const s6 = seg(6), s7 = seg(7); s6.visible = false; s7.visible = false;
      if (torchOn(P) && !B.solved) {
        const h = hand(P);
        const b = castBeam(ctx.lv, h.x, h.y, Math.atan2(P.dir.y, P.dir.x), 12.5);
        if (beamHits(b, MA.x, MA.y, 0.45) != null) {
          const [rx, ry] = reflect(P.dir.x, P.dir.y, MA.th);
          const b2 = castBeam(ctx.lv, MA.x, MA.y, Math.atan2(ry, rx), 14);
          drawSeg(7, MA.x, MA.y, MA.x + rx * b2.len, MA.y + ry * b2.len);
          lit = beamHits(b2, ring.x, ring.y, 0.65) != null;
        }
      }
      B.amt = lit ? Math.min(1, B.amt + dt * 2) : Math.max(0, B.amt - dt * 0.8);
      rm.emissiveIntensity = 0.4 + B.amt * 2.5;
      if (B.amt >= 1 && !B.solved) { B.solved = true; gateB.open = true; k.sfx.puzzle(); ctx.flash(ring.x, ring.y); ctx.progress?.(); }
    });
    k.block(67, 69, 0, 2.4, stone, { d: 2 });
    k.block(69.4, 71, 0, 4.2, stone, { d: 2 });
    k.shelf(71.2, 75, 6.0, M.wood, { d: 1.6 });
    k.spark(73.6, 6.8, 2);

    // ---- 76-104
    props.washer(86, 0, -4.4, 4, 4.4);
    k.exit(99, 0);

    props.fgPost(14, 5.5); props.fgPost(46, 5.5); props.fgPost(82, 5.5);
    props.wallDecor(2, 102, 7.5, -6.3, ['crack', 'frame', 'crack']);

    k.cps([[2, 0], [15, 0], [42, 0], [77, 0]]);
    k.say(16, 'A projector, three mirrors and a crystal. Light a mirror to flip it.', 6);
    k.say(44, 'Something glows behind that wall. Bounce your own light off the high mirror.', 6);
    k.hint(16, 40, 'Flip every mirror once: the beam should go up from the low mirror, left from the high one, then up into the crystal.');
    k.hint(44, 66, 'Stand a few steps from the wall and aim at the centre of the high mirror. Watch where the reflected beam goes and shuffle until it hits the ring.');
  },
  solution: (S) => {
    const f = () => ctx.lv.flags;
    const flip = (i) => [S.aim(f().mirrors ? [28, 28, 23][i] : 0, [2.2, 7, 7][i]), S.until(() => f().mirrors[i].st === f().mirrors[i].want, 4, `mirror ${i}`), S.aim(25.5, -3), S.wait(1.0)];
    return [
      S.go(14.4), S.go(15.2), S.cp(1), S.torch(true),
      S.go(25.5), S.aim(25.5, -3), S.wait(0.5),
      ...flip(0), ...flip(1), ...flip(2),
      S.until(() => f().A.solved, 4, 'crystal'), S.go(31), S.jump(1, { hold: 0.3 }), S.go(32.6), S.jump(0, { hold: 0.4 }), S.wait(0.6),
      S.go(41.8), S.go(42.2), S.cp(2), S.torch(true),
      S.go(57.7), S.aim(61, 9), S.until(() => f().B.solved, 3, 'ring'),
      S.wait(1), S.go(66.4), S.jump(1, { hold: 0.3 }), S.go(68.4), S.jump(1, { hold: 0.3 }), S.go(70.6), S.jump(1, { hold: 0.3 }), S.go(73.6), S.go(76.4), S.go(77.2), S.cp(3), S.torch(true), S.go(99.4),
    ];
  },
};
