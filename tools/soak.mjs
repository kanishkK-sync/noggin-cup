import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.resolve('.browsers');
const { chromium } = await import('@playwright/test');
fs.mkdirSync('artifacts', { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 5188 } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 840 } });
  const errors = [],
    samples = [];
  const start = Date.now();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 120)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('Unable to decode'))
      errors.push(m.text().slice(0, 120));
  });
  const action = (key) =>
    page
      .locator('[data-action="' + key + '"]:visible')
      .first()
      .click();
  const shot = async (name) => {
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'artifacts/rc-' + name + '.png' });
  };
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator('.challenge-link').waitFor();
  await shot('home');
  await action('settings');
  await shot('settings');
  await action('close');
  await action('single');
  await action('kickoff');
  const session = await page.context().newCDPSession(page);
  async function sample(restarts) {
    await page.waitForFunction(() => window.__NOGGIN__.app.match.phase === 'playing');
    const data = await page.evaluate(async () => {
      const { app } = window.__NOGGIN__,
        game = app.game;
      const frames = [];
      await new Promise((resolve) => {
        let prior;
        const count = () => {
          const now = performance.now();
          if (prior) frames.push(now - prior);
          prior = now;
          if (frames.length === 360) {
            game.events.off('postrender', count);
            resolve();
          }
        };
        game.events.on('postrender', count);
      });
      frames.sort((a, b) => a - b);
      return {
        fps: +(360000 / frames.reduce((a, b) => a + b)).toFixed(2),
        p95: +frames[342].toFixed(2),
        objects: game.scene.scenes[0].children.length,
        textures: game.textures.getTextureKeys().length,
        canvases: document.querySelectorAll('canvas').length,
        buffer: app.recorder.buffer.length,
      };
    });
    await session.send('HeapProfiler.collectGarbage');
    const heap = await session.send('Runtime.getHeapUsage'),
      dom = await session.send('Memory.getDOMCounters');
    samples.push({
      restarts,
      ...data,
      heapMiB: +(heap.usedSize / 1048576).toFixed(2),
      listeners: dom.jsEventListeners,
    });
    assert.equal(data.canvases, 1);
    assert.ok(data.buffer <= 81);
  }
  await sample(0);
  for (let round = 1; round <= 5; round++) {
    await page.evaluate(async (round) => {
      const { app } = window.__NOGGIN__;
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      const click = (key) => document.querySelector('[data-action="' + key + '"]').click();
      for (let i = 0; i < 10; i++) {
        click('pause');
        click('restart');
        app.settings.quality = ['low', 'medium', 'high', 'ultra'][i % 4];
        app.settings.stadium = ['day', 'night', 'rain', 'heat', 'sunset', 'final'][(i + round) % 6];
        await frame();
        await frame();
      }
      app.settings.quality = 'high';
      app.settings.stadium = 'night';
    }, round);
    if (round === 3 || round === 5) await sample(round * 10);
    await page.waitForFunction(
      () => !window.__NOGGIN__.app.replay && window.__NOGGIN__.app.match.phase !== 'goal',
    );
    await page.evaluate(async () => {
      const { resetWorld } = await import('/src/sim/world.js');
      const m = window.__NOGGIN__.app.match;
      resetWorld(m.world);
      m.phase = 'playing';
      m.remaining = 8;
      m.world.players[1].x = 370;
      Object.assign(m.world.ball, { x: 1000, y: 641, vx: 805, vy: -170 });
    });
    await page.waitForFunction(() => window.__NOGGIN__.app.replay !== null);
    if (round === 1) {
      await page.waitForFunction(() => window.__NOGGIN__.app.replay?.world.net?.stretch > 12);
      await page.screenshot({ path: 'artifacts/rc-replay.png' });
    }
    await action('stop-replay');
    await page.evaluate(() => {
      window.__NOGGIN__.app.match.remaining = 0;
    });
    await page.locator('.result').waitFor();
    const before = await page.evaluate(() => JSON.stringify(window.__NOGGIN__.app.records));
    for (let replay = 0; replay < 2; replay++) {
      await action('replay');
      if (replay) await action('stop-replay');
      else await page.locator('.result').waitFor();
    }
    assert.equal(await page.evaluate(() => JSON.stringify(window.__NOGGIN__.app.records)), before);
    if (round === 1) await shot('results');
    await page.locator('.result [data-action="home"]').click();
    assert.ok(
      await page.evaluate(() => {
        const { app, audio } = window.__NOGGIN__;
        return !app.recorder && !app.replay && !audio.get('crowdLoop').playing();
      }),
    );
    if (round < 5) {
      await action('single');
      await action('kickoff');
    }
  }
  await page.getByRole('button', { name: 'World Cup 2014', exact: true }).click();
  await action('kickoff');
  for (let i = 0; i < 7; i++) {
    if (i === 1) await shot('group');
    if (i === 4) await shot('knockout');
    await action('play-fixture');
    await page.evaluate(() => {
      const m = window.__NOGGIN__.app.match;
      m.phase = 'playing';
      m.remaining = 0;
      m.score = [2, 0];
    });
    await page.locator('.result [data-action="hub"]').click();
  }
  await page.waitForTimeout(2300);
  await shot('champion');
  assert.equal(await page.evaluate(() => window.__NOGGIN__.app.tournament.champion), 'bra');
  const output = { seconds: Math.round((Date.now() - start) / 1000), samples, errors };
  console.log(JSON.stringify(output));
  fs.writeFileSync('artifacts/soak.json', JSON.stringify(output, null, 2));
  assert.deepEqual(errors, []);
  for (const key of ['objects', 'textures', 'canvases'])
    assert.ok(samples.every((s) => s[key] === samples[0][key]));
} finally {
  await browser.close();
  await server.close();
}
