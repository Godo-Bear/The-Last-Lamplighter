// window.LL: a debug and test hook. The Playwright bot drives the real game
// through it, and the autopilot replays each level's written solution using
// the same controls a player has (move, jump, duck, run, aim, torch, use).
import { game, step, draw, startLevel, loadLevel, die, DT, snapCamera } from './game.js';
import { updateUI, hideMenu } from './ui/ui.js';
import { ctx } from './ctx.js';
import { input, press } from './input.js';
import { save, store, resetProgress, sparkCount } from './save.js';
import { LEVELS } from './levels/index.js';
import { torchOn } from './light.js';
import { abs, sign, hypot } from './util.js';

const keys = { left: false, right: false, run: false, duck: false, jump: false, use: false };
function release() { for (const k in keys) keys[k] = false; }

// ---- solution step builders (S) -------------------------------------------
export const S = {
  go: (xx, o = {}) => ({ name: `go ${typeof xx === 'function' ? 'fn' : xx}`, o, timeout: o.timeout ?? 25, tick(t) {
    const x = typeof xx === 'function' ? xx() : xx;
    const P = game.P, dx = x - P.x, tol = o.tol ?? 0.15;
    if (o.until && o.until(game, ctx)) { release(); return true; }
    keys.left = keys.right = false; keys.run = false; keys.duck = !!o.creep;
    if (abs(dx) < tol) { keys.jump = false; return (o.air || P.ground) && abs(P.vx) < (o.vtol ?? 0.6); }
    const d = sign(dx);
    if (abs(dx) > 0.08) { keys[d > 0 ? 'right' : 'left'] = true; }
    keys.run = !!o.run && abs(dx) > 0.9;
    // close in gently so we don't overshoot
    if (abs(dx) < 0.35 && abs(P.vx) > 1.5) keys.left = keys.right = false;
    // auto jump when blocked by a wall
    if (o.autoJump !== false && P.ground && abs(P.vx) < 0.25 && !P.push && !o.creep) { t.blocked = (t.blocked || 0) + 1; if (t.blocked > 4) { press('jump'); t.jh = 0.3; t.blocked = 0; } }
    else t.blocked = 0;
    if (t.jh > 0) { t.jh -= DT; keys.jump = true; } else keys.jump = false;
    return false;
  } }),
  // jump, holding a direction (-1, 0, 1) until landing
  jump: (dir = 0, o = {}) => ({ name: `jump ${dir}`, timeout: o.timeout ?? 4, tick(t) {
    const P = game.P;
    t.n = (t.n || 0) + 1;
    if (t.n === 1) { press('jump'); t.air = false; t.wait = 0; }
    t.wait += DT;
    keys.jump = t.wait < (o.jh ?? 0.45);
    const holdDir = o.hold == null || t.wait < o.hold;
    keys.left = holdDir && dir < 0; keys.right = holdDir && dir > 0; keys.run = !!o.run; keys.duck = false;
    if (o.stopAt != null && ((dir > 0 && P.x >= o.stopAt) || (dir < 0 && P.x <= o.stopAt))) { keys.left = keys.right = false; }
    if (!P.ground || P.climb) t.air = true;
    if (t.n > 8 && t.air && P.ground && !P.climb) { keys.left = keys.right = keys.jump = false; return true; }
    if (t.n > 20 && !t.air && P.ground) { press('jump'); t.n = 1; }
    return false;
  } }),
  aim: (x, y) => ({ name: `aim ${x},${y}`, tick() { input.world = { x, y }; aimFn = null; return true; } }),
  aimAt: (fn) => ({ name: 'aim fn', tick() { aimFn = fn; return true; } }),
  aimRel: (dx, dy) => ({ name: `aimRel ${dx},${dy}`, tick() { aimFn = () => ({ x: game.P.x + dx, y: game.P.y + 0.7 + dy }); return true; } }),
  torch: (on) => ({ name: `torch ${on}`, tick() { const P = game.P; if (P.has && P.torch !== on) press('torch'); return true; } }),
  wait: (sec) => ({ name: `wait ${sec}`, timeout: sec + 5, tick(t) { release(); keys.duck = !!t.duckHold; t.w = (t.w || 0) + DT; return t.w >= sec; } }),
  waitDuck: (sec) => ({ name: `waitDuck ${sec}`, timeout: sec + 5, tick(t) { release(); keys.duck = true; t.w = (t.w || 0) + DT; return t.w >= sec; } }),
  until: (fn, timeout = 20, desc = 'condition', o = {}) => ({ name: `until ${desc}`, timeout, tick() {
    if (!o.keep) release(); if (o.duck) keys.duck = true;
    if (o.track) { const dx = o.track() - game.P.x, tl = o.tol ?? 0.15; keys.right = dx > tl; keys.left = dx < -tl; if (o.creepTrack && (keys.right || keys.left)) keys.duck = true; }
    return !!fn(game, ctx);
  } }),
  hold: (k, sec, until) => ({ name: `hold ${Object.keys(k)}`, timeout: sec + 5, tick(t) { release(); Object.assign(keys, k); t.w = (t.w || 0) + DT; if (t.w >= sec || (until && until(game, ctx))) { release(); return true; } return false; } }),
  use: () => ({ name: 'use', tick() { press('use'); return true; } }),
  call: (fn, desc = 'call') => ({ name: desc, tick() { fn(game, ctx); return true; } }),
  cp: (i) => ({ name: `cp ${i}`, cpMarker: i, tick() { return true; } }),
  log: (m) => ({ name: 'log', tick() { log.push(typeof m === 'function' ? m(game, ctx) : m); return true; } }),
};
let aimFn = null, log = [];

export function runSolution(levelIndex, opts = {}) {
  const def = LEVELS[levelIndex];
  const fromCp = opts.fromCp || 0;
  game.autoplay = true;
  input.bot = keys; input.aimMode = 'world'; input.world = null; aimFn = null; release(); log = [];
  input.pressed.clear();
  hideMenu();
  startLevel(levelIndex, fromCp, { noCard: true });
  const steps = (opts.variant && def.solutions?.[opts.variant] ? def.solutions[opts.variant] : def.solution)(S).flat(Infinity);
  if (fromCp === 0 && game.lv.preludeSteps) steps.unshift(...game.lv.preludeSteps(S));
  let i = 0;
  if (fromCp > 0) { const m = steps.findIndex((s) => s.cpMarker === fromCp); if (m < 0) return { ok: false, error: `no cp marker ${fromCp}` }; i = m + 1; }
  const report = { level: levelIndex, name: def.name, fromCp, ok: false, deaths: [], cps: [fromCp], sparks: [], time: 0, failStep: null, log };
  const off = [
    ctx.bus.on('death', (m) => report.deaths.push({ msg: m, step: steps[i]?.name, x: +game.P.x.toFixed(2), y: +game.P.y.toFixed(2), t: +report.time.toFixed(1) })),
    ctx.bus.on('checkpoint', (c) => report.cps.push(c)),
    ctx.bus.on('spark', (id) => report.sparks.push(id)),
    ctx.bus.on('level-complete', () => { report.completed = true; }),
    ctx.bus.on('ending-start', (k) => { report.ending = k; report.completed = true; }),
  ];
  const maxT = opts.maxTime ?? 900;
  let task = null, taskT = 0;
  const startIdx = i;
  while (report.time < maxT) {
    if (!task) {
      if (i >= steps.length) { // out of steps: wait a little for completion
        if (report.completed) break;
        task = S.wait(1); task.extra = true; report.outOfSteps = (report.outOfSteps || 0) + 1;
        if (report.outOfSteps > 8) break;
      } else task = steps[i];
      taskT = 0; task._s = {};
    }
    if (aimFn) input.world = aimFn();
    const done = task.tick(task._s);
    if (done) { if (!task.extra) i++; task = null; continue; }
    step(DT); report.time += DT; taskT += DT;
    if (report.deaths.length && !opts.allowDeath) { report.failStep = `${steps[i]?.name} (#${i})`; break; }
    if (task && taskT > (task.timeout ?? 30)) { report.failStep = `timeout: ${task.name} (#${i})`; break; }
    if (report.completed && i >= steps.length) break;
    if (report.completed && opts.stopOnComplete !== false) { for (let k = 0; k < 30; k++) step(DT); break; }
  }
  off.forEach((f) => f());
  release(); input.bot = null; input.world = null; aimFn = null;
  report.ok = !!report.completed && (!report.deaths.length || opts.allowDeath);
  report.time = +report.time.toFixed(1);
  report.pos = { x: +game.P.x.toFixed(2), y: +game.P.y.toFixed(2) };
  report.stepsRun = i - startIdx; report.totalSteps = steps.length;
  report.maxCp = Math.max(...report.cps);
  report.cpCount = (game.lv?.cps || []).length;
  game.autoplay = false;
  return report;
}

export function installDebug() {
  window.LL = {
    game, ctx, levels: LEVELS, save, S,
    get manual() { return !!this._manual; }, set manual(v) { this._manual = v; },
    start(i, cp = 0) { game.autoplay = true; hideMenu(); startLevel(i, cp, { noCard: true }); return this.state(); },
    // set up a view for a screenshot: level i, player at x (y found by dropping), story triggers behind skipped
    shot(i, x, y = null, o = {}) {
      this.start(i, o.cp || 0);
      const lv = game.lv;
      for (const t of lv.trigs) if (t.x <= x + 0.5) t.done = true;
      game.cut = null; game.camOverride = null; game.P.locked = false; game.msg = null;
      if (o.torch === false) game.P.torch = false;
      this.teleport(x, y ?? 12);
      if (o.aim) this.aim(o.aim[0], o.aim[1]);
      this.step(o.steps ?? 120);
      snapCamera(); game.look.d = o.d ?? 15.5; if (o.d) { game.look.y = game.P.y + 0.6; } this.frame(o.frames ?? 3);
      return this.state();
    },
    load: loadLevel,
    step(n = 1) { for (let k = 0; k < n; k++) step(DT); return this.state(); },
    frame(n = 1, d) { for (let k = 0; k < n; k++) { if (d) { game.look.d = d; game.look.y = game.P.y + 0.3; } draw(DT); updateUI(DT); } },
    kill(msg = 'test') { die(msg); },
    teleport(x, y) { const P = game.P; P.x = x; P.y = y; P.vx = P.vy = 0; P.ground = null; },
    setKeys(k) { input.bot = Object.assign({ left: false, right: false, run: false, duck: false, jump: false, use: false }, k); },
    clearKeys() { input.bot = null; },
    press,
    aim(x, y) { input.aimMode = 'world'; input.world = { x, y }; },
    resetSave() { resetProgress(); for (const k of Object.keys(save.sparks)) delete save.sparks[k]; store(); },
    giveAllSparks() { for (let l = 1; l <= 15; l++) for (const n of [1, 2]) save.sparks[`L${l}-${n}`] = true; store(); },
    sparkCount,
    runSolution,
    state() {
      const P = game.P, lv = game.lv;
      return {
        state: game.state, level: game.levelIndex, cp: lv?.cp, cps: lv?.cps?.length, x: +P.x.toFixed(3), y: +P.y.toFixed(3), vx: +P.vx.toFixed(2), vy: +P.vy.toFixed(2),
        dead: P.dead, dying: !!game.death, ground: !!P.ground, torch: torchOn(P), alert: +game.alert.toFixed(2), t: +ctx.t.toFixed(2),
        transition: !!game.transition, ending: game.endingKind, sparks: lv?.sparks.map((s) => s.id), exit: lv?.exit,
        monsters: lv?.monsters.map((m) => ({ kind: m.kind, x: +(m.x ?? 0).toFixed(2), state: m.state, on: m.on !== false })),
      };
    },
  };
}
