import { describe, it, expect } from 'vitest';
import { createWorld, stepWorld, FIELD, NONE } from '../../src/sim/world.js';
import { Match } from '../../src/match/match.js';
import { AIController } from '../../src/ai/controller.js';
describe('fixed step football', () => {
  it('returns a stationary ball on either goal roof to the pitch', () => {
    for (const x of [35, FIELD.width - 35]) {
      const w = createWorld();
      Object.assign(w.ball, { x, y: FIELD.bar - 30 });
      for (let i = 0; i < 100; i++)
        expect(stepWorld(w, [NONE, NONE]).some((e) => e.type === 'goal')).toBe(false);
      expect(w.ball.x).toBeGreaterThan(FIELD.left);
      expect(w.ball.x).toBeLessThan(FIELD.right);
    }
  });
  it('releases the ball upward from between approaching players', () => {
    const w = createWorld();
    w.players[0].x = 603;
    w.players[1].x = 677;
    Object.assign(w.ball, { x: 640, y: FIELD.ground - 25 });
    for (let i = 0; i < 60; i++) stepWorld(w, [NONE, NONE]);
    expect(w.ball.y).toBeLessThan(FIELD.ground - 120);
    expect(w.ball.vy).toBeLessThan(0);
  });
  it('moves, brakes and jumps with rising-edge input', () => {
    const w = createWorld();
    for (let i = 0; i < 120; i++) stepWorld(w, [{ move: 1 }, NONE]);
    expect(w.players[0].x).toBeGreaterThan(550);
    stepWorld(w, [{ jump: true }, NONE]);
    expect(w.players[0].vy).toBeLessThan(0);
    for (let i = 0; i < 240; i++) stepWorld(w, [{ jump: true }, NONE]);
    expect(w.players[0].grounded).toBe(true);
  });
  it('kicks directionally and enforces cooldown', () => {
    const w = createWorld();
    Object.assign(w.ball, { x: w.players[0].x + 38, y: FIELD.ground - 18 });
    const contacts = Array.from({ length: 5 }, () => stepWorld(w, [{ kick: true }, NONE])).flat();
    expect(contacts.filter((e) => e.type === 'kick')).toHaveLength(1);
    expect(w.ball.vx).toBeGreaterThan(730);
    expect(w.ball.vy).toBeLessThan(-400);
    expect(w.players[0].cooldown).toBeGreaterThan(0);
  });
  it('bounces from ground and crossbar', () => {
    const w = createWorld();
    Object.assign(w.ball, { x: 640, y: FIELD.ground - FIELD.ballR - 1, vy: 400 });
    stepWorld(w, [NONE, NONE]);
    expect(w.ball.vy).toBeLessThan(0);
    Object.assign(w.ball, { x: FIELD.left + 22, y: FIELD.bar, vx: -500, vy: 0 });
    expect(stepWorld(w, [NONE, NONE]).some((e) => e.type === 'post')).toBe(true);
  });
  it('requires whole ball to cross a goal line', () => {
    const w = createWorld();
    Object.assign(w.ball, { x: 80, y: 630, vx: 0, vy: 0 });
    expect(stepWorld(w, [NONE, NONE]).some((e) => e.type === 'goal')).toBe(false);
    w.ball.x = FIELD.left - FIELD.ballR + 1;
    w.ball.vx = -420;
    expect(stepWorld(w, [NONE, NONE]).find((e) => e.type === 'goal').side).toBe(1);
  });
  it('prevents goals through the roof', () => {
    const w = createWorld();
    Object.assign(w.ball, { x: 45, y: FIELD.bar - 26, vx: 0, vy: 1250 });
    for (let i = 0; i < 20; i++)
      expect(stepWorld(w, [NONE, NONE]).some((e) => e.type === 'goal')).toBe(false);
  });
  it('resolves head and player collisions without nonfinite positions', () => {
    const w = createWorld();
    w.players[1].x = w.players[0].x;
    Object.assign(w.ball, { x: 400, y: FIELD.ground - 68, vx: 900, vy: 800 });
    for (let i = 0; i < 10000; i++)
      stepWorld(w, [
        { move: 1, jump: i % 90 < 30, kick: true },
        { move: -1, jump: i % 130 < 30, kick: true },
      ]);
    for (const p of [...w.players, w.ball]) {
      expect(Number.isFinite(p.x + p.y + p.vx + p.vy)).toBe(true);
      expect(p.y).toBeLessThanOrEqual(FIELD.ground);
    }
  });
});
describe('match rules and AI', () => {
  it('pauses countdown and completes a timed draw', () => {
    const m = new Match({ duration: 1 });
    m.paused = true;
    for (let i = 0; i < 600; i++) m.step();
    expect(m.phase).toBe('intro');
    m.paused = false;
    for (let i = 0; i < 500; i++) m.step();
    expect(m.phase).toBe('finished');
    expect(m.score).toEqual([0, 0]);
  });
  it('scores once then resets for kickoff', () => {
    const m = new Match();
    m.phase = 'playing';
    Object.assign(m.world.ball, { x: FIELD.left - FIELD.ballR + 1, y: 630, vx: -420 });
    m.step();
    expect(m.score).toEqual([0, 1]);
    for (let i = 0; i < 250; i++) m.step();
    expect(m.score).toEqual([0, 1]);
    for (let i = 0; i < 30; i++) m.step();
    expect(m.phase).toBe('playing');
  });
  it('ends a tied knockout on the golden goal', () => {
    const m = new Match({ duration: 0.01, knockout: true });
    m.phase = 'playing';
    for (let i = 0; i < 3; i++) m.step();
    expect(m.golden).toBe(true);
    Object.assign(m.world.ball, { x: FIELD.left - FIELD.ballR + 1, y: 630, vx: -420 });
    m.step();
    for (let i = 0; i < 300; i++) m.step();
    expect(m.phase).toBe('finished');
    expect(m.score).toEqual([0, 1]);
  });
  it('allows a last-tick knockout equalizer to enter golden goal', () => {
    const m = new Match({ duration: 0.001, knockout: true });
    m.phase = 'playing';
    m.score = [1, 0];
    Object.assign(m.world.ball, { x: FIELD.left - FIELD.ballR + 1, y: 630, vx: -420 });
    m.step();
    for (let i = 0; i < 280; i++) m.step();
    expect(m.golden).toBe(true);
    expect(m.phase).toBe('playing');
    expect(m.score).toEqual([1, 1]);
  });
  for (const difficulty of ['easy', 'normal', 'hard'])
    it(`${difficulty} AI produces legal responsive intents`, () => {
      const ai = new AIController(difficulty),
        w = createWorld();
      let moved = false;
      for (let i = 0; i < 360; i++) {
        const input = ai.update(w, FIELD.step);
        expect([-1, 0, 1]).toContain(input.move);
        stepWorld(w, [NONE, input]);
        moved ||= input.move !== 0;
      }
      expect(moved).toBe(true);
    });
});
