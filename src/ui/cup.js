import { TEAM, GROUPS, flag } from '../data/teams.js';
import { standings, STAGES, winner, loser } from '../tournament/tournament.js';
import { assetURL } from '../config/assets.js';

const crest = (id) => `<img class="flag" src="${flag(id)}" alt=""/>`;
const trophy = `<img class="hub-trophy" src="${assetURL('assets/images/ui/trophy.svg')}" alt="World Cup trophy"/>`;
const stageName = (f) =>
  f.placement
    ? 'Third-place playoff'
    : f.id === 64
      ? 'Final'
      : f.stage === 'groups'
        ? 'Group ' + f.group + ' · Matchday ' + (f.day + 1)
        : STAGES[f.stage];
const opponent = (f, id) => (f.home === id ? f.away : f.home);
const involves = (m, id) => m.home === id || m.away === id;
function nextPanel(t, f, settings, play) {
  const team = t.team,
    champ = t.champion;
  const played = t.fixtures.filter((m) => m.score && involves(m, team));
  const last = played.at(-1);
  if (champ) {
    const outcome =
      champ === team
        ? 'You are the champion'
        : t.third === team
          ? 'Third place'
          : last.placement
            ? 'Fourth place'
            : last.id === 64
              ? 'Runner-up'
              : 'Eliminated in the ' + STAGES[last.stage].toLowerCase();
    return `<section class="next-match crowned">
 <div class="gold-cup">${trophy}</div>
 <div><div class="cup-kicker">World champions · 2014</div>
 <h2>${crest(champ)}${TEAM[champ].name} take the crown.</h2>
 <p>${TEAM[team].name} · ${outcome}</p></div>
 <div class="match-action"><button class="primary" data-action="new-cup">A new journey <span>↗</span></button>
 <small>Third place · ${TEAM[t.third].name}</small></div></section>`;
  }
  const rival = opponent(f, team);
  return `<section class="next-match">
 <div class="duel">
 <div class="cup-kicker">Up next <i></i> ${stageName(f)}</div>
 <h2><span>${crest(team)}${TEAM[team].name}</span><em>VS</em><span>${crest(rival)}${TEAM[rival].name}</span></h2>
 <div class="cup-path" aria-label="Your tournament progress">${[
   'Groups',
   'Round of 16',
   'Quarter-finals',
   'Semi-finals',
   f.placement ? 'Playoff' : 'Final',
 ]
   .map((round, i) => {
     const stage = ['groups', 'round16', 'quarter', 'semi', 'finals'].indexOf(f.stage);
     return `<span class="${stage === i ? 'current' : stage > i ? 'past' : ''}">${stage > i ? '✓ ' : ''}${round}</span>`;
   })
   .join('')}</div>
 </div>
 <div class="match-action"><button class="primary" data-action="play-fixture">${play} Play match</button>
 <small>${settings.duration} seconds · ${settings.difficulty}</small></div></section>`;
}
function groupTable(t, group) {
  const rows = standings(t, group);
  const complete = rows.every((r) => r.p === 3);
  const columns = {
    P: 'Played',
    W: 'Wins',
    D: 'Draws',
    L: 'Losses',
    GF: 'Goals for',
    GA: 'Goals against',
    GD: 'Goal difference',
    PTS: 'Points',
  };
  return `<div class="group-tabs"><strong>GROUP ${group}</strong><div>${Object.keys(GROUPS)
    .map(
      (g) =>
        `<button data-group="${g}" aria-label="Group ${g}" aria-pressed="${g === group}">${g}</button>`,
    )
    .join('')}</div></div>
 <div class="standings-wrap" tabindex="0" role="region" aria-label="Standings">
 <table><caption>GROUP ${group}</caption><thead><tr><th scope="col">#</th><th scope="col">Nation</th>${Object.entries(
   columns,
 )
   .map(([key, label]) => `<th scope="col" title="${label}">${key}</th>`)
   .join('')}</tr></thead>
 <tbody>${rows
   .map(
     (
       r,
       i,
     ) => `<tr class="${r.id === t.team ? 'your-team ' : ''}${i < 2 ? 'qualify' : complete ? 'out' : ''}">
 <td>${i + 1}</td><th scope="row"><div>${crest(r.id)}${TEAM[r.id].name}${r.id === t.team ? '<small>You</small>' : ''}${complete ? `<span class="result-state">${i < 2 ? 'Qualified' : 'Out'}</span>` : ''}</div></th>
 ${[r.p, r.w, r.d, r.l, r.gf, r.ga, r.gd > 0 ? '+' + r.gd : r.gd, r.pts].map((value) => `<td>${value}</td>`).join('')}</tr>`,
   )
   .join('')}</tbody></table></div>
 <div class="table-note"><span>${complete ? 'Through to the round of 16' : 'Top two qualify'}</span><span>Ranked by points, goal difference, goals, head-to-head, then lots</span></div>`;
}
function sideRow(id, name, goals, team, won, champ) {
  return `<div class="side-row ${id === team ? 'mine' : ''} ${won === false ? 'lost' : ''} ${champ && champ === id ? 'gold' : ''}">
 ${id ? crest(id) : '<i></i>'}<span>${id ? TEAM[id].name : name}</span><b>${goals ?? '–'}</b></div>`;
}
function pairing(t, id, placeholders, next) {
  const f = t.fixtures[id - 1];
  const pairs = placeholders
    .map(([team, name], i) => {
      const code = (i ? f?.away : f?.home) ?? team;
      return sideRow(
        code,
        name,
        f?.score?.[i],
        t.team,
        f?.score ? winner(f) === code : null,
        id === 64 ? t.champion : null,
      );
    })
    .join('');
  return `<div class="pairing ${id === next ? 'upcoming' : ''}" data-match="${id}">${pairs}</div>`;
}
function bracket(t, next) {
  // Ordered by the two fixtures feeding each quarter-final, not by date.
  const stages = [[49, 50, 53, 54, 51, 52, 55, 56], [57, 58, 59, 60], [61, 62], [64]];
  const groups = ['A1 B2', 'C1 D2', 'B1 A2', 'D1 C2', 'E1 F2', 'G1 H2', 'F1 E2', 'H1 G2'];
  const from = (id, third = false) => {
    const match = t.fixtures[id - 1];
    return [
      match?.score ? (third ? loser : winner)(match) : null,
      (third ? 'Loser' : 'Winner') + ' of match ' + id,
    ];
  };
  const slot = (key) => {
    const rows = standings(t, key[0]);
    return [
      rows.every((r) => r.p === 3) ? rows[Number(key[1]) - 1].id : null,
      'Group ' + key[0] + (key[1] === '1' ? ' winner' : ' runner-up'),
    ];
  };
  return `<div class="bracket" aria-label="Knockout bracket">${stages
    .map(
      (ids, i) => `
 <section class="bracket-column"><h4>${['Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'][i]}</h4>
 <div class="round-grid" style="--units:${2 ** i}">${ids
   .map((id, j) => {
     const entrants = i
       ? [from(stages[i - 1][j * 2]), from(stages[i - 1][j * 2 + 1])]
       : groups[id - 49].split(' ').map(slot);
     return `<div class="match-slot">${pairing(t, id, entrants, next)}</div>`;
   })
   .join(
     '',
   )}${i === 3 ? `<div class="third-place"><h4>Third-place playoff</h4>${pairing(t, 63, [from(61, true), from(62, true)], next)}</div>` : ''}</div></section>`,
    )
    .join('')}</div>`;
}
function fixtures(t, next) {
  return `<div class="fixture-list">${t.fixtures
    .map(
      (
        m,
      ) => `<section class="fixture ${involves(m, t.team) ? 'human-fixture' : ''} ${next === m.id ? 'upcoming' : ''}" data-match="${m.id}"><small>#${m.id} &nbsp; ${stageName(m)}</small>
 ${[m.home, m.away].map((id, i) => sideRow(id, '', m.score?.[i], t.team, m.score && m.score[0] !== m.score[1] ? winner(m) === id : null, null)).join('')}</section>`,
    )
    .join('')}</div>`;
}
export function hubMarkup(app, fixture, play) {
  const { tournament: t, group, hubTab: tab } = app;
  const tabs = { groups: 'Group standings', fixtures: 'Fixtures', bracket: 'Knockout bracket' };
  const done = t.fixtures.filter((m) => m.score).length;
  return `<div class="screen-panel hub-panel" data-view="${tab}">
 <div class="cup-header"><button data-action="home">← Clubhouse</button>
 <strong>${trophy} World Cup <span>2014</span></strong>
 <span>${done} / 64 played</span></div>
 ${nextPanel(t, fixture, app.settings, play)}
 <div class="hub-tabs">${Object.entries(tabs)
   .map(([id, label]) => `<button data-tab="${id}" aria-pressed="${tab === id}">${label}</button>`)
   .join('')}
 <span>${crest(t.team)}${TEAM[t.team].name}</span></div>
 <div class="hub-scroll" role="region" tabindex="0" aria-label="${tabs[tab]}">
 ${tab === 'groups' ? groupTable(t, group) : tab === 'fixtures' ? fixtures(t, fixture?.id) : bracket(t, fixture?.id)}
 </div>
 <div class="cup-footer"><span>${app.saved ? '✓ Progress saved' : 'Progress is temporary'}</span>${!t.champion ? '<button data-action="new-cup">Restart tournament</button>' : '<span>Tournament complete</span>'}</div>
 </div>`;
}
