import { FIELD, resetWorld, stepWorld } from '../sim/world.js';
import { stepNet } from '../sim/flight.js';
// Distances favour a mix of standing kicks, run-ups and a short dribble.
const distances = [430, 506, 465, 538, 390, 520, 488, 410];
export class Challenge {
  constructor(world) {
    this.combo = this.hits = this.attempts = this.delay = 0;
    this.place(world);
  }
  place(w) {
    resetWorld(w);
    w.players.length = 1;
    Object.assign(w.ball, {
      x: FIELD.right - distances[this.attempts % distances.length],
      y: FIELD.ground - FIELD.ballR,
      vx: 0,
    });
    w.players[0].x = w.ball.x - 48;
    this.inFlight = false;
    this.feedback = '';
    this.age = 0;
  }
  update(m, input, dt) {
    const w = m.world;
    const kick = input.kick && !this.held;
    this.held = input.kick;
    if (this.delay > 0) {
      if (w.goalSide === null) stepWorld(w, [], dt);
      else stepNet(w, dt, []);
      this.delay -= dt;
      if (this.delay <= 0) this.place(w);
      return;
    }
    this.age += dt;
    const events = stepWorld(w, [{ ...input, kick: kick && !this.inFlight }], dt);
    let hit = false,
      miss = false;
    for (const e of events) {
      if (e.type === 'kick' || e.type === 'header') {
        if (!this.inFlight) {
          this.inFlight = true;
          this.age = 0;
        }
      }
      if (this.inFlight && e.type === 'crossbar' && e.side === 1 && e.speed >= 80) hit = true;
      if (e.type === 'goal' || e.type === 'roof' || (this.inFlight && e.type === 'bounce')) miss = true;
      if (e.type !== 'goal') m.events.push(e);
    }
    if (!hit && !miss && this.age < (this.inFlight ? 2.1 : 6)) {
      if (!m.remaining && this.inFlight) this.attempts++;
      return;
    }
    this.attempts++;
    if (hit) {
      this.hits++;
      this.combo++;
      const points = 100 + 25 * Math.min(4, this.combo - 1);
      m.score[0] += points;
      this.feedback = '+' + points + '  •  ' + this.combo + '× COMBO';
      m.events.push({ type: 'target' });
    } else {
      this.combo = 0;
      this.feedback = 'MISS';
      m.events.push({ type: 'miss' });
    }
    this.delay = 0.65;
  }
}
