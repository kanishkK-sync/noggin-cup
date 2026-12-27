import { it, expect } from 'vitest';
import { FIELD as F, PLAYER, NONE, RECOVERY, createWorld, stepWorld } from '../../src/sim/world.js';
import { Match } from '../../src/match/match.js';
function setup(x = 736, swap = false) {
  const w = createWorld();
  w.players[+swap].x = x - 37;
  w.players[1 - Number(swap)].x = x + 37;
  Object.assign(w.ball, { x, y: F.ground - F.ballR });
  return w;
}
const inward = [{ move: 1 }, { move: -1 }];
const ticks = Math.ceil(RECOVERY.dwell / F.step);
it('waits through compression and releases into a reachable arc without touches or goals', () => {
  const w = setup(),
    events = [];
  for (let i = 1; i < ticks; i++) {
    events.push(...stepWorld(w, inward));
    expect(w.contest.cool).toBe(0);
    expect(w.ball.y).toBe(727);
  }
  events.push(...stepWorld(w, inward));
  expect(w.ball.vy).toBeLessThan(-500);
  expect(w.ball.vy).toBeGreaterThanOrEqual(-RECOVERY.lift);
  let peak = w.ball.y;
  for (let i = 0; i < 100; i++) {
    events.push(...stepWorld(w, inward));
    peak = Math.min(peak, w.ball.y);
  }
  expect(727 - peak).toBeGreaterThan(120);
  expect(727 - peak).toBeLessThan(180);
  expect(events).toEqual([]);
  expect(w.goalSide).toBeNull();
});
it('rejects ordinary player contact, brief pinches, moving possession and natural escapes', () => {
  for (const test of ['absent', 'escape', 'moving', 'brief']) {
    const w = setup();
    for (let i = 0; i < 100; i++) {
      if (test === 'absent') w.ball.x = 460;
      if (test === 'escape' && i === ticks - 4) {
        w.ball.vy = -680;
        w.ball.vx = 425;
        w.players[1].x += 130;
      }
      if (test === 'brief' && i === ticks - 2) w.players[1].x += 90;
      if (test === 'moving') {
        w.ball.x += 2;
        for (const p of w.players) p.x += 2;
      }
      stepWorld(w, [NONE, NONE]);
      expect(w.contest.cool).toBe(0);
    }
  }
});
it('requires both cooldown and a clear interval before rearming', () => {
  const w = setup();
  for (let i = 0; i < ticks; i++) stepWorld(w, inward);
  for (let i = 0; i < 180; i++) {
    const reset = setup();
    Object.assign(w, { players: reset.players, ball: reset.ball });
    stepWorld(w, inward);
    expect(w.ball.vy).toBe(0);
  }
  w.ball.x = 500;
  for (let i = 0; i < 20; i++) stepWorld(w, []);
  w.ball.x = 736;
  for (let i = 0; i < ticks; i++) stepWorld(w, inward);
  expect(w.ball.vy).toBeLessThan(-500);
});
it('mirrors pressure and release at both legal movement limits and in reversed order', () => {
  for (const held of [true, false]) {
    const l = setup(PLAYER.min + 37),
      r = setup(PLAYER.max - 37, true);
    let peak = 727;
    for (let i = 0; i < 120; i++) {
      stepWorld(l, held ? inward : []);
      stepWorld(r, held ? inward.slice().reverse() : []);
      expect(l.ball.y).toBeCloseTo(r.ball.y, 6);
      expect(l.ball.x + r.ball.x).toBeCloseTo(F.width, 6);
      peak = Math.min(peak, l.ball.y);
      for (const w of [l, r]) {
        expect(w.goalSide).toBeNull();
        for (const p of w.players) {
          expect(p.x).toBeGreaterThanOrEqual(PLAYER.min);
          expect(p.x).toBeLessThanOrEqual(PLAYER.max);
        }
      }
    }
    expect(peak).toBeLessThan(600);
  }
});
it('isolates contest state from paused and complete matches and renders the same grouped ticks', () => {
  const m = new Match();
  m.world = setup();
  m.phase = 'playing';
  m.paused = true;
  for (let i = 0; i < 100; i++) m.step();
  m.paused = false;
  m.finish();
  for (let i = 0; i < 100; i++) m.step();
  expect(m.world.contest.elapsed).toBe(0);
  const run = (n) => {
    const w = setup();
    for (let frame = 0; frame < 120 / n; frame++) for (let k = 0; k < n; k++) stepWorld(w, inward);
    return w;
  };
  expect(run(4)).toEqual(run(1));
  expect(run(2)).toEqual(run(1));
});
it('scores once when rising against the underside after entering the goal mouth', () => {
  const w = createWorld();
  Object.assign(w.ball, { x: 1379.85, y: 574.04, vx: 794, vy: -550 });
  const events = Array.from({ length: 40 }, () => stepWorld(w, [])).flat();
  expect(events.filter((e) => e.type === 'goal')).toEqual([{ type: 'goal', side: 0 }]);
});
