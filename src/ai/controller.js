import { clamp, random } from '../core/rng.js';
import { flight, frame, crossing } from '../sim/flight.js';
import { FIELD, NONE, PLAYER } from '../sim/world.js';

const profiles = {
  easy: {
    reaction: 0.36,
    error: 135,
    readiness: 0.34,
    horizon: 0.2,
    jumpChance: 0.42,
    hesitate: 0.4,
    margin: 90,
    delay: 0.088,
  },
  normal: {
    reaction: 0.218,
    error: 85,
    readiness: 0.61,
    horizon: 0.39,
    jumpChance: 0.65,
    hesitate: 0.29,
    margin: 52,
    delay: 0.052,
  },
  hard: {
    reaction: 0.084,
    error: 16,
    readiness: 0.95,
    horizon: 0.8,
    jumpChance: 0.97,
    hesitate: 0.05,
    margin: 12,
    delay: 0.017,
  },
};

// Predict the first reachable contact. Opponent touches invalidate the prediction
// at the next decision. Only the live world resolves actual contacts.
export function intercept(p, ball, horizon) {
  const b = { ...ball },
    step = FIELD.step / 4;
  for (let i = 1; i * step <= horizon; i++) {
    const x = b.x;
    flight(b, step);
    frame(b, step);
    if (
      crossing(b, x) !== null ||
      (b.y > FIELD.ground - 230 && Math.abs(p.x - b.x) < i * step * PLAYER.speed + PLAYER.reach)
    )
      break;
  }
  return b;
}
export class AIController {
  constructor(difficulty = 'normal', side = 1, seed = 77) {
    this.side = side;
    this.rng = random(seed);
    this.profile = profiles[difficulty] || profiles.normal;
    this.reset();
  }
  reset() {
    this.delay = Math.min(0.19, this.profile.reaction * 0.73);
    this.lag = 0;
    this.next = NONE;
    this.intent = NONE;
  }
  update(w, dt) {
    this.delay -= dt;
    if (this.lag > 0) {
      this.lag -= dt;
      if (this.lag <= 0) this.intent = this.next;
    }
    if (this.delay > 0) return this.intent;
    const { reaction, error, readiness, horizon, jumpChance, hesitate, margin, delay } = this.profile;
    this.delay = reaction * (0.9 + this.rng() * 0.2);
    const p = w.players[this.side],
      rival = w.players[1 - this.side],
      b = w.ball;
    const dir = this.side === 1 ? -1 : 1,
      ownGoal = this.side === 1 ? FIELD.right : FIELD.left;
    const gap = (b.x - p.x) * dir;
    const next = intercept(p, b, horizon);
    const threatened = b.vx * dir < -220 && gap > 0;
    const contested = Math.abs(rival.x - b.x) < 110 && Math.abs(rival.y - b.y) < 145;
    let target = next.x - dir * (threatened ? 55 : 38);
    if (gap < -24) target = ownGoal + dir * 40;
    else if (
      contested &&
      gap > 220 &&
      !threatened &&
      (Math.abs(b.vx) > 95 || gap > 285 || (hesitate > 0.1 && this.rng() < hesitate))
    )
      target = b.x - dir * (158 + margin);
    else if (Math.abs(b.vx) < 80 && b.y > FIELD.ground - 105) target = b.x - dir * 36;
    if (hesitate > 0.1 && gap > 75 && gap < 365 && !threatened && this.rng() < hesitate) target = p.x;
    const delta = clamp(target + (this.rng() - 0.5) * error, PLAYER.min, PLAYER.max) - p.x;
    let move = Math.abs(delta) > 10 ? Math.sign(delta) : 0;
    const timing = (this.rng() - 0.5) * margin;
    const jump =
      p.grounded &&
      !this.intent.jump &&
      ((Math.abs(next.x - p.x) < 130 + timing &&
        next.y < p.y - PLAYER.headY - 20 &&
        next.y > p.y - 255 + timing &&
        b.vy > -490) ||
        (gap < -22 && gap > -100 && b.y > p.y - 115) ||
        (contested && gap > 50 && gap < 135 && b.y < FIELD.ground - 110)) &&
      this.rng() < jumpChance;
    const kick =
      gap >= 0 &&
      gap < PLAYER.reach + timing * 0.48 + Math.max(0, -b.vx * dir) * 0.07 &&
      b.y > p.y - 62 &&
      b.y < p.y + 18 &&
      this.rng() < readiness;
    if (kick && p.facing !== dir) move = dir;
    // Commit to observations until the next decision. A missed challenge or
    // reversal sometimes costs an extra beat, without changing physical limits.
    const turn = this.intent.move * move < 0;
    const missed = this.intent.kick && !p.connected && p.cooldown > 0;
    const wait = (turn || missed) && this.rng() < hesitate;
    this.next = { move, jump, kick };
    this.lag = wait ? reaction * 0.48 : jump || kick ? this.rng() * delay : 0;
    this.intent = this.lag > 0 ? { move: wait ? 0 : move, jump: false, kick: false } : this.next;
    return this.intent;
  }
}
