// The shared runtime hub. Game systems, monsters and level code reach each
// other through here instead of importing the game module (avoids cycles).
import { Bus } from './util.js';

export const ctx = {
  bus: new Bus(),
  t: 0, // simulation time
  P: null, // the player
  lv: null, // the running level
  R: null, // renderer bundle
  particles: null,
  shake: 0,
  // set by game.js
  die: (msg) => {},
  say: (text, dur) => {},
  hint: (text) => {},
  flash: (x, y, color) => {},
  cutscene: (steps) => {},
  noise: (x, y, radius) => {}, // a sound the monsters may hear
  mobile: false,
};
