// One unbroken playthrough of all fifteen levels on a fresh save. Collecting
// all thirty sparks along the way unlocks the secret ending.
import { test, expect } from '@playwright/test';
import { openGame, run, expectClean, LEVEL_COUNT } from './helpers.js';

test('all 15 levels in a row, 30 sparks, secret ending', async ({ page }) => {
  const problems = await openGame(page);
  const sparks = [];
  for (let level = 0; level < LEVEL_COUNT; level++) {
    const r = await run(page, level);
    expect(r.ok, `level ${level + 1}: ${JSON.stringify(r)}`).toBe(true);
    sparks.push(...r.sparks);
  }
  expect(new Set(sparks).size).toBe(30);
  expect(await page.evaluate(() => LL.sparkCount())).toBe(30);
  expect(await page.evaluate(() => LL.game.endingKind)).toBe('secret');
  expectClean(problems);
});

test('ending: give your light (fewer than 30 sparks)', async ({ page }) => {
  const problems = await openGame(page);
  const r = await run(page, 14);
  expect(r.ok).toBe(true);
  expect(r.ending).toBe('free');
  // the ending card appears after the fade
  await page.evaluate(() => LL.step(60 * 12));
  await page.evaluate(() => LL.frame(2));
  await expect(page.locator('#ending')).toBeVisible();
  expectClean(problems);
});

test('ending: climb down the drainpipe', async ({ page }) => {
  const problems = await openGame(page);
  const r = await run(page, 14, { variant: 'leave' });
  expect(r.ok).toBe(true);
  expect(r.ending).toBe('leave');
  expect(await page.evaluate(() => LL.save.endings.leave)).toBe(true);
  expectClean(problems);
});

test('ending: secret, with every spark already found', async ({ page }) => {
  const problems = await openGame(page);
  await page.evaluate(() => LL.giveAllSparks());
  const r = await run(page, 14);
  expect(r.ok).toBe(true);
  expect(r.ending).toBe('secret');
  expectClean(problems);
});
