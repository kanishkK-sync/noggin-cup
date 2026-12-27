import { FIELD, flight, frame, crossing } from '../sim/flight.js';
const team = () => ({
  shots: 0,
  target: 0,
  headers: 0,
  saves: 0,
  bars: 0,
  longest: 0,
  trailed: false,
  headedGoals: 0,
});
// Follow an unobstructed strike to the line or to rest using exactly the live
// microstep, including rebounds. This is evaluated on contact, never per frame.
function destination(state) {
  const b = { ...state },
    h = FIELD.step / 4;
  for (let i = 0; i < 10 / h; i++) {
    const x = b.x;
    flight(b, h);
    frame(b, h);
    const goal = crossing(b, x);
    if (goal !== null) return goal;
    if (b.y === FIELD.ground - FIELD.ballR && b.vx === 0 && b.vy === 0) break;
  }
  return null;
}
export class Statistics {
  constructor() {
    this.teams = [team(), team()];
    this.shot = null;
  }
  observe(events, score) {
    for (const e of events) {
      const s = this.teams[e.side];
      if (e.type === 'goal') {
        if (score[e.side] > score[1 - e.side]) this.teams[1 - e.side].trailed = true;
        if (this.shot?.side === e.side) {
          if (!this.shot.target) s.target++;
          if (this.shot.header) s.headedGoals++;
          const distance = Math.abs(this.shot.x - (e.side ? FIELD.left : FIELD.right));
          s.longest = Math.max(s.longest, Math.round((100 * distance) / (FIELD.right - FIELD.left)));
        }
        this.shot = null;
      } else if (e.type === 'crossbar' && this.shot && this.shot.side !== e.side && !this.shot.bar) {
        this.teams[this.shot.side].bars++;
        this.shot.bar = true;
      } else if (e.contact) {
        const header = e.type === 'header';
        if (header) s.headers++;
        const attempt = (e.type === 'kick' || header) && e.contact.vx * (e.side ? -1 : 1) > 120;
        const danger = this.shot?.target && this.shot.side !== e.side;
        const goal = attempt || danger ? destination(e.contact) : null;
        if (danger && goal !== this.shot.side) s.saves++;
        if (!attempt) {
          if (!danger || goal !== this.shot.side) this.shot = null;
          continue;
        }
        s.shots++;
        const target = goal === e.side;
        if (target) s.target++;
        this.shot = { side: e.side, x: e.contact.x, header, target };
      }
    }
  }
  awards(score) {
    const s = this.teams[0],
      awards = [];
    if (s.longest >= 50) awards.push('Long-Range Specialist');
    if (s.headedGoals > 0) awards.push('Aerial Master');
    if (s.saves >= 3) awards.push('Defensive Wall');
    if (score[1] === 0) awards.push('Clean Sheet');
    if (s.trailed && score[0] > score[1]) awards.push('Comeback King');
    return awards;
  }
  record(records, [a, b]) {
    records[a === b ? 'draws' : a > b ? 'wins' : 'losses']++;
    if (!b) records.clean++;
    records.longest = Math.max(records.longest, this.teams[0].longest);
  }
}
