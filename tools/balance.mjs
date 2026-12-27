import { random } from '../src/core/rng.js';
import { AIController } from '../src/ai/controller.js';
import { createWorld, stepWorld, FIELD as F, NONE } from '../src/sim/world.js';
import { Statistics } from '../src/match/stats.js';
import { Match } from '../src/match/match.js';

const results = [];
for (const level of ['easy', 'normal', 'hard']) {
  const rng = random(20261226);
  let ticks = 0,
    decisions = 0,
    jumpTime = 0,
    jumps = 0,
    defenses = 0,
    aerial = 0,
    behind = 0,
    returns = 0,
    recovered = 0,
    contested = 0;
  for (let i = 1; i <= 120; i++) {
    for (const kind of ['lob', 'ground', 'loose', 'pinch']) {
      const w = createWorld(),
        p = w.players[1],
        b = w.ball,
        ai = new AIController(level, 1, 101 * i);
      w.players[0].x = 240;
      p.x = 955 + rng() * 220;
      Object.assign(b, {
        x: 640 + rng() * 120,
        y: F.ground - 18,
        vx: 580 + rng() * 210,
        vy: kind === 'lob' ? -490 - rng() * 80 : -40 - rng() * 115,
      });
      if (kind === 'loose') Object.assign(b, { x: 800 + rng() * 165, vx: 0, vy: 0 });
      if (kind === 'pinch') {
        w.players[0].x = 700;
        p.x = 774;
        Object.assign(b, { x: 737, y: F.ground - 17, vx: 0, vy: 0 });
      }
      let jumped = false;
      for (let t = 0; t < 240; t++) {
        const input = kind === 'pinch' && t < 36 ? NONE : ai.update(w, F.step);
        if (kind === 'ground' && t === 32) behind += p.x > b.x ? 1 : 0;
        const events = stepWorld(w, [NONE, input]);
        if (kind === 'lob' && !jumped && events.some((e) => e.type === 'jump' && e.side === 1)) {
          jumpTime += t;
          jumps++;
          jumped = true;
        }
        if (events.some((e) => e.side === 1 && ['block', 'kick', 'header'].includes(e.type))) {
          if (kind === 'ground' && events.some((e) => e.type === 'kick' && e.side === 1)) defenses++;
          if (kind === 'lob' && b.y < F.ground - 70) aerial++;
          if (kind === 'loose') {
            recovered++;
            returns += t;
          }
          if (kind === 'pinch' && t >= 36 && t < 108 && b.y < F.ground - 65) contested++;
          break;
        }
        if (w.goalSide !== null) break;
      }
    }
  }
  let goals = 0,
    against = 0,
    shots = 0,
    conversions = 0,
    leads = 0,
    trails = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const m = new Match({ seed, difficulty: level, duration: 30 }),
      left = new AIController('normal', 0, seed * 79),
      review = new Statistics();
    for (let tick = 0; m.phase !== 'finished'; tick++) {
      if (tick > 25000) throw Error('Timeout');
      const decision = m.phase === 'playing' && m.ai.delay <= F.step;
      if (m.phase === 'playing') ticks++;
      const events = m.step(left.update(m.world, F.step));
      if (m.phase === 'playing') {
        if (decision) decisions++;
        if (m.score[1] > m.score[0]) leads++;
        if (m.score[1] < m.score[0]) trails++;
      }
      // Attribute the shot at the crossing, including any earlier contact on the same tick.
      for (const event of events) {
        if (event.type === 'goal' && event.side === 1) {
          goals++;
          if (review.shot?.side === 1) conversions++;
        }
        review.observe([event], m.score);
      }
    }
    shots += m.stats.teams[1].shots;
    against += m.score[0];
  }
  let scriptedFor = 0,
    scriptedAgainst = 0;
  for (let seed = 1; seed <= 32; seed++) {
    const m = new Match({ seed: seed * 173, difficulty: level, duration: 30 });
    let input = NONE;
    for (let tick = 0; m.phase !== 'finished'; tick++) {
      if (tick > 25000) throw Error('Scripted match timeout');
      if (tick % 18 === 0) {
        const p = m.world.players[0],
          b = m.world.ball,
          gap = b.x - p.x;
        input = {
          move: gap > 58 ? 1 : gap >= 0 && p.facing < 0 ? 1 : gap < 0 ? -1 : 0,
          kick: gap > 0 && gap < 90 && b.y > p.y - 62,
          jump:
            p.grounded &&
            ((Math.abs(gap + b.vx * 0.18) < 120 && b.y < p.y - 90 && b.y > p.y - 255) ||
              (gap < 0 && gap > -110)),
        };
      }
      m.step(input);
    }
    scriptedFor += m.score[0];
    scriptedAgainst += m.score[1];
  }
  results.push({
    level,
    scriptedFor,
    scriptedAgainst,
    decisionMs: Math.round((ticks * 1000) / 120 / decisions),
    defenses,
    aerial,
    jumps,
    meanJumpMs: Math.round((jumpTime * 1000) / 120 / jumps),
    behind,
    recovered,
    meanReturnMs: Math.round((returns * 1000) / 120 / recovered),
    contested,
    goals,
    against,
    shots,
    conversions,
    leadingSeconds: Math.round(leads / 120),
    trailingSeconds: Math.round(trails / 120),
  });
}
console.log(JSON.stringify(results));
