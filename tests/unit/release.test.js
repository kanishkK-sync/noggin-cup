import { it, expect } from 'vitest';
import { AIController } from '../../src/ai/controller.js';
import { createWorld, FIELD, stepWorld, NONE } from '../../src/sim/world.js';
import { createTournament } from '../../src/tournament/tournament.js';
import { save, loadTournament } from '../../src/persistence/save.js';

it('rejects team and lot identifiers that only match after coercion', () => {
  const cup = createTournament('bra', 1998);
  const read = (t) => loadTournament({ getItem: () => JSON.stringify(t) });
  expect(read({ ...cup, team: [cup.team] })).toBeNull();
  cup.lots[0] = [cup.lots[0]];
  expect(read(cup)).toBeNull();
});
it('keeps the last valid checkpoint when a replacement write fails', () => {
  const cup = createTournament('jpn', 2014);
  const storage = {
    getItem: (key) => storage[key],
    setItem: (key, value) => {
      storage[key] = value;
    },
  };
  expect(save(storage, 'tournament', cup)).toBe(true);
  storage.setItem = () => {
    throw Error('quota');
  };
  expect(save(storage, 'tournament', createTournament('bra', 2015))).toBe(false);
  expect(loadTournament(storage)).toEqual(cup);
});
it('makes progressively more frequent decisions without allowing the controller to alter physics', () => {
  const rates = ['easy', 'normal', 'hard'].map((level) => {
    const w = createWorld(),
      ai = new AIController(level, 1, 311);
    let choices = 0;
    for (let i = 0; i < 240; i++) {
      const before = structuredClone(w),
        prior = ai.next;
      const input = ai.update(w, FIELD.step);
      if (prior !== ai.next) choices++;
      expect(w).toEqual(before);
      expect([-1, 0, 1]).toContain(input.move);
      stepWorld(w, [NONE, input]);
    }
    return choices;
  });
  expect(rates[0]).toBeLessThan(rates[1]);
  expect(rates[1]).toBeLessThan(rates[2]);
});
