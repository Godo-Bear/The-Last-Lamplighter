// The game: loads levels, runs the fixed-step simulation, handles death,
// checkpoints, collectibles, cutscenes and endings, and draws each frame.
import * as THREE from 'three';
import { ctx } from './ctx.js';
import { input, consume, held } from './input.js';
import { save, store, sparkCount } from './save.js';
import { sfxs, tickAudio, setArea } from './audio.js';
import { stepPlayer, PW } from './physics.js';
import { torchOn, hand, updateWakes, CONE } from './light.js';
import { createWick } from './player/wick.js';
import { createBeam, createDust, createParticles } from './engine/fx.js';
import { POOL } from './engine/renderer.js';
import { disposeTree } from './engine/mesh.js';
import { createLevelRuntime, createKit } from './levels/kit.js';
import { LEVELS } from './levels/index.js';
import { reseed, clamp, lerp, damp, min, max, abs, sin, hypot, vrnd, vrand, PI } from './util.js';
import { DEATH_LINES } from './story.js';

export const DT = 1 / 60;

export function makePlayer() {
  return {
    x: 2, y: 0, vx: 0, vy: 0, face: 1, ground: null, coy: 0, buf: 0, duck: false, torch: true, has: true, wet: 0,
    dir: { x: 1, y: 0 }, dead: false, climb: null, push: null, noise: 0, landNoise: 0, stepT: 0, locked: false,
    onWater: false, aimFace: true, landSpeed: 0,
  };
}

export const game = {
  state: 'title', // title | play | pause | ending
  levelIndex: 0,
  lv: null,
  P: makePlayer(),
  alert: 0,
  fear: 0,
  death: null, // {t, msg, reloaded}
  transition: null, // {t, next}
  card: null, // {title, sub, t}
  cut: null, // running cutscene
  camOverride: null,
  msg: null, // {text, t}
  hintText: null,
  progressT: 0,
  maxX: 0,
  endingKind: null,
  endingT: 0,
  aimPoint: { x: 3, y: 1 },
  look: { x: 0, y: 3, d: 15.5 },
  stats: { deaths: 0 },
  autoplay: false,
};
ctx.P = game.P;

let R = null, wick = null, beam = null, dust = null;
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), ray = new THREE.Raycaster(), zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), ndc = new THREE.Vector2();

export function initGame(r) {
  R = r;
  ctx.R = r;
  wick = createWick(r.scene);
  beam = createBeam(r.scene, CONE);
  dust = createDust(r.scene);
  ctx.particles = createParticles(r.scene);
  ctx.die = die;
  ctx.say = say;
  ctx.cutscene = runCutscene;
  ctx.flash = (x, y, color = 0xffd890) => { ctx.particles.burst(x, y, 0.3, color, 40, 3.5, 1.1); sfxs.puzzle(); game.flashT = 0.35; };
  ctx.progress = () => { game.progressT = ctx.t; game.hintText = null; };
  ctx.ending = startEnding;
  ctx.game = game;
}

// ------------------------------------------------------------------ loading
export function loadLevel(index, cp = 0, opts = {}) {
  const def = LEVELS[index];
  if (game.lv) { R.scene.remove(game.lv.group); disposeTree(game.lv.group); }
  reseed(1000 + index * 97 + cp * 13);
  const lv = createLevelRuntime(def, index, cp);
  ctx.lv = lv;
  game.lv = lv;
  game.levelIndex = index;
  R.scene.add(lv.group);
  const P = game.P;
  Object.assign(P, makePlayer(), { has: def.startsWithTorch !== false || cp > 0 });
  const k = createKit(lv);
  def.build(k, cp);
  const c = lv.cps[cp] || lv.cps[0];
  P.x = c[0]; P.y = c[1] + 0.02; P.face = c[2] ?? 1;
  // a fresh start begins at the far end of the opening stretch; a respawn at
  // the first checkpoint does not make you climb it again
  if (cp === 0 && !opts.respawn && lv.x0 < 0) { P.x = lv.x0 + 2; P.y = 0.02; P.face = 1; }
  P.dir.x = P.face; P.dir.y = 0;
  game.aimPoint = { x: P.x + P.face * 3, y: P.y + 0.8 };
  if (lv.onSpawn) lv.onSpawn(P, cp);
  game.death = null; game.cut = null; game.camOverride = null; game.endingKind = null;
  game.progressT = ctx.t; game.hintText = null; game.maxX = P.x;
  for (const t of lv.trigs) if (t.x < P.x - 0.5 && !t.always) t.done = true; // don't replay what's behind you
  // look
  R.scene.fog.color.setHex(def.fog ?? 0x05080a);
  R.scene.fog.density = def.fogDensity ?? 0.028;
  R.scene.background.setHex(def.bg ?? 0x020304);
  R.hemi.color.setHex(def.hemi ?? 0x8aa0b0);
  R.hemi.intensity = def.hemiI ?? 0.12;
  R.rim.intensity = def.rimI ?? 0.35;
  R.rim.color.setHex(def.rim ?? 0x7f9cc4);
  setArea(def.area);
  snapCamera();
  ctx.particles.clear();
  ctx.bus.emit('level-loaded', lv);
  return lv;
}

// start (or restart) a level from the menus, with a title card
export function startLevel(index, cp = 0, opts = {}) {
  game.state = 'play'; game.transition = null;
  loadLevel(index, cp);
  save.started = true;
  save.cur = { level: index, cp };
  save.unlocked = max(save.unlocked, index);
  store();
  if (!opts.noCard) showCard(index);
}

function showCard(index) {
  const d = LEVELS[index];
  game.card = { title: d.name, sub: `${d.areaName} · ${index + 1} of ${LEVELS.length}`, t: 0, dur: 3.2 };
}

// ------------------------------------------------------------------ events
export function say(text, dur = 4) {
  game.msg = { text, t: dur };
  ctx.bus.emit('say', text, dur);
}

export function die(msg) {
  const P = game.P;
  if (P.dead || game.transition || game.state !== 'play' || game.endingKind) return;
  P.dead = true;
  game.death = { t: 0, msg: msg || DEATH_LINES[Math.floor(vrand() * DEATH_LINES.length)], sub: DEATH_LINES[Math.floor(vrand() * DEATH_LINES.length)], reloaded: false };
  save.deaths = (save.deaths || 0) + 1; game.stats.deaths++;
  sfxs.death();
  ctx.shake = max(ctx.shake, 0.35);
  ctx.bus.emit('death', msg);
}

function respawn() {
  const cp = game.lv.cp;
  loadLevel(game.levelIndex, cp, { respawn: true });
  ctx.bus.emit('respawn', cp);
}

function completeLevel() {
  if (game.transition) return;
  const next = game.levelIndex + 1;
  save.unlocked = max(save.unlocked, next);
  save.cur = { level: next, cp: 0 };
  store();
  sfxs.chime(5);
  game.transition = { t: 0, next };
  ctx.bus.emit('level-complete', game.levelIndex);
}

function runCutscene(steps) {
  game.cut = { steps, i: -1, t: 0, cur: null };
  nextCutStep();
}
function nextCutStep() {
  const c = game.cut;
  c.i++; c.t = 0;
  if (c.i >= c.steps.length) { game.cut = null; game.camOverride = null; game.P.locked = false; return; }
  const s = c.steps[c.i];
  c.cur = s;
  if (s.lock !== false) game.P.locked = true;
  if (s.say) say(s.say[0], s.say[1] ?? 3);
  if (s.fn) s.fn();
  if (s.cam) game.camOverride = { from: { ...game.look }, to: s.cam, dur: s.dur ?? 1.5, t: 0 };
  if (s.release) game.camOverride = null;
}

function startEnding(kind) {
  if (game.endingKind) return;
  game.endingKind = kind;
  game.endingT = 0;
  save.endings[kind] = true;
  save.cur = { level: LEVELS.length - 1, cp: 0 };
  store();
  sfxs.ending(kind);
  ctx.bus.emit('ending-start', kind);
}

// ------------------------------------------------------------------ simulation
const ctl = { move: 0, run: false, duck: false, jumpHeld: false, use: false };

export function step(dt = DT) {
  const lv = game.lv, P = game.P;
  if (!lv) return;
  ctx.t += dt;
  for (const s of lv.solids) { s.dx = 0; s.dy = 0; }
  for (const u of lv.updates) u(dt);

  const playing = game.state === 'play' && !game.transition;
  const free = playing && !P.dead && !P.locked && !game.endingKind;
  // controls
  ctl.move = free ? (held('right') ? 1 : 0) - (held('left') ? 1 : 0) : 0;
  ctl.run = held('run') || (input.touch && !input.bot && !!input.touchRun);
  ctl.duck = held('duck');
  ctl.jumpHeld = held('jump');
  ctl.use = held('use');
  if (free && consume('jump')) P.buf = 0.13; else if (!free) consume('jump');
  if (consume('torch') && free && P.has) { P.torch = !P.torch; sfxs.click(P.torch); ctx.bus.emit('torch', P.torch); }

  // aiming
  updateAim(P);

  const wasGround = !!P.ground;
  stepPlayer(P, lv, ctl, dt, hooks);
  // noise: footsteps the monsters can hear
  P.landNoise = max(0, P.landNoise - dt);
  const moving = P.ground && abs(P.vx) > 0.6;
  P.noise = P.dead ? 0 : moving ? (P.duck ? 0 : ctl.run ? 7 : 3.2) : 0;
  if (P.landNoise > 0) P.noise = max(P.noise, 4.5);
  if (P.ground?.silent || P.ground?.shadow) P.noise = 0;
  if (moving) {
    P.stepT += abs(P.vx) * dt;
    if (P.stepT > 1.1) { P.stepT = 0; if (!P.duck) sfxs.step(P.x, P.ground?.soft, ctl.run); }
  }
  // on the water (rafts, floating crates)
  const g = P.ground;
  P.onWater = !!(g && (g.onWater || (g.crate && g.crate.floats)));
  if (P.onWater && (abs(P.vx) > 0.6 || (!wasGround && P.ground))) ripple(P.x, !wasGround ? 1 : ctl.run ? 0.8 : P.duck ? 0.15 : 0.5);

  if (playing && !P.dead) gameplayChecks(dt);
  updateWakes(P, lv, dt);
  if (P.wet > 0) P.wet -= dt;

  // awareness
  let a = 0, nearest = 99;
  for (const m of lv.monsters) if (m.on !== false) { a = max(a, m.alert || 0); if (m.kind !== 'doll' || m.moving > 0) nearest = min(nearest, abs((m.x ?? 0) - P.x)); }
  game.alert = a;
  game.nearest = nearest;
  game.fear = clamp(max(a * 0.9, nearest < 6 ? (6 - nearest) / 6 : 0), 0, 1);

  timers(dt);
}

const hooks = {
  jump() { sfxs.jump(); },
  land(soft, speed, s) {
    const P = game.P;
    P.landSpeed = speed || 0;
    sfxs.land(soft);
    if (!soft && speed > 6) P.landNoise = 0.15;
    if (speed > 9) ctx.particles?.burst(P.x, P.y + 0.05, 0.3, 0x8a7a6a, 6, 1.2, 0.5, { sy: 0.3, gravity: 3 });
  },
  climb() { sfxs.step(game.P.x, true); },
  crush() { die('Crushed.'); },
};

function ripple(x, s) { for (const w of game.lv.rippleTargets) w.ripple(x, s); }

function updateAim(P) {
  let tx, ty;
  const shoulderY = P.y + (P.duck ? 0.42 : 0.7);
  if (input.bot || input.aimMode === 'world') {
    if (input.world) { tx = input.world.x; ty = input.world.y; } else { tx = P.x + P.face * 4; ty = shoulderY; }
  } else if (input.aimMode === 'stick') { tx = P.x + input.stick.x * 5; ty = shoulderY + input.stick.y * 5; }
  else if (input.aimMode === 'touch' && (performance.now() - (input.touchAimT || 0) > 2500)) { tx = P.x + P.face * 5; ty = shoulderY + 0.4; }
  else { tx = game.aimPoint.x; ty = game.aimPoint.y; }
  const dx = tx - P.x, dy = ty - shoulderY, d = hypot(dx, dy);
  if (d > 0.25) {
    P.dir.x = dx / d; P.dir.y = dy / d;
    if (abs(dx) > 0.2 && !P.push) P.face = Math.sign(dx);
  }
  // on touch with no aim, face where you walk
  if (input.aimMode === 'touch' && !input.bot && performance.now() - (input.touchAimT || 0) > 2500 && abs(P.vx) > 0.3) P.face = Math.sign(P.vx);
}

function gameplayChecks(dt) {
  const lv = game.lv, P = game.P;
  // falling out of the world
  if (P.y < lv.killY) { die('It is a long way down.'); return; }
  for (const h of lv.hazards) {
    if (h.on && P.x + PW * 0.6 > h.x0 && P.x - PW * 0.6 < h.x1 && P.y + 0.6 > h.y0 && P.y < h.y1) { die(h.msg); return; }
  }
  // water jets soak the torch
  for (const j of lv.jets) {
    if (j.on && abs(P.x - j.x) < 0.5 && P.y < j.top && P.y + 1.2 > j.bot) {
      if (P.wet <= 0.3 && P.has) { sfxs.fizz(); say('Your torch is soaked. Give it a moment.', 2.2); ctx.particles.burst(P.x, P.y + 0.8, 0.4, 0x9fd0cf, 16, 2, 0.6, { gravity: 8 }); }
      P.wet = max(P.wet, j.soak ?? 2.6);
    }
  }
  // story triggers
  for (const t of lv.trigs) {
    if (!t.done && P.x >= t.x && P.y >= t.y0 && P.y <= t.y1) { t.done = true; t.fn(); }
  }
  // checkpoints
  const chased = lv.monsters.some((m) => m.state === 'chase' && m.on);
  lv.cps.forEach((c, i) => {
    if (i > lv.cp && P.x >= c[0] - 0.3 && P.x <= c[0] + 3 && abs(P.y - c[1]) < 0.6 && P.ground && !chased) {
      lv.cp = i;
      save.cur = { level: game.levelIndex, cp: i }; store();
      for (let j = 0; j <= i; j++) { const m = lv.cpMarks[j]; if (m && !m.lit) { m.lit = true; m.fm.emissiveIntensity = 2.5; m.gl.material.opacity = 0.45; } }
      sfxs.checkpoint();
      ctx.particles.burst(c[0], c[1] + 0.4, -0.9, 0xffa040, 18, 1.2, 1, { up: 1 });
      ctx.bus.emit('checkpoint', i);
      ctx.progress();
    }
  });
  // sparks
  for (const s of lv.sparks) {
    if (!s.got && hypot(P.x - s.x, P.y + 0.6 - s.y) < 0.85) {
      s.got = true; s.g.visible = false;
      save.sparks[s.id] = true; store();
      sfxs.spark();
      ctx.particles.burst(s.x, s.y, 0.2, 0xffe0a0, 30, 2.5, 1.2);
      say(`A lost spark. (${sparkCount()} of 30)`, 2.5);
      ctx.bus.emit('spark', s.id);
    }
  }
  // use prompts
  const u = currentUse();
  if (consume('use') && u) { u.fn(); ctx.progress(); }
  // exit
  const e = lv.exit;
  if (e && P.ground && P.x > e.x && abs(P.y - e.y) < 1.5) completeLevel();
  // progress for hints
  if (P.x > game.maxX + 2) { game.maxX = P.x; game.progressT = ctx.t; game.hintText = null; }
}

export function currentUse() {
  const lv = game.lv, P = game.P;
  if (!lv || P.dead || game.endingKind) return null;
  return lv.uses.find((u) => u.on && abs(P.x - u.x) < u.w && P.y > u.y - 0.5 && P.y < u.y + u.h) || null;
}

function timers(dt) {
  const P = game.P;
  if (game.death) {
    game.death.t += dt;
    if (game.death.t > 0.75 && !game.death.reloaded) { game.death.reloaded = true; respawn(); game.death = { ...game.death, t: 0.75, reloaded: true, after: 0 }; }
    else if (game.death.reloaded) { game.death.after = (game.death.after || 0) + dt; if (game.death.after > 0.5) game.death = null; }
  }
  if (game.transition) {
    game.transition.t += dt;
    if (game.transition.t > 0.8 && !game.transition.loaded) {
      game.transition.loaded = true;
      if (game.transition.next < LEVELS.length) { loadLevel(game.transition.next, 0); showCard(game.transition.next); }
    }
    if (game.transition.t > 1.3) game.transition = null;
  }
  if (game.card) { game.card.t += dt; if (game.card.t > game.card.dur) game.card = null; }
  if (game.msg) { game.msg.t -= dt; if (game.msg.t <= 0) game.msg = null; }
  if (game.cut) {
    const c = game.cut, s = c.cur;
    c.t += dt;
    if (game.camOverride) game.camOverride.t += dt;
    const dur = s.wait ?? s.dur ?? 0;
    if (c.t >= dur) nextCutStep();
  }
  if (game.endingKind) game.endingT += dt;
  // gentle hints after a minute without progress
  if (game.state === 'play' && !game.hintText && save.settings.hints && ctx.t - game.progressT > 60 && !P.dead) {
    const h = game.lv.hints.find((h) => P.x >= h.x0 && P.x <= h.x1);
    if (h) { game.hintText = h.text; ctx.bus.emit('hint', h.text); }
  }
  ctx.shake = max(0, ctx.shake - dt * 1.5);
}

// ------------------------------------------------------------------ drawing
export function snapCamera() {
  const P = game.P;
  game.look.x = camTargetX(); game.look.y = max(2.4, P.y + 1.7);
}
function camTargetX() {
  const P = game.P, lv = game.lv;
  const aspect = R.camera.aspect || 1.6;
  const halfW = Math.tan((R.camera.fov * PI) / 360) * game.look.d * aspect;
  const x0 = lv.x0 || 0, margin = min(halfW * 0.85, (lv.len - x0) / 2);
  return clamp(P.x + P.face * 1.3 + P.vx * 0.25, x0 + margin - 1, lv.len - margin + 1);
}

let beatT = 0, fpsAcc = 0, fpsN = 0;
export function draw(dt) {
  const lv = game.lv, P = game.P;
  if (!lv) return;
  const cam = R.camera;
  // camera
  const portrait = cam.aspect < 1;
  let dist = portrait ? 22 : 15.5, yOff = 0, zone = null;
  for (const z of lv.camZones) if (P.x >= z.x0 && P.x <= z.x1) zone = z;
  if (zone) { dist = (zone.dist ?? 15.5) * (portrait ? 1.35 : 1); yOff = zone.y ?? 0; }
  game.look.d = damp(game.look.d, dist, 2, dt);
  let lx = camTargetX(), ly = max(2.4, P.y + 1.7 + (P.duck ? -0.3 : 0)) + yOff;
  if (zone && zone.lockY != null) ly = zone.lockY;
  if (zone && zone.lockX != null) lx = zone.lockX;
  game.look.x = damp(game.look.x, lx, 3.2, dt);
  game.look.y = damp(game.look.y, ly, 3.4, dt);
  let cx = game.look.x, cy = game.look.y, cd = game.look.d;
  if (game.camOverride) {
    const o = game.camOverride, k = Math.min(1, o.t / o.dur), e = k * k * (3 - 2 * k);
    cx = lerp(o.from.x, o.to.x, e); cy = lerp(o.from.y, o.to.y, e); cd = lerp(o.from.d, o.to.d ?? o.from.d, e);
    game.look.x = cx; game.look.y = cy;
  }
  if (game.state === 'title') { cx = P.x + 3.5; cy = 3.2; cd = 12; }
  const sh = save.settings.shake ? ctx.shake * 0.35 : 0;
  cam.position.set(cx + sin(ctx.t * 31) * sh, cy + 1.5 + sin(ctx.t * 37) * sh, cd);
  cam.lookAt(cx, cy - 0.15, -1);
  cam.updateMatrixWorld();

  // mouse / touch aim -> world point on the play plane
  if (input.aimMode === 'mouse' || input.aimMode === 'touch') {
    ndc.set(input.sx, input.sy);
    ray.setFromCamera(ndc, cam);
    if (ray.ray.intersectPlane(zPlane, tmpV)) { game.aimPoint.x = tmpV.x; game.aimPoint.y = tmpV.y; }
  }
  if (game.state === 'title') { P.dir.x = 0.9; P.dir.y = 0.42 + sin(ctx.t * 0.5) * 0.08; }

  // Wick
  const on = torchOn(P);
  game.torchI = damp(game.torchI || 0, on ? 1 : 0, 18, dt);
  const sputter = P.wet > 0 && P.wet < 0.8 ? (sin(ctx.t * 60) > 0 ? 0.5 : 0) : 0;
  const flick = 0.95 + sin(ctx.t * 23) * 0.025 + sin(ctx.t * 7.3) * 0.02 + (vrand() - 0.5) * 0.03;
  const I = (game.torchI + sputter) * flick;
  wick.pose(P, dt, { t: ctx.t, fear: game.fear, torchI: I, hidden: (P.dead && game.death?.t > 0.4) || P.hidden, landSpeed: P.landSpeed, eyeBoost: lv.eyeBoost });

  // torch light, beam, dust
  const h = hand(P);
  tmpV.set(h.x + P.dir.x * 0.3, h.y + P.dir.y * 0.3, 0.26);
  tmpV2.set(h.x + P.dir.x * 8, h.y + P.dir.y * 8, -1.2);
  R.torch.position.copy(tmpV); R.torch.target.position.set(tmpV2.x, tmpV2.y, -3.6);
  R.torch.intensity = I * 95;
  beam.set(tmpV, tmpV2, I, ctx.t);
  dust.uniforms.t.value = ctx.t; dust.uniforms.on.value = I;
  dust.uniforms.o.value.copy(tmpV); dust.uniforms.d.value.copy(tmpV2).sub(tmpV).normalize();
  dust.uniforms.c.value.set(cx, cy, 0);
  dust.uniforms.px.value = R.renderer.getPixelRatio();
  R.glow.position.set(P.x + 0.2, P.y + 1.0, 1.4);
  R.glow.intensity = (lv.glowBoost ?? 1) * (on ? 1.2 : 2.2);
  R.rim.position.set(cx - 4, cy + 12, -14); R.rim.target.position.set(cx, cy, 0);

  // practical lights: give the pool to the nearest/most important lamps
  const cand = lv.lamps.filter((l) => l.i > 0.01);
  cand.sort((a, b) => abs(a.x - cx) - (a.prio || 0) * 8 - (abs(b.x - cx) - (b.prio || 0) * 8));
  for (let i = 0; i < POOL; i++) {
    const L = R.pool[i], l = cand[i];
    if (!l || abs(l.x - cx) > 30) { L.intensity = 0; continue; }
    L.position.set(l.x, l.y, l.z); L.color.setHex(l.c);
    let f = 1;
    if (l.fl) { const q = sin(ctx.t * 2.1 + l.ph) + sin(ctx.t * 5.3 + l.ph * 2) * 0.4; f = q > 1.15 ? vrnd(0.15, 0.7) : 1; }
    L.intensity = l.i * 14 * f;
    if (l.bm) l.bm.emissiveIntensity = 1.8 * f;
    if (l.gl) l.gl.material.opacity = 0.45 * f;
  }
  // wake rings: gentle brass shimmer, flaring when lit
  for (const w of lv.wakes) {
    if (!w.ring) continue;
    w.ring.position.set(w.x, w.y, w.z);
    w.ring.material.emissiveIntensity = (w.disabled ? 0.05 : 0.35 + 0.18 * sin(ctx.t * 2 + w.x)) + w.amt * 2.6;
    w.ring.rotation.z = ctx.t * 0.4;
    w.ring.scale.setScalar(1 + w.amt * 0.12);
    w.ring.visible = !w.hidden;
    if (w.shimmer) { w.shimmer.position.set(w.x, w.y, w.z + 0.05); w.shimmer.material.opacity = w.hidden || w.disabled ? 0 : 0.06 + 0.04 * sin(ctx.t * 2.5 + w.x) + w.amt * 0.35; }
  }
  for (const s of lv.sparks) if (!s.got) { s.g.position.y = s.y + sin(ctx.t * 1.8 + s.x) * 0.1; s.h.material.opacity = 0.5 + sin(ctx.t * 3 + s.x) * 0.15; }
  for (const n of lv.notes) n.gl.material.opacity = 0.18 + sin(ctx.t * 2 + n.x) * 0.08;

  ctx.particles.update(dt);
  R.renderer.render(R.scene, cam);

  // heartbeat when something is close
  if (game.state === 'play' && !P.dead) {
    beatT -= dt;
    const n = game.nearest ?? 99;
    if ((n < 9 || game.alert > 0.6) && beatT < 0) { beatT = 0.32 + min(n, 9) * 0.07 - game.alert * 0.1; sfxs.beat(clamp(1 - n / 10, 0.3, 1)); }
  }
  tickAudio(dt, { x: P.x, torch: on && game.state === 'play', flicker: sputter });
}
