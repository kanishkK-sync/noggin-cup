import { clamp } from '../core/rng.js';
import { FIELD as F, BALL, circle, limit, flight, frame, crossing } from './flight.js';
export { F as FIELD };
export const NONE = Object.freeze({ move: 0, jump: false, kick: false });
export const PLAYER = Object.freeze({
  scale: 0.89,
  headY: 68,
  bodyY: 25,
  bodyR: 20,
  bootR: 12,
  min: F.left + F.headR + F.postR,
  max: F.right - F.headR - F.postR,
  speed: 350,
  swing: 0.23,
  reach: 67,
});
const player = (side) => ({
  side,
  x: side === 0 ? 400 : F.width - 400,
  y: F.ground,
  vx: 0,
  vy: 0,
  facing: side === 0 ? 1 : -1,
  grounded: true,
  kick: 0,
  connected: false,
  cooldown: 0,
  jumpHeld: false,
  run: 0,
});
export function createWorld() {
  const w = { time: 0 };
  resetWorld(w);
  w.ball.vx = 0;
  return w;
}
export function resetWorld(w, serve = 0) {
  w.players = [player(0), player(1)];
  w.ball = { x: F.width / 2, y: 375, vx: serve === 0 ? -65 : 65, vy: 0, angle: 0, spin: 0 };
  w.goalSide = null;
  w.net = null;
  w.contest = { elapsed: 0, free: 0, armed: true, open: 0, cool: 0 };
}
export function pose(p) {
  const swing = Math.sin((p.kick / PLAYER.swing) * Math.PI);
  const stride = p.grounded ? Math.sin(p.run) * Math.min(1, Math.abs(p.vx) / 150) : 0.4;
  return { swing, stride, footX: 12 + stride * 7 * (1 - swing) + 30 * swing, footY: 8 + swing * 17 };
}
function movePlayer(p, input, dt, events) {
  p.cooldown = Math.max(0, p.cooldown - dt);
  p.kick = Math.max(0, p.kick - dt);
  const move = clamp(input.move || 0, -1, 1);
  p.vx += (move * PLAYER.speed - p.vx) * Math.min(1, dt * (p.grounded ? 19 : 9));
  if (move) p.facing = Math.sign(move);
  if (input.jump && !p.jumpHeld && p.grounded) {
    p.vy = -735;
    p.grounded = false;
    events.push({ type: 'jump', side: p.side });
  }
  p.jumpHeld = input.jump;
  if (input.kick && p.cooldown <= 0) {
    p.kick = PLAYER.swing;
    p.cooldown = 0.37;
    p.connected = false;
    events.push({ type: 'swing', side: p.side });
  }
  p.vy += 1780 * dt;
  p.x = clamp(p.x + p.vx * dt, PLAYER.min, PLAYER.max);
  p.y += p.vy * dt;
  if (p.y >= F.ground) {
    if (!p.grounded && p.vy > 250) events.push({ type: 'land', side: p.side });
    p.y = F.ground;
    p.vy = 0;
    p.grounded = true;
  }
  p.run += Math.abs(p.vx) * dt * 0.025;
}
export const RECOVERY = Object.freeze({
  dwell: 0.24,
  cooldown: 1,
  clear: 0.12,
  slop: 3.5,
  excursion: 16,
  lift: 540,
  opening: 0.22,
});
const span = (r, dy) => Math.sqrt(Math.max(0, r * r - dy * dy));
function clearance(p, b) {
  return Math.max(
    span(F.ballR + F.headR, p.y - PLAYER.headY - b.y),
    span(F.ballR + PLAYER.bodyR, p.y - PLAYER.bodyY - b.y),
  );
}
// Measure net motion over a window so a vibrating ball can still be trapped.
// Both contacts must persist. Rearming requires actual separation as well as time.
function contest(w, l, r, dt) {
  const s = w.contest,
    b = w.ball;
  s.cool = Math.max(0, s.cool - dt);
  s.open = Math.max(0, s.open - dt);
  const left = b.x - l.x,
    right = r.x - b.x;
  const near =
    left > 0 &&
    right > 0 &&
    left <= clearance(l, b) + RECOVERY.slop &&
    right <= clearance(r, b) + RECOVERY.slop;
  if (!near) {
    s.elapsed = 0;
    s.free += dt;
    if (s.free >= RECOVERY.clear) s.armed = true;
    return;
  }
  s.free = 0;
  if (s.cool || !s.armed) return;
  if (!s.elapsed || Math.hypot(b.x - s.x, b.y - s.y) > RECOVERY.excursion) {
    s.x = b.x;
    s.y = b.y;
    s.elapsed = 0;
  }
  s.elapsed += dt;
  if (s.elapsed < RECOVERY.dwell || b.vy < -200) return;
  s.elapsed = 0;
  s.cool = RECOVERY.cooldown;
  s.open = RECOVERY.opening;
  s.armed = false;
  b.vx = clamp(b.vx * 0.08, -20, 20);
  b.vy = -Math.min(RECOVERY.lift, Math.sqrt(2 * BALL.gravity * Math.max(0, b.y - F.ceiling - 30)));
}
function separate(w, dt) {
  const [a, c] = w.players,
    b = w.ball;
  const [l, r] = a.x <= c.x ? [a, c] : [c, a];
  contest(w, l, r, dt);
  const dy = Math.abs(l.y - r.y);
  let space = Math.max(
    span(2 * F.headR, dy),
    span(F.headR + PLAYER.bodyR, dy - PLAYER.headY + PLAYER.bodyY),
  );
  if (l.x < b.x && b.x < r.x) {
    const left = clearance(l, b),
      right = clearance(r, b);
    if (left && right) space = Math.max(space, left + right);
    // Ramp the exit lane open over several ticks. Let either player jump immediately.
    if (w.contest.open > 0) space = Math.max(space, Math.min(102, r.x - l.x + 5));
  }
  if (
    w.contest.open > 0 &&
    b.vy < 0 &&
    b.y > Math.max(l.y, r.y) - PLAYER.headY &&
    l.x < b.x &&
    b.x < r.x
  ) {
    // The wall can prevent one player from stepping back. Slide along that
    // player's outline during takeoff instead of striking the underside of a head.
    const reach = F.headR + F.ballR + 1;
    b.x += clamp(clamp(b.x, PLAYER.min + reach, PLAYER.max - reach) - b.x, -2.5, 2.5);
  }
  if (r.x - l.x >= space) return;
  const mid = (l.x + r.x) / 2;
  l.x = clamp(mid - space / 2, PLAYER.min, PLAYER.max - space);
  r.x = l.x + space;
  // Remove closing velocity only, preserving shared horizontal momentum.
  if (l.vx > r.vx) l.vx = r.vx = (l.vx + r.vx) / 2;
}
function touch(b, p, foot, events) {
  const dx = (b.x - p.x) * p.facing,
    dy = p.y - b.y;
  const fx = foot.footX * PLAYER.scale,
    fy = foot.footY * PLAYER.scale;
  if (
    p.kick > 0.065 &&
    !p.connected &&
    dx >= 0 &&
    Math.hypot(dx - fx, dy - fy) <= F.ballR + PLAYER.bootR
  ) {
    b.vx = p.facing * BALL.kick + p.vx * 0.24;
    b.vy = -BALL.lift - (p.grounded ? 0 : 80);
    p.connected = true;
    events.push({ type: 'kick', side: p.side, contact: { ...b } });
  }
  if (Math.hypot(b.x - p.x, b.y - p.y + PLAYER.headY) > F.headR + F.ballR + 2) p.headContact = false;
  if (Math.hypot(b.x - p.x, b.y - p.y + PLAYER.bodyY) > PLAYER.bodyR + F.ballR + 2)
    p.bodyContact = false;
  const hit = circle(b, p.x, p.y - PLAYER.headY, F.headR, p.vx * 0.74, p.vy * 0.63, 0.6);
  if (hit > 85 && !p.headContact) {
    p.headContact = true;
    events.push({ type: 'header', side: p.side, contact: { ...b } });
  }
  const body = circle(b, p.x, p.y - PLAYER.bodyY, PLAYER.bodyR, p.vx * 0.8, p.vy * 0.6, 0.35);
  if (body > 85 && !p.bodyContact) {
    p.bodyContact = true;
    events.push({ type: 'block', side: p.side, contact: { ...b } });
  }
  if (b.y > F.ground - F.ballR) {
    const sy = p.y - PLAYER.bodyY;
    b.y = F.ground - F.ballR;
    const clearance = Math.sqrt(Math.max(0, (PLAYER.bodyR + F.ballR) ** 2 - (b.y - sy) ** 2));
    const sign = Math.sign(b.x - p.x) || p.facing;
    b.x = p.x + sign * clearance;
    b.vx = sign * Math.max(100, Math.abs(b.vx));
    b.vy = Math.min(0, b.vy);
  }
}
export function stepWorld(w, intents, dt = F.step) {
  const events = [],
    b = w.ball;
  if (w.goalSide !== null) return events;
  w.time += dt;
  for (const p of w.players) movePlayer(p, intents[p.side] || NONE, dt, events);
  // While a landing boot closes the gap to the ground, push a rolling
  // ball out gradually. Both participants take part in the correction.
  for (const p of w.players) {
    if (p.grounded || p.vy <= 0 || b.y < F.ground - F.ballR - 2) continue;
    const dy = b.y - p.y;
    if (dy <= 0 || dy > 35) continue;
    const overlap = 28 - dy * 0.8 - Math.abs(b.x - p.x);
    if (overlap <= 0) continue;
    const sign = Math.sign(b.x - p.x) || p.facing;
    const shift = Math.min(5, overlap * 0.5) * sign;
    p.x = clamp(p.x - shift, PLAYER.min, PLAYER.max);
    b.vx = sign * Math.max(Math.abs(b.vx), p.vy * 0.62);
  }
  if (w.players.length === 2) separate(w, dt);
  const feet = w.players.map(pose);
  for (let sub = 0; sub < 4; sub++) {
    const before = b.x;
    flight(b, dt / 4, events);
    for (const p of w.players) touch(b, p, feet[p.side], events);
    limit(b);
    frame(b, dt / 4, events);
    w.goalSide = crossing(b, before);
    if (w.goalSide !== null) {
      events.push({ type: 'goal', side: w.goalSide });
      break;
    }
  }
  return events;
}
