import { GROUPS, TEAM } from '../data/teams.js';
import { random } from '../core/rng.js';
export function createTournament(team, seed = Date.now() >>> 0) {
  const rng = random(seed),
    lots = Object.keys(TEAM)
      .sort()
      .map((id) => ({ id, n: rng() }))
      .sort((a, b) => a.n - b.n)
      .map((t) => t.id);
  const t = { version: 1, team, seed, lots, stage: 'groups', fixtures: [], champion: null, third: null };
  const days = [
    [
      [0, 1],
      [2, 3],
    ],
    [
      [0, 2],
      [3, 1],
    ],
    [
      [3, 0],
      [1, 2],
    ],
  ];
  days.forEach((pairs, day) =>
    Object.entries(GROUPS).forEach(([group, ids]) =>
      pairs.forEach(([a, b]) =>
        t.fixtures.push({
          id: t.fixtures.length + 1,
          stage: 'groups',
          day,
          group,
          home: ids[a],
          away: ids[b],
          score: null,
        }),
      ),
    ),
  );
  return t;
}
function table(ids, matches) {
  const rows = Object.fromEntries(
    ids.map((id) => [id, { id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 }]),
  );
  for (const m of matches) {
    if (!m.score || !rows[m.home] || !rows[m.away]) continue;
    const a = rows[m.home],
      b = rows[m.away],
      [x, y] = m.score;
    a.p++;
    b.p++;
    a.gf += x;
    a.ga += y;
    b.gf += y;
    b.ga += x;
    if (x === y) {
      a.d++;
      b.d++;
      a.pts++;
      b.pts++;
    } else {
      const win = x > y ? a : b,
        lose = x > y ? b : a;
      win.w++;
      win.pts += 3;
      lose.l++;
    }
  }
  for (const row of Object.values(rows)) row.gd = row.gf - row.ga;
  return Object.values(rows);
}
const compare = (a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf;
export function standings(t, group) {
  const matches = t.fixtures.filter((m) => m.group === group),
    rows = table(GROUPS[group], matches).sort(compare);
  const result = [];
  for (let i = 0; i < rows.length; ) {
    let j = i + 1;
    while (j < rows.length && compare(rows[i], rows[j]) === 0) j++;
    const tied = rows.slice(i, j),
      ids = tied.map((r) => r.id),
      mini = Object.fromEntries(table(ids, matches).map((r) => [r.id, r]));
    tied.sort((a, b) => compare(mini[a.id], mini[b.id]) || t.lots.indexOf(a.id) - t.lots.indexOf(b.id));
    result.push(...tied);
    i = j;
  }
  return result;
}
export const winner = (m) => (m.score ? (m.score[0] > m.score[1] ? m.home : m.away) : null);
export const loser = (m) => (m.score ? (m.score[0] > m.score[1] ? m.away : m.home) : null);
export function record(t, id, score) {
  const f = t.fixtures.find((f) => f.id === id);
  if (!f || f.score) throw new Error('Fixture unavailable');
  if (
    !Array.isArray(score) ||
    score.length !== 2 ||
    score.some((v) => !Number.isInteger(v) || v < 0 || v > 999)
  )
    throw new Error('Invalid score');
  if (f.stage !== 'groups' && score[0] === score[1]) throw new Error('Knockout requires a winner');
  f.score = [...score];
}
export function simulate(t, f) {
  const rng = random((t.seed + f.id * 7919) >>> 0);
  let a = Math.floor(rng() * 5),
    b = Math.floor(rng() * 5);
  if (f.stage !== 'groups' && a === b) {
    if (rng() > 0.5) a++;
    else b++;
  }
  record(t, f.id, [a, b]);
}
export function advance(t) {
  const current = t.fixtures.filter((f) => f.stage === t.stage);
  if (!current.length || current.some((f) => !f.score)) return false;
  const add = (stage, pairs) => {
    t.stage = stage;
    for (const [home, away] of pairs)
      t.fixtures.push({ id: t.fixtures.length + 1, stage, home, away, score: null });
  };
  if (t.stage === 'groups') {
    const s = Object.fromEntries(Object.keys(GROUPS).map((g) => [g, standings(t, g).map((r) => r.id)]));
    add('round16', [
      [s.A[0], s.B[1]],
      [s.C[0], s.D[1]],
      [s.B[0], s.A[1]],
      [s.D[0], s.C[1]],
      [s.E[0], s.F[1]],
      [s.G[0], s.H[1]],
      [s.F[0], s.E[1]],
      [s.H[0], s.G[1]],
    ]);
  } else if (t.stage === 'round16') {
    const w = current.map(winner);
    add('quarter', [
      [w[0], w[1]],
      [w[4], w[5]],
      [w[2], w[3]],
      [w[6], w[7]],
    ]);
  } else if (t.stage === 'quarter') {
    const w = current.map(winner);
    add('semi', [
      [w[0], w[1]],
      [w[2], w[3]],
    ]);
  } else if (t.stage === 'semi') {
    add('finals', [
      [loser(current[0]), loser(current[1])],
      [winner(current[0]), winner(current[1])],
    ]);
    t.fixtures.at(-2).placement = true;
  } else if (t.stage === 'finals') {
    t.third = winner(current[0]);
    t.champion = winner(current[1]);
    t.stage = 'complete';
  }
  return true;
}
export function nextMatch(t) {
  for (let guard = 0; guard < 8; guard++) {
    if (t.champion) return null;
    const pending = t.fixtures.filter((f) => f.stage === t.stage && !f.score);
    const human = pending.find((f) => f.home === t.team || f.away === t.team);
    // Resolve all fixtures before the user's next game, in matchday order.
    for (const f of pending) {
      if (f === human) break;
      simulate(t, f);
    }
    if (human) return human;
    if (!advance(t)) return null;
  }
  return null;
}
export function completeTournament(t) {
  for (let n = 0; n < 8 && !t.champion; n++) {
    for (const f of t.fixtures.filter((f) => !f.score)) simulate(t, f);
    advance(t);
  }
  return t;
}
export const STAGES = {
  groups: 'Group stage',
  round16: 'Round of 16',
  quarter: 'Quarter-finals',
  semi: 'Semi-finals',
  finals: 'Finals',
  complete: 'Tournament complete',
};
