import './style.css';
import { createRenderer, applyQuality } from './engine/renderer.js';
import { initInput, pollGamepad, input } from './input.js';
import { loadSave, save } from './save.js';
import { setVolume } from './audio.js';
import { game, initGame, step, draw, DT } from './game.js';
import { initUI, updateUI, toTitle } from './ui/ui.js';
import { installDebug } from './debug.js';
import { ctx } from './ctx.js';

loadSave();
const canvas = document.getElementById('c');
const R = createRenderer(canvas);
if (!R) {
  document.getElementById('nogl').hidden = false;
} else {
  const mobile = matchMedia('(pointer: coarse)').matches || /Mobi|Android|iPhone|iPad/.test(navigator.userAgent);
  ctx.mobile = mobile;
  if (mobile) input.touch = true;
  const applySettings = () => {
    applyQuality(R, save.settings, { mobile });
    setVolume(save.settings.volume, save.settings.music);
    resize();
  };
  function resize() {
    const w = innerWidth, h = innerHeight;
    R.renderer.setSize(w, h, false);
    R.camera.aspect = w / h;
    R.camera.fov = w / h < 1 ? 50 : 38;
    R.camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  initInput(canvas);
  initGame(R);
  initUI({ applySettings });
  installDebug();
  applySettings();
  toTitle();

  // fixed-step simulation, rendered every animation frame
  let last = performance.now(), acc = 0, slow = 0, fast = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (window.LL?.manual) return;
    pollGamepad();
    if (game.state !== 'pause') {
      acc += dt;
      let n = 0;
      while (acc >= DT && n < 6) { step(DT); acc -= DT; n++; }
      if (n >= 6) acc = 0;
    }
    draw(Math.min(dt, 0.05));
    updateUI(dt);
    // auto quality: drop resolution if frames are slow, raise it back if there's room
    if (save.settings.quality === 'auto' && game.state === 'play') {
      if (dt > 1 / 45) slow++; else slow = Math.max(0, slow - 0.5);
      if (dt < 1 / 70) fast++; else fast = 0;
      if (slow > 90 && (R.dynScale || 1) > 0.6) { R.dynScale = (R.dynScale || 1) * 0.85; slow = 0; applyQuality(R, save.settings, { mobile }); }
      if (fast > 600 && (R.dynScale || 1) < 1) { R.dynScale = Math.min(1, (R.dynScale || 1) / 0.85); fast = 0; applyQuality(R, save.settings, { mobile }); }
    }
  }
  requestAnimationFrame(frame);
}
