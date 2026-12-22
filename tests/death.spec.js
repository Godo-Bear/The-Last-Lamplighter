// Death and respawn at every checkpoint of every level: the player comes
// back at that checkpoint in under two seconds, and can die again.
import { test, expect } from '@playwright/test';
import { openGame, expectClean, LEVEL_COUNT } from './helpers.js';

test('death and respawn at every checkpoint', async ({ page }) => {
  const problems = await openGame(page);
  const results = await page.evaluate((n) => {
    const out = [];
    for (let level = 0; level < n; level++) {
      const cps = LL.levels[level] && LL.start(level, 0).cps;
      for (let cp = 0; cp < cps; cp++) {
        LL.start(level, cp);
        LL.step(30);
        const at = LL.game.lv.cps[cp];
        LL.kill('test');
        let frames = 0;
        while ((LL.game.death || LL.game.P.dead) && frames < 600) { LL.step(1); frames++; }
        const s = LL.state();
        out.push({ level, cp, seconds: frames / 60, x: s.x, y: s.y, cpX: at[0], cpY: at[1], curCp: s.cp, dead: s.dead });
      }
    }
    return out;
  }, LEVEL_COUNT);
  expect(results.length).toBeGreaterThanOrEqual(LEVEL_COUNT * 2);
  for (const r of results) {
    const where = `level ${r.level + 1} checkpoint ${r.cp}`;
    expect(r.dead, where).toBe(false);
    expect(r.seconds, `${where} respawn time`).toBeLessThan(2);
    expect(r.curCp, where).toBe(r.cp);
    expect(Math.abs(r.x - r.cpX), `${where} x`).toBeLessThan(1.5);
  }
  expectClean(problems);
});

test('monsters are dangerous', async ({ page }) => {
  const problems = await openGame(page);
  const r = await page.evaluate(() => {
    const until = (n) => { for (let i = 0; i < n; i++) { LL.step(1); if (LL.game.P.dead || LL.game.death) return true; } return false; };
    const res = {};
    // the rooftop chase: standing still is fatal
    LL.start(13, 0); LL.step(10); LL.teleport(15.5, 0); LL.setKeys({}); res.roofStill = until(600);
    // the water thing: walking the planks is fatal, creeping is not
    LL.start(11, 2); LL.step(30); LL.setKeys({ right: true }); res.planksWalk = until(900);
    LL.start(11, 2); LL.step(30); LL.setKeys({ right: true, duck: true });
    let dead = false; for (let i = 0; i < 1200 && LL.game.P.x < 94.5; i++) { LL.step(1); if (LL.game.P.dead) { dead = true; break; } }
    res.planksCreep = dead;
    // the Caretaker in the Lamp Room sees a lit torch
    LL.start(12, 1); LL.step(10); LL.teleport(18, 0); LL.game.P.torch = true; LL.aim(30, 3); LL.setKeys({}); res.caretakerTorch = until(60 * 60);
    // ...but walks straight past a dark, creeping child
    LL.start(12, 1); LL.step(10); LL.teleport(18, 0); LL.game.P.torch = false; LL.setKeys({ duck: true }); res.caretakerDark = until(60 * 40);
    LL.clearKeys();
    return res;
  });
  expect(r.roofStill).toBe(true);
  expect(r.planksWalk).toBe(true);
  expect(r.planksCreep).toBe(false);
  expect(r.caretakerTorch).toBe(true);
  expect(r.caretakerDark).toBe(false);
  expectClean(problems);
});
