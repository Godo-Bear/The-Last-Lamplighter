// Shared helpers: open the game, collect console problems, run bot solutions.
import { expect } from '@playwright/test';

// software WebGL in headless Chromium prints these; they are not game errors
const IGNORE = [/GPU stall due to ReadPixels/i, /GL_CLOSE_PATH_NV/i, /WebGL.*performance/i, /Automatic fallback to software WebGL/i];

export async function openGame(page) {
  const problems = [];
  page.on('console', (m) => {
    if (!['error', 'warning'].includes(m.type())) return;
    const t = m.text();
    if (!IGNORE.some((r) => r.test(t))) problems.push(`${m.type()}: ${t}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  await page.goto('/');
  await page.waitForFunction(() => window.LL && window.LL.levels?.length === 15, null, { timeout: 30000 });
  await page.evaluate(() => { LL.manual = true; LL.resetSave(); });
  return problems;
}

export async function run(page, level, opts = {}) {
  return page.evaluate(({ level, opts }) => LL.runSolution(level, opts), { level, opts });
}

export function expectClean(problems) {
  expect(problems, problems.join('\n')).toEqual([]);
}

export const LEVEL_COUNT = 15;
