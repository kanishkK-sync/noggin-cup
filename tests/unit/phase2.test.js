import { it, expect } from 'vitest';
import { createWorld, stepWorld, FIELD as F, NONE, PLAYER } from '../../src/sim/world.js';
import { BALL, flight, stepNet } from '../../src/sim/flight.js';
import { intercept } from '../../src/ai/controller.js';
const idle = [NONE, NONE];
it('caps both components, grants reaction time and settles repeated bounces and rolls', () => {
  const w = createWorld(),
    b = w.ball;
  Object.assign(b, { vx: 4000, vy: -5000 });
  stepWorld(w, idle);
  expect(Math.abs(b.vx)).toBeLessThanOrEqual(880);
  expect(Math.abs(b.vy)).toBeLessThanOrEqual(835);
  Object.assign(b, { x: F.width / 2, y: 140, vx: BALL.maxX, vy: 0 });
  let ticks = 0;
  while (b.x < F.right && ticks < 120) {
    stepWorld(w, idle);
    ticks++;
  }
  expect(ticks * F.step).toBeGreaterThan(0.72);
  expect(ticks).toBeLessThan(100);
  Object.assign(b, { x: 700, y: 375, vx: 25, vy: 0 });
  const impacts = [];
  for (let i = 0; i < 1200; i++)
    for (const e of stepWorld(w, idle)) if (e.type === 'bounce') impacts.push(e.speed);
  expect(impacts.length).toBeGreaterThan(3);
  expect(impacts.slice(1).every((v, i) => v < impacts[i] * 0.76)).toBe(true);
  expect(b.y).toBe(F.ground - F.ballR);
  expect(Math.abs(b.vx) + Math.abs(b.vy)).toBe(0);
});
it('keeps compact player contacts inside both extended sidelines', () => {
  expect(F.right - F.left).toBeGreaterThan(1100 * 1.15);
  expect((F.headR * 1280) / F.width).toBeLessThan(29);
  const w = createWorld();
  w.players[0].x = w.players[1].x = PLAYER.min;
  Object.assign(w.ball, { x: PLAYER.min + 80, y: F.ground - 22 });
  for (let i = 0; i < 30; i++) {
    const events = stepWorld(w, [{ kick: true }, NONE]);
    expect(events.some((e) => e.type === 'kick')).toBe(false);
  }
  expect(w.players[1].x - w.players[0].x).toBeGreaterThanOrEqual(F.headR * 2);
});
it('keeps roof landings outside and detects a distinct crossbar strike', () => {
  for (const x of [32, F.width - 32]) {
    const w = createWorld();
    Object.assign(w.ball, { x, y: F.bar - 65, vy: 818 });
    const list = Array.from({ length: 180 }, () => stepWorld(w, idle)).flat();
    expect(list.some((e) => e.type === 'roof')).toBe(true);
    expect(w.goalSide).toBe(null);
    expect(w.ball.x).toBeGreaterThan(F.left);
    expect(w.ball.x).toBeLessThan(F.right);
  }
  const w = createWorld();
  Object.assign(w.ball, { x: F.right - 17, y: F.bar + 18, vx: 600, vy: -330 });
  expect(stepWorld(w, idle).some((e) => e.type === 'crossbar')).toBe(true);
});
it('counts a real crossing once and absorbs fast shots deeper than soft shots', () => {
  const depths = [];
  for (const speed of [210, 835])
    for (const dir of [-1, 1]) {
      const w = createWorld();
      Object.assign(w.ball, {
        x: (dir < 0 ? F.left : F.right) + dir * (F.ballR - 0.5),
        y: 620,
        vx: dir * speed,
      });
      const events = stepWorld(w, idle);
      let peak = 0;
      for (let i = 0; i < 270; i++) {
        events.push(...stepWorld(w, idle));
        stepNet(w, F.step, events);
        peak = Math.max(peak, w.net?.stretch ?? 0);
      }
      expect(events.filter((e) => e.type === 'goal')).toHaveLength(1);
      expect(events.filter((e) => e.type === 'net')).toHaveLength(1);
      expect(Math.abs(w.net.stretch)).toBeLessThan(0.05);
      expect(w.ball.y).toBe(F.ground - F.ballR);
      expect(Math.abs(w.ball.vx)).toBeLessThan(1);
      depths.push(peak);
    }
  expect(depths[2]).toBeGreaterThan(depths[0] * 3);
  const w = createWorld();
  Object.assign(w.ball, { x: 30, y: 612 });
  expect(stepWorld(w, idle).some((e) => e.type === 'goal')).toBe(false);
});
it('forecasts drag and bounce using live physics without touching the source ball', () => {
  const w = createWorld();
  Object.assign(w.ball, { y: 720, vx: 320, vy: 500 });
  const b = { ...w.ball },
    next = intercept(w.players[1], w.ball, 0.25);
  expect(w.ball).toEqual(b);
  for (let i = 0; i < 120; i++) flight(b, F.step / 4);
  expect(next).toEqual(b);
});
import { Match } from '../../src/match/match.js';
import { Recorder, Playback } from '../../src/match/replay.js';
it('plays a bounded clip with the net impact and leaves match and clip untouched', () => {
  const r = new Recorder(),
    m = new Match({ duration: 8 });
  m.phase = 'playing';
  for (let i = 0; i < 180; i++) r.capture(m, m.step());
  Object.assign(m.world.ball, { x: 1396, y: 600, vx: 790, vy: 0 });
  let prompts = 0;
  for (let i = 0; i < 97; i++) if (r.capture(m, m.step())) prompts++;
  expect(prompts).toBe(1);
  expect(r.last.frames.length).toBeLessThanOrEqual(130);
  const before = JSON.stringify([m, r.last]);
  const replay = new Playback(r.last);
  let net = 0;
  while (!replay.advance(1 / 120)) {
    net = Math.max(net, replay.world.net?.stretch || 0);
  }
  expect(net).toBeGreaterThan(14);
  expect(replay.elapsed).toBeLessThan(4.1);
  expect(JSON.stringify([m, r.last])).toBe(before);
});
it('requires new strikes, pays a combo once per hit and finishes at 60 seconds', () => {
  const m = new Match({ challenge: true, duration: 30 });
  m.phase = 'playing';
  expect(m.world.players.length).toBe(1);
  let paid = 0;
  for (let i = 0; i < 7200; i++) {
    const events = m.step({ kick: i < 160 || i === 165, move: i >= 165 && i < 180 ? 1 : 0 });
    if (events.some((e) => e.type === 'target')) paid++;
    if (i === 155) expect(m.score[0]).toBe(100);
    if (i === 285) expect(m.challenge.combo).toBe(2);
  }
  expect(m.score[0]).toBe(225);
  expect(paid).toBe(2);
  expect(m.phase).toBe('finished');
  expect(m.challenge.combo).toBe(0);
});
it('rejects an untouched ball at the target and never repeats a paid rebound', () => {
  const m = new Match({ challenge: true });
  m.phase = 'playing';
  for (let i = 0; i < 40; i++) {
    Object.assign(m.world.ball, { x: F.right - 17, y: F.bar + 18, vx: 600, vy: -330 });
    m.step();
    expect(m.score[0]).toBe(0);
  }
  m.challenge.inFlight = true;
  for (let i = 0; i < 45; i++) {
    Object.assign(m.world.ball, { x: F.right - 17, y: F.bar + 18, vx: 600, vy: -330 });
    m.step();
  }
  expect(m.score[0]).toBe(100);
});
import { Statistics } from '../../src/match/stats.js';
import { settings, records, save, loadTournament } from '../../src/persistence/save.js';
import { createTournament, nextMatch, record } from '../../src/tournament/tournament.js';
it('tracks only shots towards goal, confirmed saves, distinct bar hits and real awards', () => {
  const s = new Statistics(),
    contact = { x: 600, y: 685, vx: 810, vy: 0, spin: 0, angle: 0 };
  const attack = { type: 'header', side: 0, contact },
    goal = { type: 'goal', side: 0 };
  s.observe([{ type: 'goal', side: 1 }], [0, 1]);
  s.observe([attack, { type: 'crossbar', side: 1 }, { type: 'crossbar', side: 1 }, goal], [1, 1]);
  s.observe([{ type: 'kick', side: 0, contact: { ...contact, vx: -720 } }], [1, 1]);
  s.observe([attack, goal], [2, 1]);
  expect(s.teams[0]).toMatchObject({ shots: 2, headers: 2, target: 2, bars: 1, longest: 61 });
  expect(s.awards([2, 1])).toEqual(['Long-Range Specialist', 'Aerial Master', 'Comeback King']);
  const def = new Statistics();
  const block = { type: 'block', side: 0, contact: { ...contact, vx: 0 } };
  for (let i = 0; i < 3; i++)
    def.observe([{ type: 'kick', side: 1, contact: { ...contact, vx: -720 } }, block, block], [0, 0]);
  expect(def.teams[0].saves).toBe(3);
  expect(def.awards([0, 0])).toEqual(['Defensive Wall', 'Clean Sheet']);
  const data = records(null);
  s.record(data, [2, 1]);
  def.record(data, [0, 0]);
  def.record(data, [0, 1]);
  expect(data).toEqual({ best: 0, longest: 61, wins: 1, losses: 1, clean: 1, draws: 1 });
});
it('records a real kick and the resulting goal from the live world', () => {
  const m = new Match();
  m.phase = 'playing';
  m.ai.update = () => NONE;
  m.world.players[1].x = 180;
  Object.assign(m.world.ball, { x: 445, y: F.ground - F.ballR });
  for (let i = 0; i < 300; i++) m.step({ kick: i === 0 });
  expect(m.score).toEqual([1, 0]);
  expect(m.stats.teams[0]).toMatchObject({ shots: 1, target: 1, longest: 73 });
});
it('resumes a version one cup, ignores corrupt controls and validates personal records', () => {
  const map = new Map(),
    storage = { getItem: (k) => map.get(k), setItem: (k, v) => map.set(k, v) };
  const t = createTournament('jpn', 23);
  record(t, nextMatch(t).id, [2, 1]);
  save(storage, 'tournament', t);
  save(storage, 'settings', {
    difficulty: 'hard',
    motion: 'false',
    muted: 1,
    controls: { jump: 'KeyA', kick: 'ArrowRight' },
  });
  expect(loadTournament(storage)).toEqual(t);
  expect(settings(storage)).toMatchObject({
    difficulty: 'hard',
    replays: true,
    muted: false,
    motion: true,
    controls: { jump: 'KeyW', kick: 'Space' },
  });
  save(storage, 'records', { best: 220, wins: -1, losses: '3000', longest: 400 });
  expect(records(storage)).toMatchObject({ best: 220, wins: 0, losses: 0, longest: 0 });
});
it('contains a high rising shot below the net after scoring', () => {
  const w = createWorld();
  Object.assign(w.ball, { x: F.right + F.ballR - 1, y: F.bar + 29, vx: 750, vy: -420 });
  const events = stepWorld(w, idle);
  expect(w.goalSide).toBe(0);
  let top = F.ground;
  for (let i = 0; i < 276; i++) {
    stepNet(w, F.step, events);
    top = Math.min(top, w.ball.y);
  }
  expect(top).toBeGreaterThanOrEqual(F.bar + F.postR + F.ballR);
  expect(w.ball.y).toBe(F.ground - F.ballR);
});
it('matches identical input at different frame groupings', () => {
  const run = (steps) => {
    const m = new Match({ duration: 30, seed: 10 });
    for (let frame = 0; frame < 2400 / steps; frame++)
      for (let j = 0; j < steps; j++) {
        const tick = frame * steps + j;
        m.step({ move: tick % 400 < 200 ? 1 : -1, kick: tick % 45 === 0, jump: tick % 167 === 0 });
      }
    return [m.world, m.score, m.remaining, m.stats];
  };
  expect(run(4)).toEqual(run(1));
  expect(run(2)).toEqual(run(1));
});
it('rejects a missing earlier fixture and invalid cup versions without writing over the save', () => {
  const cup = createTournament('arg', 11);
  cup.fixtures[2].score = [1, 0];
  const store = {
    getItem: () => JSON.stringify(cup),
    setItem: () => {
      throw Error('Unexpected write');
    },
  };
  expect(loadTournament(store)).toBeNull();
  cup.fixtures[2].score = null;
  cup.version = 22;
  expect(loadTournament(store)).toBeNull();
});
it('survives repeated kicks, jumps and crowded play within velocity and field bounds', () => {
  let seed = 44,
    goals = 0;
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let w = createWorld();
  for (let i = 0; i < 50000; i++) {
    const intent = w.players.map((p) => ({
      move: rng() < 0.83 ? Math.sign(w.ball.x - p.x) : rng() < 0.5 ? -1 : 1,
      jump: rng() < 0.015,
      kick: rng() < 0.09,
    }));
    stepWorld(w, intent);
    const b = w.ball;
    if (
      !Number.isFinite(b.x + b.y + b.vx + b.vy + b.angle) ||
      b.x < F.ballR ||
      b.x > F.width - F.ballR ||
      b.y > F.ground - F.ballR ||
      b.y < F.ceiling ||
      Math.abs(b.vx) > BALL.maxX ||
      Math.abs(b.vy) > BALL.maxY
    )
      throw Error('Out of bounds at step ' + i);
    if (w.goalSide !== null) {
      goals++;
      w = createWorld();
    }
  }
  expect(goals).toBeGreaterThan(5);
});
