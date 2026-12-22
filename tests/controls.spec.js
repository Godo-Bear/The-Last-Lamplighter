// The Controls menu: keys can be rebound, and the touch buttons can be moved
// and resized. Both survive a reload.
import { test, expect, devices } from '@playwright/test';

const IGNORE = [/GPU stall due to ReadPixels/i, /WebGL.*performance/i, /Automatic fallback to software WebGL/i];
function watch(page) {
  const problems = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !IGNORE.some((r) => r.test(m.text()))) problems.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  return problems;
}
const playing = (page) => page.waitForFunction(() => LL.game.state === 'play' && !LL.game.transition, null, { timeout: 20000 });

test('rebinding keys', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/');
  await page.click('#btnControls');
  await expect(page.locator('#keyTable .krow')).toHaveCount(8);
  // jump on K instead of Space
  await page.click('.kbtn[data-action="jump"][data-slot="0"]');
  await expect(page.locator('.kbtn.wait')).toHaveCount(1);
  await page.keyboard.press('k');
  await expect(page.locator('.kbtn[data-action="jump"][data-slot="0"]')).toHaveText('K');
  // taking a key from another action moves it
  await page.click('.kbtn[data-action="torch"][data-slot="0"]');
  await page.keyboard.press('e');
  await expect(page.locator('#keyMsg')).toContainText('E was moved');
  await expect(page.locator('.kbtn[data-action="use"][data-slot="0"]')).toHaveText('·');
  await page.click('.kbtn[data-action="use"][data-slot="0"]');
  await page.keyboard.press('u');
  // Escape cancels a capture without changing anything
  await page.click('.kbtn[data-action="left"][data-slot="0"]');
  await page.keyboard.press('Escape');
  await expect(page.locator('.kbtn[data-action="left"][data-slot="0"]')).toHaveText('A');

  await page.reload();
  await page.click('#btnControls');
  await expect(page.locator('.kbtn[data-action="jump"][data-slot="0"]')).toHaveText('K');
  await page.click('#controlsPanel .back');
  await page.click('#btnNew');
  await playing(page);
  await page.mouse.click(640, 300);
  await page.waitForTimeout(1200);
  const y = () => page.evaluate(() => LL.game.P.y);
  await page.keyboard.down('Space'); await page.waitForTimeout(250);
  expect(await y()).toBeLessThan(0.1); // Space no longer jumps
  await page.keyboard.up('Space'); await page.waitForTimeout(600);
  await page.keyboard.down('k'); await page.waitForTimeout(250);
  expect(await y()).toBeGreaterThan(0.4);
  await page.keyboard.up('k'); await page.waitForTimeout(900);
  await page.evaluate(() => { LL.game.P.has = true; });
  const t = await page.evaluate(() => LL.game.P.torch);
  await page.keyboard.press('e'); await page.waitForTimeout(100);
  expect(await page.evaluate(() => LL.game.P.torch)).toBe(!t);
  // reset puts the defaults back
  await page.keyboard.press('Escape');
  await page.click('#btnControls2');
  await page.click('#btnKeysReset');
  await expect(page.locator('.kbtn[data-action="jump"][data-slot="0"]')).toHaveText('Space');
  expect(problems, problems.join('\n')).toEqual([]);
});

test.describe('phone', () => {
  const { defaultBrowserType, ...phone } = devices['iPhone 13'];
  test.use({ ...phone, viewport: { width: 844, height: 390 } });
  test('moving and resizing touch buttons', async ({ page, context }) => {
    const problems = watch(page);
    await page.goto('/');
    await page.locator('#btnControls').tap();
    await page.locator('#btnTouchEdit').tap();
    await expect(page.locator('#touchEdit')).toBeVisible();
    const jump = page.locator('#touch [data-k="jump"]');
    const a = await jump.boundingBox();
    const cdp = await context.newCDPSession(page);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const cx = a.x + a.width / 2, cy = a.y + a.height / 2;
    await touch('touchStart', cx, cy);
    for (let i = 1; i <= 8; i++) await touch('touchMove', cx - 40 * i, cy - 10 * i);
    await touch('touchEnd');
    await page.locator('#teSize').fill('1.4');
    await page.locator('#teSize').dispatchEvent('input');
    await page.locator('#teSize').dispatchEvent('change');
    const b = await jump.boundingBox();
    expect(a.x - b.x).toBeGreaterThan(250);
    expect(b.width).toBeGreaterThan(a.width * 1.3);
    await page.screenshot({ path: 'test-results/screens/phone-touch-edit.png' });
    await page.locator('#teDone').tap();
    await expect(page.locator('#controlsPanel')).toBeVisible();

    await page.reload();
    await page.locator('#btnNew').tap();
    await playing(page);
    const c = await jump.boundingBox();
    expect(Math.abs(c.x - b.x)).toBeLessThan(2);
    expect(Math.abs(c.width - b.width)).toBeLessThan(2);
    // the moved button still jumps
    const y0 = await page.evaluate(() => LL.game.P.y);
    await touch('touchStart', c.x + c.width / 2, c.y + c.height / 2);
    await page.waitForTimeout(250);
    expect(await page.evaluate(() => LL.game.P.y)).toBeGreaterThan(y0 + 0.4);
    await touch('touchEnd');
    // swap sides mirrors the layout; reset puts it back
    await page.locator('#pauseBtn').tap();
    await page.locator('#btnControls2').tap();
    await page.locator('#btnTouchEdit').tap();
    await page.locator('#teReset').tap();
    const d = await jump.boundingBox();
    expect(Math.abs(d.x - a.x)).toBeLessThan(2);
    await page.locator('#teSwap').tap();
    expect((await jump.boundingBox()).x).toBeLessThan(200);
    await page.locator('#teReset').tap();
    await page.locator('#teDone').tap();
    expect(problems, problems.join('\n')).toEqual([]);
  });
});
