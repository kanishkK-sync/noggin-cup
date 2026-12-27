import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Quick match', exact: true })).toBeVisible();
});
test('loads local assets, all nations, settings and instructions without errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => errors.push(r.url()));
  await page.getByRole('button', { name: 'Quick match', exact: true }).click();
  await expect(page.locator('.team-tile')).toHaveCount(32);
  await page.locator('[data-team="arg"]').click();
  await expect(page.locator('.setup-summary h3')).toContainText('Argentina');
  await page.getByLabel('Difficulty', { exact: true }).selectOption('hard');
  await page.getByLabel('Match length').selectOption('30');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.locator('[data-setting="quality"]').selectOption('low');
  await page.locator('[data-rebind="kick"]').click();
  await page.keyboard.press('KeyK');
  await expect(page.locator('[data-rebind="kick"] kbd')).toHaveText('K');
  await page.getByRole('button', { name: 'Done', exact: false }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Quick match', exact: true }).click();
  await expect(page.getByLabel('Difficulty', { exact: true })).toHaveValue('hard');
  await expect(page.getByLabel('Match length')).toHaveValue('30');
  await page.getByRole('button', { name: 'How to play', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Press K');
  await page.getByRole('button', { name: 'Got it.', exact: false }).click();
  await page.getByRole('button', { name: 'Credits & licenses', exact: false }).click();
  await expect(page.getByRole('dialog')).toContainText('TinyWorlds');
  expect(errors).toEqual([]);
});
test('keyboard movement, jumping, scoring, pause, results and rematch', async ({ page }) => {
  await page.getByRole('button', { name: 'Quick match', exact: true }).click();
  await page.getByRole('button', { name: 'Kick off', exact: true }).click();
  await page.waitForFunction(() => window.__NOGGIN__.app.match.phase === 'playing');
  await page.keyboard.press('Space');
  await expect
    .poll(() => page.evaluate(() => window.__NOGGIN__.app.match.world.players[0].cooldown))
    .toBeGreaterThan(0);
  const x = await page.evaluate(() => window.__NOGGIN__.app.match.world.players[0].x);
  await page.keyboard.down('KeyD');
  await page.waitForFunction((start) => window.__NOGGIN__.app.match.world.players[0].x > start + 25, x, {
    timeout: 2500,
  });
  await page.keyboard.up('KeyD');
  expect(await page.evaluate(() => window.__NOGGIN__.app.match.world.players[0].x)).toBeGreaterThan(
    x + 25,
  );
  await page.keyboard.press('KeyW');
  await page.waitForFunction(() => window.__NOGGIN__.app.match.world.players[0].y < 729, null, {
    timeout: 2500,
  });
  expect(await page.evaluate(() => window.__NOGGIN__.app.match.world.players[0].y)).toBeLessThan(729);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toContainText('paused');
  const remaining = await page.evaluate(() => window.__NOGGIN__.app.match.remaining);
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.__NOGGIN__.app.match.remaining)).toBe(remaining);
  await page.getByRole('button', { name: 'Back to the pitch', exact: false }).click();
  await page.evaluate(() =>
    Object.assign(window.__NOGGIN__.app.match.world.ball, { x: 1395, y: 639, vx: 790, vy: 0 }),
  );
  await expect(page.locator('#score-home')).toHaveText('1');
  await expect(page.locator('#match-banner')).toContainText('GOOOAL');
  await page.evaluate(() => {
    const m = window.__NOGGIN__.app.match;
    m.remaining = 0;
    m.phaseTime = 0;
  });
  await expect(page.getByRole('dialog')).toContainText('That’s how');
  await page.getByRole('button', { name: 'Watch last goal', exact: false }).click();
  await expect(page.locator('.replay-badge')).toBeVisible();
  await page.getByRole('button', { name: 'Back to result', exact: false }).click();
  await expect(page.getByRole('dialog')).toContainText('That’s how');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Done', exact: false }).click();
  await expect(page.getByRole('dialog')).toContainText('That’s how');
  await page.getByRole('button', { name: 'Play again', exact: false }).click();
  await expect(page.locator('#score-home')).toHaveText('0');
  await expect(page.locator('#match-banner')).toContainText('GET READY');
});
test('focus loss pauses play and clears held keys', async ({ page }) => {
  await page.getByRole('button', { name: 'Quick match', exact: true }).click();
  await page.getByRole('button', { name: 'Kick off', exact: true }).click();
  await page.waitForFunction(() => window.__NOGGIN__.app.match.phase === 'playing');
  await page.keyboard.down('KeyD');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.getByRole('dialog')).toContainText('paused');
  await page.keyboard.up('KeyD');
  await page.getByRole('button', { name: 'Back to the pitch', exact: false }).click();
  await page.waitForTimeout(300);
  expect(
    await page.evaluate(() => Math.abs(window.__NOGGIN__.app.match.world.players[0].vx)),
  ).toBeLessThan(5);
});
test('a complete thirty-second match reaches results without clock shortcuts', async ({ page }) => {
  test.setTimeout(test.info().project.name === 'webkit' ? 180000 : 90000);
  await page.getByRole('button', { name: 'Quick match', exact: true }).click();
  await page.getByLabel('Match length').selectOption('30');
  await page.getByRole('button', { name: 'Kick off', exact: true }).click();
  await expect(page.locator('.result')).toBeVisible({
    timeout: test.info().project.name === 'webkit' ? 165000 : 80000,
  });
  expect(await page.evaluate(() => window.__NOGGIN__.app.match.remaining)).toBe(0);
  await page.getByRole('button', { name: 'Play again', exact: false }).click();
  await expect(page.locator('#score-home')).toHaveText('0');
});
test('full human tournament journey saves, resumes, qualifies and crowns a champion', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'World Cup 2014', exact: true }).click();
  await page.getByRole('button', { name: 'Begin World Cup', exact: false }).click();
  await expect(page.locator('.hub-panel')).toContainText('GROUP A');
  for (let game = 0; game < 7; game++) {
    await page.getByRole('button', { name: 'Play match', exact: false }).click();
    await page.evaluate(() => {
      const m = window.__NOGGIN__.app.match;
      m.phase = 'playing';
      m.remaining = 0;
      m.score = [3, 0];
    });
    await expect(page.getByRole('button', { name: 'Continue World Cup', exact: false })).toBeVisible();
    await page.getByRole('button', { name: 'Continue World Cup', exact: false }).click();
    if (game === 1) {
      await page.reload();
      await page.getByRole('button', { name: 'World Cup 2014', exact: true }).click();
    }
  }
  await expect(page.locator('.hub-panel h2')).toHaveText('Brazil take the crown.');
  const t = await page.evaluate(() => window.__NOGGIN__.app.tournament);
  expect(t.fixtures).toHaveLength(64);
  expect(t.champion).toBe('bra');
  expect(t.fixtures.every((f) => f.score)).toBe(true);
  await page.getByRole('button', { name: 'Knockout bracket', exact: true }).click();
  await expect(page.locator('.bracket-column')).toHaveCount(4);
  await page.getByRole('button', { name: 'Fixtures', exact: true }).click();
  await expect(page.locator('.fixture')).toHaveCount(64);
});
test('audio unlocks on interaction and every local track decodes', async ({ page }) => {
  await page.getByRole('button', { name: 'Quick match', exact: true }).click();
  await page.waitForFunction(() => window.__NOGGIN__.audio.get('menuLoop').state() === 'loaded');
  expect(await page.evaluate(() => window.__NOGGIN__.audio.get('menuLoop').playing())).toBe(true);
  const decoded = await page.evaluate(async () => {
    const { AUDIO_ASSETS } = await import('/src/config/assets.js');
    // Windows WebKit supplies the native media path Howler uses, without Web Audio.
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) {
      const values = [];
      for (const [key, a] of Object.entries(AUDIO_ASSETS)) {
        const player = new Audio();
        player.muted = true;
        player.src = a.src[player.canPlayType('audio/ogg; codecs="vorbis"') ? 0 : 1];
        await player.play();
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(Error('No playback progress for ' + key)), 4000);
          const check = () => {
            if (player.currentTime > 0 || player.ended) {
              clearTimeout(timer);
              resolve();
            }
          };
          player.ontimeupdate = player.onended = check;
          check();
        });
        values.push({ key, duration: player.duration, valid: player.readyState >= 2 && !player.error });
        player.pause();
      }
      return values;
    }
    const ctx = new Context();
    const values = [];
    for (const [key, a] of Object.entries(AUDIO_ASSETS)) {
      const buffer = await ctx.decodeAudioData(await (await fetch(a.src[0])).arrayBuffer());
      values.push({
        key,
        duration: buffer.duration,
        valid: buffer.getChannelData(0).some((v) => Math.abs(v) > 0.001),
      });
    }
    await ctx.close();
    return values;
  });
  expect(decoded).toHaveLength(13);
  expect(decoded.every((x) => x.duration > 0 && x.valid)).toBe(true);
  await page.getByRole('button', { name: 'Toggle sound', exact: true }).click();
  expect(await page.evaluate(() => window.__NOGGIN__.app.settings.muted)).toBe(true);
});
test('six stadium moods and four presets render at desktop and narrow widths', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  for (const env of ['day', 'sunset', 'night', 'rain', 'heat', 'final']) {
    await page.locator('[data-setting="stadium"]').selectOption(env);
    await page.waitForTimeout(80);
  }
  for (const quality of ['low', 'medium', 'high', 'ultra']) {
    await page.locator('[data-setting="quality"]').selectOption(quality);
    await page.waitForTimeout(80);
  }
  await page.getByRole('button', { name: 'Done', exact: false }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.challenge-link')).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Quick match', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Kick off', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
});

test('automatic goal clip freezes play, skips, and cannot record results twice', async ({ page }) => {
  await page.click('[data-action="single"]');
  await page.click('[data-action="kickoff"]');
  await page.evaluate(() => {
    const m = window.__NOGGIN__.app.match;
    m.phase = 'playing';
    m.remaining = 9;
    Object.assign(m.world.ball, { x: 1395, y: 636, vx: 810, vy: 0 });
  });
  const snapshot = () =>
    page.evaluate(() => {
      const m = window.__NOGGIN__.app.match;
      return JSON.stringify([m.score, m.world, m.remaining, m.phaseTime, m.stats]);
    });
  await expect(page.locator('.replay-badge')).toBeVisible({ timeout: 12000 });
  const before = await snapshot();
  await page.waitForTimeout(300);
  expect(await snapshot()).toBe(before);
  await page.click('[data-action="stop-replay"]');
  await expect(page.locator('.replay-badge')).toHaveCount(0);
  await expect(page.locator('#score-home')).toHaveText('1');
  await page.evaluate(() => {
    window.__NOGGIN__.app.match.remaining = 0;
  });
  await expect(page.locator('.stats-table')).toContainText('On target');
  await expect(page.locator('.awards')).toContainText('Clean Sheet');
  await page.click('[data-action="replay"]');
  await page.keyboard.press('Escape');
  await expect(page.locator('.record-line')).toContainText('1W');
  await page.click('[data-action="settings"]');
  await page.uncheck('[data-setting="replays"]');
  await page.locator('.settings [data-action="close"]').last().click();
  await expect(page.locator('[data-action="replay"]')).toHaveCount(0);
  await page.reload();
  expect(await page.evaluate(() => window.__NOGGIN__.app.records.wins)).toBe(1);
  expect(await page.evaluate(() => window.__NOGGIN__.app.settings.replays)).toBe(false);
});
test('challenge scores a keyboard strike, saves best, restarts and returns to the menu', async ({
  page,
}) => {
  await page.click('[data-action="challenge"]');
  await page.waitForFunction(() => window.__NOGGIN__.app.match.phase === 'playing');
  await page.keyboard.down('Space');
  await expect(page.locator('#score-home')).toHaveText('100');
  await page.waitForTimeout(1650);
  await page.keyboard.up('Space');
  await expect(page.locator('#score-home')).toHaveText('100');
  await page.evaluate(() => {
    window.__NOGGIN__.app.match.remaining = 0.02;
  });
  await expect(page.locator('.result')).toContainText('New personal best');
  await page.locator('.result [data-action="challenge"]').click();
  await expect(page.locator('#score-home')).toHaveText('0');
  await page.keyboard.press('Escape');
  await page.locator('.pause [data-action="home"]').click();
  await page.reload();
  await page.click('[data-action="challenge"]');
  await expect(page.locator('.match-label')).toContainText('100 PTS');
  expect(await page.evaluate(() => window.__NOGGIN__.app.records.wins)).toBe(0);
});
test('repeated restarts, fullscreen, and all difficulty levels exercise live controls', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => errors.push(r.url()));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  test.setTimeout(90000);
  for (const difficulty of ['easy', 'normal', 'hard']) {
    await page.click('[data-action="single"]');
    await page.getByLabel('Difficulty', { exact: true }).selectOption(difficulty);
    await page.click('[data-action="kickoff"]');
    await page.click('[data-action="fullscreen"]');
    await page.waitForFunction(() => !!document.fullscreenElement);
    await page.waitForFunction(() => window.__NOGGIN__.app.match.phase === 'playing');
    await page.keyboard.down('KeyD');
    // Measure input over 0.33 seconds of play even on slower renderers.
    const start = await page.evaluate(() => window.__NOGGIN__.app.match.world.time);
    await page.waitForFunction(
      (t) => window.__NOGGIN__.app.match.world.time >= t + 0.33,
      start,
      { timeout: 5000 },
    );
    await page.keyboard.up('KeyD');
    const positions = await page.evaluate(() =>
      window.__NOGGIN__.app.match.world.players.map((p) => p.x),
    );
    expect(positions[0]).toBeGreaterThan(420);
    // The CPU may choose either direction while positioning for the airborne ball.
    const bounds = await page.evaluate(async () => {
      const { PLAYER } = await import('/src/sim/world.js');
      return { min: PLAYER.min, max: PLAYER.max };
    });
    expect(Number.isFinite(positions[1])).toBe(true);
    expect(positions[1]).toBeGreaterThanOrEqual(bounds.min);
    expect(positions[1]).toBeLessThanOrEqual(bounds.max);
    const canvas = await page.locator('canvas').boundingBox();
    expect(canvas.width / canvas.height).toBeCloseTo(16 / 9, 2);
    await page.evaluate(() => document.exitFullscreen());
    for (let i = 0; i < 3; i++) {
      await page.click('[data-action="pause"]');
      await page.click('[data-action="restart"]');
      await expect(page.locator('#score-home')).toHaveText('0');
      await expect(page.locator('canvas')).toHaveCount(1);
      await expect(page.locator('.modal')).toHaveCount(0);
    }
    await page.keyboard.press('Escape');
    await page.locator('.pause [data-action="home"]').click();
  }
  expect(errors).toEqual([]);
});
