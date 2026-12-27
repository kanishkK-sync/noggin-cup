import { TEAM } from '../data/teams.js';
import { createTournament, advance, record } from '../tournament/tournament.js';
export const DEFAULTS = {
  difficulty: 'normal',
  duration: 60,
  stadium: 'night',
  quality: 'high',
  motion: true,
  replays: true,
  music: 0.24,
  sfx: 0.65,
  muted: false,
  controls: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', kick: 'Space' },
};
const prefix = 'noggin-cup-v1-';
export function save(storage, key, value) {
  try {
    storage.setItem(prefix + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function read(storage, key) {
  try {
    return JSON.parse(storage.getItem(prefix + key));
  } catch {
    return null;
  }
}
function bindings(input) {
  const controls = { ...DEFAULTS.controls };
  const arrows = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump' };
  for (const k of Object.keys(controls)) {
    const value = input?.[k];
    if (
      typeof value === 'string' &&
      /^(Key[A-Z]|Digit[0-9]|Space|Arrow(Left|Right|Up|Down)|Shift(Left|Right))$/.test(value) &&
      (!arrows[value] || arrows[value] === k)
    )
      controls[k] = value;
  }
  if (new Set(Object.values(controls)).size !== 4) return { ...DEFAULTS.controls };
  return controls;
}
export function settings(storage) {
  const s = read(storage, 'settings') || {};
  return {
    ...DEFAULTS,
    ...Object.fromEntries(
      ['motion', 'replays', 'muted'].map((k) => [k, typeof s[k] === 'boolean' ? s[k] : DEFAULTS[k]]),
    ),
    difficulty: ['easy', 'normal', 'hard'].includes(s.difficulty) ? s.difficulty : DEFAULTS.difficulty,
    duration: [30, 60, 90, 120].includes(s.duration) ? s.duration : 60,
    stadium: ['day', 'sunset', 'night', 'rain', 'heat', 'final'].includes(s.stadium)
      ? s.stadium
      : 'night',
    quality: ['low', 'medium', 'high', 'ultra'].includes(s.quality) ? s.quality : 'high',
    music: Number.isFinite(s.music) ? Math.max(0, Math.min(1, s.music)) : 0.24,
    sfx: Number.isFinite(s.sfx) ? Math.max(0, Math.min(1, s.sfx)) : 0.65,
    controls: bindings(s.controls),
  };
}
export function loadTournament(storage) {
  const t = read(storage, 'tournament');
  if (
    !t ||
    t.version !== 1 ||
    typeof t.team !== 'string' ||
    !Object.hasOwn(TEAM, t.team) ||
    !Number.isSafeInteger(t.seed) ||
    !['groups', 'round16', 'quarter', 'semi', 'finals', 'complete'].includes(t.stage) ||
    !Array.isArray(t.lots) ||
    new Set(t.lots).size !== 32 ||
    t.lots.length !== 32 ||
    t.lots.some((id) => typeof id !== 'string' || !Object.hasOwn(TEAM, id)) ||
    !Array.isArray(t.fixtures) ||
    t.fixtures.length < 48 ||
    t.fixtures.length > 64
  )
    return null;
  if (
    t.fixtures.some(
      (f, i) =>
        !f ||
        f.id !== i + 1 ||
        !TEAM[f.home] ||
        !TEAM[f.away] ||
        f.home === f.away ||
        !(
          f.score === null ||
          (Array.isArray(f.score) &&
            f.score.length === 2 &&
            f.score.every((v) => Number.isInteger(v) && v >= 0 && v <= 999))
        ),
    )
  )
    return null;
  try {
    // The app resolves fixtures in sequence. A gap before a recorded match
    // would allow skipping the user's next fixture when restoring this stage.
    const firstPending = t.fixtures.findIndex((f) => !f.score);
    if (firstPending >= 0 && t.fixtures.slice(firstPending).some((f) => f.score)) return null;
    const rebuilt = createTournament(t.team, t.seed);
    rebuilt.lots = [...t.lots];
    for (let stage = 0; stage < 6; stage++) {
      for (const expected of rebuilt.fixtures.filter((f) => f.stage === rebuilt.stage)) {
        const actual = t.fixtures[expected.id - 1];
        if (!actual) return null;
        for (const key of ['id', 'home', 'away', 'stage', 'group', 'day', 'placement'])
          if (actual[key] !== expected[key]) return null;
        if (actual.score) record(rebuilt, expected.id, actual.score);
      }
      if (rebuilt.stage === t.stage) break;
      if (!advance(rebuilt)) return null;
    }
    if (
      rebuilt.stage !== t.stage ||
      rebuilt.fixtures.length !== t.fixtures.length ||
      rebuilt.champion !== t.champion ||
      rebuilt.third !== t.third
    )
      return null;
    return rebuilt;
  } catch {
    return null;
  }
}
export function records(storage) {
  const raw = read(storage, 'records');
  const data = { best: 0, wins: 0, losses: 0, draws: 0, clean: 0, longest: 0 };
  for (const key of Object.keys(data))
    if (Number.isSafeInteger(raw?.[key]) && raw[key] >= 0 && (key !== 'longest' || raw[key] <= 100))
      data[key] = raw[key];
  return data;
}
