// Wick: a small child in an oversized blue raincoat with a pointed hood, a red
// scarf, a dark face and two glowing amber eyes. Child proportions (big head,
// short legs, mittened hands) with jointed knees and elbows, animated
// procedurally: breathing, idle fidgets, walk / run / creep, jump squash,
// ledge climb, push / pull, a scared pose, and a hood and scarf that sway.
import * as THREE from 'three';
import { box, cyl, ball, cone, torus, lathe, group, mesh, capsule } from '../engine/mesh.js';
import { C, E, mat } from '../engine/materials.js';
import { glowSprite, glowSpriteOwn } from '../engine/fx.js';
import { clamp, lerp, damp, sin, cos, PI, abs, atan2, vrand, min, max } from '../util.js';

export function createWick(scene) {
  const g = new THREE.Group();
  scene.add(g);
  g.scale.setScalar(0.92);
  const b = group(0, 0, 0, g); // body pivot (squash and stretch from the feet)
  const coatM = mat({ color: 0x3d72a3, rough: 0.42, metal: 0.04 }); // shiny rubbery raincoat
  const coatD = mat({ color: 0x2c5680, rough: 0.5 });
  const brass = C(0xb08840, 0.35, 0.8);
  const bootM = mat({ color: 0x5a2a20, rough: 0.35 });
  const soleM = C(0x1c1412, 0.8);
  const legM = C(0x2a2530, 0.9); // dark woollen tights
  const mitM = mat({ color: 0x8a3a2c, rough: 1 }); // knitted mittens, like the scarf
  const scarfM = mat({ color: 0xb7352a, rough: 1 });
  const faceM = mat({ color: 0x4a2f25, rough: 0.75 }); // a small shadowed face
  const hairM = C(0x24160f, 0.9);

  // ---- legs: hip -> knee -> boot, so they really bend
  const legs = [-0.1, 0.1].map((z) => {
    const hip = group(0, 0.38, z, b);
    capsule(0.06, 0.1, legM, 0, -0.08, 0, hip);
    const knee = group(0, -0.17, 0, hip);
    capsule(0.055, 0.08, legM, 0, -0.07, 0, knee);
    const boot = group(0, -0.16, 0, knee);
    const bt = ball(0.085, bootM, 0.03, -0.01, 0, boot, 12, 9); bt.scale.set(1.45, 0.95, 1);
    const sole = cyl(0.09, 0.09, 0.03, soleM, 0.04, -0.075, 0, boot, 12); sole.scale.set(1.45, 1, 1);
    cyl(0.07, 0.075, 0.08, bootM, 0, 0.04, 0, boot, 10); // boot shaft
    return { hip, knee, boot };
  });

  // ---- the oversized raincoat: short, flared, a little too big
  const torso = group(0, 0.32, 0, b);
  const coat = lathe([[0.3, 0], [0.32, 0.03], [0.29, 0.15], [0.24, 0.32], [0.2, 0.45], [0.16, 0.54], [0.1, 0.58]], coatM, 0, 0, 0, torso, 28);
  cyl(0.315, 0.3, 0.05, coatD, 0, 0.025, 0, torso, 28); // hem band
  for (let i = 0; i < 3; i++) ball(0.022, brass, 0.255 - i * 0.03, 0.12 + i * 0.12, 0.05, torso, 8, 6);
  const pocket = box(0.03, 0.08, 0.13, coatD, 0.27, 0.13, 0.13, torso); pocket.rotation.z = -0.3;

  // ---- head: a round child's head inside a big pointed hood
  const neck = group(0, 0.6, 0, torso);
  const head = group(0, 0.2, 0, neck);
  const face = ball(0.215, faceM, 0.05, -0.01, 0, head, 20, 14); face.scale.set(0.95, 1, 1);
  const hood = ball(0.27, coatM, -0.03, 0.03, 0, head, 22, 16); hood.scale.set(0.95, 1.02, 1.04);
  // cut-away look: a darker rim framing the face opening
  const rim = torus(0.19, 0.04, coatD, 0.14, -0.005, 0, head, PI * 2, 10, 24); rim.rotation.y = PI / 2; rim.scale.set(1, 1.08, 1);
  const tipPivot = group(-0.1, 0.2, 0, head);
  // a soft, floppy hood point in three bending pieces
  const tipSegs = [];
  let tp = tipPivot;
  [[0.15, 0.2], [0.1, 0.17], [0.055, 0.15]].forEach(([r, h], i) => {
    const seg = group(0, i ? tipSegs.length && 0.16 : 0, 0, tp);
    if (i) seg.position.y = [0, 0.17, 0.15][i];
    cyl(r * 0.62, r, h, coatM, 0, h / 2, 0, seg, 14);
    tipSegs.push(seg); tp = seg;
  });
  ball(0.035, coatM, 0, 0.15, 0, tp, 8, 6);
  tipPivot.rotation.z = 0.8;
  // a fringe of hair peeking out of the hood, a mouth and soft cheeks
  for (let i = 0; i < 5; i++) { const h = ball(0.06, hairM, 0.2, 0.13 - Math.abs(i - 2) * 0.012, -0.1 + i * 0.05, head, 8, 6); h.scale.set(0.6, 0.8, 1); h.rotation.x = (i - 2) * 0.2; }
  const mouth = torus(0.025, 0.007, C(0x1a0c08), 0.245, -0.1, 0, head, PI, 6, 10); mouth.rotation.set(0, PI / 2, PI);
  for (const z of [-0.1, 0.1]) { const ck = ball(0.045, mat({ color: 0x6a3a30, rough: 0.8 }), 0.215, -0.05, z, head, 8, 6); ck.scale.set(0.5, 0.7, 0.8); }
  // eyes: amber, with lids that blink and soft glows that stay visible in the dark
  const eyeM = E(0xffc560, 2.6);
  const eyes = [-0.075, 0.075].map((z) => { const e = ball(0.042, eyeM, 0.235, 0.02, z, head, 12, 8); e.castShadow = false; e.scale.set(0.5, 1, 0.9); return e; });
  const eyeGlow = [-0.075, 0.075].map((z) => { const s = glowSpriteOwn(0xffb040, 0.32, 0.5); s.position.set(0.27, 0.02, z); head.add(s); return s; });
  // the faintest hint of cheeks and a nose under the dark
  const nose = ball(0.03, faceM, 0.255, -0.05, 0, head, 8, 6);
  const brows = [-0.075, 0.075].map((z) => { const br = box(0.01, 0.012, 0.06, C(0x080505), 0.24, 0.085, z, head); return br; });

  // ---- scarf: a knitted collar and a tail that trails behind
  const collar = torus(0.15, 0.06, scarfM, 0, 0.56, 0, torso, PI * 2, 10, 20); collar.rotation.x = PI / 2;
  const tail = [];
  let parent = group(-0.14, 0.55, 0.06, torso);
  for (let i = 0; i < 4; i++) {
    const seg = group(i ? -0.11 : 0, 0, 0, parent);
    box(0.13, 0.085, 0.04, scarfM, -0.06, 0, 0, seg);
    if (i === 3) for (let k = 0; k < 3; k++) box(0.018, 0.05, 0.03, scarfM, -0.13, -0.035 + k * 0.03, 0, seg);
    tail.push(seg); parent = seg;
  }

  // ---- arms: shoulder -> elbow -> mitten. The free arm swings; the torch arm aims.
  const mkArm = (par, x, y, z) => {
    const sh = group(x, y, z, par);
    capsule(0.055, 0.1, coatM, 0, -0.07, 0, sh);
    const el = group(0, -0.15, 0, sh);
    capsule(0.05, 0.08, coatM, 0, -0.06, 0, el);
    const cuff = cyl(0.062, 0.062, 0.04, coatD, 0, -0.12, 0, el, 10);
    const hand = ball(0.055, mitM, 0, -0.165, 0, el, 10, 8); hand.scale.set(1, 1.1, 0.85);
    const thumb = ball(0.025, mitM, 0.04, -0.145, 0.02, el, 6, 5);
    return { sh, el, hand };
  };
  const armL = mkArm(torso, 0.0, 0.5, -0.19);
  // torch arm lives in a world-aligned group so it can aim anywhere, even behind
  const armRoot = group(0, 0, 0, g);
  const arm = group(0.02, 0.84, 0.2, armRoot);
  const up = capsule(0.055, 0.1, coatM, 0.07, 0, 0, arm); up.rotation.z = PI / 2;
  const elbow = group(0.15, 0, 0, arm);
  const fore = capsule(0.05, 0.08, coatM, 0.06, 0, 0, elbow); fore.rotation.z = PI / 2;
  const mit = ball(0.058, mitM, 0.16, 0, 0, elbow, 10, 8);
  // the brass torch, held in the mitten
  const tBody = cyl(0.04, 0.04, 0.22, brass, 0.24, 0, 0, elbow, 12); tBody.rotation.z = PI / 2;
  const tHead = cyl(0.08, 0.048, 0.11, brass, 0.38, 0, 0, elbow, 14); tHead.rotation.z = -PI / 2;
  const band = torus(0.043, 0.01, C(0x5a3a1a, 0.6), 0.2, 0, 0, elbow); band.rotation.y = PI / 2;
  const lensM = E(0xfff2cf, 0);
  const lens = mesh(new THREE.CircleGeometry(0.072, 16), lensM, 0.437, 0, 0, elbow, false); lens.rotation.y = PI / 2;
  const lensGlow = glowSpriteOwn(0xffe0a0, 0.8, 0.0); lensGlow.position.set(0.46, 0, 0); elbow.add(lensGlow);
  const torchParts = [tBody, tHead, band, lens, lensGlow];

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

    // ---- gait: walk, run, creep
    st.phase += dt * (moving ? 5.5 + speed * 1.9 : 0);
    const ph = st.phase;
    const fw = Math.sign(P.vx) === P.face || !moving ? 1 : -1;
    const stride = P.duck ? 0.85 : 0.65 + sprint * 0.35;
    legs.forEach((l, i) => {
      const s = sin(ph + i * PI);
      let hipA, kneeA;
      if (P.climb) { hipA = i ? 1.2 : 0.2; kneeA = i ? -1.6 : -0.4; }
      else if (!P.ground) { hipA = P.vy > 0 ? (i ? 0.9 : -0.2) : (i ? 0.5 : 0.15); kneeA = P.vy > 0 ? (i ? -1.3 : -0.4) : -0.5; }
      else if (moving) { hipA = s * stride * run * fw; kneeA = -max(0, sin(ph + i * PI + 1.3)) * (0.9 + sprint * 0.5) * run - (P.duck ? 0.5 : 0); }
      else { hipA = (P.duck ? 0.5 : 0) + (i ? 0.04 : -0.04) * sin(t * 0.8); kneeA = P.duck ? -1.0 : -0.04 - fear * 0.25; }
      l.hip.rotation.z = damp(l.hip.rotation.z, hipA, 18, dt);
      l.knee.rotation.z = damp(l.knee.rotation.z, kneeA, 18, dt);
      l.boot.rotation.z = -l.hip.rotation.z * 0.4 - l.knee.rotation.z * 0.6;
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
    const bob = moving ? abs(sin(ph)) * (P.duck ? 0.015 : 0.035 + sprint * 0.02) : 0;
    torso.position.y = damp(torso.position.y, (P.duck ? 0.14 : 0.32 - fear * 0.03) + bob, 16, dt);
    legs.forEach((l) => { l.hip.position.y = torso.position.y + 0.06; });
    let lean = -run * 0.12 * fw - sprint * 0.12 - (P.duck ? 0.28 : 0);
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

    // hood tip and scarf: springs pushed by movement
    const drive = -P.vx * P.face * 0.07 + P.vy * 0.03;
    st.tipV += ((0.8 + drive * 2 + sin(t * 1.3) * 0.05 + bob * 3) - st.tipA) * 55 * dt; st.tipV *= 1 - 7 * dt; st.tipA += st.tipV * dt;
    tipPivot.rotation.z = st.tipA;
    tipSegs.forEach((sg, i) => { if (i) sg.rotation.z = (st.tipA - 0.8) * 0.8 + 0.35 + sin(t * 1.9 + i) * 0.06; });
    for (let i = 0; i < 4; i++) {
      const want = (i === 0 ? -0.95 : 0.22) * (1 - run * 0.8) - P.vy * 0.04 + sin(t * 6 + i * 0.9) * (0.05 + run * 0.22) + (i === 0 ? run * 0.65 : 0);
      st.tailV[i] += (want - st.tailA[i]) * (40 - i * 6) * dt; st.tailV[i] *= 1 - 6 * dt; st.tailA[i] += st.tailV[i] * dt;
      tail[i].rotation.z = st.tailA[i];
      tail[i].rotation.y = sin(t * 3 + i) * 0.15;
    }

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
    brows.forEach((br, i) => { br.rotation.x = (i ? -1 : 1) * fear * 0.6; br.position.y = 0.085 + fear * 0.01; });
    eyeM.emissiveIntensity = ctx.eyeBoost || 2.6;
    eyeGlow.forEach((s) => { s.material.opacity = 0.5 * open * (ctx.eyeBoost ? ctx.eyeBoost / 2.6 : 1); });
    blob.visible = !!P.ground;
  }

  return { g, pose, head };
}
