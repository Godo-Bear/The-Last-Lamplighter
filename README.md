# The Last Lamplighter

A dark, atmospheric 3D side-view puzzle-platformer for the browser.

A small child wakes up in a giant abandoned hotel where something has been collecting every light. The child has one brass torch. The torch wakes sleeping machines, its shadows become platforms, and it gives you away to the things that hunt by light. There are fifteen levels in five areas, two endings, and a secret third ending for finding all thirty hidden sparks.

Built with [Three.js](https://threejs.org/) and [Vite](https://vite.dev/). Every model, texture and sound is made in code, so there are no external assets.

## Play locally

You need Node.js 20 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open the address Vite prints (usually http://localhost:5173).

To build and check the production version:

```bash
npm run build
```

```bash
npm run preview
```

## Controls

| Action | Keyboard / mouse | Gamepad | Touch |
| --- | --- | --- | --- |
| Walk / run | A, D (hold Shift to run) | left stick, LB to run | ◀ ▶, Run toggle |
| Jump | Space (hold for higher) | A | Jump |
| Duck / creep quietly | S | B | ▼ |
| Aim the torch | mouse | right stick | drag anywhere |
| Torch on / off | F or left click | RB or Y | Torch |
| Use, read, pull | E (hold E and walk away from a crate to pull it) | X | Use |
| Pause | Esc or P | Start | II |

These are the defaults. In **Controls** (on the title screen or the pause menu) you can:

- **Keyboard:** click any key and press a new one. Each action can have up to three keys; Backspace clears a slot, and **Reset keys** puts the defaults back. The tutorial lines use whatever keys you chose.
- **Touch screen:** tap **Move touch buttons**, then drag each button where you want it, tap one to change its size, make them all more see-through, or **Swap sides** for left-handed play. Positions are measured from the nearest screen corner, so a layout keeps its shape when the phone turns.

Both are saved in the browser with the rest of your progress.

## The hotel

| Area | Levels | Something new |
| --- | --- | --- |
| The Laundry | 1 Lost and Found · 2 Wash Day · 3 Lights Out | waking things with light, shadow platforms, the Laundress who listens, the Caretaker who sees light |
| The Kitchen | 4 Supper Service · 5 The Cook's Nose · 6 Dumbwaiter | stoves you must not light, toaster launches, the Cook who smells, a cleaver chase |
| The Toy Room | 7 Wind-Up · 8 Music Box · 9 The Doll Keeper | toys that move only when lit, a dancer-order puzzle, a balloon lift, the Doll Keeper chase and a jack-in-the-box boss |
| The Flooded Basement | 10 Leaks · 11 Looking Glass · 12 Still Water | drips that soak the torch, floating crates, a flood valve, mirror beams, rafts and a thing that follows ripples |
| The Lamp Room and the Roof | 13 The Collection · 14 Rooftops · 15 The Great Lantern | luring the Caretaker with sconces, a rooftop chase in the rain, the choice and the endings |

Every level opens with a stretch of giant, solid household things (laundry baskets, pots, toy blocks, crates, chimneys) that you have to jump at and climb over: jump at anything too tall and keep pushing toward it to pull yourself up. Big props in the rest of the levels are solid too. Each level has two to four checkpoints, two hidden sparks and a story note. Progress, sparks, notes, endings and settings are saved in the browser's localStorage. If storage is blocked, the game still runs but forgets progress when the page closes.

Settings cover brightness, volume, music, shadow quality, overall quality, hints and camera shake. If you are stuck for a minute, a hint appears (you can turn hints off).

## Project layout

```
index.html            page, menus and HUD markup
src/main.js           start-up and the frame loop
src/game.js           levels, checkpoints, deaths, sparks, cutscenes, endings, camera
src/physics.js        2D collision: solids, one-way platforms, crates
src/light.js          the torch: what it lights, shadows and beams
src/player/wick.js    the player character model and animation
src/monsters/         the Caretaker, Cook, Laundress, Doll Keeper and toys, water thing
src/levels/l01..l15   one file per level, each with its build and its bot solution
src/levels/kit.js     building blocks the levels share
src/levels/prelude.js the climbing stretch at the start of every level
src/audio.js          all sound, synthesised with the Web Audio API
src/ui/ui.js          menus, HUD, notes, death cards, endings, touch buttons
src/ui/controls.js    the Controls menu: key rebinding and the touch button editor
src/debug.js          window.LL, the hook the test bot uses
tests/                Playwright tests
tools/charview.html   a viewer for the player character (dev only)
```

## Tests

The tests run the real game in headless Chromium and play it with a bot through `window.LL`. Each level file contains a solution: a list of moves that plays the level. Run them with:

```bash
npx playwright install chromium
```

```bash
npm test
```

`npm test` starts its own dev server on port 5199. The suite covers:

- every level played from the start, with both sparks and every checkpoint, and then again from each checkpoint
- all fifteen levels in a row on a fresh save, collecting all thirty sparks and reaching the secret ending
- the other two endings
- the climbing stretch: it starts every level, walking into a big prop stops you, and dying after the first checkpoint does not send you back to climb it again
- death and respawn at every checkpoint of every level (respawn takes about 1.3 seconds)
- checks that the monsters can catch you (standing still in the roof chase, walking on the planks above the water thing, a lit torch in front of the Caretaker)
- the title menu, settings, keyboard play and pause, with no console errors or warnings
- a phone-sized touch screen, and the game running with localStorage blocked
- rebinding keys (the new keys work in play, the old ones stop, a key taken from another action moves) and moving, resizing and swapping the touch buttons; both survive a reload

## Deploy to Cloudflare Workers

The game is plain static files, so it is served as a Worker with static assets. `wrangler.jsonc` points Wrangler at `./dist`. The project needs no API keys or secrets, so none are stored in this repository.

### From your computer

```bash
npx wrangler login
```

```bash
npm run deploy
```

`npm run deploy` runs `vite build && wrangler deploy`.

### With Workers Builds (deploy on every push)

1. In the Cloudflare dashboard, go to **Workers & Pages**, then **Create**, then **Import a repository**, and pick this GitHub repository.
2. Set the build settings:
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
   - **Root directory:** leave empty (the repository root)
3. Save and deploy. Each push to the production branch (`main`) then builds and deploys the game. Pushes to other branches can make preview versions if you turn that on.

The Worker name comes from `wrangler.jsonc` (`the-last-lamplighter`). It has to match the Worker name in the dashboard, or the deploy step fails. `wrangler deploy` also runs `npm run build` itself (the `build` setting in `wrangler.jsonc`), so a deploy works even if the dashboard's build command is left empty.

## Credits

Inspired by the mood of small-child-in-a-big-scary-world games. All characters, places, story, art and sound here are original.
