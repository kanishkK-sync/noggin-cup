import { it, expect } from 'vitest';
it('keeps a losing semi-finalist in the third-place playoff', () => {
  const t = createTournament('jpn', 52);
  for (let i = 0; i < 6; i++) {
    const f = nextMatch(t),
      win = f.stage !== 'semi';
    record(t, f.id, (f.home === t.team) === win ? [3, 0] : [0, 3]);
  }
  const playoff = nextMatch(t);
  expect(playoff.placement).toBe(true);
  record(t, playoff.id, playoff.home === t.team ? [2, 0] : [0, 2]);
  expect(nextMatch(t)).toBeNull();
  expect(t.third).toBe('jpn');
  expect(t.champion).not.toBe('jpn');
});
it('completes all 64 matches after group elimination', () => {
  const t = createTournament('por', 15);
  for (let i = 0; i < 3; i++) {
    const f = nextMatch(t);
    record(t, f.id, f.home === 'por' ? [0, 3] : [3, 0]);
  }
  expect(nextMatch(t)).toBeNull();
  expect(t.champion).toBeTruthy();
  expect(t.fixtures).toHaveLength(64);
  expect(t.fixtures.filter((f) => [f.home, f.away].includes(t.team))).toHaveLength(3);
});
import {
  createTournament,
  standings,
  record,
  advance,
  completeTournament,
  nextMatch,
} from '../../src/tournament/tournament.js';
import { TEAMS, GROUPS } from '../../src/data/teams.js';
import { save, loadTournament, settings } from '../../src/persistence/save.js';
it('schedules 48 unique group fixtures with three games per team', () => {
  const t = createTournament('bra', 1);
  expect(t.fixtures).toHaveLength(48);
  expect(new Set(t.fixtures.map((f) => [f.home, f.away].sort().join(':'))).size).toBe(48);
  for (const team of TEAMS)
    expect(t.fixtures.filter((f) => [f.home, f.away].includes(team.id))).toHaveLength(3);
});
it('uses points, goal difference, goals, head-to-head, then persisted lots', () => {
  const t = createTournament('bra', 1);
  for (const f of t.fixtures.filter((f) => f.group === 'A')) record(t, f.id, [0, 0]);
  expect(standings(t, 'A').map((r) => r.id)).toEqual(t.lots.filter((id) => GROUPS.A.includes(id)));
  expect(standings(t, 'A')[0]).toMatchObject({ pts: 3, p: 3, d: 3 });
});
it('applies head-to-head within an overall tied cluster', () => {
  const t = createTournament('bra', 9),
    scores = {
      'bra-cro': [1, 0],
      'mex-cmr': [1, 0],
      'bra-mex': [0, 1],
      'cmr-cro': [0, 2],
      'cmr-bra': [0, 2],
      'cro-mex': [1, 0],
    };
  for (const f of t.fixtures.filter((f) => f.group === 'A'))
    record(t, f.id, scores[`${f.home}-${f.away}`]);
  const s = standings(t, 'A');
  expect(s[0].id).toBe('bra');
  expect(s[1].id).toBe('cro');
});
it('preserves the 2014 bracket connections and third-place playoff', () => {
  const t = createTournament('bra', 8);
  for (const f of t.fixtures) record(t, f.id, [1, 0]);
  const a = standings(t, 'A'),
    b = standings(t, 'B');
  advance(t);
  expect(t.fixtures[48]).toMatchObject({ home: a[0].id, away: b[1].id });
  for (const f of t.fixtures.filter((f) => !f.score)) record(t, f.id, [2, 0]);
  advance(t);
  expect(t.fixtures[57].home).toBe(t.fixtures[52].home);
  completeTournament(t);
  expect(t.fixtures).toHaveLength(64);
  expect(t.fixtures[62].placement).toBe(true);
  expect(t.champion).toBe(
    t.fixtures[63].score[0] > t.fixtures[63].score[1] ? t.fixtures[63].home : t.fixtures[63].away,
  );
});
it('completes 100 seeded tournaments with exactly one champion and no knockout draws', () => {
  for (let seed = 0; seed < 100; seed++) {
    const t = completeTournament(createTournament(TEAMS[seed % 32].id, seed));
    expect(t.fixtures).toHaveLength(64);
    expect(TEAMS.some((x) => x.id === t.champion)).toBe(true);
    expect(t.third).not.toBe(t.champion);
    expect(t.fixtures.every((f) => f.score && (f.stage === 'groups' || f.score[0] !== f.score[1]))).toBe(
      true,
    );
  }
});
it('advances human fixtures, prevents duplicate recording and draws in knockout', () => {
  const t = createTournament('bra', 1);
  for (let i = 0; i < 3; i++) {
    const f = nextMatch(t);
    expect(f.stage).toBe('groups');
    record(t, f.id, f.home === 'bra' ? [5, 0] : [0, 5]);
    expect(() => record(t, f.id, [0, 0])).toThrow();
  }
  const f = nextMatch(t);
  expect(f.stage).toBe('round16');
  expect(() => record(t, f.id, [0, 0])).toThrow();
});
it('round trips saves and recovers from corrupt or unavailable storage', () => {
  const map = new Map(),
    storage = { setItem: (k, v) => map.set(k, v), getItem: (k) => map.get(k) };
  const t = createTournament('bra', 1);
  save(storage, 'tournament', t);
  expect(loadTournament(storage)).toEqual(t);
  save(storage, 'tournament', { version: 1 });
  expect(loadTournament(storage)).toBeNull();
  save(storage, 'settings', { music: 8, duration: 17 });
  expect(settings(storage)).toMatchObject({ music: 1, duration: 60 });
  expect(
    save(
      {
        setItem: () => {
          throw Error();
        },
      },
      'settings',
      {},
    ),
  ).toBe(false);
});
it('validates completed saves against the bracket and rejects forged progression', () => {
  const map = new Map(),
    storage = { setItem: (k, v) => map.set(k, v), getItem: (k) => map.get(k) };
  const t = completeTournament(createTournament('ger', 10));
  save(storage, 'tournament', t);
  expect(loadTournament(storage)).toEqual(t);
  t.fixtures[49].home = t.fixtures[48].home;
  save(storage, 'tournament', t);
  expect(loadTournament(storage)).toBeNull();
});
