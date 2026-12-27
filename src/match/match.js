import { Statistics } from './stats.js';
import { Challenge } from './challenge.js';
import { stepNet } from '../sim/flight.js';
import { createWorld, resetWorld, stepWorld, FIELD, NONE } from '../sim/world.js';
import { AIController } from '../ai/controller.js';
export class Match {
  constructor({
    challenge = false,
    duration = 60,
    difficulty = 'normal',
    knockout = false,
    seed = 42,
  } = {}) {
    this.world = createWorld();
    if (challenge) {
      this.challenge = new Challenge(this.world);
      duration = 60;
    }
    this.duration = duration;
    this.remaining = duration;
    this.knockout = knockout;
    this.score = [0, 0];
    this.stats = new Statistics();
    this.phase = 'intro';
    this.phaseTime = 2.5;
    this.golden = false;
    this.paused = false;
    this.ai = challenge ? null : new AIController(difficulty, 1, seed);
    this.events = [];
    this.elapsed = 0;
  }
  step(input = NONE, dt = FIELD.step) {
    this.events = [];
    if (this.paused || this.phase === 'finished') return this.events;
    if (this.phase === 'intro' || this.phase === 'goal') {
      if (this.phase === 'goal') stepNet(this.world, dt, this.events);
      this.phaseTime -= dt;
      if (this.phaseTime <= 0) {
        if (this.phase === 'goal' && (this.golden || this.remaining <= 0)) {
          if (this.knockout && this.score[0] === this.score[1]) {
            this.golden = true;
            this.events.push({ type: 'golden' });
          } else {
            this.finish();
            return this.events;
          }
        }
        if (!this.challenge) {
          resetWorld(this.world, this.lastScorer === 0 ? 1 : 0);
          this.ai.reset();
        }
        this.phase = 'playing';
        this.events.push({ type: 'whistleStart' });
      }
      return this.events;
    }
    this.elapsed += dt;
    this.remaining = Math.max(0, this.remaining - dt);
    if (this.remaining < 1e-8) this.remaining = 0;
    if (this.challenge) {
      this.challenge.update(this, input, dt);
      if (!this.remaining) this.finish();
      return this.events;
    }
    const events = stepWorld(this.world, [input, this.ai.update(this.world, dt)], dt);
    this.events.push(...events);
    const goal = events.find((e) => e.type === 'goal');
    if (goal) {
      this.score[goal.side]++;
      this.lastScorer = goal.side;
      this.phase = 'goal';
      this.phaseTime = 2.3;
    } else if (this.remaining <= 0) {
      if (this.knockout && this.score[0] === this.score[1]) {
        if (!this.golden) {
          this.golden = true;
          this.events.push({ type: 'golden' });
        }
      } else this.finish();
    }
    this.stats.observe(events, this.score);
    return this.events;
  }
  finish() {
    this.phase = 'finished';
    this.events.push({ type: 'whistleEnd' });
  }
}
