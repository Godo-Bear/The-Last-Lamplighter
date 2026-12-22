// The Caretaker: very tall and thin, long coat, a lampshade for a head with a
// bulb inside. Blind, but it sees light. Patrols, investigates sounds, chases.
import * as THREE from 'three';
import { box, cyl, ball, cone, lathe, group, mesh } from '../engine/mesh.js';
import { C, E, P as paintM, mat } from '../engine/materials.js';
import { glowSpriteOwn } from '../engine/fx.js';
import { paint } from '../engine/textures.js';
import { ctx } from '../ctx.js';
import { sfxs } from '../audio.js';
import { seesLight, noiseAt, playerHidden } from './common.js';
import { abs, clamp, lerp, min, max, sin, cos, PI, sign } from '../util.js';

function model(z) {
  const g = group(0, 0, z);
  const coat = paintM('#2a2328', '#1a1518', 'pinstripe', { bump: 0.4 }), skin = C(0x857a6c, 0.9), brass = C(0x9a7440, 0.4, 0.7);
  const legs = [-0.36, 0.36].map((zz) => {
    const l = group(0, 3.3, zz, g);
    cyl(0.12, 0.09, 1.7, coat, 0, -0.85, 0, l, 10);
    const k = group(0, -1.7, 0, l);
    cyl(0.09, 0.08, 1.6, C(0x1c181a), 0, -0.75, 0, k, 10);
    const f = box(0.78, 0.18, 0.3, C(0x0c0b0b, 0.4, 0.2), 0.2, -1.52, 0, k);
    return { l, k };
  });
  const body = group(0, 3.2, 0, g);
  lathe([[0.74, -1.0], [0.68, -0.3], [0.46, 0.9], [0.52, 1.9], [0.34, 2.3], [0.1, 2.45]], coat, 0, 0, 0, body, 18);
  for (let i = 0; i < 5; i++) ball(0.055, brass, 0.5 - i * 0.012, 1.8 - i * 0.45, 0.1, body, 8, 6);
  box(0.12, 1.1, 0.5, C(0x151214), 0.47, 1.2, 0, body).rotation.z = -0.05; // lapel
  const arms = [-0.56, 0.56].map((zz) => {
    const a = group(0.05, 2.05, zz, body);
    cyl(0.12, 0.09, 1.7, coat, 0, -0.85, 0, a, 10);
    const f = group(0, -1.7, 0, a);
    cyl(0.08, 0.06, 1.6, coat, 0, -0.8, 0, f, 10);
    ball(0.09, skin, 0, -1.65, 0, f, 8, 6);
    for (let i = 0; i < 4; i++) { const q = cyl(0.022, 0.01, 0.7, skin, 0.05 * i - 0.08, -1.98, 0, f, 5); q.rotation.z = (i - 1.5) * 0.12; }
    return { a, f };
  });
  const head = group(0, 2.48, 0, body);
  cyl(0.06, 0.06, 0.42, brass, 0, 0.1, 0, head, 8);
  const shadeM = new THREE.MeshStandardMaterial({ color: 0xa8854c, emissive: 0xff9c3c, emissiveIntensity: 0.6, side: THREE.DoubleSide, roughness: 1, map: paint('#d8b47a', '#7a4a28', 'stripe', { stain: 3 }) });
  const shade = cyl(0.42, 1.0, 1.1, shadeM, 0, 0.64, 0, head, 22, true);
  for (let i = 0; i < 18; i++) { const q = (i / 18) * PI * 2; box(0.03, 0.22, 0.03, C(0x5b2f22), cos(q) * 0.99, 0.0, sin(q) * 0.99, head); }
  const bulbM = E(0xffd08a, 3);
  const bulb = ball(0.21, bulbM, 0, 0.46, 0, head, 14, 10); bulb.castShadow = false;
  const glow = glowSpriteOwn(0xffb060, 3.2, 0.55); glow.position.set(0, 0.4, 0.2); head.add(glow);
  // a faint fake cone of light beneath the shade
  const cg = new THREE.ConeGeometry(1.5, 3.2, 24, 1, true); cg.translate(0, -1.6, 0);
  const coneM = new THREE.MeshBasicMaterial({ color: 0xffa050, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const lightCone = mesh(cg, coneM, 0, 0.2, 0, head, false);
  g.traverse((o) => { if (o.isMesh) o.receiveShadow = false; });
  return { g, legs, body, arms, head, shadeM, bulbM, glow, coneM };
}

export function createCaretaker(o) {
  const m = model(o.z ?? -0.9);
  const c = {
    kind: 'caretaker', m, x: o.x, y: o.y ?? 0, a: o.a ?? o.x - 5, b: o.b ?? o.x + 5, dirn: o.dirn ?? -1,
    state: o.state || 'patrol', alert: 0, wait: o.wait ?? 0, tx: o.x, v: 0, speed: o.speed ?? 1.7, chaseSpeed: o.chaseSpeed ?? 4.4,
    home: o.home ?? null, on: o.on ?? true, range: o.range ?? 14, reach: o.reach ?? 1.1, step: 0, ls: 1,
    lamp: { x: o.x, y: 5.6, z: 0.6, i: 0, c: 0xffb45e, prio: 2 },
    seenT: 0, catchMsg: null, noLoseTrack: false, maxX: o.maxX ?? 1e9, minX: o.minX ?? -1e9,
    onCatch: o.onCatch, face: o.dirn ?? -1,
  };
  m.g.position.x = c.x;

  c.goTo = (x, s) => { const q = x - c.x; if (abs(q) < 0.15) return true; c.want = sign(q) * s; return false; };
  c.alarm = (x) => { if (c.state === 'chase' || c.state === 'hunt' || c.state === 'calm') return; c.state = 'investigate'; c.tx = x; c.wait = 2.2; };

  c.update = (dt) => {
    const { P } = ctx;
    m.g.visible = c.on;
    c.lamp.i = 0;
    if (!c.on) { c.alert = 0; return; }
    const headY = c.y + 5.7;
    const d = P.x - c.x, ad = abs(d), dy = P.y - c.y;
    const reachable = dy < 3.4 && dy > -1.5 && !P.dead;
    c.want = 0;
    const lightSeen = c.state === 'calm' || c.state === 'script' ? 0 : seesLight(c.x, headY, c.range);
    const heard = c.state === 'calm' || c.state === 'script' ? 0 : noiseAt(c.x);
    const hidden = playerHidden();

    if (c.state === 'hunt') {
      c.alert = 1; c.want = c.chaseSpeed;
      if (ad < c.reach + 0.2 && reachable) ctx.die(c.catchMsg || 'It has your light now.');
    } else if (c.state === 'script') {
      c.alert = 0; if (c.goTo(c.tx, c.scriptSpeed || c.speed)) c.want = 0;
    } else if (c.state !== 'calm') {
      c.alert = clamp(c.alert + (lightSeen ? (dt * lightSeen) / (ad < 6 ? 0.6 : 1.2) : -dt * 0.4), 0, 1);
      if (c.alert >= 1 && c.state !== 'chase') { c.state = 'chase'; c.tx = P.x; sfxs.sting(); ctx.shake = max(ctx.shake, 0.3); ctx.bus.emit('spotted', c); }
      if (heard && c.state !== 'chase') { if (c.state !== 'investigate') sfxs.buzz(c.x, 2); c.state = 'investigate'; c.tx = P.x; c.wait = 2.4; c.alert = max(c.alert, 0.55); }
      if (c.state === 'chase') {
        c.alert = 1;
        if (lightSeen || (!hidden && ad < 3 && P.noise)) c.tx = P.x;
        if (c.goTo(c.tx, c.chaseSpeed) && !lightSeen) { c.state = 'search'; c.wait = 2.6; c.alert = 0.85; }
      } else if (c.state === 'investigate') {
        c.alert = max(c.alert, 0.5);
        if (c.goTo(c.tx, c.speed * 1.5)) { c.wait -= dt; if (c.wait <= 0) { c.state = 'search'; c.wait = 1.5; } }
      } else if (c.state === 'search') {
        c.alert = max(c.alert - dt * 0.1, 0.45); c.wait -= dt;
        if (c.wait <= 0) { c.state = 'patrol'; c.alert = 0.2; }
      } else if (c.state === 'lure') {
        if (c.goTo(c.tx, c.speed * 1.6)) { c.wait -= dt; if (c.wait <= 0) c.state = 'patrol'; }
      } else if (c.wait > 0) c.wait -= dt;
      else if (c.home != null) c.goTo(c.home, c.speed);
      else if (c.goTo(c.dirn > 0 ? c.b : c.a, c.speed)) { c.dirn *= -1; c.wait = o.pause ?? 1.4; }

      if (reachable && !hidden) {
        const noisy = P.noise > 0;
        if (ad < c.reach && (c.state === 'chase' || lightSeen || noisy)) ctx.die(lightSeen ? 'It saw your light.' : noisy ? 'It heard your footsteps.' : 'It found you.');
        else if (c.state === 'search' && ad < 2 && noisy) ctx.die('It heard your footsteps.');
      }
    }
    c.v = lerp(c.v, c.want, min(1, dt * 6));
    c.x = clamp(c.x + c.v * dt, c.minX, c.maxX);
    if (abs(c.v) > 0.2) c.face = sign(c.v);

    // animation
    m.g.position.set(c.x, c.y, m.g.position.z);
    const fr = c.face > 0 ? 0 : PI;
    m.g.rotation.y += (fr - m.g.rotation.y) * min(1, dt * 5);
    const sw = min(1, abs(c.v) / 1.5);
    const ph = (c.step += abs(c.v) * dt * 1.1);
    m.legs.forEach((l, i) => { const q = sin(ph + i * PI); l.l.rotation.z = q * 0.42 * sw; l.k.rotation.z = -max(0, cos(ph + i * PI)) * 0.8 * sw; });
    const hunting = c.state === 'chase' || c.state === 'hunt';
    const bow = c.state === 'search' || c.state === 'investigate' ? 0.5 : hunting ? 0.32 : 0.1;
    m.body.rotation.z += (-bow - m.body.rotation.z) * min(1, dt * 3);
    m.body.position.y = 3.2 + abs(sin(ph)) * 0.12 * sw;
    const reach = hunting ? 1.3 : c.state === 'search' ? 0.6 : 0.12;
    m.arms.forEach((a, i) => { a.a.rotation.z += (reach + sin(ph + i * PI + PI) * 0.25 * sw - a.a.rotation.z) * min(1, dt * 4); a.f.rotation.z = 0.25 + 0.2 * sin(ctx.t * 1.3 + i); });
    m.head.rotation.z = sin(ctx.t * 0.9) * 0.09 - c.alert * 0.15 + (c.state === 'search' ? sin(ctx.t * 2.3) * 0.25 : 0);
    m.head.rotation.x = c.state === 'search' ? sin(ctx.t * 1.7) * 0.3 : 0;
    const red = c.alert > 0.95;
    const hue = red ? 0xff3a1c : c.alert > 0.45 ? 0xff7a2c : 0xff9c3c;
    m.shadeM.emissive.setHex(hue);
    m.shadeM.emissiveIntensity = 0.5 + c.alert * 1 + sin(ctx.t * 13) * 0.05;
    m.bulbM.emissive.setHex(red ? 0xff5a30 : 0xffd08a);
    m.glow.material.color.setHex(red ? 0xff4a2a : 0xffb060);
    m.glow.material.opacity = 0.45 + c.alert * 0.35;
    m.coneM.opacity = 0.05 + c.alert * 0.06;
    m.coneM.color.setHex(red ? 0xff4020 : 0xffa050);
    c.lamp.x = c.x + c.face * 0.3; c.lamp.y = c.y + 5.4; c.lamp.i = 1.3 + c.alert * 1.2; c.lamp.c = red ? 0xff5a30 : 0xffb45e;
    // heavy footsteps
    if (sw > 0.4 && sin(ph) * c.ls < 0) {
      const near = clamp(1 - ad / 16, 0, 1);
      if (near > 0) { sfxs.thud(near * (hunting ? 1 : 0.7), c.x); ctx.shake = max(ctx.shake, near * 0.14 * (hunting ? 1.6 : 1)); }
    }
    c.ls = sin(ph) || 1;
    if (Math.random() < dt * 0.4) sfxs.buzz(c.x, 0.6);
  };
  return c;
}
