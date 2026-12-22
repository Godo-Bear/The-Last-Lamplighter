// The Cook: huge, works at a chopping board in the background. Hunts by smell:
// keep moving while he chops; when he stops and sniffs, get behind something.
import { box, cyl, ball, cone, lathe, group } from '../engine/mesh.js';
import { C, P as paintM } from '../engine/materials.js';
import { glowSpriteOwn } from '../engine/fx.js';
import { ctx } from '../ctx.js';
import { sfxs } from '../audio.js';
import { playerHidden } from './common.js';
import { clamp, lerp, min, max, sin, PI, abs, rnd } from '../util.js';

function model(x, y, z, scale) {
  const g = group(x, y, z);
  g.scale.setScalar(scale);
  const ap = paintM('#cfc4a8', '#a89c80', 'weave', { stain: 4 }), sk = C(0xa58672, 0.75), wh = C(0xd8d2c2, 0.6), dk = C(0x2b2522, 0.9);
  lathe([[3, 0], [3.15, 2.6], [2.8, 5.4], [1.6, 7.3], [0.6, 7.9]], C(0x3d3430, 0.9), 0, 0, 0, g, 20); // body
  lathe([[2.4, 0.3], [2.6, 2.6], [2.3, 5.2], [1.4, 6.6]], ap, 0.75, 0, 0, g, 20).scale.set(0.8, 1, 0.9); // apron front
  const hd = group(0, 8.5, 0, g);
  ball(1.2, sk, 0, 0, 0, hd).scale.set(1, 1.1, 1);
  ball(0.55, sk, -0.2, -0.75, 0.6, hd).scale.set(1.5, 0.7, 1.1); // jowls
  const nose = cone(0.45, 1.8, sk, 0, -0.1, 1.45, hd, 14); nose.rotation.x = PI / 2 + 0.3;
  const nostrils = [-0.15, 0.15].map((q) => ball(0.12, dk, q, -0.35, 2.15, hd, 8, 6));
  cyl(1.2, 1.15, 0.5, wh, 0, 0.9, 0, hd);
  const hat = ball(1.55, wh, 0.25, 2, 0, hd); hat.scale.y = 0.75;
  for (const q of [-0.42, 0.42]) { const s = box(0.5, 0.06, 0.06, C(0x0a0808), q, 0.25, 1.1, hd); s.rotation.z = q * 0.5; } // squinting slits
  const arms = [-1, 1].map((q) => {
    const a = group(q * 2.1, 6.2, 0.4, g);
    const up = cyl(0.55, 0.45, 3.4, C(0x3d3430, 0.9), 0, -1.5, 0.6, a); up.rotation.x = -0.5;
    ball(0.6, sk, 0, -3, 1.5, a);
    return a;
  });
  const cleaver = group(0, -3, 1.7, arms[1]);
  box(0.12, 1.4, 2.0, C(0xaab0ae, 0.25, 0.85), 0, 0.7, 1.0, cleaver);
  box(0.25, 0.9, 0.25, C(0x3a2416), 0, 0, 0, cleaver);
  // the chopping board and a heap of something
  const board = box(5, 0.35, 2.6, paintM('#8a6a48', '#3a2818', 'plank'), 0, 3.6, 2.2, g);
  for (let i = 0; i < 4; i++) ball(0.4, C([0x7a3a2a, 0x5f6e3a, 0x8a6a3a, 0x6a3a5a][i], 0.8), -1.5 + i * 0.8, 4.0, 2.2, g, 10, 8);
  const eyeL = glowSpriteOwn(0xff6a3a, 0.9, 0); eyeL.position.set(0, 0.3, 1.3); hd.add(eyeL);
  return { g, hd, arms, nose, eyeL };
}

export function createCook(o) {
  const scale = o.scale ?? 1;
  const m = model(o.x, o.y ?? 0, o.z ?? -4.6, scale);
  const c = {
    kind: 'cook', m, x: o.x, minX: o.minX ?? o.x - 10, maxX: o.maxX ?? o.x + 10, follow: o.follow ?? true,
    cs: 0, ct: o.firstChop ?? 4, turn: PI, alert: 0, on: o.on ?? true, grace: 0,
    chop: o.chop || [3.4, 4.6], warn: o.warn ?? 1.1, smell: o.smell ?? 1.8,
    active: o.active || (() => true), lamp: { x: o.x, y: 9, z: -2, i: 0, c: 0xff4a24, prio: 1 },
    y: o.y ?? 0, sniffs: 0,
  };
  c.update = (dt) => {
    const { P } = ctx;
    m.g.visible = c.on;
    c.lamp.i = 0;
    if (!c.on) { c.alert = 0; return; }
    const act = c.active(P) && !P.dead;
    if (c.follow) c.x = lerp(c.x, clamp(P.x + 1.5, c.minX, c.maxX), dt * 0.3);
    m.g.position.x = c.x;
    if (act) {
      c.ct -= dt;
      if (c.ct <= 0) {
        c.cs = (c.cs + 1) % 3;
        c.ct = [rnd(c.chop[0], c.chop[1]), c.warn, c.smell][c.cs];
        if (c.cs === 1) { sfxs.sniff(c.x); c.sniffs++; ctx.bus.emit('cook-sniff', c); }
        if (c.cs === 2) c.grace = 0.25;
      }
    } else { c.cs = 0; c.ct = 2.5; }
    const hidden = playerHidden() || (ctx.lv.garlic || []).some((z) => P.x > z.x0 && P.x < z.x1);
    if (c.cs === 2 && act) {
      c.grace -= dt;
      if (!hidden && c.grace <= 0) ctx.die('The Cook smelled you.');
    }
    c.alert = act ? (c.cs === 2 ? (hidden ? 0.5 : 1) : c.cs === 1 ? 0.6 : 0.08) : 0;
    // animation: chopping, then turning and sniffing
    const tg = c.cs === 0 ? PI : c.cs === 1 ? 1.4 : 0.2;
    c.turn = lerp(c.turn, tg, min(1, dt * (c.cs === 1 ? 3 : 6)));
    m.g.rotation.y = c.turn * 0.5 - PI * 0.25;
    m.arms[1].rotation.x = c.cs === 0 && act ? -0.5 - abs(sin(ctx.t * 5)) * 0.8 : -0.2;
    m.arms[0].rotation.x = c.cs === 0 ? -0.3 : -0.1 + sin(ctx.t * 2) * 0.1;
    if (c.cs === 0 && act && sin(ctx.t * 5) * sin((ctx.t - dt) * 5) < 0) sfxs.chop(c.x);
    m.hd.rotation.x = c.cs ? -0.25 + sin(ctx.t * 16) * 0.05 : 0.15;
    m.hd.rotation.y = c.cs === 2 ? sin(ctx.t * 1.5) * 0.4 : 0;
    m.eyeL.material.opacity = c.cs === 2 ? 0.7 : c.cs === 1 ? 0.3 : 0;
    c.lamp.x = c.x; c.lamp.y = c.y + 10 * scale; c.lamp.i = c.cs === 2 ? 2.2 : c.cs === 1 ? 0.8 : 0;
  };
  return c;
}
