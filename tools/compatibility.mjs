// Pass the root of an extracted prior source release with its src/ directory.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadTournament, settings } from '../src/persistence/save.js';
if (!process.argv[2]) throw Error('Provide the previous project directory');
const previous = (path) => import(pathToFileURL(resolve(process.argv[2], 'src', path)).href);
const { createTournament, nextMatch, record } = await previous('tournament/tournament.js');
const { TEAM } = await previous('data/teams.js');
const { save, DEFAULTS } = await previous('persistence/save.js');
const values = new Map();
const storage = { getItem: (k) => values.get(k), setItem: (k, v) => values.set(k, v) };
assert.ok(save(storage, 'settings', DEFAULTS));
assert.deepEqual(settings(storage), DEFAULTS);
let n = 0;
for (const [index, id] of Object.keys(TEAM).entries()) {
  const cup = createTournament(id, 2014 + index);
  function check() {
    assert.ok(save(storage, 'tournament', cup));
    assert.deepEqual(loadTournament(storage), cup);
    n++;
  }
  check();
  for (let i = 0; i < 7; i++) {
    const fixture = nextMatch(cup);
    check();
    record(cup, fixture.id, fixture.home === id ? [2, 0] : [0, 2]);
    check();
  }
  assert.equal(nextMatch(cup), null);
  assert.equal(cup.champion, id);
  check();
}
console.log('Restored ' + n + ' previous-release checkpoints and default settings.');
