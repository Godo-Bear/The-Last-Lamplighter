import { DEFAULT_KEYS } from './input.js';

// Progress, settings and collectibles, kept in localStorage. Every access is
// wrapped so private browsing or a full disk never breaks the game.
const KEY = 'last-lamplighter-v1';

export const defaults = () => ({
  version: 1,
  unlocked: 0, // highest level index the player may pick
  cur: { level: 0, cp: 0 }, // where Continue resumes
  started: false,
  sparks: {}, // 'L3-1': true
  notes: {}, // note id: true
  endings: {}, // leave / free / secret
  deaths: 0,
  settings: {
    brightness: 1.0,
    volume: 0.7,
    music: 0.6,
    shadows: 'soft', // off | hard | soft
    quality: 'auto', // low | medium | high | auto
    hints: true,
    shake: true,
    subtitles: true,
    keys: DEFAULT_KEYS(), // action -> up to 3 key codes
    touch: { layout: {}, opacity: 1 }, // moved on-screen buttons: name -> {h, x, v, y, s}
  },
});

export const save = defaults();

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      const base = defaults();
      Object.assign(save, base, d);
      const ds = d.settings || {};
      save.settings = Object.assign(base.settings, ds);
      save.settings.keys = Object.assign(DEFAULT_KEYS(), ds.keys || {});
      save.settings.touch = Object.assign({ layout: {}, opacity: 1 }, ds.touch || {});
      save.cur = Object.assign(base.cur, d.cur || {});
    }
  } catch (e) {
    /* ignore corrupt or unavailable storage */
  }
  return save;
}

export function store() {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch (e) {
    /* storage unavailable: progress lasts for this visit only */
  }
}

export function resetProgress() {
  const keep = save.settings;
  Object.assign(save, defaults());
  save.settings = keep;
  store();
}

export const sparkCount = () => Object.keys(save.sparks).length;
