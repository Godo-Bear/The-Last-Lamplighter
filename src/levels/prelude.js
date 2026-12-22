// The opening stretch of every level: a run of big, solid household things
// that a small child has to jump at and climb over. It lies to the left of the
// level's old start (x < 0), so the level's own layout, checkpoints and
// solutions are unchanged. A level opts in with `pre: <length>` in its def and
// calls k.prelude(floorMaterial) from build().
import * as THREE from 'three';

// small deterministic generator, so a level's opening is the same every time
function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// the order of shapes along the run: [kind, width, height, gapAfter]
// 'step' is a low thing pushed against a tall one, so you climb in two moves;
// 'stack' is a wide low thing with a smaller one on top.
const PATTERNS = [
  ['low', 'mid', 'step', 'stack', 'mid', 'low'],
  ['mid', 'low', 'stack', 'step', 'low', 'mid'],
  ['low', 'step', 'mid', 'mid', 'stack', 'low'],
  ['mid', 'stack', 'low', 'step', 'mid'],
];

export function addPrelude(k, floorMat, o = {}) {
  const lv = k.lv, x0 = lv.x0;
  if (!(x0 < 0)) return;
  const { box, cyl, ball, torus, group, C, P, M, props } = k;
  const R = rng(lv.index * 31 + 7);
  const rr = (a, b) => a + (b - a) * R();
  const theme = o.theme || lv.def.area;

  // ground under the new stretch
  if (o.ground) o.ground(x0 - 6, -6);
  else k.floor(x0 - 6, -6, floorMat, 0, o.floor);

  // ------------------------------------------------------------ the things
  const soap = [P('#a8573f', '#d9c08f', 'stripe'), P('#c2a75a', '#7d3f2f', 'damask'), P('#5a7f86', '#d8d0b0', 'stripe')];
  const plank = P('#6a4a30', '#2a1a10', 'plank');
  const brick = P('#5a3a30', '#3a2420', 'brick', { stain: 6 });
  const cloth = [0x9c4a3a, 0xb7b39f, 0x4f7081, 0x7d7a54, 0xa88d6a, 0x6a4a5a];
  let n = 0;
  const crate = (cx, y, w, h, mat = plank) => {
    box(w, h, 2.2, mat, cx, y + h / 2, 0);
    for (const sx of [-1, 1]) box(0.14, h + 0.02, 2.26, M.darkwood, cx + sx * (w / 2 - 0.07), y + h / 2, 0);
    box(w + 0.02, 0.14, 2.26, M.darkwood, cx, y + h - 0.07, 0);
  };
  const stackOf = (cx, y, w, h, cols, t = 0.28) => {
    const m = Math.max(1, Math.round(h / t)), hh = h / m;
    for (let i = 0; i < m; i++) box(w * (0.92 + ((i * 7) % 3) * 0.04), hh * 0.96, 1.9, C(cols[(i + n) % cols.length], 0.85), cx + ((i * 5) % 3 - 1) * 0.04, y + hh * (i + 0.5), 0);
  };
  const can = (cx, y, w, h, col, rim = M.brass) => {
    cyl(w / 2, w / 2, h, C(col, 0.5, 0.3), cx, y + h / 2, 0, undefined, 18);
    for (const yy of [0.06, h - 0.06]) torus(w / 2, 0.05, rim, cx, y + yy, 0, undefined, Math.PI * 2, 6, 22).rotation.x = Math.PI / 2;
  };
  const DRAW = {
    laundry: [
      (cx, y, w, h) => props.basket(cx, y, 0, w / 2.1, Math.max(0.6, h - 0.25), true),
      (cx, y, w, h) => box(w, h, 2.2, soap[n % 3], cx, y + h / 2, 0),
      (cx, y, w, h) => stackOf(cx, y, w, h, cloth),
      (cx, y, w, h) => { can(cx, y, w, h * 0.9, cloth[n % 6], C(0xd8d0b0)); cyl(w * 0.16, w * 0.16, h * 0.1, C(0xd8d0b0), cx + w * 0.2, y + h * 0.95, 0); },
    ],
    kitchen: [
      (cx, y, w, h) => props.pot(cx, y, 0, w / 2.4, h),
      (cx, y, w, h) => props.jar(cx, y, 0, w / 2, Math.max(0.6, h - 0.32), [0x7a3b2c, 0x3a5a2a, 0x8a6a2a][n % 3]),
      (cx, y, w, h) => crate(cx, y, w, h),
      (cx, y, w, h) => { box(w, h * 0.88, 2, C(0x6a6e6a, 0.4, 0.5), cx, y + h * 0.44, 0); box(w + 0.1, h * 0.12, 2.1, C(0x4a4e4a, 0.4, 0.5), cx, y + h * 0.94, 0); }, // a bread tin
    ],
    toys: [
      (cx, y, w, h) => { const m = Math.max(1, Math.round(h / w)), s = h / m; for (let i = 0; i < m; i++) props.toyBlock(cx, y + i * s, 0, Math.min(w, s), n + i); },
      (cx, y, w, h) => stackOf(cx, y, w, h, [0x6a2a2a, 0x2a4a6a, 0x5a5a2a, 0x3a2a4a, 0x7a5a3a], 0.34),
      (cx, y, w, h) => { can(cx, y, w, h, 0x8a2a2a, C(0xd8c8a0)); box(0.08, 0.08, 1.2, M.darkwood, cx - 0.2, y + h + 0.05, 0.3).rotation.y = 0.6; },
      (cx, y, w, h) => { box(w, h * 0.8, 2, C(0x3a5a7a, 0.6), cx, y + h * 0.5, 0); for (const sx of [-1, 1]) cyl(h * 0.2, h * 0.2, 2.1, M.iron, cx + sx * w * 0.3, y + h * 0.2, 0, undefined, 12).rotation.x = Math.PI / 2; },
    ],
    basement: [
      (cx, y, w, h) => crate(cx, y, w, h),
      (cx, y, w, h) => { can(cx, y, w, h, 0x4a3a2a, M.iron); torus(w / 2, 0.05, M.iron, cx, y + h / 2, 0, undefined, Math.PI * 2, 6, 22).rotation.x = Math.PI / 2; },
      (cx, y, w, h) => box(w, h, 2.2, brick, cx, y + h / 2, 0),
      (cx, y, w, h) => can(cx, y, w, h, 0x5a6a6a, M.iron),
    ],
    lamps: [
      (cx, y, w, h) => crate(cx, y, w, h),
      (cx, y, w, h) => { can(cx, y, w, h, 0x7a2a1a); cyl(0.08, 0.08, 0.4, M.brass, cx + w * 0.25, y + h + 0.15, 0); },
      (cx, y, w, h) => stackOf(cx, y, w, h, [0x5a2a2a, 0x2a3a5a, 0x4a4a2a, 0x3a2a3a], 0.34),
      (cx, y, w, h) => { box(w, h, 2, M.darkwood, cx, y + h / 2, 0); for (const f of [0.2, 0.8]) box(w + 0.04, 0.1, 2.04, M.brass, cx, y + h * f, 0); },
    ],
    roof: [
      (cx, y, w, h) => { box(w, h, 2.2, brick, cx, y + h / 2, 0); box(w + 0.2, 0.2, 2.4, C(0x2a2624), cx, y + h - 0.1, 0); for (const sx of [-0.25, 0.25]) cyl(0.18, 0.22, 0.6, C(0x6a3a2a), cx + sx * w, y + h + 0.3, -0.7, undefined, 10); },
      (cx, y, w, h) => { box(w, h, 2, M.iron, cx, y + h / 2, 0); for (let i = 1; i < 4; i++) box(w + 0.02, 0.06, 2.02, C(0x111111), cx, y + (h * i) / 4, 0); },
      (cx, y, w, h) => crate(cx, y, w, h),
      (cx, y, w, h) => can(cx, y, w, h, 0x3a4048, M.iron),
    ],
  };
  const draws = DRAW[theme] || DRAW.basement;

  const obstacles = [];
  const thing = (x, y, w, h, boxy) => {
    const s = k.solid(x, x + w, y, y + h, { tag: 'prelude' });
    (boxy ? draws[2] : draws[(n + Math.floor(R() * 2)) % draws.length])(x + w / 2, y, w, h); // wide things are boxes, so their edges are where they look
    n++;
    obstacles.push(s);
    return s;
  };
  const pat = PATTERNS[lv.index % PATTERNS.length];
  let x = x0 + 7;
  for (const kind of pat) {
    if (x > -10) break;
    if (kind === 'low') { const w = rr(1.6, 2.2); thing(x, 0, w, rr(0.8, 1.1)); x += w; }
    else if (kind === 'mid') { const w = rr(1.8, 2.5); thing(x, 0, w, rr(1.5, 2.0)); x += w; }
    else if (kind === 'step') { const w1 = rr(1.5, 1.9), w2 = rr(2.0, 2.6); thing(x, 0, w1, rr(0.9, 1.1)); thing(x + w1, 0, w2, rr(2.2, 2.5)); x += w1 + w2; }
    else if (kind === 'stack') { const w = rr(3.8, 4.6), h = rr(1.0, 1.3), w2 = rr(1.3, 1.7); thing(x, 0, w, h, true); thing(x + w * 0.45, h, w2, rr(0.8, 1.0)); x += w; }
    x += rr(2.4, 3.6);
  }

  // a couple of weak lights, so the stretch can be read without the torch
  if (o.lights !== false) {
    if (theme === 'roof' && !o.indoor) { k.practical(x0 + 10, 4, 1.5, 0.5, 0x9fb4d0); k.practical(x0 + 26, 4, 1.5, 0.5, 0x9fb4d0); }
    else { k.lamp(x0 + 9, 7, { i: 0.85, flicker: lv.index % 2 === 0 }); k.lamp(x0 + 25, 7.4, { i: 0.75 }); }
  }

  lv.prelude = { x0, obstacles };
  // what the test bot does on this stretch: walk right, jumping whatever is in the way
  lv.preludeSteps = (S) => [S.go(-3, { timeout: 60, tol: 0.3 })];
  return obstacles;
}
