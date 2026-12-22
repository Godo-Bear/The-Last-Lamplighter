// The level-building kit. Every level's build(k, cp) uses these functions to
// lay out solids, lights, puzzles, monsters and story props. `cp` is the
// checkpoint the level is (re)starting from, so builds can skip puzzles the
// player already solved.
import * as THREE from 'three';
import { box, cyl, ball, cone, torus, lathe, group, mesh, plane, boxGeo, setTarget } from '../engine/mesh.js';
import { C, E, P as paintM, M, mat, additive, basic } from '../engine/materials.js';
import { glowSprite, glowSpriteOwn } from '../engine/fx.js';
import { paint, skyTexture, moonTexture } from '../engine/textures.js';
import { ctx } from '../ctx.js';
import { sfxs } from '../audio.js';
import { moveSolid, updateCrate } from '../physics.js';
import { createCaretaker } from '../monsters/caretaker.js';
import { createCook } from '../monsters/cook.js';
import { createLaundress } from '../monsters/laundress.js';
import { createDoll, createKeeper, createJackBoss } from '../monsters/toys.js';
import { createWaterThing } from '../monsters/waterthing.js';
import * as props from './props.js';
import { clamp, lerp, min, max, sin, cos, PI, abs, hypot, vrand, vrnd } from '../util.js';
import { save } from '../save.js';
import { addPrelude } from './prelude.js';

export function createLevelRuntime(def, index, cp) {
  const root = new THREE.Group();
  root.name = 'level-' + def.id;
  return {
    def, index, cp, group: root, len: def.len, x0: def.pre ? -def.pre : 0, killY: def.killY ?? -4,
    solids: [], wakes: [], lamps: [], updates: [], trigs: [], cps: [], cpMarks: [], sparks: [], uses: [], jets: [],
    monsters: [], covers: [], hazards: [], hints: [], camZones: [], crates: [], waters: [], garlic: [], notes: [],
    exit: null, flags: {}, minX: null, beams: [], rippleTargets: [],
  };
}

export function createKit(lv) {
  setTarget(lv.group);
  const k = { lv, ctx, props, M, C, E, P: paintM, mat, box, cyl, ball, cone, torus, lathe, group, mesh, plane, sfx: sfxs };
  const L = lv.index + 1;
  const add = (fn) => { lv.updates.push(fn); return fn; };
  k.update = add;
  k.flag = (name, v) => (v === undefined ? lv.flags[name] : (lv.flags[name] = v));

  // ---------------------------------------------------------------- solids
  k.solid = (x0, x1, y0, y1, o = {}) => {
    const s = { x0, x1, y0, y1, on: true, block: o.block !== false, one: !!o.one, dx: 0, dy: 0, soft: !!o.soft, shadow: !!o.shadow, noClimb: !!o.noClimb, canDrop: !!o.canDrop, tag: o.tag };
    lv.solids.push(s); return s;
  };
  // a solid box with its own mesh
  k.block = (x0, x1, y0, y1, material, o = {}) => {
    const s = k.solid(x0, x1, y0, y1, o);
    if (material) s.mesh = box(x1 - x0, y1 - y0, o.d ?? 3, material, (x0 + x1) / 2, (y0 + y1) / 2, o.z ?? 0, undefined, o.uv);
    return s;
  };
  k.floor = (x0, x1, material, y = 0, o = {}) => {
    const s = k.solid(x0, x1, y - 6, y, o);
    s.mesh = box(x1 - x0, 6, o.d ?? 9.6, material, (x0 + x1) / 2, y - 3, o.z ?? -1.8, undefined, 4);
    box(x1 - x0, 0.14, 0.14, M.darkwood, (x0 + x1) / 2, y - 0.07, (o.z ?? -1.8) + (o.d ?? 9.6) / 2 + 0.02);
    return s;
  };
  // a one-way ledge you can jump up through
  k.shelf = (x0, x1, y, material = M.wood, o = {}) => {
    const s = k.solid(x0, x1, y - (o.t ?? 0.3), y, { one: true, block: o.block ?? false, soft: o.soft });
    s.mesh = box(x1 - x0, o.t ?? 0.3, o.d ?? 2.6, material, (x0 + x1) / 2, y - (o.t ?? 0.3) / 2, o.z ?? 0);
    if (o.brackets !== false) for (const bx of [x0 + 0.4, x1 - 0.4]) { const b = box(0.12, 0.8, 0.12, M.iron, bx, y - 0.7, (o.z ?? 0) - (o.d ?? 2.6) / 2 + 0.2); b.rotation.z = 0.0; }
    return s;
  };
  k.hazard = (x0, x1, y0, y1, msg, o = {}) => { const h = { x0, x1, y0, y1, msg, on: true, ...o }; lv.hazards.push(h); return h; };
  k.cover = (x0, x1, o = {}) => { const c = { x0, x1, ...o }; lv.covers.push(c); return c; };
  k.garlic = (x0, x1) => lv.garlic.push({ x0, x1 });

  // ---------------------------------------------------------------- the room
  k.shell = (o) => {
    const len = o.len ?? lv.len, h = o.h ?? 28, x0 = lv.x0 || 0;
    const W = len - x0 + 40, mx = (x0 + len) / 2; // the room runs from x0 (the opening stretch, if any) to len
    const wall = box(W, h, 0.5, o.wall, mx, h / 2 - 4, -6.6, undefined, 5); wall.castShadow = false;
    if (o.wainscot) { const w = box(W, o.wainscotH ?? 3.2, 0.3, o.wainscot, mx, (o.wainscotH ?? 3.2) / 2, -6.3, undefined, 4); w.castShadow = false; box(W, 0.25, 0.4, M.darkwood, mx, o.wainscotH ?? 3.2, -6.2).castShadow = false; }
    if (o.skirt) box(W, 1.0, 0.3, o.skirt, mx, 0.5, -6.25).castShadow = false;
    box(W, 0.5, 0.5, o.trim || M.darkwood, mx, o.railY ?? 9.5, -6.25).castShadow = false; // picture rail
    // side walls
    k.solid(x0 - 6, x0, -6, 40, { block: true });
    k.solid(len, len + 6, -6, 40, { block: true });
    box(6, h, 10, o.wall, x0 - 3, h / 2 - 4, -1.6).castShadow = false;
    box(6, h, 10, o.wall, len + 3, h / 2 - 4, -1.6).castShadow = false;
    // ceiling in darkness
    const ceil = box(W, 1, 14, C(0x060504, 1), mx, o.ceil ?? 18, -1.5); ceil.castShadow = false;
    lv.len = len;
  };

  // ---------------------------------------------------------------- lights
  k.practical = (x, y, z, i, c, o = {}) => { const l = { x, y, z, i, c, fl: !!o.flicker, ph: vrand() * 9, prio: o.prio || 0, base: i }; lv.lamps.push(l); return l; };
  k.lamp = (x, y, o = {}) => {
    const z = o.z ?? -2.4, c = o.c ?? 0xffb872, top = o.top ?? 20;
    cyl(0.02, 0.02, top - y, M.black, x, (top + y) / 2, z, undefined, 5);
    const g = group(x, y, z);
    const shade = lathe([[0.08, 0.34], [0.16, 0.3], [0.62, -0.18], [0.66, -0.24]], mat({ color: o.shade ?? 0x37453f, rough: 0.5, metal: 0.3, side: THREE.DoubleSide }), 0, 0, 0, g);
    const bm = E(c, 1.8);
    const b = ball(0.17, bm, 0, -0.16, 0, g, 10, 8); b.castShadow = false;
    const gl = glowSpriteOwn(c, 2.6, 0.45); gl.position.set(0, -0.3, 0.2); g.add(gl);
    const l = k.practical(x, y - 0.7, z + 0.9, o.i ?? 1, c, o);
    l.bm = bm; l.gl = gl;
    return l;
  };
  // small warm glow on a wall (no real light unless asked)
  k.sconceGlow = (x, y, z = -6.1, c = 0xffb060, real = false) => {
    const g = group(x, y, z);
    lathe([[0.08, -0.4], [0.2, -0.2], [0.35, 0.1], [0.38, 0.3]], M.brass, 0, 0, 0.2, g, 12);
    const f = ball(0.12, E(c, 2.2), 0, 0.35, 0.2, g, 8, 6); f.castShadow = false;
    const gl = glowSprite(c, 1.8, 0.4); gl.position.set(0, 0.35, 0.4); g.add(gl);
    if (real) k.practical(x, y + 0.4, z + 1, 0.5, c, { flicker: true });
    return g;
  };
  k.window = (x, y, w = 3, h = 5, o = {}) => {
    const z = o.z ?? -6.3;
    const g = group(x, y, z);
    const sky = plane(w, h, new THREE.MeshBasicMaterial({ map: skyTexture(), color: o.tint ?? 0x8090b0, fog: false }), 0, 0, -0.05, g);
    sky.material.map.repeat.set(w / 14, h / 7);
    if (o.moon) { const mn = plane(1.6, 1.6, new THREE.MeshBasicMaterial({ map: moonTexture(), transparent: true, fog: false, depthWrite: false }), w * 0.2, h * 0.25, -0.03, g); }
    const fm = M.darkwood;
    box(w + 0.4, 0.3, 0.35, fm, 0, h / 2 + 0.1, 0, g); box(w + 0.6, 0.35, 0.6, fm, 0, -h / 2 - 0.1, 0.1, g);
    box(0.3, h, 0.35, fm, -w / 2 - 0.05, 0, 0, g); box(0.3, h, 0.35, fm, w / 2 + 0.05, 0, 0, g);
    box(0.12, h, 0.15, fm, 0, 0, 0, g); box(w, 0.12, 0.15, fm, 0, h * 0.1, 0, g);
    // moonlight spilling into the room: a soft additive shaft
    const shaft = plane(w * 1.2, 14, new THREE.MeshBasicMaterial({ color: 0x6a88b8, transparent: true, opacity: o.shaft ?? 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), w * 0.6, -6, 3, g);
    shaft.rotation.set(-0.7, 0.3, 0.35);
    if (o.light !== false) k.practical(x + 1, y - 1, z + 3.5, o.i ?? 0.55, 0x7f9ccc);
    return g;
  };
  k.doorway = (x, y = 0, o = {}) => {
    const z = o.z ?? -1.2, w = o.w ?? 2.4, h = o.h ?? 3.6;
    const g = group(x, y, z);
    box(0.35, h, 0.6, M.darkwood, -w / 2, h / 2, 0, g); box(0.35, h, 0.6, M.darkwood, w / 2, h / 2, 0, g);
    box(w + 0.8, 0.45, 0.7, M.darkwood, 0, h + 0.2, 0, g);
    const c = o.c ?? 0xf0c880;
    plane(w - 0.3, h - 0.1, basic(c), 0, h / 2, -0.15, g);
    const gl = glowSprite(c, 5, 0.3); gl.position.set(0, h / 2, 0.5); g.add(gl);
    k.practical(x, y + 2, z + 1.4, o.i ?? 1.1, 0xffd79a, { prio: 1 });
    return g;
  };
  k.exit = (x, y = 0, o = {}) => { if (!o.noDoor) k.doorway(x, y, o); lv.exit = { x: x - 0.3, y, w: o.w ?? 1.4, h: o.h ?? 3 }; };

  // ---------------------------------------------------------------- waking things
  k.wake = (x, y, o = {}) => {
    const l = { x, y, r: o.r ?? 0.45, amt: o.amt ?? 0, up: o.up ?? 3, down: o.down ?? 1.1, z: o.z ?? 0, ext: 0, lit: false, onLit: o.onLit, id: o.id };
    if (!o.noring) {
      l.ring = torus(l.r + 0.12, 0.045, E(0xffc46a, 0.35), x, y, l.z, undefined, PI * 2, 8, 28);
      l.ring.castShadow = false;
      l.shimmer = glowSpriteOwn(0xffcf80, (l.r + 0.3) * 3, 0.0); l.shimmer.position.set(x, y, l.z + 0.05); lv.group.add(l.shimmer);
    }
    if (o.wake) { l.onLit = () => { o.onLit?.(); sfxs.wake(x); }; }
    lv.wakes.push(l);
    return l;
  };
  // An object whose shadow on the wall becomes solid while it is lit.
  k.shadowStep = (tx, ty, parts, shape, o = {}) => {
    const g = group(tx, ty, o.z ?? 0);
    if (o.cord !== false) cyl(0.02, 0.02, 10, M.black, 0, 5.2, 0, g, 5);
    shape(g);
    const l = k.wake(tx, ty, { r: o.r ?? 0.5, down: o.down ?? 0.95, up: o.up ?? 3, z: o.z ?? 0 });
    l.parts = parts.map(([a, b, y]) => {
      const s = k.solid(a, b, y - 0.28, y, { one: true, block: false, shadow: true });
      s.on = false; s.base = [a, b];
      const m = new THREE.MeshBasicMaterial({ color: 0x050307, transparent: true, opacity: 0 });
      const q = mesh(new THREE.BoxGeometry(b - a, 0.28, 2.2), m, (a + b) / 2, y - 0.14, 0, undefined, false);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(q.geometry), new THREE.LineBasicMaterial({ color: 0xc9a6e0, transparent: true, opacity: 0 }));
      q.add(e);
      const w = plane((b - a) * 1.25, 1.5, new THREE.MeshBasicMaterial({ color: 0x020103, transparent: true, opacity: 0, depthWrite: false }), (a + b) / 2, y + 0.2, -6.05);
      const ghost = mesh(new THREE.BoxGeometry(b - a, 0.06, 2.2), new THREE.MeshBasicMaterial({ color: 0x8a70a8, transparent: true, opacity: 0.06, depthWrite: false }), (a + b) / 2, y - 0.03, 0, undefined, false);
      return { s, q, e, w, ghost, a, b, y };
    });
    l.swayAmt = o.sway || 0; l.swaySpeed = o.swaySpeed || 1; l.swayPh = o.swayPh || 0;
    add(() => {
      const off = l.swayAmt ? sin(ctx.t * l.swaySpeed + l.swayPh) * l.swayAmt : 0;
      g.rotation.z = l.swayAmt ? -off * 0.12 : sin(ctx.t * 1.3 + tx) * 0.04;
      for (const p of l.parts) {
        p.s.on = l.amt > 0.35;
        if (l.swayAmt) { moveSolid(p.s, p.a + off, p.y); p.q.position.x = (p.a + p.b) / 2 + off; p.w.position.x = p.q.position.x; p.ghost.position.x = p.q.position.x; }
        p.q.material.opacity = l.amt * 0.93; p.e.material.opacity = l.amt * 0.8; p.w.material.opacity = l.amt * 0.5;
        p.q.scale.set(0.3 + 0.7 * l.amt, 1, 1);
        p.ghost.material.opacity = 0.05 + sin(ctx.t * 2 + p.a) * 0.02;
      }
    });
    return l;
  };
  k.gate = (x, h = 12, open = false, o = {}) => {
    const y = o.y ?? 0, w = o.w ?? 0.6;
    const s = k.solid(x, x + w, y, y + h);
    const g = group(x + w / 2, y, 0);
    for (let i = 0; i < 6; i++) cyl(0.08, 0.08, h, M.iron, 0, h / 2, -2 + i * 0.8, g, 8);
    for (let yy = 0.6; yy < h; yy += 1.8) box(0.22, 0.12, 4.6, M.iron, 0, yy, 0, g);
    for (let i = 0; i < 6; i++) cone(0.12, 0.35, M.iron, 0, h + 0.15, -2 + i * 0.8, g, 6);
    const gt = { open, s, k: open ? 1 : 0, g, h, lift: o.lift ?? h * 0.4 + 2 };
    let last = open;
    add((dt) => {
      if (gt.open !== last) { last = gt.open; sfxs.gate(x); }
      gt.k = clamp(gt.k + (gt.open ? dt * 0.9 : -dt * 3), 0, 1);
      g.position.y = y + gt.k * gt.lift;
      s.on = gt.k < 0.55;
    });
    return gt;
  };
  // a door that slams shut (or opens) with a bang
  k.door = (x, h = 4, open = true, o = {}) => {
    const y = o.y ?? 0;
    const s = k.solid(x, x + 0.4, y, y + h); s.on = !open;
    const g = group(x + 0.2, y, 0);
    const panel = group(0, 0, -1.3, g);
    box(0.25, h, 2.6, paintM('#4a2a1e', '#1c0f0a', 'wainscot'), 0, h / 2, 1.3, panel);
    ball(0.12, M.brass, 0.2, h * 0.45, 2.2, panel, 8, 6);
    const d = { s, open, a: open ? 1 : 0 };
    let last = open;
    add((dt) => {
      if (d.open !== last) { last = d.open; if (!d.open) { sfxs.slam(x); ctx.shake = max(ctx.shake, 0.4); } else sfxs.creak(x); }
      d.a = clamp(d.a + (d.open ? dt * 2 : -dt * 8), 0, 1);
      panel.rotation.y = d.a * 1.45;
      s.on = d.a < 0.5;
    });
    return d;
  };

  // generic ride: a platform that travels from->to while its wake is lit
  k.ride = (o) => {
    const [fx, fy] = o.from, [tx, ty] = o.to;
    const w = o.w ?? 2.2, h = o.h ?? 0.3;
    const s = k.solid(fx - w / 2, fx + w / 2, fy - h, fy, { one: o.one ?? true, block: o.block ?? false, soft: o.soft, noClimb: true });
    const vis = o.vis || group(fx, fy, 0);
    const dist = hypot(tx - fx, ty - fy) || 1;
    const r = { s, p: o.p ?? 0, vis, moving: 0, wake: o.wake, lastP: o.p ?? 0 };
    add((dt) => {
      if (ctx.P.ground === s) r.rideT = ctx.t;
      const ridden = ctx.P.ground === s || (ctx.t - (r.rideT ?? -9) < 1.2 && ctx.P.x > s.x0 - 0.4 && ctx.P.x < s.x1 + 0.4 && !ctx.P.dead);
      r.ridden = ridden;
      const on = o.drive ? o.drive(r) : r.wake && r.wake.amt > (o.threshold ?? 0.3);
      let v = 0;
      if (on) v = (o.speed ?? 2.2) / dist;
      else if (!(ridden && o.hold !== false)) v = -(o.back ?? o.speed ?? 2.2) / dist;
      if (o.oneWay && v < 0) v = 0;
      r.p = clamp(r.p + v * dt, 0, 1);
      r.moving = abs(r.p - r.lastP) > 1e-5 ? 1 : 0; r.lastP = r.p;
      const x = lerp(fx, tx, r.p), y = lerp(fy, ty, r.p);
      moveSolid(s, x - w / 2, y);
      vis.position.set(x + (o.visDx ?? 0), y + (o.visDy ?? 0), vis.position.z);
      if (r.wake && o.wakeFollow) { r.wake.x = x + o.wakeFollow[0]; r.wake.y = y + o.wakeFollow[1]; if (r.wake.ring) r.wake.ring.position.set(r.wake.x, r.wake.y, r.wake.z); }
      o.onMove?.(r, dt);
    });
    return r;
  };
  // a platform that loops along a path forever (or while driven)
  k.mover = (o) => {
    const w = o.w ?? 2, h = o.h ?? 0.3;
    const pts = o.path;
    const s = k.solid(pts[0][0] - w / 2, pts[0][0] + w / 2, pts[0][1] - h, pts[0][1], { one: o.one ?? true, block: false, noClimb: true });
    const segs = []; let total = 0;
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const l = hypot(b[0] - a[0], b[1] - a[1]); if (!o.closed && i === pts.length - 1) break; segs.push({ a, b, l }); total += l; }
    const m = { s, d: o.offset ?? 0, vis: o.vis, dir: 1 };
    add((dt) => {
      const go = o.drive ? o.drive() : 1;
      m.d += (o.speed ?? 1.5) * go * dt * m.dir;
      if (o.closed) m.d = ((m.d % total) + total) % total;
      else if (m.d > total) { m.d = total; m.dir = -1; } else if (m.d < 0) { m.d = 0; m.dir = 1; }
      let d = m.d, x = pts[0][0], y = pts[0][1];
      for (const sg of segs) { if (d <= sg.l) { const t = d / sg.l; x = lerp(sg.a[0], sg.b[0], t); y = lerp(sg.a[1], sg.b[1], t); break; } d -= sg.l; x = sg.b[0]; y = sg.b[1]; }
      moveSolid(s, x - w / 2, y);
      if (m.vis) m.vis.position.set(x, y, m.vis.position.z);
    });
    return m;
  };
  k.crate = (x, y, w = 1.4, h = 1.4, o = {}) => {
    const s = k.solid(x, x + w, y, y + h, { block: true });
    const c = { s, vx: 0, vy: 0, ground: null, floats: !!o.floats, minX: o.minX, maxX: o.maxX, ph: vrand() * 6, t: 0, load: 0, floatOffset: o.floatOffset };
    s.crate = c;
    const mm = o.mat || paintM('#7a5c3c', '#2c1c10', 'plank');
    const g = group(x + w / 2, y + h / 2, 0);
    box(w, h, o.d ?? 1.6, mm, 0, 0, 0, g);
    for (const q of [-1, 1]) box(w + 0.04, 0.12, (o.d ?? 1.6) + 0.04, M.darkwood, 0, q * (h / 2 - 0.1), 0, g);
    if (o.label) box(w * 0.5, h * 0.35, 0.02, C(0xd8c8a0, 0.9), 0, 0, (o.d ?? 1.6) / 2 + 0.01, g);
    c.g = g;
    add((dt) => {
      c.load = ctx.P.ground === s ? 1 : 0;
      updateCrate(c, lv.solids, dt, lv.waters);
      g.position.set((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, 0);
      if (c.floats) g.rotation.z = sin(ctx.t * 1.1 + c.ph) * 0.03;
      c.moving = abs(c.vx) > 0.05;
      if (c.moving && Math.random() < dt * 6) sfxs.step(g.position.x, false);
    });
    lv.crates.push(c);
    return c;
  };

  // ---------------------------------------------------------------- water
  k.water = (x0, x1, y, o = {}) => {
    const wm = new THREE.MeshStandardMaterial({ color: o.color ?? 0x14302c, roughness: 0.08, metalness: 0.6, transparent: true, opacity: 0.88 });
    const geo = new THREE.PlaneGeometry(x1 - x0, 9, Math.ceil((x1 - x0) * 1.2), 6);
    const wt = mesh(geo, wm, (x0 + x1) / 2, y, -1.6, undefined, false); wt.rotation.x = -PI / 2; wt.receiveShadow = true;
    const deep = box(x1 - x0, 6, 9, basic(0x020606), (x0 + x1) / 2, y - 3.2, -1.6); deep.castShadow = false;
    const wobj = { x0, x1, y, geo, mesh: wt, deep };
    lv.waters.push(wobj);
    add(() => {
      const a = geo.attributes.position;
      for (let i = 0; i < a.count; i++) a.setZ(i, sin(a.getX(i) * 1.7 + ctx.t * 1.4) * 0.05 + sin(a.getY(i) * 2.3 - ctx.t * 1.1) * 0.05);
      a.needsUpdate = true;
    });
    if (o.deadly !== false) k.hazard(x0, x1, -99, y - 0.55, o.msg || 'The water snuffed you out.', { water: true });
    return wobj;
  };
  k.jet = (x, off = 0, o = {}) => {
    const top = o.top ?? 9, bot = o.bot ?? 0, period = o.period ?? 3.2, onFor = o.onFor ?? 1.5;
    const m = mesh(new THREE.CylinderGeometry(0.16, 0.32, top - bot, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fd0cf, transparent: true, opacity: 0.35, depthWrite: false }), x, (top + bot) / 2, 0, undefined, false);
    cyl(0.3, 0.3, 0.8, M.iron, x, top + 0.4, 0); box(1, 0.3, 1, M.iron, x, top + 0.1, 0);
    const j = { x, off, m, on: false, period, onFor, top, bot, always: o.always };
    lv.jets.push(j);
    add((dt) => {
      const ph = (ctx.t + off) % period;
      j.on = j.always || ph < onFor;
      m.visible = j.on || ph > period - 0.4;
      m.material.opacity = j.on ? 0.42 : 0.1;
      m.scale.set(1 + sin(ctx.t * 40) * 0.08, 1, 1); m.rotation.y = ctx.t * 9;
      if (j.on && Math.random() < dt * 20) ctx.particles?.burst(x, bot + 0.1, 0.3, 0x9fd0cf, 2, 2, 0.5, { gravity: 9, up: 2 });
    });
    return j;
  };

  // ---------------------------------------------------------------- collectibles & flow
  k.spark = (x, y, i) => {
    const id = `L${L}-${i}`;
    const g = group(x, y, 0.1);
    const m = ball(0.11, E(0xfff0c0, 2.4), 0, 0, 0, g, 10, 8); m.castShadow = false;
    const h = glowSpriteOwn(0xffc870, 1.4, 0.6); g.add(h);
    const sp = { x, y, id, g, h, got: !!save.sparks[id] };
    g.visible = !sp.got;
    lv.sparks.push(sp);
    return sp;
  };
  k.cps = (list) => {
    lv.cps = list;
    list.forEach(([x, y], i) => {
      const g = group(x, y, -0.9);
      cyl(0.18, 0.22, 0.12, M.oldBrass, 0, 0.06, 0, g, 10);
      const cage = cyl(0.13, 0.13, 0.34, mat({ color: 0x9fb0a8, rough: 0.1, transparent: true, opacity: 0.25 }), 0, 0.29, 0, g, 10, true);
      cone(0.18, 0.16, M.oldBrass, 0, 0.54, 0, g, 10);
      const fm = E(0xffa040, i <= lv.cp ? 2.5 : 0.05);
      const fl = cone(0.05, 0.16, fm, 0, 0.26, 0, g, 6); fl.castShadow = false;
      const gl = glowSpriteOwn(0xffa040, 1.3, i <= lv.cp ? 0.45 : 0); gl.position.y = 0.3; g.add(gl);
      lv.cpMarks.push({ fm, gl, lit: i <= lv.cp });
    });
  };
  k.trig = (x, fn, o = {}) => { lv.trigs.push({ x, fn, done: false, y0: o.y0 ?? -99, y1: o.y1 ?? 99, before: o.before }); };
  k.say = (x, text, dur = 5, o = {}) => k.trig(x, () => ctx.say(text, dur), o);
  k.hint = (x0, x1, text) => lv.hints.push({ x0, x1, text });
  k.use = (x, y, label, fn, o = {}) => { const u = { x, y, label, fn, w: o.w ?? 1.3, h: o.h ?? 1.2, on: true, hold: o.hold }; lv.uses.push(u); return u; };
  k.note = (x, y, id, o = {}) => {
    const prop = o.prop || 'paper';
    if (prop === 'paper') props.paperProp(x, y + 0.03, 0.3, id.length * 7 + x, 0.6, 0.75, vrnd(-0.4, 0.4));
    else if (prop === 'book') props.guestBook(x, y, 0.2, 0.45);
    else if (prop === 'photo') { const f = props.frame(x, y + 0.45, 0.25, 0.55, 0.7, id.length); f.rotation.x = -0.25; }
    const gl = glowSpriteOwn(0xfff0d0, 0.9, 0.25); gl.position.set(x, y + 0.25, 0.4); lv.group.add(gl);
    const n = { x, y, id, gl, read: !!save.notes[id] };
    lv.notes.push(n);
    k.use(x, y, 'Read', () => ctx.bus.emit('read-note', id, n), { w: 0.9 });
    return n;
  };
  k.camZone = (x0, x1, o) => lv.camZones.push({ x0, x1, ...o });
  k.minX = (x) => { lv.minX = x; };
  k.prelude = (floorMat, o) => addPrelude(k, floorMat, o);

  // ---------------------------------------------------------------- monsters
  const addMon = (m) => { lv.monsters.push(m); if (m.lamp) lv.lamps.push(m.lamp); if (m.wake) lv.wakes.push(m.wake); add((dt) => m.update(dt)); return m; };
  k.caretaker = (o) => addMon(createCaretaker(o));
  k.cook = (o) => addMon(createCook(o));
  k.laundress = (o) => addMon(createLaundress(o));
  k.doll = (o) => addMon(createDoll(o));
  k.keeper = (o) => addMon(createKeeper(o));
  k.jackBoss = (o) => addMon(createJackBoss(o));
  k.waterThing = (o) => { const w = addMon(createWaterThing(o)); lv.rippleTargets.push(w); return w; };
  k.ripple = (x, s = 1) => { for (const w of lv.rippleTargets) w.ripple(x, s); if (s > 0.3) sfxs.ripple(x); };

  // ---------------------------------------------------------------- set dressing helpers
  k.sheet = (x, y, w, h, z, col = 0xb9b8a6) => {
    const geo = new THREE.PlaneGeometry(w, h, 12, 8);
    const m = mesh(geo, new THREE.MeshStandardMaterial({ map: paint('#d9d6c4', '#a5a493', 'weave'), color: col, side: THREE.DoubleSide, roughness: 1 }), x, y, z);
    const o = geo.attributes.position.array.slice();
    let acc = 0;
    add((dt) => {
      acc += dt; if (acc < 1 / 30) return; acc = 0;
      if (abs(ctx.P.x - x) > 18) return;
      const a = geo.attributes.position;
      for (let i = 0; i < a.count; i++) { const X = o[i * 3], Y = o[i * 3 + 1]; a.setZ(i, sin(X * 2.1 + ctx.t * 1.1 + x) * 0.13 * (0.5 - Y / h) + sin(X * 5) * 0.05); }
      a.needsUpdate = true;
    });
    return m;
  };
  k.line = (x0, x1, y, z) => box(x1 - x0, 0.04, 0.04, M.black, (x0 + x1) / 2, y, z);
  k.darkPit = (x0, x1, y = -3) => { const m = plane(x1 - x0, 6, basic(0x020304), (x0 + x1) / 2, y, -6); };
  k.steps = (x, y, n, dx, dy, w, material, o = {}) => { const out = []; for (let i = 0; i < n; i++) out.push(k.block(x + i * dx, x + i * dx + w, o.base ?? 0, y + i * dy, material, o)); return out; };
  k.fog = (color, density) => { lv.fogColor = color; lv.fogDensity = density; };

  return k;
}
