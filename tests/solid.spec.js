// Big things are solid: walking into them stops you, and you have to jump and
// climb to get past. Every level starts with a stretch of them.
import { test, expect } from '@playwright/test';
import { openGame, expectClean, LEVEL_COUNT } from './helpers.js';

test('every level opens with a stretch of solid things to climb over', async ({ page }) => {
  const problems = await openGame(page);
  const out = await page.evaluate((n) => {
    const res = [];
    for (let level = 0; level < n; level++) {
      const s = LL.start(level, 0);
      const pre = LL.game.lv.prelude;
      const first = pre.obstacles[0];
      // just walk right, never jump: the first thing stops you
      LL.setKeys({ right: true });
      LL.step(60 * 6);
      const walked = LL.state();
      LL.clearKeys();
      res.push({ level, startX: s.x, len: LL.game.lv.len - pre.x0, count: pre.obstacles.length, firstX0: first.x0, stoppedAt: walked.x });
    }
    // a respawn at the first checkpoint does not send you back to the start of the stretch
    LL.start(0, 0); LL.teleport(2, 0.1); LL.step(10); LL.kill('test');
    let f = 0; while ((LL.game.death || LL.game.P.dead) && f < 600) { LL.step(1); f++; }
    return { res, respawnX: LL.state().x };
  }, LEVEL_COUNT);
  for (const r of out.res) {
    const where = `level ${r.level + 1}`;
    expect(r.startX, where).toBeLessThan(-30);
    expect(r.count, where).toBeGreaterThanOrEqual(5);
    expect(r.stoppedAt, `${where}: walked through the first obstacle`).toBeLessThan(r.firstX0);
  }
  expect(out.respawnX).toBeCloseTo(2, 0);
  expectClean(problems);
});

test('you cannot walk through baskets and other props', async ({ page }) => {
  const problems = await openGame(page);
  const out = await page.evaluate(() => {
    const walk = (level, cp, x, y, dir, sec = 3) => {
      LL.start(level, cp);
      for (const m of LL.game.lv.monsters) m.on = false; // nobody gets in the way
      LL.game.cut = null; LL.game.P.locked = false;
      LL.teleport(x, y); LL.step(20);
      LL.setKeys(dir > 0 ? { right: true } : { left: true });
      LL.step(60 * sec);
      LL.clearKeys();
      return LL.state().x;
    };
    return {
      laundryBasket: walk(2, 1, 41.5, 0.1, 1), // level 3: the big basket you hide in
      shelfBasket: walk(0, 2, 49, 2.9, 1), // level 1: the basket on the cabinet
      projector: walk(10, 1, 17.9, 1.7, 1), // level 11: the projector on its plinth
    };
  });
  expect(out.laundryBasket).toBeLessThan(43.2);
  expect(out.shelfBasket).toBeLessThan(50.9);
  expect(out.projector).toBeLessThan(19.0);
  expectClean(problems);
});
