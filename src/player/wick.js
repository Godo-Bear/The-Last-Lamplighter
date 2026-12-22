// Wick: a small boy, built after the character sheet: a newsboy cap with brass
// goggles, messy dark hair, a freckled face, a mustard scarf, a patched green
// jacket with a satchel, rope and hook and a pocket watch, fingerless gloves,
// rolled shorts and laced boots. Jointed knees and elbows, animated
// procedurally: breathing, idle fidgets, walk / run / creep, jump squash,
// ledge climb, push / pull, a scared pose, and a satchel, hook and scarf that swing.
import * as THREE from 'three';
import { box, cyl, ball, cone, torus, lathe, group, mesh, capsule } from '../engine/mesh.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { C, E, mat } from '../engine/materials.js';
import { paint } from '../engine/textures.js';
import { glowSprite, glowSpriteOwn } from '../engine/fx.js';
import { clamp, lerp, damp, sin, cos, PI, abs, atan2, vrand, min, max } from '../util.js';

// The face is painted onto the skull: soft blush, freckles over the nose and
// cheeks, a couple of soot smudges. Canvas x maps to azimuth, y to elevation.
let faceTex = null;
function faceTexture() {
  if (faceTex) return faceTex;
  const W = 1024, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const at = (az, el) => [(0.5 - az / (2 * Math.PI)) * W, (0.5 - el / Math.PI) * H];
  g.fillStyle = '#e6b496'; g.fillRect(0, 0, W, H);
  const blot = (az, el, rx, ry, rgba0, rgba1 = 'rgba(0,0,0,0)') => {
    const [x, y] = at(az, el);
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const q = g.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, rgba0); q.addColorStop(1, rgba1);
    g.fillStyle = q; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
  };
  // gentle shading: cooler under the jaw, warmer cheeks and nose tip
  blot(0, -1.2, 520, 140, 'rgba(150,90,70,.35)');
  for (const q of [-1, 1]) blot(q * 0.5, -0.3, 58, 44, 'rgba(225,120,100,.55)');
  blot(0, -0.16, 26, 22, 'rgba(225,130,110,.35)');
  // freckles
  let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 46; i++) {
    const q = i % 2 ? 1 : -1, az = q * (0.1 + r() * 0.5), el = -0.06 - r() * 0.26 - Math.abs(az) * 0.05;
    const [x, y] = at(az, el);
    g.fillStyle = `rgba(${150 + r() * 30 | 0},${90 + r() * 20 | 0},${60 + r() * 15 | 0},${0.45 + r() * 0.35})`;
    g.beginPath(); g.ellipse(x, y, 1.6 + r() * 1.6, 1.4 + r() * 1.4, r() * 3, 0, Math.PI * 2); g.fill();
  }
  // soot smudges
  blot(0.62, -0.3, 30, 16, 'rgba(90,72,60,.4)');
  blot(-0.75, -0.05, 22, 12, 'rgba(90,72,60,.28)');
  blot(0.15, 0.32, 26, 10, 'rgba(90,72,60,.22)');
  faceTex = new THREE.CanvasTexture(cv);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;
  return faceTex;
}

export function createWick(scene) {
  const g = new THREE.Group();
  scene.add(g);
  g.scale.setScalar(0.88);
  const b = group(0, 0, 0, g); // body pivot (squash and stretch from the feet)
  // ---- materials, matched to the character sheet
  const jacketM = mat({ map: paint('#4a6a56', '#3a5444', 'weave', { stain: 3, grime: 22 }), rough: 0.95, bump: 0.4 });
  const jacketD = mat({ color: 0x324a3c, rough: 0.95 });
  const patchMs = [
    mat({ map: paint('#8a8c60', '#6a6c46', 'weave', { grime: 14 }), rough: 1 }),
    mat({ map: paint('#9a7c54', '#7a603e', 'weave', { grime: 14 }), rough: 1 }),
    mat({ map: paint('#5c7a5e', '#4a6448', 'weave', { grime: 14 }), rough: 1 }),
    mat({ map: paint('#7c7656', '#5e5a40', 'check', { grime: 14 }), rough: 1 }),
  ];
  const stitchM = C(0x2a2418, 1);
  const leatherM = mat({ color: 0x74482a, rough: 0.55 });
  const leatherD = mat({ color: 0x4e301b, rough: 0.65 });
  const brass = C(0xb89048, 0.32, 0.85);
  const ironM = C(0x3e3e3c, 0.45, 0.8);
  const bootM = mat({ color: 0x6e4428, rough: 0.5 });
  const bootD = mat({ color: 0x4a2c18, rough: 0.6 });
  const soleM = C(0x1c1612, 0.85);
  const shortsM = mat({ map: paint('#3a3733', '#2c2a27', 'weave', { grime: 24 }), rough: 1, bump: 0.3 });
  const sockM = mat({ map: paint('#7f7c66', '#5f5c4a', 'stripe', { grime: 10 }), rough: 1 });
  const skinM = mat({ color: 0xe6b496, rough: 0.62 });
  const cheekM = mat({ color: 0xe9a68c, rough: 0.62 });
  const gloveM = mat({ map: paint('#77744e', '#5c5a3c', 'weave', { grime: 12 }), rough: 1 });
  const scarfM = mat({ map: paint('#b48e30', '#8e6c1c', 'weave', { grime: 14 }), rough: 1 });
  const hairM = mat({ color: 0x271d16, rough: 0.65 });
  const capM = mat({ map: paint('#6e5e42', '#5a4c34', 'weave', { stain: 2, grime: 22 }), rough: 0.95 });
  const capD = mat({ color: 0x4a3e2a, rough: 0.9 });
  const ropeM = mat({ map: paint('#a89062', '#7a6440', 'stripe', { grime: 8 }), rough: 1 });

  // ---- helpers to put things exactly on a surface
  const coatProfile = [[0.205, 0], [0.212, 0.04], [0.2, 0.18], [0.186, 0.32], [0.178, 0.42], [0.148, 0.51], [0.1, 0.565], [0.06, 0.58]];
  const COAT_SX = 0.84; // a child's body is wider than it is deep
  const coatR = (y) => {
    for (let i = 1; i < coatProfile.length; i++) {
      const [r1, y1] = coatProfile[i], [r0, y0] = coatProfile[i - 1];
      if (y <= y1) return lerp(r0, r1, (y - y0) / (y1 - y0));
    }
    return coatProfile[coatProfile.length - 1][0];
  };
  // a point on the coat at angle a (0 = front, +PI/2 = his right side, PI = back) and height y
  const coatPt = (a, y, off = 0) => { const r = coatR(y) + off; return new THREE.Vector3(Math.cos(a) * r * COAT_SX, y, Math.sin(a) * r); };
  const coatN = (a) => new THREE.Vector3(Math.cos(a) / COAT_SX, 0, Math.sin(a)).normalize();
  // a group sitting on the coat surface, +x pointing outward
  const onCoat = (a, y, off = 0) => {
    const gp = group(0, 0, 0, torso);
    gp.position.copy(coatPt(a, y, off));
    const n = coatN(a);
    const slope = Math.atan2(coatR(y - 0.02) - coatR(y + 0.02), 0.04);
    gp.rotation.set(0, Math.atan2(-n.z, n.x), slope, 'YXZ');
    return gp;
  };
  // a strap that hugs the coat along a list of [angle, height] points
  const strapAlong = (pts, w, t, m, off = 0.012) => {
    for (let i = 1; i < pts.length; i++) {
      const p0 = coatPt(pts[i - 1][0], pts[i - 1][1], off), p1 = coatPt(pts[i][0], pts[i][1], off);
      const dir = p1.clone().sub(p0), len = dir.length(); dir.normalize();
      const n = coatN((pts[i - 1][0] + pts[i][0]) / 2);
      const xa = new THREE.Vector3().crossVectors(dir, n).normalize();
      const za = new THREE.Vector3().crossVectors(xa, dir).normalize();
      const s = box(w, len + t * 2, t, m, 0, 0, 0, torso);
      s.matrixAutoUpdate = true;
      s.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xa, dir, za));
      s.position.copy(p0).add(p1).multiplyScalar(0.5);
    }
  };
  const HEAD = [0.19, 0.2, 0.182];
  // a point on the skull at azimuth az (0 = forward, + = his right) and elevation el
  const headPt = (az, el, off = 0) => {
    const d = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    const k = 1 / Math.sqrt((d.x / HEAD[0]) ** 2 + (d.y / HEAD[1]) ** 2 + (d.z / HEAD[2]) ** 2);
    return d.multiplyScalar(k + off);
  };
  const onHead = (az, el, off = 0) => {
    const gp = group(0, 0, 0, head);
    gp.position.copy(headPt(az, el, off));
    gp.rotation.set(0, -az, el, 'YXZ');
    return gp;
  };

  // ---- legs: baggy patched shorts with rolled cuffs, bunched socks, laced boots
  const legs = [-0.095, 0.095].map((z, i) => {
    const hip = group(0, 0.44, z, b);
    cyl(0.088, 0.082, 0.2, shortsM, 0, -0.08, 0, hip, 14);
    ball(0.088, shortsM, 0, 0.01, 0, hip, 12, 8);
    const cuffR = torus(0.08, 0.02, shortsM, 0, -0.175, 0, hip, PI * 2, 6, 16); cuffR.rotation.x = PI / 2;
    if (i) { const pt = box(0.07, 0.07, 0.008, patchMs[1], 0.01, -0.09, 0.083, hip); pt.rotation.z = 0.15; }
    else { const pt = box(0.06, 0.06, 0.008, patchMs[0], 0.03, -0.1, -0.082, hip); pt.rotation.z = -0.2; }
    const knee = group(0, -0.17, 0, hip);
    cyl(0.044, 0.042, 0.2, sockM, 0, -0.09, 0, knee, 10);
    const bunch = torus(0.045, 0.014, sockM, 0, -0.07, 0, knee, PI * 2, 5, 12); bunch.rotation.x = PI / 2;
    const boot = group(0, -0.2, 0, knee);
    cyl(0.068, 0.06, 0.15, bootM, 0, 0.04, 0, boot, 14);                      // shaft, a little flared
    const collarB = torus(0.066, 0.012, bootD, 0, 0.115, 0, boot, PI * 2, 5, 14); collarB.rotation.x = PI / 2;
    const foot = ball(0.07, bootM, 0.045, -0.03, 0, boot, 14, 10); foot.scale.set(1.7, 0.78, 1.05); // round toe
    const toeCap = ball(0.05, bootD, 0.1, -0.035, 0, boot, 10, 8); toeCap.scale.set(1, 0.7, 1.15);
    const sole = cyl(0.075, 0.075, 0.032, soleM, 0.045, -0.08, 0, boot, 14); sole.scale.set(1.7, 1, 1.08);
    const heel = box(0.07, 0.035, 0.11, soleM, -0.035, -0.08, 0, boot);
    // laces criss-crossing up the front, brass eyelets
    for (let k = 0; k < 4; k++) {
      const ly = -0.01 + k * 0.035;
      for (const q of [-1, 1]) { const l = box(0.006, 0.006, 0.07, ropeM, 0.064, ly, 0, boot); l.rotation.x = q * 0.55; }
      for (const q of [-1, 1]) ball(0.007, brass, 0.062, ly, q * 0.028, boot, 5, 4);
    }
    return { hip, knee, boot };
  });

  // ---- the jacket: hip length, patched, toggled, a size too big
  const torso = group(0, 0.38, 0, b);
  const coat = lathe(coatProfile, jacketM, 0, 0, 0, torso, 32); coat.scale.x = COAT_SX;
  const hem = cyl(coatR(0.02) + 0.004, coatR(0) + 0.006, 0.04, jacketD, 0, 0.02, 0, torso, 32); hem.scale.x = COAT_SX;
  // front opening seam and wooden toggles on cord loops
  strapAlong([[0, 0.02], [0, 0.5]], 0.008, 0.004, jacketD, 0.002);
  for (let i = 0; i < 3; i++) {
    const tg = onCoat(0, 0.16 + i * 0.11, 0.012);
    const peg = cyl(0.011, 0.011, 0.07, leatherD, 0.006, 0, 0, tg, 6); peg.rotation.x = PI / 2;
    const loop = torus(0.018, 0.004, stitchM, -0.002, 0, 0.03, tg, PI * 2, 4, 8); loop.rotation.y = PI / 2;
  }
  // patches, each with a stitched border
  const patch = (a, y, w, h, m, rot = 0) => {
    const gp = onCoat(a, y, 0.003);
    const pg = group(0, 0, 0, gp); pg.rotation.x = rot;
    box(0.006, h, w, m, 0, 0, 0, pg);
    for (const q of [-1, 1]) { box(0.008, 0.004, w, stitchM, 0.001, q * h / 2, 0, pg); box(0.008, h, 0.004, stitchM, 0.001, 0, q * w / 2, pg); }
  };
  patch(0.55, 0.33, 0.075, 0.08, patchMs[0], 0.15);
  patch(-0.62, 0.13, 0.085, 0.07, patchMs[1], -0.1);
  patch(1.2, 0.27, 0.07, 0.09, patchMs[3], 0.08);
  patch(-1.5, 0.36, 0.08, 0.08, patchMs[2], -0.12);
  patch(2.6, 0.12, 0.09, 0.08, patchMs[1], 0.1);
  patch(3.5, 0.32, 0.08, 0.075, patchMs[0], -0.06);
  patch(-2.5, 0.22, 0.07, 0.085, patchMs[3], 0.2);
  // pockets with flaps
  for (const q of [-1, 1]) {
    const pk = onCoat(q * 0.75, 0.11, 0.004);
    box(0.008, 0.07, 0.09, jacketD, 0, 0, 0, pk);
    box(0.012, 0.025, 0.095, jacketM, 0.003, 0.035, 0, pk);
  }
  // belt round the waist (shows at the back) and leather shoulder yoke
  const belt = cyl(coatR(0.2) + 0.006, coatR(0.2) + 0.006, 0.032, leatherM, 0, 0.2, 0, torso, 32); belt.scale.x = COAT_SX;
  const bk = onCoat(PI, 0.2, 0.012); box(0.006, 0.04, 0.035, brass, 0, 0, 0, bk);
  for (const q of [-1, 1]) { const sp = ball(0.08, leatherD, -0.01, 0.49, q * 0.115, torso, 12, 8); sp.scale.set(1.15, 0.28, 0.9); }
  // the satchel strap from his right shoulder to his left hip, and the rope's sling the other way
  strapAlong([[0.9, 0.53], [0.45, 0.44], [0.0, 0.33], [-0.55, 0.22], [-1.1, 0.13], [-1.5, 0.09]], 0.032, 0.008, leatherM);
  strapAlong([[2.3, 0.5], [2.9, 0.4], [3.6, 0.28], [4.3, 0.18], [4.75, 0.13]], 0.032, 0.008, leatherM);
  strapAlong([[-0.9, 0.53], [-0.4, 0.42], [0.25, 0.3], [0.85, 0.2], [1.3, 0.13]], 0.016, 0.014, ropeM, 0.02);
  // the satchel: rounded leather bag on his left hip, flap and two buckles
  const satchel = group(0, 0, 0, torso);
  satchel.position.copy(coatPt(-1.6, 0.1, 0.05));
  const bag = mesh(new RoundedBoxGeometry(0.24, 0.18, 0.08, 3, 0.028), leatherM, 0, -0.08, 0, satchel);
  const flap = mesh(new RoundedBoxGeometry(0.245, 0.11, 0.088, 3, 0.028), leatherD, 0, -0.03, -0.004, satchel);
  for (const q of [-1, 1]) {
    box(0.018, 0.07, 0.006, leatherD, q * 0.055, -0.07, -0.042, satchel);
    box(0.022, 0.016, 0.008, brass, q * 0.055, -0.1, -0.044, satchel);
  }
  // coiled rope and its iron hook on his right hip
  const ropeG = group(0, 0, 0, torso); ropeG.position.copy(coatPt(1.45, 0.11, 0.035)); ropeG.rotation.y = -0.15;
  for (let k = 0; k < 3; k++) torus(0.072 - k * 0.004, 0.015, ropeM, 0.01 * k, -0.01 * k, k * 0.012, ropeG, PI * 2, 6, 18);
  const hookG = group(0.0, -0.07, 0.04, ropeG);
  cyl(0.008, 0.008, 0.14, ropeM, 0, -0.07, 0, hookG, 5);
  const hk = torus(0.032, 0.009, ironM, 0, -0.17, 0, hookG, PI * 1.35, 5, 12); hk.rotation.z = PI * 0.15;
  const hkTip = cone(0.012, 0.03, ironM, -0.03, -0.155, 0, hookG, 6); hkTip.rotation.z = 0.4;
  ball(0.014, ironM, 0, -0.14, 0, hookG, 6, 5);
  // pocket watch on a chain
  const wg = onCoat(0.42, 0.19, 0.012);
  const watch = cyl(0.033, 0.033, 0.014, brass, 0, 0, 0, wg, 16); watch.rotation.z = PI / 2;
  const dial = cyl(0.027, 0.027, 0.004, C(0xe8dfc4, 0.6), 0.008, 0, 0, wg, 16); dial.rotation.z = PI / 2;
  ball(0.008, brass, 0, 0.037, 0, wg, 6, 4);
  strapAlong([[0.42, 0.225], [0.2, 0.25], [0.0, 0.27]], 0.005, 0.005, brass, 0.014);
  // a little unlit lantern on the belt at the back
  const lan = group(0, 0, 0, torso); lan.position.copy(coatPt(PI + 0.75, 0.12, 0.05));
  cyl(0.032, 0.036, 0.075, mat({ color: 0x3a2a14, rough: 0.2, metal: 0.1, transparent: true, opacity: 0.85 }), 0, -0.04, 0, lan, 10);
  cyl(0.026, 0.04, 0.025, brass, 0, 0.007, 0, lan, 10);
  cyl(0.04, 0.04, 0.012, brass, 0, -0.082, 0, lan, 10);
  for (let k = 0; k < 4; k++) { const a = (k / 4) * PI * 2; box(0.005, 0.075, 0.005, brass, Math.cos(a) * 0.036, -0.04, Math.sin(a) * 0.036, lan); }
  torus(0.02, 0.004, brass, 0, 0.035, 0, lan, PI, 4, 10);

  // ---- head: a child's face, big brown eyes, freckles, messy dark hair,
  // a newsboy cap with brass goggles
  const neck = group(0, 0.6, 0, torso);
  cyl(0.05, 0.056, 0.09, skinM, 0, -0.02, 0, neck, 10);
  const head = group(0, 0.19, 0, neck);
  const faceM = new THREE.MeshStandardMaterial({ map: faceTexture(), roughness: 0.62 });
  const skull = mesh(new THREE.SphereGeometry(0.19, 40, 28), faceM, 0, 0, 0, head); skull.scale.set(HEAD[0] / 0.19, HEAD[1] / 0.19, HEAD[2] / 0.19);
  const nose = ball(0.018, mat({ color: 0xe6ae92, rough: 0.6 }), -0.003, 0, 0, onHead(0, -0.15), 12, 8); nose.scale.set(0.95, 1.15, 1.05);
  for (const q of [-1, 1]) { const eg = onHead(q * PI / 2, -0.05, 0.0); const ear = ball(0.036, skinM, 0.004, 0, 0, eg, 12, 8); ear.scale.set(0.55, 1, 0.72); ear.rotation.y = q * -0.3; }
  // eyes: almond whites, large brown irises, heavy upper lids
  const whiteM = C(0xf0e8da, 0.45), irisM = mat({ color: 0x4a2c18, rough: 0.25 }), pupilM = C(0x0c0806, 0.2);
  const eyeM = E(0xffe4b8, 0.35);
  const lids = [];
  const eyes = [-1, 1].map((q) => {
    const eg = onHead(q * 0.36, 0.03, -0.012);
    const e = group(0, 0, 0, eg);
    const w = ball(0.043, whiteM, 0, 0, 0, e, 14, 10); w.scale.set(0.45, 0.85, 1.05);
    const ir = ball(0.03, irisM, 0.011, -0.002, 0, e, 12, 10); ir.scale.set(0.38, 1, 1);
    const pu = ball(0.015, pupilM, 0.017, -0.002, 0, e, 8, 6); pu.scale.set(0.3, 1, 1);
    const hl = ball(0.007, eyeM, 0.022, 0.012, q * -0.007, e, 6, 4); hl.castShadow = false;
    const lash = torus(0.04, 0.0042, hairM, 0.012, 0, 0, e, PI * 0.78, 4, 12); lash.rotation.set(0, PI / 2, PI * 0.11); lash.scale.set(1, 0.9, 1);
    const lid = ball(0.045, skinM, -0.002, 0.0, 0, eg, 14, 8); lid.scale.set(0.5, 0.5, 1.12);
    lid.position.y = 0.016; lids.push(lid);
    return e;
  });
  const eyeGlow = [-1, 1].map((q) => { const s = glowSpriteOwn(0xffc070, 0.1, 0.1); s.position.copy(headPt(q * 0.37, 0.02, 0.02)); head.add(s); return s; });
  const brows = [-1, 1].map((q) => { const bg = onHead(q * 0.36, 0.215, 0.002); const br = capsule(0.0075, 0.05, hairM, 0, 0, 0, bg); br.rotation.x = PI / 2 + q * 0.14; br.scale.set(0.8, 1, 1); return br; });
  const mouthG = onHead(0, -0.4, 0.002);
  const mouth = torus(0.05, 0.004, C(0x94584a, 0.7), 0, 0.045, 0, mouthG, PI * 0.28, 4, 10); mouth.rotation.set(0, PI / 2, -PI / 2 - PI * 0.14);
  // hair: a shell over the top and back, sideburns, a messy nape, a fringe under the peak
  const shell = ball(0.196, hairM, -0.05, 0.035, 0, head, 22, 14);
  // tufts sit on the hair shell itself, so they show: back, nape and above the ears
  const SC = new THREE.Vector3(-0.05, 0.035, 0), SR = 0.196;
  const onShell = (az, el, off = 0) => {
    const gp = group(0, 0, 0, head);
    gp.position.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).multiplyScalar(SR + off).add(SC);
    gp.rotation.set(0, -az, el, 'YXZ');
    return gp;
  };
  for (let row = 0; row < 4; row++) for (let i = 0; i < 10 - row; i++) {
    const az = PI * (0.5 + row * 0.03) + (i / (9 - row)) * PI * (1 - row * 0.06), el = -0.62 + row * 0.24 - (i % 2) * 0.06;
    const tg = onShell(az, el, -0.012);
    const tuft = ball(0.03, hairM, 0, 0, 0, tg, 8, 6); tuft.scale.set(0.55, 1.5, 0.7);
    tuft.rotation.z = -0.55 + ((i + row) % 3) * 0.3; tuft.rotation.x = ((i * 7) % 5 - 2) * 0.15;
  }
  for (const q of [-1, 1]) {
    const tg = onHead(q * 1.3, 0.06, -0.014);
    const sb = ball(0.026, hairM, 0, 0, 0, tg, 8, 6); sb.scale.set(0.5, 1.6, 0.8); sb.rotation.x = q * 0.25;
  }
  for (let i = 0; i < 5; i++) {
    const az = -0.5 + i * 0.25, tg = onHead(az, 0.4 - (i % 2) * 0.04, -0.008);
    const fr = ball(0.034, hairM, 0, 0, 0, tg, 8, 6); fr.scale.set(0.55, 1.35, 0.85); fr.rotation.x = (i - 2) * 0.25;
  }
  // the cap
  const cap = group(0.0, 0.022, 0, head); cap.rotation.z = -0.06;
  const crown = ball(0.25, capM, -0.005, 0.115, 0, cap, 24, 14); crown.scale.set(1.0, 0.45, 0.98);
  const band = cyl(0.198, 0.202, 0.05, capD, 0, 0.09, 0, cap, 26); band.scale.set(HEAD[0] / 0.19 * 1.04, 1, 1);
  ball(0.022, capD, -0.005, 0.226, 0, cap, 8, 6);
  for (let i = 0; i < 8; i++) { const seam = box(0.004, 0.004, 0.24, capD, -0.005, 0.2, 0, cap); seam.rotation.y = (i * PI) / 8; seam.rotation.x = 0.0; }
  const peak = ball(0.15, capD, 0.165, 0.075, 0, cap, 16, 8); peak.scale.set(0.72, 0.1, 1.05);
  // brass goggles resting on the front of the cap, looking up and out
  const gog = group(0.215, 0.165, 0, cap); gog.rotation.z = 0.42;
  const glassM = mat({ color: 0x6f8a7e, rough: 0.05, metal: 0.5 });
  for (const q of [-1, 1]) {
    const lg = group(0, 0, q * 0.062, gog);
    const rim = torus(0.047, 0.014, brass, 0.012, 0, 0, lg, PI * 2, 6, 18); rim.rotation.y = PI / 2;
    const cupG = cyl(0.05, 0.044, 0.03, brass, -0.004, 0, 0, lg, 16); cupG.rotation.z = PI / 2;
    const gl = cyl(0.04, 0.04, 0.006, glassM, 0.016, 0, 0, lg, 16); gl.rotation.z = PI / 2;
    const glint = ball(0.008, E(0xffffff, 0.15), 0.02, 0.015, 0.012, lg, 5, 4); glint.castShadow = false;
  }
  box(0.016, 0.014, 0.03, leatherD, 0.004, 0, 0, gog); // bridge
  const gstrap = torus(0.236, 0.008, leatherD, 0, 0.13, 0, cap, PI * 2, 4, 32); gstrap.rotation.x = PI / 2; gstrap.scale.set(1.0, 0.98, 1);

  // ---- mustard scarf: two wraps, a knot at the front, short ends and a long tail behind
  cyl(0.11, 0.12, 0.06, jacketD, 0, 0.565, 0, torso, 18); // jacket collar under the scarf
  const wrap1 = torus(0.098, 0.046, scarfM, 0, 0.585, 0, torso, PI * 2, 10, 22); wrap1.rotation.x = PI / 2;
  const wrap2 = torus(0.09, 0.04, scarfM, 0.005, 0.63, 0, torso, PI * 2, 10, 22); wrap2.rotation.set(PI / 2 + 0.12, 0, 0.1);
  const knot = ball(0.042, scarfM, 0.1, 0.56, -0.05, torso, 10, 8); knot.scale.set(0.9, 1.1, 1);
  const fronts = [[-0.06, 0.05], [-0.1, 0.3]].map(([z, r]) => {
    const fg = group(0.125, 0.55, z, torso); fg.rotation.z = r; fg.rotation.x = 0.15;
    mesh(new RoundedBoxGeometry(0.03, 0.15, 0.052, 2, 0.012), scarfM, 0.005, -0.075, 0, fg);
    for (let k = 0; k < 3; k++) box(0.012, 0.03, 0.014, scarfM, 0.005, -0.16, -0.02 + k * 0.02, fg);
    return fg;
  });
  const tail = [];
  let parent = group(-0.12, 0.57, 0.03, torso);
  for (let i = 0; i < 4; i++) {
    const seg = group(0, i ? -0.068 : 0, 0, parent);
    mesh(new RoundedBoxGeometry(0.032, 0.092, 0.066 - i * 0.004, 2, 0.013), scarfM, 0, -0.04, 0, seg);
    if (i === 3) for (let k = 0; k < 3; k++) box(0.012, 0.035, 0.014, scarfM, 0, -0.09, -0.02 + k * 0.02, seg);
    tail.push(seg); parent = seg;
  }

  // ---- arms: sleeve, turned-back cuff with a button, fingerless knitted glove
  const mkHand = (par, x, y, z) => {
    const hand = ball(0.042, gloveM, x, y, z, par, 10, 8); hand.scale.set(0.85, 1.15, 1);
    for (let f = 0; f < 4; f++) { const fg = capsule(0.0095, 0.022, skinM, x, y - 0.05, z - 0.027 + f * 0.018, par); fg.rotation.z = 0.15; }
    const th = capsule(0.011, 0.02, skinM, x + 0.032, y - 0.012, z + 0.02, par); th.rotation.z = 0.7;
    return hand;
  };
  const mkArm = (par, x, y, z) => {
    const sh = group(x, y, z, par);
    capsule(0.056, 0.1, jacketM, 0, -0.07, 0, sh);
    const el = group(0, -0.15, 0, sh);
    capsule(0.051, 0.08, jacketM, 0, -0.06, 0, el);
    const elp = box(0.04, 0.05, 0.006, patchMs[1], -0.01, -0.02, -0.052, el);
    cyl(0.062, 0.058, 0.05, jacketD, 0, -0.12, 0, el, 12);
    ball(0.008, leatherD, 0.0, -0.12, -0.062, el, 5, 4);
    const hand = mkHand(el, 0, -0.17, 0);
    return { sh, el, hand };
  };
  const armL = mkArm(torso, 0.0, 0.5, -0.18);
  // torch arm lives in a world-aligned group so it can aim anywhere, even behind
  const armRoot = group(0, 0, 0, g);
  const arm = group(0.02, 0.84, 0.19, armRoot);
  const up = capsule(0.056, 0.1, jacketM, 0.07, 0, 0, arm); up.rotation.z = PI / 2;
  const elbow = group(0.15, 0, 0, arm);
  const fore = capsule(0.051, 0.08, jacketM, 0.06, 0, 0, elbow); fore.rotation.z = PI / 2;
  const cuffT = cyl(0.062, 0.058, 0.05, jacketD, 0.12, 0, 0, elbow, 12); cuffT.rotation.z = PI / 2;
  const mit = ball(0.046, gloveM, 0.17, 0, 0, elbow, 10, 8); mit.scale.set(1, 0.95, 0.9);
  for (let f = 0; f < 4; f++) { const fg = capsule(0.0095, 0.02, skinM, 0.19, 0.03 - f * 0.018, 0.035, elbow); fg.rotation.x = PI / 2; }
  // the brass torch, held in the glove
  const tBody = cyl(0.04, 0.04, 0.22, brass, 0.24, 0, 0, elbow, 12); tBody.rotation.z = PI / 2;
  const tHead = cyl(0.08, 0.048, 0.11, brass, 0.38, 0, 0, elbow, 14); tHead.rotation.z = -PI / 2;
  const band2 = torus(0.043, 0.01, C(0x5a3a1a, 0.6), 0.2, 0, 0, elbow); band2.rotation.y = PI / 2;
  const lensM = E(0xfff2cf, 0);
  const lens = mesh(new THREE.CircleGeometry(0.072, 16), lensM, 0.437, 0, 0, elbow, false); lens.rotation.y = PI / 2;
  const lensGlow = glowSpriteOwn(0xffe0a0, 0.8, 0.0); lensGlow.position.set(0.46, 0, 0); elbow.add(lensGlow);
  const torchParts = [tBody, tHead, band2, lens, lensGlow];

  // a faint halo so Wick is always findable in the dark, and a contact shadow
  const halo = glowSprite(0xffb46a, 2.2, 0.15); halo.position.set(0, 0.7, -0.3); g.add(halo);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.36, 18), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }));
  blob.rotation.x = -PI / 2; blob.position.y = 0.01; g.add(blob);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  blob.castShadow = false; lens.castShadow = false;

  const st = { sq: 1, wasGround: true, idleT: 0, idleAnim: null, idleAnimT: 0, blinkT: 2, blink: 1, tipA: 0.8, tipV: 0, tailA: [0, 0, 0, 0], tailV: [0, 0, 0, 0], phase: 0, fearS: 0, hug: 0, look: 0, shiver: 0, sway: 0, swayV: 0 };

  function pose(P, dt, ctx) {
    g.visible = !ctx.hidden;
    g.position.set(P.x, P.y, 0);
    const t = ctx.t;
    b.rotation.y = lerp(b.rotation.y, P.face > 0 ? -0.42 : PI + 0.42, min(1, dt * 12));
    const speed = abs(P.vx), run = min(1, speed / 3.6), sprint = clamp((speed - 3.8) / 1.8, 0, 1);
    const moving = P.ground && speed > 0.25;
    st.fearS = damp(st.fearS, ctx.fear || 0, 4, dt);
    const fear = st.fearS;

    // idle fidgets after standing still for a while
    if (!moving && P.ground && !P.duck && !P.push) {
      st.idleT += dt;
      if (!st.idleAnim && st.idleT > 3.5) { st.idleAnim = ['look', 'shiver', 'hug', 'look', 'rub'][Math.floor(vrand() * 5)]; st.idleAnimT = 0; }
    } else { st.idleT = 0; st.idleAnim = null; }
    if (st.idleAnim) { st.idleAnimT += dt; if (st.idleAnimT > 3) { st.idleAnim = null; st.idleT = 0.5; } }
    const ia = st.idleAnim, iaT = st.idleAnimT, iaK = ia ? Math.sin(min(1, iaT / 3) * PI) : 0;
    st.hug = damp(st.hug, ia === 'hug' ? 1 : 0, 5, dt);
    st.look = ia === 'look' ? Math.sin(iaT * 2.1) * iaK : damp(st.look, 0, 5, dt);
    st.shiver = damp(st.shiver, ia === 'shiver' || fear > 0.45 ? 1 : 0, 6, dt);
    const rub = ia === 'rub' ? iaK : 0;

    // ---- gait: feet are placed by two-bone IK so they plant on the ground
    const cad = 1.05 + speed * 0.28;                     // strides per second
    st.phase += dt * (moving ? PI * 2 * cad : 0);
    const ph = st.phase;
    const fw = Math.sign(P.vx) === P.face || !moving ? 1 : -1;
    const duty = P.duck ? 0.62 : 0.56 - sprint * 0.2;       // share of the cycle a foot is on the ground
    const S = min(0.62, (speed * duty) / cad);              // how far the foot travels under the body
    const lift = P.duck ? 0.05 : 0.07 + sprint * 0.07;
    const hipY = torso.position.y + 0.06;
    const L1 = 0.17, L2 = 0.2, ANK = 0.096;
    legs.forEach((l, i) => {
      let hipA, kneeA, pitch = 0;
      if (P.ground && !P.climb) {
        let fx, fy = 0;
        if (moving) {
          const p = (ph + i * PI) % (PI * 2), split = PI * 2 * duty;
          if (p < split) fx = S * (0.5 - p / split);
          else { const k = (p - split) / (PI * 2 - split); fx = S * (-0.5 + (1 - Math.cos(k * PI)) / 2); fy = lift * Math.sin(k * PI); pitch = Math.sin(k * PI) * 0.35; }
          fx = fx * fw + 0.02;
        } else fx = (i ? 0.045 : -0.03) + (P.duck ? 0.04 : 0) + (P.push ? (P.pulling ? 0.08 : -0.12) * (i ? 1 : 0.4) : 0);
        const tx = fx, ty = ANK + fy - hipY;
        const d = clamp(Math.hypot(tx, ty), 0.05, L1 + L2 - 0.002);
        const alpha = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
        const beta = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
        hipA = atan2(tx, -ty) + alpha;
        kneeA = -(PI - beta);
      } else if (P.climb) { hipA = i ? 1.2 : 0.2; kneeA = i ? -1.6 : -0.4; }
      else if (P.vy > 0) { hipA = i ? 0.95 : -0.25; kneeA = i ? -1.35 : -0.35; pitch = 0.2; }
      else { hipA = i ? 0.55 : 0.1; kneeA = -0.55; pitch = -0.15; }
      const k = P.ground ? 30 : 16;
      l.hip.rotation.z = damp(l.hip.rotation.z, hipA, k, dt);
      l.knee.rotation.z = damp(l.knee.rotation.z, kneeA, k, dt);
      l.boot.rotation.z = -(l.hip.rotation.z + l.knee.rotation.z) + pitch;
    });
    // squash and stretch
    if (P.ground && !st.wasGround) st.sq = clamp(0.95 - ctx.landSpeed * 0.02, 0.7, 0.93);
    st.wasGround = !!P.ground;
    const air = P.ground ? 1 : 1 + clamp(P.vy, -5, 9) * 0.013;
    st.sq = damp(st.sq, P.ground ? 1 : air, 12, dt);
    const breathe = 1 + sin(t * (2.2 + fear * 3)) * 0.012;
    const crouch = P.duck ? 0.78 : 1;
    b.scale.y = damp(b.scale.y, st.sq * breathe, 20, dt);
    b.scale.x = b.scale.z = 1 + (1 - st.sq) * 0.45;
    // body bob, crouch height and lean
    const bob = moving ? (0.5 - 0.5 * Math.cos(ph * 2)) * (P.duck ? 0.012 : 0.022 + sprint * 0.025) : 0;
    torso.position.y = damp(torso.position.y, (P.duck ? 0.24 : 0.38 - fear * 0.035) + bob, 16, dt);
    legs.forEach((l) => { l.hip.position.y = torso.position.y + 0.06; });
    let lean = -run * 0.1 * fw - sprint * 0.14 - (P.duck ? 0.42 : 0);
    if (P.push) lean = P.pulling ? 0.3 : -0.35;
    if (P.climb) lean = -0.5 + P.climb.t * 0.5;
    if (!P.ground && !P.climb) lean = -clamp(P.vy * 0.02, -0.15, 0.15) - run * 0.1;
    torso.rotation.z = damp(torso.rotation.z, lean - fear * 0.14, 10, dt);
    // weight shift when idle, little twist with each step
    torso.rotation.y = moving ? sin(ph) * 0.12 * run : sin(t * 0.7) * 0.04;
    torso.position.x = st.shiver ? sin(t * 70) * 0.01 * st.shiver : sin(t * 0.7) * 0.01;

    // ---- head: follows the aim, looks around, tucks down when afraid
    head.rotation.z = damp(head.rotation.z, clamp(P.dir.y * 0.4, -0.3, 0.4) - fear * 0.22 + sin(t * 1.7) * 0.02 + bob * 0.8, 8, dt);
    head.rotation.y = st.look * 0.9 + (moving ? sin(ph) * 0.05 : 0);
    head.position.y = 0.2 - st.hug * 0.03;
    neck.rotation.z = -torso.rotation.z * 0.5;

    // satchel, hook and scarf: springs pushed by movement
    const drive = -P.vx * P.face * 0.07 + P.vy * 0.03;
    st.tipV += ((0.8 + drive * 2 + sin(t * 1.3) * 0.05 + bob * 3) - st.tipA) * 55 * dt; st.tipV *= 1 - 7 * dt; st.tipA += st.tipV * dt;
    satchel.rotation.z = (st.tipA - 0.8) * 0.5;
    hookG.rotation.z = (st.tipA - 0.8) * 1.4 + sin(t * 2.3) * 0.05;
    for (let i = 0; i < 4; i++) {
      // hangs down his back at rest; streams out behind when he runs or falls
      const want = -(run * (0.3 + sprint * 0.75) + clamp(-P.vy * 0.06, -0.3, 0.5)) * (i ? 0.3 : 1) + sin(t * 5 + i * 0.9) * (0.03 + run * 0.12) + (i ? 0.06 : 0);
      st.tailV[i] += (want - st.tailA[i]) * (40 - i * 6) * dt; st.tailV[i] *= 1 - 6 * dt; st.tailA[i] += st.tailV[i] * dt;
      tail[i].rotation.z = st.tailA[i];
      tail[i].rotation.x = sin(t * 3 + i) * 0.08;
    }
    fronts.forEach((f, i) => { f.rotation.z = (i ? 0.25 : 0) + st.tailA[0] * 0.25 + sin(t * 2.1 + i) * 0.03; });
    // ---- free arm
    let shA, elA;
    if (P.push) { shA = P.pulling ? -1.2 : 1.35; elA = P.pulling ? -0.3 : 0.2; }
    else if (P.climb) { shA = 2.6; elA = 0.4; }
    else if (!P.ground) { shA = 1.6 + sin(t * 20) * 0.1; elA = 0.6; }
    else if (moving) { shA = -sin(ph) * (0.6 + sprint * 0.5) * run * fw; elA = 0.4 + sprint * 0.6 + (P.duck ? 0.6 : 0); }
    else { shA = st.hug * 1.1 + fear * 0.6 + rub * (0.9 + sin(t * 9) * 0.2) + sin(t * 1.4) * 0.04; elA = 0.25 + st.hug * 1.4 + fear * 0.9 + rub * 1.2; }
    armL.sh.rotation.z = damp(armL.sh.rotation.z, shA, 14, dt);
    armL.el.rotation.z = damp(armL.el.rotation.z, elA, 14, dt);
    armL.sh.rotation.x = -st.hug * 0.5 - fear * 0.3;

    // ---- torch arm: aims at the cursor; hugged in close when idle or scared
    const ad = P.dir;
    let ang = atan2(ad.y, ad.x);
    const tuck = max(st.hug, fear * 0.4);
    if (tuck > 0.05) ang = lerp(ang, P.face > 0 ? -1.0 : PI + 1.0, tuck * 0.5);
    arm.rotation.z = ang;
    elbow.rotation.z = -0.25 * (P.face > 0 ? 1 : -1) * (ad.x * P.face > 0 ? 1 : 0.3) * (1 - tuck) ;
    const shoulderY = torso.position.y + 0.5 * b.scale.y;
    arm.position.set(ad.x * 0.02 - tuck * 0.04 * P.face, shoulderY - (P.climb ? -0.08 : 0), 0.2);
    for (const m of torchParts) m.visible = P.has;
    lensM.emissiveIntensity = ctx.torchI * 3;
    lensGlow.material.opacity = ctx.torchI * 0.8;

    // ---- eyes: blink, narrow with fear, flare in the endings
    st.blinkT -= dt;
    let open = 1;
    if (st.blinkT < 0) { open = 0.08; if (st.blinkT < -0.12) st.blinkT = 1.8 + vrand() * 3.5; }
    open *= 1 - fear * 0.35;
    eyes.forEach((e) => (e.scale.y = open));
    lids.forEach((l) => { l.position.y = 0.016 - (1 - open) * 0.02; l.scale.y = 0.5 + (1 - open) * 0.45; });
    brows.forEach((br, i) => { br.rotation.x = PI / 2 + (i ? 1 : -1) * (0.14 - fear * 0.45); br.position.y = fear * 0.008; });
    eyeM.emissiveIntensity = ctx.eyeBoost ? ctx.eyeBoost * 0.6 : 0.35;
    eyeGlow.forEach((s) => { s.material.opacity = 0.12 * open * (ctx.eyeBoost ? ctx.eyeBoost : 1); });
    blob.visible = !!P.ground;
  }

  return { g, pose, head };
}
