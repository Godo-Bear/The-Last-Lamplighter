// Visual effects: the torch beam, dust in the light, glow sprites, particles.
import * as THREE from 'three';
import { glowTexture } from './textures.js';
import { vrnd, vrand } from '../util.js';

export const BEAM_LEN = 11;

export function createBeam(scene, coneAngle) {
  const make = (angle, alpha, power) => {
    const L = BEAM_LEN;
    const g = new THREE.ConeGeometry(Math.tan(angle) * L, L, 48, 8, true);
    g.translate(0, -L / 2, 0); g.rotateX(-Math.PI / 2);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { a: { value: 0 }, t: { value: 0 }, color: { value: new THREE.Color(1, 0.86, 0.6) } },
      vertexShader: `varying float l; varying vec3 n, v; varying vec3 wp;
        void main(){ l = position.z / ${L.toFixed(1)}; vec4 p = modelViewMatrix * vec4(position,1.); n = normalMatrix*normal; v = -p.xyz;
        wp = position; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform float a, t; uniform vec3 color; varying float l; varying vec3 n, v; varying vec3 wp;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
        void main(){
          float e = pow(abs(dot(normalize(n), normalize(v))), ${power.toFixed(1)});
          float fall = pow(clamp(1. - l, 0., 1.), 1.6) * smoothstep(0., .06, l);
          float ripple = .85 + .15 * sin(l * 18. - t * 3. + wp.x * 2.);
          float grain = .9 + .1 * h(gl_FragCoord.xy * .5 + t);
          gl_FragColor = vec4(color, a * e * fall * ripple * grain * ${alpha.toFixed(3)});
        }`,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false; mesh.renderOrder = 5;
    scene.add(mesh);
    return mesh;
  };
  const outer = make(coneAngle, 0.26, 1.6);
  const core = make(coneAngle * 0.45, 0.32, 2.4);
  core.material.uniforms.color.value.setRGB(1, 0.93, 0.78);
  return {
    set(pos, target, intensity, t) {
      for (const m of [outer, core]) {
        m.position.copy(pos); m.lookAt(target);
        m.material.uniforms.a.value = intensity; m.material.uniforms.t.value = t;
        m.visible = intensity > 0.01;
      }
    },
  };
}

export function createDust(scene) {
  const n = 420, p = new Float32Array(n * 3), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { p[i * 3] = vrnd(-15, 15); p[i * 3 + 1] = vrnd(-5, 10); p[i * 3 + 2] = vrnd(-4, 3); s[i] = vrnd(0.5, 1.5); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('size', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, c: { value: new THREE.Vector3() }, o: { value: new THREE.Vector3() }, d: { value: new THREE.Vector3(1, 0, 0) }, on: { value: 0 }, ang: { value: 0.36 }, px: { value: 1 } },
    vertexShader: `uniform float t, on, ang, px; uniform vec3 c, o, d; attribute float size; varying float a;
      void main(){
        vec3 p = position;
        p.x = mod(p.x + t * .1 * size - c.x + 15., 30.) - 15. + c.x;
        p.y = mod(p.y + sin(t * .3 + p.z * 3. + size * 4.) * .5 - t * .03 - c.y + 5., 15.) - 5. + c.y;
        p.z += sin(t * .2 + p.x) * .3;
        vec3 q = p - o; float l = dot(q, d); float r = length(q - d * l);
        float inCone = smoothstep(tan(ang) * l * 1.05, tan(ang) * l * .4, r) * step(0., l) * smoothstep(13., 2., l);
        a = .035 + on * inCone * .95;
        vec4 m = modelViewMatrix * vec4(p, 1.);
        gl_PointSize = 34. * size * px / -m.z;
        gl_Position = projectionMatrix * m;
      }`,
    fragmentShader: `varying float a; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(1., .9, .72, a * smoothstep(.5, .05, r)); }`,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false; pts.renderOrder = 6;
  scene.add(pts);
  return m;
}

const glowMats = new Map();
export function glowSprite(color, size = 1, opacity = 0.6) {
  const key = color + ':' + opacity;
  let m = glowMats.get(key);
  if (!m) {
    m = new THREE.SpriteMaterial({ map: glowTexture(), color: new THREE.Color(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    glowMats.set(key, m);
  }
  const s = new THREE.Sprite(m);
  s.scale.set(size, size, 1);
  s.renderOrder = 4;
  return s;
}
// a glow whose brightness is animated per object
export function glowSpriteOwn(color, size = 1, opacity = 0.6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: new THREE.Color(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.set(size, size, 1);
  s.renderOrder = 4;
  return s;
}

// Pooled additive particles for puzzle flashes, sparks, splashes, embers.
export function createParticles(scene, N = 500) {
  const pos = new Float32Array(N * 3), colr = new Float32Array(N * 3);
  const parts = [];
  for (let i = 0; i < N; i++) parts.push({ life: 0 });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  const m = new THREE.PointsMaterial({ size: 0.14, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, map: glowTexture(), sizeAttenuation: true });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 7;
  scene.add(pts);
  let next = 0;
  const tmp = new THREE.Color();
  return {
    burst(x, y, z, color, count = 20, speed = 2, life = 1, opts = {}) {
      tmp.set(color);
      for (let k = 0; k < count; k++) {
        const p = parts[next]; next = (next + 1) % N;
        const a = vrand() * Math.PI * 2, s = speed * vrnd(0.3, 1);
        p.x = x + vrnd(-0.1, 0.1) * (opts.spread || 1); p.y = y + vrnd(-0.1, 0.1) * (opts.spread || 1); p.z = z;
        p.vx = Math.cos(a) * s * (opts.sx ?? 1); p.vy = Math.sin(a) * s * (opts.sy ?? 1) + (opts.up || 0); p.vz = vrnd(-0.5, 0.5) * s;
        p.g = opts.gravity ?? 0; p.life = p.max = life * vrnd(0.6, 1); p.r = tmp.r; p.gc = tmp.g; p.b = tmp.b;
      }
    },
    update(dt) {
      for (let i = 0; i < N; i++) {
        const p = parts[i];
        if (p.life > 0) {
          p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          p.vx *= 0.98; p.vz *= 0.98;
          const f = Math.max(0, p.life / p.max);
          pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
          colr[i * 3] = p.r * f; colr[i * 3 + 1] = p.gc * f; colr[i * 3 + 2] = p.b * f;
        } else { colr[i * 3] = colr[i * 3 + 1] = colr[i * 3 + 2] = 0; pos[i * 3 + 1] = -999; }
      }
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
    },
    clear() { for (const p of parts) p.life = 0; },
  };
}
