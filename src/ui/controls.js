// The Controls menu: rebind keyboard keys, and move or resize the on-screen
// touch buttons. Both are kept in save.settings.
import { ACTIONS, DEFAULT_KEYS, keyName, setKeyBindings, input } from '../input.js';
import { save, store } from '../save.js';
import { clamp } from '../util.js';

const $ = (id) => document.getElementById(id);

// ------------------------------------------------------------------ keyboard
let capture = null; // {action, slot, el} while waiting for a key
let swallowUp = null; // the key just bound: its keyup must not reach the game

function buildKeyTable() {
  const tbl = $('keyTable'); tbl.innerHTML = '';
  const keys = save.settings.keys;
  for (const [action, label] of ACTIONS) {
    const row = document.createElement('div'); row.className = 'krow';
    const name = document.createElement('span'); name.textContent = label; row.appendChild(name);
    const codes = keys[action] || [];
    for (let slot = 0; slot < 3; slot++) {
      const b = document.createElement('button');
      b.className = 'kbtn'; b.dataset.action = action; b.dataset.slot = slot;
      b.textContent = keyName(codes[slot]) || '·';
      if (!codes[slot]) b.classList.add('empty');
      b.onclick = () => startCapture(action, slot, b);
      row.appendChild(b);
    }
    if (!codes.some(Boolean)) row.classList.add('unbound');
    tbl.appendChild(row);
  }
}

function startCapture(action, slot, el) {
  stopCapture();
  capture = { action, slot, el };
  el.classList.add('wait'); el.textContent = 'press a key';
  $('keyMsg').textContent = 'Press the key you want. Backspace clears this slot, Esc cancels.';
}
function stopCapture() {
  if (!capture) return;
  capture = null; $('keyMsg').textContent = '';
  buildKeyTable();
}

function bindKey(action, slot, code) {
  const keys = save.settings.keys;
  let stolen = null;
  if (code) {
    for (const [a] of ACTIONS) {
      const list = keys[a] || (keys[a] = [null, null, null]);
      for (let i = 0; i < list.length; i++) if (list[i] === code && !(a === action && i === slot)) { list[i] = null; if (a !== action) stolen = a; }
    }
  }
  const list = keys[action] || (keys[action] = [null, null, null]);
  list[slot] = code;
  setKeyBindings(keys); store();
  capture = null; buildKeyTable();
  const msg = [];
  if (stolen) msg.push(`${keyName(code)} was moved from "${ACTIONS.find((x) => x[0] === stolen)[1]}".`);
  const none = ACTIONS.filter(([a]) => !(keys[a] || []).some(Boolean)).map((x) => x[1]);
  if (none.length) msg.push(`No key for: ${none.join(', ')}.`);
  $('keyMsg').textContent = msg.join(' ');
}

function onCaptureKey(e) {
  if (!capture) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.repeat) return;
  if (e.code === 'Escape') { stopCapture(); return; }
  swallowUp = e.code;
  if (e.code === 'Backspace' || e.code === 'Delete') { bindKey(capture.action, capture.slot, null); return; }
  bindKey(capture.action, capture.slot, e.code);
}

// ------------------------------------------------------------------ touch
const BASE = { jump: 80, run: 54 }; // others 66px across
const NAMES = { left: 'Left', right: 'Right', duck: 'Duck', jump: 'Jump', use: 'Use', torch: 'Torch', run: 'Run' };
// centre of each button, measured from the nearest corner (h: l/r, v: b/t), so
// a layout keeps its shape when the phone turns or the screen is bigger
export const DEFAULT_TOUCH = () => ({
  left: { h: 'l', x: 47, v: 'b', y: 55, s: 1 },
  right: { h: 'l', x: 127, v: 'b', y: 55, s: 1 },
  duck: { h: 'l', x: 87, v: 'b', y: 133, s: 1 },
  jump: { h: 'r', x: 56, v: 'b', y: 62, s: 1 },
  use: { h: 'r', x: 137, v: 'b', y: 61, s: 1 },
  torch: { h: 'r', x: 49, v: 'b', y: 149, s: 1 },
  run: { h: 'r', x: 131, v: 'b', y: 137, s: 1 },
});
const TOP_GAP = 52; // keep clear of the sparks counter and pause button

const layoutOf = (k) => Object.assign(DEFAULT_TOUCH()[k] || { h: 'l', x: 60, v: 'b', y: 60, s: 1 }, save.settings.touch.layout[k] || {});
const sizeOf = (k, L) => Math.round((BASE[k] || 66) * (L.s || 1));

export function applyTouchLayout() {
  const W = innerWidth, H = innerHeight;
  for (const b of document.querySelectorAll('#touch .tb')) {
    const k = b.dataset.k, L = layoutOf(k), size = sizeOf(k, L);
    let cx = L.h === 'r' ? W - L.x : L.x, cy = L.v === 't' ? L.y : H - L.y;
    cx = clamp(cx, size / 2 + 2, W - size / 2 - 2);
    cy = clamp(cy, size / 2 + TOP_GAP, H - size / 2 - 2);
    Object.assign(b.style, { left: `${cx - size / 2}px`, top: `${cy - size / 2}px`, right: 'auto', bottom: 'auto', width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(clamp(size * 0.22, 11, 22))}px` });
  }
  $('touch').style.opacity = save.settings.touch.opacity ?? 1;
  if (editing) keepToolbarClear();
}

// the editing box moves to the top or bottom when it would hide the picked button
function keepToolbarClear() {
  const bar = $('touchEdit'), btn = document.querySelector(`#touch .tb[data-k="${selected}"]`);
  if (!btn) return;
  const br = btn.getBoundingClientRect();
  let best = null;
  for (const cls of ['', 'at-top', 'at-bottom']) {
    bar.classList.remove('at-top', 'at-bottom'); if (cls) bar.classList.add(cls);
    const r = bar.getBoundingClientRect();
    const over = Math.max(0, Math.min(br.right, r.right) - Math.max(br.left, r.left)) * Math.max(0, Math.min(br.bottom, r.bottom) - Math.max(br.top, r.top));
    if (!best || over < best.over - 1) best = { cls, over };
  }
  bar.classList.remove('at-top', 'at-bottom'); if (best.cls) bar.classList.add(best.cls);
}

let editing = false, selected = 'jump', drag = null, touchBefore = false;
export const editingTouch = () => editing;

function storeCentre(k, cx, cy) {
  const W = innerWidth, H = innerHeight, L = layoutOf(k);
  const h = cx < W / 2 ? 'l' : 'r', v = cy > H / 2 ? 'b' : 't';
  save.settings.touch.layout[k] = { h, x: Math.round(h === 'l' ? cx : W - cx), v, y: Math.round(v === 'b' ? H - cy : cy), s: L.s || 1 };
}

function select(k) {
  selected = k;
  for (const b of document.querySelectorAll('#touch .tb')) b.classList.toggle('sel', b.dataset.k === k);
  $('teName').textContent = NAMES[k] || k;
  $('teSize').value = layoutOf(k).s || 1;
}

function openEditor(hideMenu) {
  editing = true; touchBefore = input.touch; input.touch = true;
  hideMenu();
  $('touch').hidden = false; $('touch').classList.add('editing');
  $('touchEdit').hidden = false;
  $('teOpacity').value = save.settings.touch.opacity ?? 1;
  select(selected);
  applyTouchLayout();
}
function closeEditor(showPanel) {
  if (!editing) return;
  editing = false; drag = null; input.touch = touchBefore; $('touchEdit').classList.remove('dragging');
  $('touch').classList.remove('editing');
  for (const b of document.querySelectorAll('#touch .tb')) b.classList.remove('sel', 'active');
  $('touchEdit').hidden = true;
  store();
  showPanel('controlsPanel');
}

export function initControls({ showPanel, hideMenu }) {
  setKeyBindings(save.settings.keys);
  buildKeyTable();
  addEventListener('keydown', onCaptureKey, true);
  addEventListener('keyup', (e) => { if (swallowUp && e.code === swallowUp) { swallowUp = null; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  $('btnKeysReset').onclick = () => { save.settings.keys = DEFAULT_KEYS(); setKeyBindings(save.settings.keys); store(); capture = null; buildKeyTable(); $('keyMsg').textContent = 'Keys are back to the defaults.'; };

  // touch editor
  $('btnTouchEdit').onclick = () => openEditor(hideMenu);
  $('teDone').onclick = () => closeEditor(showPanel);
  $('teReset').onclick = () => { save.settings.touch = { layout: {}, opacity: 1 }; $('teOpacity').value = 1; select(selected); applyTouchLayout(); store(); };
  $('teSwap').onclick = () => {
    for (const k of Object.keys(DEFAULT_TOUCH())) { const L = layoutOf(k); save.settings.touch.layout[k] = { ...L, h: L.h === 'l' ? 'r' : 'l' }; }
    applyTouchLayout(); store();
  };
  $('teSize').addEventListener('input', () => { const L = layoutOf(selected); save.settings.touch.layout[selected] = { ...L, s: +$('teSize').value }; applyTouchLayout(); });
  $('teOpacity').addEventListener('input', () => { save.settings.touch.opacity = +$('teOpacity').value; applyTouchLayout(); });
  for (const id of ['teSize', 'teOpacity']) $(id).addEventListener('change', store);
  addEventListener('keydown', (e) => { if (editing && e.code === 'Escape') { e.stopImmediatePropagation(); closeEditor(showPanel); } }, true);

  for (const b of document.querySelectorAll('#touch .tb')) {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', (e) => {
      if (!editing) return;
      e.preventDefault(); e.stopImmediatePropagation();
      b.setPointerCapture(e.pointerId);
      select(k);
      const r = b.getBoundingClientRect();
      $('touchEdit').classList.add('dragging');
      drag = { k, id: e.pointerId, dx: e.clientX - (r.left + r.width / 2), dy: e.clientY - (r.top + r.height / 2) };
    }, true);
    b.addEventListener('pointermove', (e) => {
      if (!editing || !drag || drag.id !== e.pointerId) return;
      storeCentre(k, e.clientX - drag.dx, e.clientY - drag.dy);
      applyTouchLayout();
    });
    const end = (e) => { if (drag && drag.id === e.pointerId) { drag = null; $('touchEdit').classList.remove('dragging'); keepToolbarClear(); store(); } };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
  }
  addEventListener('resize', applyTouchLayout);
  applyTouchLayout();
}

export function onControlsShown() { $('controlsPanel').classList.toggle('touchfirst', !!input.touch); capture = null; $('keyMsg').textContent = ''; buildKeyTable(); }
