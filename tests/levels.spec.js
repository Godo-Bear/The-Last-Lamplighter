// Every level is played by the bot from the start (both sparks, every
// checkpoint, the exit) and then again from each of its checkpoints.
import { test, expect } from '@playwright/test';
import { openGame, run, expectClean, LEVEL_COUNT } from './helpers.js';

for (let level = 0; level < LEVEL_COUNT; level++) {
  test(`level ${level + 1}: full run and every checkpoint`, async ({ page }) => {
    const problems = await openGame(page);
    const r = await run(page, level);
    expect(r.ok, `from start: ${JSON.stringify(r)}`).toBe(true);
    expect(r.deaths).toEqual([]);
    expect(r.sparks.length, 'both hidden sparks').toBe(2);
    expect(r.cpCount).toBeGreaterThanOrEqual(2);
    expect(r.cpCount).toBeLessThanOrEqual(4);
    expect(r.maxCp, 'reached the last checkpoint').toBe(r.cpCount - 1);
    for (let cp = 1; cp < r.cpCount; cp++) {
      const c = await run(page, level, { fromCp: cp });
      expect(c.ok, `from checkpoint ${cp}: ${JSON.stringify(c)}`).toBe(true);
    }
    expectClean(problems);
  });
}
