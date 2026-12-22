// Painted textures, drawn once on canvases and cached. Every surface in the
// hotel comes from here: wallpaper, boards, tiles, bricks, fabric, paper.
import * as THREE from 'three';
import { vrand, vrnd, PI, sin, cos } from '../util.js';

const cache = new Map();
let anisotropy = 4;
export function setAnisotropy(a) { anisotropy = a; }

function make(key, w, h, draw, opts = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = opts.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (!opts.data) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  t.generateMipmaps = true;
  cache.set(key, t);
  return t;
}

// wraps a painting across tile seams so repeats don't show hard edges
function wrapPaint(g, s, x, y, fn) {
  for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { g.save(); g.translate(x + ox, y + oy); fn(g); g.restore(); }
}

function grime(g, s, n, a, col = '15,10,8') {
  for (let i = 0; i < n; i++) {
    const x = vrand() * s, y = vrand() * s, r = vrnd(s * 0.1, s * 0.38);
    wrapPaint(g, s, x, y, (g) => {
      const q = g.createRadialGradient(0, 0, 0, 0, 0, r);
      q.addColorStop(0, `rgba(${col},${a * vrand()})`); q.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2);
    });
  }
  for (let i = 0; i < s * 5; i++) {
    g.fillStyle = vrand() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,240,210,.05)';
    g.fillRect(vrand() * s, vrand() * s, vrnd(1, 3), vrnd(1, 3));
  }
}

function stains(g, s, n) {
  for (let i = 0; i < n; i++) {
    const x = vrand() * s, y = vrand() * s * 0.8, r = vrnd(20, 70);
    wrapPaint(g, s, x, y, (g) => {
      g.strokeStyle = `rgba(70,45,20,${vrnd(0.15, 0.35)})`; g.lineWidth = vrnd(1.5, 4);
      g.beginPath(); g.ellipse(0, 0, r, r * vrnd(0.6, 1.1), vrand() * PI, 0, PI * 2); g.stroke();
      const q = g.createRadialGradient(0, 0, 0, 0, 0, r);
      q.addColorStop(0, 'rgba(90,60,25,.12)'); q.addColorStop(1, 'rgba(90,60,25,0)');
      g.fillStyle = q; g.fill();
    });
    // drip streaks down from stains
    g.fillStyle = 'rgba(60,40,20,.1)';
    for (let k = 0; k < 4; k++) g.fillRect(x + vrnd(-r, r), y, vrnd(2, 5), vrnd(40, 160));
  }
}

function peel(g, s, n, plaster = '#c9bfa8') {
  for (let i = 0; i < n; i++) {
    const x = vrand() * s, y = vrand() * s, r = vrnd(14, 46);
    wrapPaint(g, s, x, y, (g) => {
      g.beginPath();
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * PI * 2, rr = r * vrnd(0.5, 1.2);
        k ? g.lineTo(cos(a) * rr, sin(a) * rr * 1.3) : g.moveTo(cos(a) * rr, sin(a) * rr * 1.3);
      }
      g.closePath();
      g.fillStyle = plaster; g.fill();
      g.strokeStyle = 'rgba(30,20,12,.55)'; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = 'rgba(0,0,0,.12)';
      g.fillRect(-r * 0.3, -r * 0.2, r * 0.6, r * 0.4);
    });
  }
}

const motifs = {
  damask(g, s, ink) {
    g.fillStyle = g.strokeStyle = ink; g.lineWidth = 4;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const cx = x * 128 + (y % 2 ? 64 : 0) + 32, cy = y * 128 + 64;
      wrapPaint(g, s, cx, cy, (g) => {
        for (let k = 0; k < 6; k++) { g.save(); g.rotate((k * PI) / 3); g.beginPath(); g.ellipse(0, -22, 8, 20, 0, 0, 7); g.fill(); g.restore(); }
        g.beginPath(); g.arc(0, 0, 46, 0, 7); g.stroke();
        g.beginPath(); g.moveTo(0, -60); g.quadraticCurveTo(18, -40, 0, -30); g.quadraticCurveTo(-18, -40, 0, -60); g.fill();
      });
    }
  },
  stripe(g, s, ink) { g.fillStyle = ink; for (let i = 0; i < 8; i++) { g.fillRect(i * 64, 0, 24, s); g.globalAlpha = 0.4; g.fillRect(i * 64 + 34, 0, 5, s); g.globalAlpha = 1; } },
  pinstripe(g, s, ink) { g.fillStyle = ink; for (let i = 0; i < 16; i++) g.fillRect(i * 32, 0, 4, s); },
  stars(g, s, ink) {
    g.fillStyle = ink;
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * 128 + ((i >> 2) % 2) * 64 + 20, y = (i >> 2) * 128 + 60;
      wrapPaint(g, s, x, y, (g) => { g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 9 : 22, q = (k * PI) / 5; g[k ? 'lineTo' : 'moveTo'](sin(q) * r, -cos(q) * r); } g.fill(); });
      wrapPaint(g, s, x + 60, y + 30, (g) => { g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); });
    }
  },
  moons(g, s, ink) {
    g.fillStyle = ink;
    for (let i = 0; i < 12; i++) {
      const x = (i % 4) * 128 + 40 + ((i >> 2) % 2) * 50, y = (i >> 2) * 170 + 70;
      wrapPaint(g, s, x, y, (g) => { g.beginPath(); g.arc(0, 0, 24, 0.5, PI * 2 - 0.5); g.arc(10, 0, 18, PI * 2 - 0.7, 0.7, true); g.fill(); });
    }
  },
  tile(g, s, ink) { g.fillStyle = ink; for (let i = 0; i <= 8; i++) { g.fillRect(i * 64 - 2, 0, 4, s); g.fillRect(0, i * 64 - 2, s, 4); } },
  bigtile(g, s, ink) { g.fillStyle = ink; for (let i = 0; i <= 4; i++) { g.fillRect(i * 128 - 3, 0, 6, s); g.fillRect(0, i * 128 - 3, s, 6); } },
  brick(g, s, ink) { g.fillStyle = ink; for (let y = 0; y < 16; y++) { g.fillRect(0, y * 32, s, 4); for (let x = 0; x < 8; x++) g.fillRect(x * 64 + (y % 2) * 32, y * 32, 4, 32); } },
  check(g, s, ink) { g.fillStyle = ink; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) g.fillRect(x * 64, y * 64, 64, 64); },
  plank(g, s, ink) {
    g.fillStyle = ink;
    for (let y = 0; y < 8; y++) {
      g.globalAlpha = 0.25 * vrand(); g.fillRect(0, y * 64, s, 64);
      g.globalAlpha = 0.9; g.fillRect(0, y * 64, s, 3); g.fillRect(vrand() * s, y * 64, 3, 64);
      g.globalAlpha = 0.16; for (let i = 0; i < 14; i++) g.fillRect(vrand() * s, y * 64 + vrand() * 60, vrnd(60, 240), 1.5);
      g.globalAlpha = 0.5; for (let i = 0; i < 2; i++) { g.beginPath(); g.ellipse(vrand() * s, y * 64 + 32, 7, 4, 0, 0, 7); g.fill(); }
      g.globalAlpha = 1;
    }
  },
  weave(g, s, ink) { g.fillStyle = ink; g.globalAlpha = 0.35; for (let i = 0; i < 64; i++) { g.fillRect(i * 8, 0, 3, s); g.fillRect(0, i * 8, s, 3); } g.globalAlpha = 1; },
  stone(g, s, ink) {
    g.strokeStyle = ink; g.lineWidth = 5;
    for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) {
      const w = 128, h = 102, ox = x * w + (y % 2) * 60, oy = y * h;
      wrapPaint(g, s, ox, oy, (g) => { g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 14); g.stroke(); });
    }
  },
  metal(g, s, ink) {
    g.fillStyle = ink;
    for (let i = 0; i < 6; i++) g.fillRect(0, i * 86, s, 3);
    for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i % 8) * 64 + 20, Math.floor(i / 8) * 86 + 12, 4, 0, 7); g.fill(); }
    for (let i = 0; i < 18; i++) {
      wrapPaint(g, s, vrand() * s, vrand() * s, (g) => {
        const r = vrnd(10, 50), q = g.createRadialGradient(0, 0, 0, 0, 0, r);
        q.addColorStop(0, 'rgba(120,55,20,.55)'); q.addColorStop(1, 'rgba(120,55,20,0)');
        g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2);
      });
    }
  },
  slate(g, s, ink) {
    g.fillStyle = ink;
    for (let y = 0; y < 8; y++) { g.fillRect(0, y * 64 + 60, s, 4); for (let x = 0; x < 6; x++) g.fillRect(x * 86 + (y % 2) * 43, y * 64, 3, 64); }
  },
  wainscot(g, s, ink) {
    g.strokeStyle = ink; g.lineWidth = 6;
    for (let x = 0; x < 4; x++) { g.strokeRect(x * 128 + 14, 24, 100, s - 48); g.strokeRect(x * 128 + 26, 36, 76, s - 72); }
  },
  plain() {},
};

/** Painted surface. kind: a motif name. opts: peel, stain, grime */
export function paint(base, ink, kind = 'plain', opts = {}) {
  const key = ['p', base, ink, kind, opts.peel || 0, opts.stain || 0, opts.grime ?? 16].join('|');
  return make(key, 512, 512, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    // subtle hand-painted mottling
    for (let i = 0; i < 60; i++) {
      wrapPaint(g, s, vrand() * s, vrand() * s, (g) => {
        const r = vrnd(20, 90), q = g.createRadialGradient(0, 0, 0, 0, 0, r);
        const l = vrand() < 0.5 ? '255,245,225' : '0,0,0';
        q.addColorStop(0, `rgba(${l},${vrnd(0.02, 0.06)})`); q.addColorStop(1, `rgba(${l},0)`);
        g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2);
      });
    }
    (motifs[kind] || motifs.plain)(g, s, ink);
    if (opts.stain) stains(g, s, opts.stain);
    if (opts.peel) peel(g, s, opts.peel, opts.plaster);
    grime(g, s, opts.grime ?? 16, 0.42);
  });
}

export function glowTexture() {
  return make('glow', 128, 128, (g, s) => {
    const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.18, 'rgba(255,255,255,.55)');
    q.addColorStop(0.45, 'rgba(255,255,255,.14)'); q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q; g.fillRect(0, 0, s, s);
  }, { clamp: true });
}

export function blobTexture() {
  return make('blob', 64, 64, (g, s) => {
    const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    q.addColorStop(0, 'rgba(0,0,0,.75)'); q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q; g.fillRect(0, 0, s, s);
  }, { clamp: true });
}

export function cobwebTexture() {
  return make('web', 256, 256, (g, s) => {
    g.strokeStyle = 'rgba(230,225,215,.55)'; g.lineWidth = 1.2;
    const spokes = 9;
    for (let i = 0; i < spokes; i++) { const a = (i / (spokes - 1)) * (PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(cos(a) * s, sin(a) * s); g.stroke(); }
    for (let r = 20; r < s; r += vrnd(16, 26)) {
      g.beginPath();
      for (let i = 0; i < spokes; i++) {
        const a = (i / (spokes - 1)) * (PI / 2), rr = r * vrnd(0.92, 1.05);
        i ? g.quadraticCurveTo(cos(a - 0.1) * rr * 0.93, sin(a - 0.1) * rr * 0.93, cos(a) * rr, sin(a) * rr) : g.moveTo(cos(a) * rr, sin(a) * rr);
      }
      g.stroke();
    }
  }, { clamp: true });
}

export function skyTexture() {
  return make('sky', 1024, 512, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#05080f'); q.addColorStop(0.6, '#101a2a'); q.addColorStop(1, '#1d2735');
    g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,250,235,${vrnd(0.15, 0.9)})`; const r = vrand() < 0.97 ? 1 : 2; g.fillRect(vrand() * w, vrand() * h * 0.8, r, r); }
    // clouds
    for (let i = 0; i < 26; i++) {
      const x = vrand() * w, y = vrnd(h * 0.2, h * 0.8), r = vrnd(40, 140);
      const c = g.createRadialGradient(x, y, 0, x, y, r);
      c.addColorStop(0, 'rgba(60,70,90,.25)'); c.addColorStop(1, 'rgba(60,70,90,0)');
      g.fillStyle = c; g.fillRect(x - r, y - r * 0.5, r * 2, r);
    }
  });
}

export function moonTexture() {
  return make('moon', 256, 256, (g, s) => {
    const q = g.createRadialGradient(s / 2, s / 2, s * 0.2, s / 2, s / 2, s / 2);
    q.addColorStop(0, 'rgba(255,248,225,1)'); q.addColorStop(0.36, 'rgba(240,235,215,1)'); q.addColorStop(0.4, 'rgba(200,210,230,.35)'); q.addColorStop(1, 'rgba(150,170,200,0)');
    g.fillStyle = q; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(160,150,130,.35)';
    for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(s / 2 + vrnd(-28, 28), s / 2 + vrnd(-28, 28), vrnd(4, 12), 0, 7); g.fill(); }
  }, { clamp: true });
}

// Paper with scribbled handwriting, used for notes, letters, the guest book.
export function paperTexture(seed = 0, lines = 9, tint = '#e8dcc0') {
  return make('paper' + seed + tint, 256, 320, (g, w, h) => {
    g.fillStyle = tint; g.fillRect(0, 0, w, h);
    grime(g, 256, 6, 0.3, '90,60,30');
    g.strokeStyle = 'rgba(40,30,50,.7)'; g.lineWidth = 2;
    for (let l = 0; l < lines; l++) {
      const y = 40 + l * 28; let x = 22;
      g.beginPath(); g.moveTo(x, y);
      while (x < w - 30 - (l === lines - 1 ? 80 : 0)) { x += vrnd(4, 9); g.lineTo(x, y + vrnd(-5, 5)); }
      g.stroke();
    }
  }, { clamp: true });
}

// A faded old photograph: a figure against a painted backdrop.
export function photoTexture(seed = 0) {
  return make('photo' + seed, 128, 160, (g, w, h) => {
    g.fillStyle = '#d9c9a5'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7d6a52'; g.fillRect(8, 8, w - 16, h - 16);
    const q = g.createLinearGradient(0, 8, 0, h - 8); q.addColorStop(0, '#9c8a6d'); q.addColorStop(1, '#5c4c3a');
    g.fillStyle = q; g.fillRect(10, 10, w - 20, h - 20);
    g.fillStyle = 'rgba(30,22,16,.85)';
    const n = 1 + (seed % 3);
    for (let i = 0; i < n; i++) {
      const cx = w / 2 + (i - (n - 1) / 2) * 30, sc = i === 1 ? 0.7 : 1;
      g.beginPath(); g.arc(cx, 62 + (1 - sc) * 30, 13 * sc, 0, 7); g.fill();
      g.beginPath(); g.moveTo(cx - 22 * sc, h - 12); g.quadraticCurveTo(cx, 60 + (1 - sc) * 30, cx + 22 * sc, h - 12); g.fill();
    }
    grime(g, 128, 6, 0.5);
  }, { clamp: true });
}

// noise data texture for the light beam and water
export function noiseTexture() {
  return make('noise', 128, 128, (g, s) => {
    const img = g.createImageData(s, s);
    for (let i = 0; i < img.data.length; i += 4) { const v = vrand() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0);
    g.filter = 'blur(2px)'; g.drawImage(g.canvas, 0, 0);
  }, { data: true });
}

export function clearTextureCache() { for (const t of cache.values()) t.dispose(); cache.clear(); }
