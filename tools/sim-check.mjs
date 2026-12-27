import { Match } from '../src/match/match.js';
import { AIController } from '../src/ai/controller.js';
import { FIELD } from '../src/sim/world.js';
const results = [];
for (const difficulty of ['easy', 'normal', 'hard'])
  for (let seed = 1; seed <= 5; seed++) {
    const m = new Match({ difficulty, seed, duration: 60 }),
      left = new AIController(difficulty, 0, seed * 23);
    let steps = 0;
    while (m.phase !== 'finished' && steps < 30000) {
      m.step(left.update(m.world, FIELD.step));
      steps++;
    }
    results.push({ difficulty, seed, score: m.score, finished: m.phase === 'finished', steps });
  }
console.log(JSON.stringify(results, null, 2));
if (results.some((r) => !r.finished || r.score.reduce((a, b) => a + b, 0) > 30)) process.exitCode = 1;
