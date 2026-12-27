import { test, expect } from '@playwright/test';

test('ground bounces and rolling stay silent while other match cues retain routing and controls', async ({ page }) => {
  await page.goto('/');
  await page.click('[data-action="single"]');
  await page.click('[data-action="kickoff"]');
  await page.waitForFunction(() => window.__NOGGIN__.app.match.phase === 'playing');
  const result = await page.evaluate(async () => {
    const { app, audio } = window.__NOGGIN__;
    const { resetWorld, FIELD } = await import('/src/sim/world.js');
    app.match.ai.update = () => ({ move: 0, jump: false, kick: false });
    const calls = [];
    const original = audio.play.bind(audio);
    audio.play = (key) => calls.push(key);
    resetWorld(app.match.world);
    app.match.world.players[0].x = 200;
    app.match.world.players[1].x = 1250;
    Object.assign(app.match.world.ball, { x: 736, y: 375, vx: 0, vy: 0 });
    const impacts = [];
    for (let i = 0; i < 1200; i++) {
      for (const event of app.match.step()) {
        if (event.type === 'bounce') impacts.push(event.speed);
        audio.event(event);
      }
    }
    const afterBounces = [...calls];
    const ball = app.match.world.ball;
    for (let i = 0; i < 200; i++) {
      for (const event of app.match.step()) audio.event(event);
    }
    const afterRolling = [...calls];
    for (const type of ['kick', 'post', 'crossbar', 'goal', 'whistleEnd'])
      audio.event({ type, side: 0 });
    const routed = calls.slice(afterRolling.length);
    audio.play = original;
    const kick = audio.get('kick');
    if (kick.state() !== 'loaded') await new Promise((resolve) => kick.once('load', resolve));
    const initial = audio.volume('kick');
    audio.apply({ ...app.settings, sfx: 0.2, muted: false });
    const lowered = kick.volume();
    audio.apply({ ...app.settings, sfx: 0.2, muted: true });
    const muted = audio.settings.muted;
    audio.apply(app.settings);
    return { impacts, afterBounces, afterRolling, routed, initial, lowered, muted,
      ground: FIELD.ground - FIELD.ballR, ballY: ball.y,
      bounceLoaded: Boolean(audio.sounds.bounce) };
  });
  expect(result.impacts.length).toBeGreaterThan(3);
  expect(result.impacts.slice(1).every((speed, i) => speed < result.impacts[i])).toBe(true);
  expect(result.ballY).toBe(result.ground);
  expect(result.afterBounces).not.toContain('bounce');
  expect(result.afterRolling).toEqual(result.afterBounces);
  expect(result.bounceLoaded).toBe(false);
  expect(result.routed).toEqual(['kick', 'post', 'post', 'goalCheer', 'whistleEnd']);
  expect(result.lowered).toBeLessThan(result.initial);
  expect(result.muted).toBe(true);
});
