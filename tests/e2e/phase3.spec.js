import { test, expect } from '@playwright/test';
test('contested ball clears both heads in live play without a touch statistic', async ({ page }) => {
  await page.goto('/');
  await page.click('[data-action="single"]');
  await page.click('[data-action="kickoff"]');
  await page.evaluate(() => {
    const m = window.__NOGGIN__.app.match;
    m.phase = 'playing';
    m.ai.update = () => ({ move: -1 });
    m.world.players[0].x = 699;
    m.world.players[1].x = 773;
    Object.assign(m.world.ball, { x: 736, y: 727, vx: 0, vy: 0 });
  });
  await page.keyboard.down('KeyD');
  await page.waitForFunction(() => window.__NOGGIN__.app.match.world.ball.y < 590);
  await page.keyboard.up('KeyD');
  const data = await page.evaluate(() => {
    const m = window.__NOGGIN__.app.match;
    return { teams: m.stats.teams, score: m.score, cool: m.world.contest.cool };
  });
  expect(data.cool).toBeGreaterThan(0);
  expect(data.score).toEqual([0, 0]);
  for (const stats of data.teams) expect(stats).toMatchObject({ shots: 0, headers: 0, saves: 0 });
});
test('standings, bracket and fixture navigation respect saved progress and keyboard focus', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'World Cup 2014', exact: true }).click();
  await page.click('[data-team="bih"]');
  await page.click('[data-action="kickoff"]');
  const saved = () => page.evaluate(() => localStorage.getItem('noggin-cup-v1-tournament'));
  const before = await saved();
  for (const width of [1280, 900, 390]) {
    await page.setViewportSize({ width, height: 810 });
    await page.click('[data-tab=groups]');
    await page.click('[data-group=F]');
    await expect(page.locator('tbody tr')).toHaveCount(4);
    await expect(page.locator('thead th')).toHaveCount(10);
    await expect(page.locator('.your-team')).toHaveCount(1);
    await page.locator('[data-group=E]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-group=E]')).toBeFocused();
    await page.click('[data-tab=bracket]');
    await expect(page.locator('.pairing')).toHaveCount(16);
    await expect(page.locator('.third-place')).toContainText('Third-place playoff');
    await page.click('[data-tab=fixtures]');
    await expect(page.locator('.fixture')).toHaveCount(48);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  expect(await saved()).toBe(before);
  await page.reload();
  await page.click('.nav-item[data-action="tournament"]');
  await expect(page.locator('.next-match')).toContainText('Bosnia');
  expect(await saved()).toBe(before);
});
