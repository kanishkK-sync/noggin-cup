import assert from 'node:assert/strict';
import { random } from '../src/core/rng.js';
import { FIELD as F, createWorld, stepWorld, PLAYER, resetWorld } from '../src/sim/world.js';
import { BALL } from '../src/sim/flight.js';
import {
  createTournament,
  advance,
  simulate,
  winner,
  loser,
  standings,
} from '../src/tournament/tournament.js';
import { TEAMS, GROUPS } from '../src/data/teams.js';
import { save, loadTournament } from '../src/persistence/save.js';

const stats = {
  steps: 0,
  nonfinite: 0,
  bounds: 0,
  goals: 0,
  duplicateGoals: 0,
  releases: 0,
  forcedTrials: 0,
  deadlocks: 0,
  head: 0,
  body: 0,
  players: 0,
  post: 0,
  freeEnergyGain: 0,
  unsettled: 0,
};
const failures = [];
function mark(name, seed, tick) {
  stats[name]++;
  if (failures.length < 10) failures.push({ name, seed, tick });
}
for (const seed of [44, 12026, 30521, 78043, 90321]) {
  const rng = random(seed),
    w = createWorld();
  let stall = 0;
  for (let i = 0; i < 200000; i++) {
    stats.steps++;
    const phase = i % 2000;
    if (phase === 0 || phase === 180 || phase === 360 || phase === 600) {
      resetWorld(w, i % 2);
      stall = 0;
      if (!phase) {
        const x = [PLAYER.min + 37, F.width / 2, PLAYER.max - 37][Math.floor(i / 2000) % 3];
        w.players[0].x = x - 37;
        w.players[1].x = x + 37;
        Object.assign(w.ball, { x, y: 727, vx: 0 });
        stats.forcedTrials++;
      } else if (phase === 180) {
        const dir = rng() < 0.5 ? -1 : 1;
        Object.assign(w.ball, {
          x: dir > 0 ? F.right - 55 : F.left + 55,
          y: F.bar + (rng() - 0.5) * 60,
          vx: dir * BALL.maxX,
          vy: 20,
        });
      } else if (phase === 360) Object.assign(w.ball, { x: 736, y: 719, vx: 25, vy: 80 });
    }
    const b = w.ball,
      old = w.contest.cool;
    const inputs =
      phase < 180
        ? [{ move: 1 }, { move: -1 }]
        : phase < 600
          ? []
          : w.players.map((p) => ({
              move: rng() < 0.83 ? Math.sign(b.x - p.x) : rng() < 0.5 ? -1 : 1,
              jump: rng() < 0.015,
              kick: rng() < 0.09,
            }));
    const energy = 0.5 * (b.vx ** 2 + b.vy ** 2) - BALL.gravity * b.y;
    const events = stepWorld(w, inputs);
    const free =
      w.players.every((p) => Math.abs(b.x - p.x) > 80) && b.x > F.left + 40 && b.x < F.right - 40;
    if (free && 0.5 * (b.vx ** 2 + b.vy ** 2) - BALL.gravity * b.y > energy + 10)
      mark('freeEnergyGain', seed, i);
    if (phase === 97 && b.y > 606) mark('deadlocks', seed, i);
    if (phase === 599 && (Math.abs(b.vx) + Math.abs(b.vy) > 0 || b.y !== 727))
      mark('unsettled', seed, i);
    if (w.contest.cool > old) stats.releases++;
    const [a, c] = w.players;
    const middle =
      (b.x - a.x) * (b.x - c.x) < 0 &&
      Math.abs(a.x - c.x) < 104 &&
      Math.abs(b.x - (a.x + c.x) / 2) < 13 &&
      b.y > Math.max(a.y, c.y) - 110;
    stall = middle && Math.abs(b.vy) < 85 && Math.abs(b.vx) < 110 ? stall + 1 : 0;
    if (stall === 180) mark('deadlocks', seed, i);
    if (
      !Number.isFinite(
        b.x + b.y + b.vx + b.vy + b.angle + a.x + a.y + c.x + c.y + a.vx + a.vy + c.vx + c.vy,
      )
    )
      mark('nonfinite', seed, i);
    if (
      b.x < F.ballR ||
      b.x > F.width - F.ballR ||
      b.y > 727.001 ||
      b.y < F.ceiling ||
      Math.abs(b.vx) > BALL.maxX ||
      Math.abs(b.vy) > BALL.maxY ||
      w.players.some((p) => p.x < PLAYER.min - 0.001 || p.x > PLAYER.max + 0.001 || p.y > F.ground)
    )
      mark('bounds', seed, i);
    stats.players = Math.max(
      stats.players,
      2 * F.headR - Math.hypot(a.x - c.x, a.y - c.y),
      PLAYER.bodyR + F.headR - Math.hypot(a.x - c.x, Math.abs(a.y - c.y) - PLAYER.headY + PLAYER.bodyY),
    );
    for (const p of w.players) {
      stats.head = Math.max(
        stats.head,
        F.headR + F.ballR - Math.hypot(p.x - b.x, p.y - PLAYER.headY - b.y),
      );
      stats.body = Math.max(
        stats.body,
        PLAYER.bodyR + F.ballR - Math.hypot(p.x - b.x, p.y - PLAYER.bodyY - b.y),
      );
    }
    stats.post = Math.max(
      stats.post,
      F.postR + F.ballR - Math.hypot(Math.min(b.x, F.width - b.x) - F.left, b.y - F.bar),
    );
    if (w.goalSide !== null) {
      if (events.filter((e) => e.type === 'goal').length !== 1 || stepWorld(w, []).length)
        mark('duplicateGoals', seed, i);
      stats.goals++;
      resetWorld(w, stats.goals % 2);
    }
  }
}
console.log(stats, failures);
const store = new Map(),
  storage = { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) };
for (let seed = 1; seed <= 500; seed++) {
  const t = createTournament(TEAMS[seed % 32].id, seed);
  for (const [stage, count] of Object.entries({
    groups: 48,
    round16: 8,
    quarter: 4,
    semi: 2,
    finals: 2,
  })) {
    const fixtures = t.fixtures.filter((f) => f.stage === stage);
    assert.equal(t.stage, stage);
    assert.equal(fixtures.length, count);
    assert.equal(
      new Set(fixtures.flatMap((f) => [f.home, f.away])).size,
      stage === 'groups' ? 32 : count * 2,
    );
    for (const f of fixtures) {
      simulate(t, f);
      if (stage !== 'groups') assert.notEqual(...f.score);
    }
    const qualified =
      stage === 'groups'
        ? Object.keys(GROUPS).flatMap((g) =>
            standings(t, g)
              .slice(0, 2)
              .map((r) => r.id),
          )
        : fixtures.map(winner);
    assert.ok(advance(t));
    if (stage !== 'finals')
      assert.deepEqual(
        new Set(
          t.fixtures.filter((f) => f.stage === t.stage && !f.placement).flatMap((f) => [f.home, f.away]),
        ),
        new Set(qualified),
      );
    if (stage === 'semi')
      assert.deepEqual([t.fixtures[62].home, t.fixtures[62].away], fixtures.map(loser));
  }
  assert.equal(t.fixtures.length, 64);
  assert.equal(t.champion, winner(t.fixtures[63]));
  assert.equal(t.third, winner(t.fixtures[62]));
  assert.notEqual(t.champion, t.third);
  assert.equal(advance(t), false);
  save(storage, 'tournament', t);
  assert.deepEqual(loadTournament(storage), t);
}
console.log('500 complete tournaments validated');
assert.deepEqual(failures, []);
