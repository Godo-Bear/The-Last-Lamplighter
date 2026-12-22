// Menus, HUD, subtitles, death cards, notes, endings and touch buttons.
import { game, startLevel, loadLevel, currentUse } from '../game.js';
import { ctx } from '../ctx.js';
import { input, consume, touchDown, touchUp, setUiBlocker, keyFor } from '../input.js';
import { initControls, editingTouch, onControlsShown } from './controls.js';
import { save, store, sparkCount, resetProgress } from '../save.js';
import { startAudio, setVolume, sfxs, setArea } from '../audio.js';
import { LEVELS } from '../levels/index.js';
import { NOTES, ENDINGS } from '../story.js';
import { torchOn } from '../light.js';
import * as THREE from 'three';
import { clamp, min, max } from '../util.js';

const $ = (id) => document.getElementById(id);
let applySettings = () => {};
let lastPanelOpenedFrom = 'mainPanel';
const v3 = new THREE.Vector3();

export function initUI(opts) {
  applySettings = opts.applySettings;
  setUiBlocker(() => !$('note').hidden || !$('ending').hidden);
  // menu buttons
  $('btnContinue').onclick = () => { begin(save.cur.level, save.cur.cp); };
  // a second tap confirms (browser confirm() boxes are blocked in embedded pages)
  let newArmed = 0;
  $('btnNew').onclick = () => {
    const b = $('btnNew');
    if (save.started && performance.now() - newArmed > 3000) {
      newArmed = performance.now();
      b.textContent = 'Tap again: restart from level 1';
      setTimeout(() => { if (performance.now() - newArmed >= 2900) b.textContent = 'New game'; }, 3000);
      return;
    }
    newArmed = 0; b.textContent = 'New game';
    save.cur = { level: 0, cp: 0 }; store(); begin(0, 0);
  };
  $('btnLevels').onclick = () => showPanel('levelsPanel');
  $('btnCollect').onclick = () => showPanel('collectPanel');
  $('btnSettings').onclick = () => showPanel('settingsPanel', 'mainPanel');
  $('btnControls').onclick = () => showPanel('controlsPanel', 'mainPanel');
  $('btnSettings2').onclick = () => showPanel('settingsPanel', 'pausePanel');
  $('btnControls2').onclick = () => showPanel('controlsPanel', 'pausePanel');
  $('btnResume').onclick = resume;
  $('btnRestartCp').onclick = () => { resume(); loadLevel(game.levelIndex, game.lv.cp); };
  $('btnRestartLv').onclick = () => { resume(); startLevel(game.levelIndex, 0); };
  $('btnQuit').onclick = () => toTitle();
  $('pauseBtn').onclick = () => pause();
  document.querySelectorAll('.back').forEach((b) => (b.onclick = () => showPanel(lastPanelOpenedFrom)));
  $('noteClose').onclick = closeNote;
  $('endBtn').onclick = () => { $('ending').hidden = true; toTitle(); };

  // settings
  const s = save.settings;
  const bind = (id, key, num = true, evt = 'input') => {
    const el = $(id);
    if (el.type === 'checkbox') el.checked = !!s[key]; else el.value = s[key];
    el.addEventListener(evt, () => { s[key] = el.type === 'checkbox' ? el.checked : num ? +el.value : el.value; store(); applySettings(); });
  };
  bind('setBright', 'brightness'); bind('setVol', 'volume'); bind('setMusic', 'music');
  bind('setShadows', 'shadows', false, 'change'); bind('setQuality', 'quality', false, 'change');
  bind('setHints', 'hints', false, 'change'); bind('setShake', 'shake', false, 'change');

  // touch buttons
  document.querySelectorAll('#touch .tb').forEach((b) => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', (e) => { if (editingTouch()) return; e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); startAudio(); touchDown(k); if (k === 'run') b.classList.toggle('active'); else b.classList.add('active'); });
    const up = () => { if (editingTouch()) return; touchUp(k); if (k !== 'run') b.classList.remove('active'); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  });

  initControls({ showPanel: (id) => showPanel(id), hideMenu });

  ctx.bus.on('read-note', (id) => openNote(id));
  ctx.bus.on('ending-start', () => {});
  addEventListener('pointerdown', () => startAudio(), { once: true });
  addEventListener('keydown', () => startAudio(), { once: true });
}

// lines written for the default keys, told with the player's own keys
const KEYWORDS = /Hold S\b|\bShift\b|\b[Pp]ress F\b|\bF turns|\b([Pp]ress|[Hh]old) E\b|\bA and D\b|\bSpace to jump/g;
function withKeys(t) {
  const k = (a, fb) => keyFor(a) || fb;
  return t.replace(KEYWORDS, (m, verb) => {
    if (m === 'Hold S') return `Hold ${k('duck', 'Duck')}`;
    if (m === 'Shift') return k('run', 'Run');
    if (/ress F$/.test(m)) return `${m[0]}ress ${k('torch', 'the torch key')}`;
    if (m === 'F turns') return `${k('torch', 'The torch key')} turns`;
    if (verb) return `${verb} ${k('use', 'Use')}`;
    if (m === 'A and D') return `${k('left', 'Left')} and ${k('right', 'Right')}`;
    return `${k('jump', 'Jump')} to jump`;
  });
}

function begin(level, cp) {
  startAudio();
  hideMenu();
  startLevel(level, cp);
}

export function showPanel(id, from) {
  if (from) lastPanelOpenedFrom = from;
  else if (id === 'mainPanel' || id === 'pausePanel') lastPanelOpenedFrom = id;
  else lastPanelOpenedFrom = game.state === 'pause' ? 'pausePanel' : 'mainPanel';
  $('menu').hidden = false;
  if (id === 'controlsPanel') onControlsShown();
  for (const p of document.querySelectorAll('.panel')) p.hidden = p.id !== id;
  if (id === 'levelsPanel') buildLevelGrid();
  if (id === 'collectPanel') buildCollect();
  if (id === 'mainPanel') {
    $('btnContinue').hidden = !save.started;
    $('btnContinue').textContent = save.started ? `Continue: ${LEVELS[save.cur.level]?.name || ''}` : 'Continue';
    $('btnNew').textContent = save.started ? 'New game' : 'Begin';
    $('btnNew').className = save.started ? 'alt' : 'go';
  }
  const first = document.querySelector(`#${id} button:not([hidden])`);
  if (first && input.lastDevice !== 'touch' && input.lastDevice !== 'mouse') first.focus();
}
export function hideMenu() { $('menu').hidden = true; document.activeElement?.blur?.(); }

export function toTitle() {
  game.state = 'title';
  game.transition = null; game.death = null; game.card = null; game.endingKind = null;
  loadLevel(0, 0);
  game.P.x = 9; game.P.has = true; game.P.torch = true;
  setArea('title');
  showPanel('mainPanel');
}

export function pause() {
  if (game.state !== 'play' || game.endingKind) return;
  game.state = 'pause';
  showPanel('pausePanel');
}
function resume() { game.state = 'play'; hideMenu(); }

function buildLevelGrid() {
  const g = $('levelGrid'); g.innerHTML = '';
  LEVELS.forEach((d, i) => {
    const b = document.createElement('button');
    const got = [1, 2].map((n) => (save.sparks[`L${i + 1}-${n}`] ? '✦' : '·')).join('');
    b.innerHTML = `<small>${d.areaName} · ${i + 1}</small>${d.name} <span class="sp">${got}</span>`;
    b.disabled = i > save.unlocked;
    b.onclick = () => begin(i, 0);
    g.appendChild(b);
  });
}
function buildCollect() {
  const n = sparkCount();
  $('collectSummary').textContent = `Lost sparks: ${n} of 30. Notes: ${Object.keys(save.notes).length} of ${Object.keys(NOTES).length}. ${n >= 30 ? 'Every spark is found. Something new waits at the great lantern.' : 'Find all thirty sparks to see what else the great lantern can do.'}`;
  const g = $('collectGrid'); g.innerHTML = '';
  LEVELS.forEach((d, i) => {
    const got = [1, 2].map((k) => (save.sparks[`L${i + 1}-${k}`] ? '✦' : '·')).join('');
    const el = document.createElement('div');
    el.innerHTML = `${i <= save.unlocked ? d.name : '???'} <span class="sp">${got}</span>`;
    g.appendChild(el);
  });
  const nl = $('noteList'); nl.innerHTML = '';
  for (const [id, n] of Object.entries(NOTES)) {
    if (save.notes[id]) { const b = document.createElement('button'); b.textContent = n.title; b.onclick = () => openNote(id, true); nl.appendChild(b); }
    else { const d = document.createElement('div'); d.className = 'locked'; d.textContent = '— not yet found —'; nl.appendChild(d); }
  }
  const el = $('endingList'); el.innerHTML = '';
  for (const [k, e] of Object.entries(ENDINGS)) {
    const d = document.createElement('div');
    if (save.endings[k]) d.textContent = e.title; else { d.className = 'locked'; d.textContent = k === 'secret' ? '— a secret —' : '— not yet seen —'; }
    el.appendChild(d);
  }
}

function openNote(id, fromMenu) {
  const n = NOTES[id]; if (!n) return;
  if (!save.notes[id]) { save.notes[id] = true; store(); }
  sfxs.pageTurn();
  $('noteTitle').textContent = n.title; $('noteBody').textContent = n.body;
  $('note').hidden = false;
  $('note').dataset.menu = fromMenu ? '1' : '';
  if (!fromMenu && game.state === 'play') { game.state = 'pause'; $('note').dataset.resume = '1'; }
  $('noteClose').focus();
}
function closeNote() {
  $('note').hidden = true;
  if ($('note').dataset.resume) { $('note').dataset.resume = ''; game.state = 'play'; }
}

export function showEnding(kind) {
  const e = ENDINGS[kind];
  $('endTitle').textContent = e.title;
  $('endText').textContent = e.text;
  $('endStats').textContent = `Lost sparks: ${sparkCount()} of 30 · Endings seen: ${Object.keys(save.endings).length} of 3`;
  $('ending').hidden = false;
  $('endBtn').focus();
}

// ------------------------------------------------------------------ per frame
let sayText = '', endingShown = false;
export function updateUI(dt) {
  const P = game.P, lv = game.lv, playing = game.state === 'play';
  // losing focus pauses the game (never resumes it); the test bot ignores it
  const blurred = consume('blur') && !game.autoplay;
  if (blurred && game.state === 'play' && $('note').hidden) pause();
  if (consume('pause')) {
    if (!$('note').hidden) closeNote();
    else if (game.state === 'play') pause();
    else if (game.state === 'pause' && !$('menu').hidden) resume();
  }
  $('hud').hidden = !(playing || game.state === 'pause') || !!game.endingKind;
  $('touch').hidden = !(editingTouch() || (input.touch && playing && !game.endingKind));
  if (!lv) return;
  // sparks
  const lvSparks = lv.sparks.map((s) => (s.got ? '✦' : '·')).join(' ');
  $('sparkCount').textContent = `✦ ${sparkCount()} / 30`;
  $('levelSparks').textContent = lvSparks;
  const ti = $('torchIcon');
  ti.className = torchOn(P) ? 'on' : P.wet > 0 ? 'wet' : '';
  // the eye: opens as something notices you (works with the sound off)
  const e = playing ? game.alert : 0;
  $('eye').style.opacity = e > 0.02 ? 1 : 0;
  if (e > 0.02) {
    const o = 2 + e * 17;
    $('lid').setAttribute('d', `M4 20Q38 ${20 - o * 1.7} 72 20Q38 ${20 + o * 1.7} 4 20Z`);
    $('iris').setAttribute('r', min(9, o * 0.6));
    $('pupil').setAttribute('r', min(4, o * 0.25));
    $('iris').setAttribute('fill', e > 0.95 ? '#ff3a1c' : '#d8583f');
  }
  const vig = $('vig');
  vig.classList.toggle('dark', playing && !torchOn(P));
  vig.classList.toggle('danger', playing && game.alert > 0.9);
  // use prompt
  const u = playing && !game.cut ? currentUse() : null;
  $('use').hidden = !u;
  if (u) {
    v3.set(u.x, u.y + 2.0, 0).project(ctx.R.camera);
    $('use').style.left = clamp((v3.x * 0.5 + 0.5) * innerWidth, 80, innerWidth - 80) + 'px';
    $('use').style.top = (0.5 - v3.y * 0.5) * innerHeight + 'px';
    $('use').textContent = (input.touch ? '' : input.gamepad ? 'X  ' : (keyFor('use') ? keyFor('use') + '  ' : '')) + u.label;
  }
  // subtitles
  const m = game.msg;
  const sayEl = $('say');
  if (m && (playing || game.endingKind)) {
    let t = m.text;
    if (input.touch) t = t.replace(/Press F\b/g, 'Press Torch').replace(/\bF turns/g, 'Torch turns').replace(/Aim it with the mouse/g, 'Drag to aim it').replace(/ with F\b/g, '').replace(/\(F\)/g, '').replace(/Hold S to creep/g, 'Hold ▼ to creep').replace(/Hold Shift/g, 'Tap Run').replace(/Press E/g, 'Press Use').replace(/Space to jump/g, 'Press Jump').replace(/Walk with A and D\./g, '').replace(/hold E/g, 'hold Use');
    else if (input.gamepad) t = t.replace(/Aim it with the mouse/g, 'Aim it with the right stick').replace(/ with F\b/g, ' with RB').replace(/Hold S to creep/g, 'Hold B to creep').replace(/Hold Shift/g, 'Hold LB').replace(/Press F\b/g, 'Press RB').replace(/\bF turns/g, 'RB turns').replace(/Press E/g, 'Press X').replace(/Space to jump/g, 'A to jump').replace(/Walk with A and D/g, 'Walk with the left stick').replace(/hold E/g, 'hold X');
    else t = withKeys(t);
    if (t !== sayText) { sayText = t; sayEl.textContent = t; }
    sayEl.classList.add('on');
  } else sayEl.classList.remove('on');
  // hint
  $('hint').hidden = !(game.hintText && playing);
  if (game.hintText) $('hint').textContent = game.hintText;
  // title card
  const c = game.card;
  $('card').hidden = !c || !playing;
  if (c) { $('cardTitle').textContent = c.title; $('cardSub').textContent = c.sub; $('card').style.opacity = c.t < 0.4 ? c.t / 0.4 : c.t > c.dur - 0.8 ? max(0, (c.dur - c.t) / 0.8) : 1; }
  // fades: death card and level transitions
  let f = 0, ft = '', fs = '';
  if (game.death) {
    const d = game.death;
    f = d.reloaded ? 1 - min(1, (d.after || 0) / 0.5) : min(1, d.t / 0.25);
    ft = d.msg; fs = d.sub;
  }
  if (game.transition) { const t = game.transition.t; f = max(f, t < 0.8 ? t / 0.8 : 1 - (t - 0.8) / 0.5); }
  if (game.endingKind && game.endingT > (lv.endingFade ?? 9)) f = max(f, min(1, (game.endingT - (lv.endingFade ?? 9)) / 1.5));
  $('fade').style.opacity = f;
  if ($('fadeText').textContent !== ft) $('fadeText').textContent = ft;
  if ($('fadeSub').textContent !== fs) $('fadeSub').textContent = fs;
  // puzzle flash
  if (game.flashT > 0) { game.flashT -= dt; $('flash').classList.add('on'); } else $('flash').classList.remove('on');
  // ending screen
  if (game.endingKind && game.endingT > (lv.endingFade ?? 9) + 1.6 && !endingShown) { endingShown = true; showEnding(game.endingKind); game.state = 'ending'; }
  if (!game.endingKind) endingShown = false;
}
