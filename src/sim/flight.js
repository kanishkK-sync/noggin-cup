import { clamp } from '../core/rng.js';
export const FIELD = Object.freeze({
  width: 1472,
  height: 828,
  ground: 744,
  left: 92,
  right: 1380,
  bar: 542,
  postR: 7,
  back: 32,
  ballR: 17,
  headR: 32,
  step: 1 / 120,
  ceiling: 88,
});
export const BALL = Object.freeze({
  maxX: 880,
  maxY: 835,
  kick: 750,
  lift: 555,
  gravity: 920,
  drag: 0.092,
  rolling: 170,
});
export function limit(b) {
  b.vx = clamp(b.vx, -BALL.maxX, BALL.maxX);
  b.vy = clamp(b.vy, -BALL.maxY, BALL.maxY);
}
export function circle(b, x, y, r, vx = 0, vy = 0, restitution = 0.56) {
  const dx = b.x - x,
    dy = b.y - y,
    d = Math.hypot(dx, dy),
    sum = r + FIELD.ballR;
  if (d >= sum) return 0;
  const nx = d ? dx / d : 0,
    ny = d ? dy / d : -1;
  b.x = x + nx * sum;
  b.y = y + ny * sum;
  const impact = (vx - b.vx) * nx + (vy - b.vy) * ny;
  if (impact <= 0) return 0;
  b.vx += (1 + restitution) * impact * nx;
  b.vy += (1 + restitution) * impact * ny;
  return impact;
}
// One free-flight microstep. Forecasts run the same integrator on a private ball.
export function flight(b, h, events) {
  const { ballR: r, ground, width, ceiling } = FIELD;
  limit(b);
  b.vx *= 1 - BALL.drag * h;
  b.vy = Math.min(BALL.maxY, b.vy + (BALL.gravity - b.vy * BALL.drag * 0.5) * h);
  b.x += b.vx * h;
  b.y += b.vy * h;
  if (b.y >= ground - r) {
    b.y = ground - r;
    if (b.vy > 90) events?.push({ type: 'bounce', speed: b.vy });
    if (b.vy > 60) {
      b.vy *= -Math.min(0.72, 0.44 + b.vy * 0.00049);
      b.vx *= 0.965;
    } else if (b.vy >= 0) {
      b.vy = 0;
      b.vx = Math.sign(b.vx) * Math.max(0, Math.abs(b.vx) - BALL.rolling * h);
    }
  }
  if (b.y < ceiling) {
    b.y = ceiling;
    b.vy = Math.abs(b.vy) * 0.68;
  }
  if (b.x < r || b.x > width - r) {
    b.x = clamp(b.x, r, width - r);
    b.vx *= -0.62;
  }
  b.spin += (b.vx / r - b.spin) * h * (b.y === ground - r ? 30 : 5);
  b.angle += b.spin * h;
}
// The goal mouth is open below the round end of the bar. Roof support
// extends all the way to the outside wall, even beyond the drawn mesh.
export function frame(b, h, events) {
  const { left, right, bar, postR, ballR } = FIELD;
  if (b.x > left + ballR + postR && b.x < right - ballR - postR) return;
  const side = b.x < left + ballR + postR ? 0 : 1,
    dir = side ? -1 : 1,
    x = side ? right : left;
  const top = bar - postR - ballR;
  if ((b.x - x) * dir <= 0 && b.y >= top && b.y < bar) {
    b.y = top;
    if (b.vy > 48) events?.push({ type: 'roof', side, speed: b.vy });
    if (b.vy > 0) b.vy = b.vy > 95 ? -b.vy * 0.28 : 0;
    if (!b.vy) b.vx += (dir * 214 - b.vx) * h * 4;
    return;
  }
  if ((b.x - x) * dir < 0 && b.y >= bar && b.y < bar + postR + ballR) {
    b.y = bar + postR + ballR;
    if (b.vy < 0) b.vy *= -0.22;
    return;
  }
  const speed = circle(b, x, bar, postR, 0, 0, 0.67);
  if (speed > 65)
    events?.push({ type: Math.abs(b.y - bar) < postR * 0.7 ? 'post' : 'crossbar', side, speed });
  if (b.y <= top + 0.6 && b.y >= top - 0.6 && Math.abs(b.vx) < 35 && Math.abs(b.vy) < 35)
    b.vx += dir * 430 * h;
  limit(b);
}
export function crossing(b, previousX) {
  if (b.y < FIELD.bar + FIELD.postR + FIELD.ballR) return null;
  const l = FIELD.left - FIELD.ballR,
    r = FIELD.right + FIELD.ballR;
  if (previousX >= l && b.x < l) return 1;
  if (previousX <= r && b.x > r) return 0;
  return null;
}
export function stepNet(w, dt, events) {
  const b = w.ball,
    side = 1 - w.goalSide,
    dir = side ? 1 : -1;
  const back = side ? FIELD.width - FIELD.back - FIELD.ballR : FIELD.back + FIELD.ballR;
  const h = dt / 4;
  for (let i = 0; i < 4; i++) {
    flight(b, h, events);
    // A rising shot in the pocket also meets the underside of the roof.
    const underside = FIELD.bar + FIELD.postR + FIELD.ballR;
    if (b.y < underside) {
      b.y = underside;
      b.vy = Math.abs(b.vy) * 0.22;
    }
    if (!w.net && (b.x - back) * dir >= 0) {
      const speed = Math.abs(b.vx);
      w.net = { side, y: b.y, stretch: 0, velocity: speed * 0.87 };
      events.push({ type: 'net', side, speed, y: b.y });
    }
    if (!w.net) continue;
    const n = w.net;
    n.velocity -= h * (170 * n.stretch + 18 * n.velocity);
    n.stretch += n.velocity * h;
    const depth = (b.x - back) * dir;
    // Drag through the fabric, then let the pocket drop the ball.
    b.vx -= h * (26 * b.vx + 135 * Math.max(0, depth) * dir);
    b.spin *= 1 - 9 * h;
    const reach = Math.max(0, n.stretch) * Math.exp(-(((b.y - n.y) / 40) ** 2));
    if (depth > reach) b.x = back + reach * dir;
    if (b.vy > 0 && b.y < FIELD.ground - FIELD.ballR) b.vy *= 1 - 1.6 * h;
  }
}
