// Keyboard, mouse, gamepad and touch, merged into one state the game reads.
// The test bot drives the same state through `input.bot`.

export const input = {
  left: false, right: false, run: false, jump: false, duck: false, use: false,
  pressed: new Set(), // edge-triggered actions waiting to be consumed: jump, use, torch, pause
  aimMode: 'mouse', // mouse | stick | touch | world
  sx: 0.4, sy: 0.1, // aim in screen NDC (mouse / touch)
  stick: { x: 1, y: 0 }, // gamepad aim direction
  world: null, // {x,y} world aim point (bot) or null
  touch: false,
  gamepad: false,
  bot: null, // when set: {left,right,run,jump,duck,use} overrides everything
  lastDevice: 'keyboard',
};

// Keyboard bindings: up to three keys per action, changed in the Controls
// menu and kept in save.settings.keys. Escape always pauses.
export const ACTIONS = [
  ['left', 'Walk left'], ['right', 'Walk right'], ['jump', 'Jump'], ['duck', 'Duck / creep'],
  ['run', 'Run (hold)'], ['use', 'Use / push / pull'], ['torch', 'Torch on / off'], ['pause', 'Pause'],
];
export const DEFAULT_KEYS = () => ({
  left: ['KeyA', 'ArrowLeft', null], right: ['KeyD', 'ArrowRight', null], jump: ['Space', 'KeyW', 'ArrowUp'],
  duck: ['KeyS', 'ArrowDown', 'ControlLeft'], run: ['ShiftLeft', 'ShiftRight', null], use: ['KeyE', null, null],
  torch: ['KeyF', null, null], pause: ['KeyP', null, null],
});
let KEYMAP = {}, bindings = DEFAULT_KEYS();
export function setKeyBindings(b) {
  bindings = b; KEYMAP = {};
  for (const [a, codes] of Object.entries(b)) for (const c of codes || []) if (c && !KEYMAP[c]) KEYMAP[c] = a;
  for (const k in keys) keys[k] = false;
  recompute();
}
const NAMES = {
  Space: 'Space', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ShiftLeft: 'Shift', ShiftRight: 'Right Shift',
  ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Alt', AltRight: 'Right Alt', MetaLeft: 'Cmd', MetaRight: 'Right Cmd',
  Enter: 'Enter', Tab: 'Tab', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\',
  Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', CapsLock: 'Caps Lock', Backspace: 'Backspace',
  NumpadEnter: 'Num Enter', PageUp: 'Page Up', PageDown: 'Page Down', Home: 'Home', End: 'End', Insert: 'Insert', Delete: 'Delete',
};
export function keyName(code) {
  if (!code) return '';
  let m = /^Key(.)$/.exec(code) || /^Digit(.)$/.exec(code);
  if (m) return m[1];
  if ((m = /^Numpad(.+)$/.exec(code))) return 'Num ' + m[1];
  return NAMES[code] || code;
}
// the first key bound to an action, as a label ('' if none)
export const keyFor = (action) => keyName((bindings[action] || []).find(Boolean));
const keys = {};

export function consume(action) {
  if (input.pressed.has(action)) { input.pressed.delete(action); return true; }
  return false;
}
export function press(action) { input.pressed.add(action); }

export function held(name) {
  if (input.bot) return !!input.bot[name];
  return !!input[name];
}

function recompute() {
  for (const n of ['left', 'right', 'run', 'jump', 'duck', 'use']) input[n] = !!keys[n] || !!touchHeld[n] || !!padHeld[n];
}

const touchHeld = {}, padHeld = {};
let uiBlocking = () => false;
export function setUiBlocker(fn) { uiBlocking = fn; }

export function initInput(canvas) {
  addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    input.lastDevice = 'keyboard';
    const k = KEYMAP[e.code];
    if (e.code === 'Escape' || k === 'pause') { press('pause'); e.preventDefault(); return; }
    if (uiBlocking()) return;
    if (k === 'torch') { if (!e.repeat) press('torch'); e.preventDefault(); return; }
    if (k) {
      if (!e.repeat) { if (k === 'jump') press('jump'); if (k === 'use') press('use'); }
      keys[k] = true; e.preventDefault();
    }
    recompute();
  });
  addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) keys[k] = false; recompute(); });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; recompute(); press('blur'); });
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      input.sx = (e.clientX / innerWidth) * 2 - 1; input.sy = 1 - (e.clientY / innerHeight) * 2;
      if (input.aimMode !== 'world') input.aimMode = 'mouse';
      input.lastDevice = 'mouse';
    }
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') { if (e.button === 0) press('torch'); }
    else { input.touch = true; setTouchAim(e); }
  });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' && e.buttons) setTouchAim(e); });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { input.touch = true; input.lastDevice = 'touch'; } }, true);
  addEventListener('touchstart', () => { input.touch = true; input.lastDevice = 'touch'; }, { capture: true, passive: true });
  try { if (matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0) input.touch = true; } catch (e) { /* no matchMedia */ }
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

function setTouchAim(e) {
  input.sx = (e.clientX / innerWidth) * 2 - 1; input.sy = 1 - (e.clientY / innerHeight) * 2;
  input.aimMode = 'touch'; input.touchAimT = performance.now();
}

// on-screen buttons call these
export function touchDown(name) {
  input.touch = true; input.lastDevice = 'touch';
  if (name === 'torch' || name === 'pause') { press(name); return; }
  if (name === 'jump') press('jump');
  if (name === 'use') press('use');
  if (name === 'run') { touchHeld.run = !touchHeld.run; recompute(); return; }
  touchHeld[name] = true; recompute();
}
export function touchUp(name) { if (name === 'run' || name === 'torch' || name === 'pause') return; touchHeld[name] = false; recompute(); }
export const touchRunOn = () => !!touchHeld.run;

// Standard-mapping gamepads. Called once per animation frame.
const padPrev = {};
export function pollGamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let pad = null;
  for (const p of pads) if (p && p.connected) { pad = p; break; }
  if (!pad) { if (input.gamepad) { input.gamepad = false; for (const k in padHeld) padHeld[k] = false; recompute(); } return; }
  const b = (i) => !!(pad.buttons[i] && pad.buttons[i].pressed);
  const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0, rx = pad.axes[2] || 0, ry = pad.axes[3] || 0;
  const edge = (name, now) => { if (now && !padPrev[name]) press(name); padPrev[name] = now; };
  const any = Math.abs(ax) > 0.3 || Math.abs(rx) > 0.3 || pad.buttons.some((x) => x.pressed);
  if (any) { input.gamepad = true; input.lastDevice = 'gamepad'; }
  if (!input.gamepad) return;
  padHeld.left = ax < -0.35 || b(14); padHeld.right = ax > 0.35 || b(15);
  padHeld.duck = ay > 0.6 || b(13) || b(1);
  padHeld.run = b(4) || b(10) || (pad.buttons[6] && pad.buttons[6].value > 0.4);
  padHeld.jump = b(0);
  edge('jump', b(0)); edge('use', b(2)); edge('torch', b(5) || b(7) || b(3)); edge('pause', b(9));
  if (Math.hypot(rx, ry) > 0.35) { input.stick.x = rx; input.stick.y = -ry; input.aimMode = 'stick'; }
  recompute();
}

setKeyBindings(bindings);
