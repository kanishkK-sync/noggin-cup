// At most 1.35 s of lead-in plus 0.8 s of the celebration at 60 samples/s.
// Store only render data. No match, controller or tournament references.
function snapshot(w) {
  return {
    players: w.players.map((p) => ({ ...p })),
    ball: { ...w.ball },
    net: w.net ? { ...w.net } : null,
    goalSide: w.goalSide,
  };
}
export class Recorder {
  constructor() {
    this.buffer = [];
    this.ticks = 0;
    this.last = null;
    this.pending = false;
  }
  capture(m, events) {
    if (events.some((e) => e.type === 'whistleStart')) {
      this.buffer = [];
      this.ticks = 0;
      this.pending = false;
    }
    if (events.some((e) => e.type === 'goal')) {
      this.last = {
        frames: [...this.buffer, snapshot(m.world)],
        impact: this.buffer.length,
        side: m.lastScorer,
      };
      this.pending =
        m.golden ||
        m.remaining <= 10 ||
        m.score[0] === m.score[1] ||
        (m.knockout && Math.abs(m.score[0] - m.score[1]) === 1);
      this.ticks = 0;
      return false;
    }
    if (++this.ticks % 2) return false;
    if (m.phase === 'playing') {
      this.buffer.push(snapshot(m.world));
      if (this.buffer.length > 81) this.buffer.shift();
    } else if (m.phase === 'goal' && this.last && this.ticks <= 96) {
      this.last.frames.push(snapshot(m.world));
      if (this.pending && this.ticks === 96) {
        this.pending = false;
        return true;
      }
    }
    return false;
  }
}
function tween(a, b, t) {
  const out = { ...a };
  for (const key of ['x', 'y', 'vx', 'vy', 'kick', 'run', 'angle', 'stretch'])
    if (typeof a[key] === 'number') out[key] += t * (b[key] - a[key]);
  return out;
}
export class Playback {
  constructor(clip) {
    this.clip = clip;
    this.position = 0;
    this.elapsed = 0;
    this.world = clip.frames[0];
    this.zoom = 1;
  }
  advance(dt) {
    const { frames, impact } = this.clip;
    this.elapsed += dt;
    const offset = (this.position - impact) / 60;
    const slow = Math.min(1, Math.abs(offset - 0.06) / 0.52);
    this.position += dt * 60 * (0.39 + 0.61 * slow * slow * (3 - 2 * slow));
    const i = Math.min(frames.length - 1, Math.floor(this.position)),
      t = Math.min(1, this.position - i);
    const a = frames[i],
      b = frames[i + 1] || a;
    this.world = {
      ball: tween(a.ball, b.ball, t),
      players: a.players.map((p, j) => tween(p, b.players[j], t)),
      net: a.net && b.net ? tween(a.net, b.net, t) : a.net,
      goalSide: a.goalSide,
    };
    const ease = Math.min(1, this.elapsed / 0.85);
    this.zoom = 1 + 0.145 * ease * ease * (3 - 2 * ease);
    return (
      this.elapsed >= Math.min(4, Math.max(1.5, frames.length / 60 + 1.35)) ||
      (i === frames.length - 1 && this.elapsed >= 1.5)
    );
  }
}
