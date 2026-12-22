// The real game loop with real input: menus, keyboard play, pause, settings,
// a phone-sized touch screen, and storage that is unavailable.
import { test, expect, devices } from '@playwright/test';

const IGNORE = [/GPU stall due to ReadPixels/i, /WebGL.*performance/i, /Automatic fallback to software WebGL/i];
function watch(page) {
  const problems = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !IGNORE.some((r) => r.test(m.text()))) problems.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  return problems;
}

test('title menu, keyboard play, pause and settings', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/');
  await expect(page.locator('#menu')).toBeVisible();
  for (const id of ['#btnNew', '#btnLevels', '#btnCollect', '#btnSettings', '#btnControls']) await expect(page.locator(id)).toBeVisible();
  await page.screenshot({ path: 'test-results/screens/title.png' });

  await page.click('#btnSettings');
  await expect(page.locator('#settingsPanel')).toBeVisible();
  for (const id of ['#setBright', '#setVol', '#setShadows', '#setHints']) await expect(page.locator(id)).toBeAttached();
  await page.locator('#setBright').fill('1.4');
  await page.locator('#setBright').dispatchEvent('input');
  expect(await page.evaluate(() => LL.save.settings.brightness)).toBeCloseTo(1.4, 1);
  await page.locator('#settingsPanel .back').click();
  await page.click('#btnControls');
  await expect(page.locator('#controlsPanel')).toBeVisible();
  await page.locator('#controlsPanel .back').click();

  await page.click('#btnNew');
  await expect(page.locator('#menu')).toBeHidden();
  await page.waitForFunction(() => LL.game.state === 'play' && !LL.game.transition && !LL.game.P.locked, null, { timeout: 20000 });
  const x0 = await page.evaluate(() => LL.game.P.x);
  // software WebGL runs the game slowly here, so wait on the game, not the clock
  await page.keyboard.down('d');
  await page.waitForFunction((x0) => LL.game.P.x > x0 + 1, x0, { timeout: 20000 });
  await page.keyboard.up('d');
  // the torch is found a little way into level 1; hand it over for this check
  const torch0 = await page.evaluate(() => { LL.game.P.has = true; return LL.game.P.torch; });
  await page.keyboard.press('f');
  await page.waitForFunction((t0) => LL.game.P.torch === !t0, torch0, { timeout: 5000 });
  await page.keyboard.press('Escape');
  await expect(page.locator('#pausePanel')).toBeVisible();
  await page.click('#btnResume');
  await expect(page.locator('#menu')).toBeHidden();
  const fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else res(n); }; requestAnimationFrame(f); }));
  test.info().annotations.push({ type: 'fps (software WebGL)', description: String(fps) });
  await page.screenshot({ path: 'test-results/screens/playing.png' });
  expect(problems, problems.join('\n')).toEqual([]);
});

test('works without localStorage', async ({ page }) => {
  const problems = watch(page);
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('storage disabled'); } }); });
  await page.goto('/');
  await expect(page.locator('#menu')).toBeVisible();
  await page.click('#btnNew');
  await page.waitForFunction(() => LL.game.state === 'play', null, { timeout: 20000 });
  expect(problems, problems.join('\n')).toEqual([]);
});

test.describe('phone', () => {
  const { defaultBrowserType, ...phone } = devices['iPhone 13'];
  test.use({ ...phone, viewport: { width: 844, height: 390 } }); // held sideways, as the game asks
  test('phone-sized touch screen', async ({ page }) => {
    const problems = watch(page);
    await page.goto('/');
    await expect(page.locator('#menu')).toBeVisible();
    await page.screenshot({ path: 'test-results/screens/phone-title.png' });
    await page.locator('#btnNew').tap();
    await page.waitForFunction(() => LL.game.state === 'play' && !LL.game.transition, null, { timeout: 20000 });
    await page.locator('#c').tap({ position: { x: 300, y: 200 } });
    await page.waitForTimeout(600);
    await expect(page.locator('#touch [data-k="jump"]')).toBeVisible();
    // every on-screen button fits inside the viewport
    const vp = page.viewportSize();
    const boxes = await page.locator('#touch button, #touch [data-k]').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, r.width]; }));
    expect(boxes.length).toBeGreaterThan(3);
    for (const [l, t, r, b, w] of boxes) { expect(l).toBeGreaterThanOrEqual(0); expect(t).toBeGreaterThanOrEqual(0); expect(r).toBeLessThanOrEqual(vp.width + 1); expect(b).toBeLessThanOrEqual(vp.height + 1); expect(w).toBeGreaterThanOrEqual(40); }
    await page.screenshot({ path: 'test-results/screens/phone-playing.png' });
    expect(problems, problems.join('\n')).toEqual([]);
  });
});
