import { Recorder, Playback } from './match/replay.js';
import './ui/styles/base.css';
import './ui/styles/cup.css';
import { hubMarkup } from './ui/cup.js';
import { assetURL } from './config/assets.js';
import { createGame } from './game/createGame.js';
import { TEAMS, TEAM, flag } from './data/teams.js';
import { Match } from './match/match.js';
import { FIELD } from './sim/world.js';
import { Keyboard } from './input/keyboard.js';
import { AudioService } from './audio/audio.js';
import { settings, save, records, loadTournament, DEFAULTS } from './persistence/save.js';
import { createTournament, nextMatch, record, STAGES } from './tournament/tournament.js';

const $ = (s) => document.querySelector(s);
const icon = {
  play: '<svg viewBox="0 0 24 24"><path d="m8 4 12 8-12 8z"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>',
  sound: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM17 8q6 4 0 8M20 4q9 8 0 16"/></svg>',
  muted: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM17 9l6 6m0-6-6 6"/></svg>',
  cup: `<img src="${assetURL('assets/images/ui/trophy.svg')}" alt=""/>`,
};
const img = (id) => `<img class="flag" src="${flag(id)}" alt="${TEAM[id].name} flag"/>`;
const labelKey = (key) => key.replace('Key', '').replace('Arrow', '').replace('Digit', '');
const options = (values, current) =>
  values
    .map((v) => {
      const [value, label] = Array.isArray(v) ? v : [v, v[0].toUpperCase() + v.slice(1)];
      return `<option value="${value}" ${String(current) === String(value) ? 'selected' : ''}>${label}</option>`;
    })
    .join('');
const portrait = (id) =>
  `<div class="portrait" style="--kit:${TEAM[id].color};--trim:${TEAM[id].trim}"><div class="portrait-shirt"><span>${TEAM[id].number}</span></div><img src="${assetURL('assets/images/players/head_' + String(TEAM[id].head + 1).padStart(2, '0') + '.svg')}" alt="Original ${TEAM[id].name} character"/></div>`;
let storage;
try {
  storage = window.localStorage;
} catch {
  storage = {
    getItem: () => null,
    setItem: () => {
      throw Error('Storage disabled');
    },
  };
}
const app = {
  settings: settings(storage),
  records: records(storage),
  home: 'bra',
  away: 'ger',
  screen: 'home',
  mode: 'single',
  match: null,
  fixture: null,
  tournament: loadTournament(storage),
  ready: false,
  accumulator: 0,
  modal: null,
  selection: 'home',
  hubTab: 'groups',
  group: 'A',
};
const audio = new AudioService(app.settings);
if (app.tournament) app.home = app.tournament.team;
if (app.home === app.away) app.away = 'bra';
const keyboard = new Keyboard(
  app.settings.controls,
  () => {
    if (app.modal) closeModal();
    else if (app.screen === 'match') togglePause();
  },
  () => app.screen === 'match' && !app.modal && !app.replay && !app.match?.paused,
);
function persist() {
  if (!save(storage, 'settings', app.settings)) toast('Settings cannot be saved in this browser.');
  audio.apply(app.settings);
  keyboard.controls = app.settings.controls;
}
function saveCup() {
  app.saved = save(storage, 'tournament', app.tournament);
  if (!app.saved) toast('Browser storage is full or disabled. This cup cannot be saved.');
}
function toast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  clearTimeout(app.toastTimer);
  app.toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 4000);
}
function setScreen(name) {
  app.rebinding = null;
  app.replay = null;
  if (name !== 'match') app.recorder = null;
  app.screen = name;
  document.body.classList.toggle('in-match', name === 'match');
  app.modal = null;
  $('#modal-root').innerHTML = '';
  keyboard.clear();
  app.accumulator = 0;
  $('#stage').className = name;
  document
    .querySelectorAll('.nav-item')
    .forEach((el) =>
      el.classList.toggle('active', el.dataset.action === (name === 'hub' ? 'tournament' : 'home')),
    );
  render();
  if (name === 'match' || name === 'hub') $('#stage').scrollIntoView({ block: 'nearest' });
}
function bottom() {
  const c = app.settings.controls;
  $('#below-stage').innerHTML = /* HTML */ `<div class="control-strip">
      <span class="micro-label">THE BASICS</span
      ><span><kbd>${labelKey(c.left)}</kbd><kbd>${labelKey(c.right)}</kbd> Move</span
      ><span><kbd>${labelKey(c.jump)}</kbd> Jump</span><span><kbd>${labelKey(c.kick)}</kbd> Kick</span
      ><span><kbd>ESC</kbd> Pause</span
      ><button class="text-button" data-action="help">All controls ↗</button>
    </div>
    <div class="feature-row">
      <div class="feature">
        <span class="feature-number">01</span>
        <div>
          <h3>One pitch. Two big personalities.</h3>
          <p>Quick matches. Wild bounces. Just one more game.</p>
        </div>
      </div>
      <button class="cup-teaser" data-action="tournament">
        <span class="teaser-icon">${icon.cup}</span
        ><span><b>THE ROAD TO GLORY</b><small>32 nations. 64 matches. Your World Cup.</small></span
        ><span class="teaser-arrow">↗</span>
      </button>
    </div>`;
}
function render() {
  if (!app.ready) return;
  app.hudKey = '';
  $('#sound-toggle').innerHTML = app.settings.muted ? icon.muted : icon.sound;
  const view = $('#ui-root');
  if (app.screen === 'home')
    view.innerHTML = /* HTML */ `<div class="home-scrim"></div>
      <div class="home-content">
        <div class="eyebrow"><span class="tiny-line"></span> ONE-ON-ONE ARCADE FOOTBALL</div>
        <h1>BIG HEADS.<br /><span>BIGGER GOALS.</span></h1>
        <p>
          Pick your nation and take on the world.<br />One-on-one football, from kickoff to the final.
        </p>
        <div class="home-actions">
          <button class="primary" data-action="single" aria-label="Quick match">
            ${icon.play} Quick match <span>↗</span></button
          ><button class="secondary" data-action="tournament">World Cup 2014 ${icon.arrow}</button>
        </div>
        <button class="challenge-link" data-action="challenge">
          <span>◎</span> Crossbar Challenge <small>60 SEC</small>
        </button>
      </div>
      <div class="stadium-label">
        <span class="live-dot"></span> ${{
          night: 'UNDER THE LIGHTS',
          day: 'DAYLIGHT',
          sunset: 'GOLDEN HOUR',
          rain: 'RAINY NIGHT',
          heat: 'SUMMER HEAT',
          final: 'GRAND FINAL',
        }[app.settings.stadium]} <small>RIO • NOGGIN ARENA</small>
      </div>
      <div class="demo-label">
        ${img(app.home)} ${TEAM[app.home].name} <span>VS</span> ${TEAM[app.away].name} ${img(app.away)}
      </div>
      <button class="fullscreen-button" data-action="fullscreen" aria-label="Fullscreen">⛶</button>`;
  if (app.screen === 'setup') renderSetup();
  if (app.screen === 'hub') renderHub();
  if (app.screen === 'match')
    view.innerHTML = /* HTML */ `<div class="match-top">
        <div class="match-label">
          <span class="live-dot"></span> ${app.fixture ? STAGES[app.fixture.stage] : 'EXHIBITION'}<small
            >${app.settings.difficulty.toUpperCase()} · ${app.match.duration} SECOND MATCH</small
          >
        </div>
        <div class="scoreboard">
          <div>${img(app.home)}<b>${app.home.toUpperCase()}</b><span class="you-label">YOU</span></div>
          <strong id="score-home">0</strong>
          <div class="clock">
            <span id="clock">${app.match.duration}</span><small id="clock-label">MATCH TIME</small>
          </div>
          <strong id="score-away">0</strong>
          <div><b>${app.away.toUpperCase()}</b>${img(app.away)}<span class="you-label">CPU</span></div>
        </div>
        <button class="icon-button" data-action="pause" aria-label="Pause match">Ⅱ</button>
      </div>
      <div class="match-banner" id="match-banner" aria-live="polite"></div>
      <div class="player-label left">${TEAM[app.home].name} <span>YOU</span></div>
      <div class="player-label right">${TEAM[app.away].name} <span>CPU</span></div>
      <button class="fullscreen-button" data-action="fullscreen" aria-label="Fullscreen">⛶</button>`;
  if (app.screen === 'match' && app.match.challenge) {
    $('.match-label').innerHTML =
      '<span class="live-dot"></span> CROSSBAR CHALLENGE<small>BEST · ' +
      app.records.best +
      ' PTS</small>';
    $('.scoreboard').classList.add('challenge-score');
    $('.scoreboard').firstElementChild.innerHTML = img(app.home) + '<b>PTS</b>';
    $('.scoreboard').lastElementChild.innerHTML = '<b>STREAK</b>';
    $('.player-label.right').remove();
    $('.player-label.left').className = 'challenge-tip';
    $('.challenge-tip').textContent =
      'Aim for the glowing bar  ·  Run into the kick for more range  ·  Tap ' +
      labelKey(app.settings.controls.kick) +
      ' per shot';
  }
  bottom();
}
function renderSetup() {
  const cup = app.mode === 'cup';
  $('#ui-root').innerHTML = /* HTML */ `<div class="screen-panel setup-panel">
    <div class="panel-heading">
      <div>
        <button class="back" data-action="home">← BACK TO THE CLUBHOUSE</button>
        <h2>${cup ? 'Pick your nation.' : 'Make it your match.'}</h2>
        <p>
          ${cup
            ? 'Seven matches from immortality. Your journey starts here.'
            : 'Choose your side, find a rival, and make some noise.'}
        </p>
      </div>
      <span class="step-label">${cup ? 'WORLD CUP / 2014' : 'QUICK MATCH / SETUP'}</span>
    </div>
    <div class="setup-layout">
      <div class="team-picker">
        <div class="selection-tabs">
          <button data-action="select-home" class="${app.selection === 'home' ? 'selected' : ''}">
            01 / YOUR NATION <b>${TEAM[app.home].name}</b></button
          >${cup
            ? ''
            : `<button data-action="select-away" class="${app.selection === 'away' ? 'selected' : ''}">02 / OPPONENT <b>${TEAM[app.away].name}</b></button>`}
        </div>
        <div class="team-grid" role="group" aria-label="National teams">
          ${TEAMS.map(
            (t) =>
              `<button class="team-tile ${t.id === app[app.selection] ? 'selected' : ''}" data-team="${t.id}" aria-pressed="${t.id === app[app.selection]}" title="${t.name}" aria-label="${t.name}" ${!cup && t.id === app[app.selection === 'home' ? 'away' : 'home'] ? 'disabled' : ''}>${img(t.id)}<span>${t.name}</span><small>${t.id.toUpperCase()}</small></button>`,
          ).join('')}
        </div>
      </div>
      <aside class="setup-summary">
        <div class="versus-portraits">
          ${portrait(app.home)}${cup
            ? `<img class="setup-trophy" src="${assetURL('assets/images/ui/trophy.svg')}" alt="Cup trophy"/>`
            : `<span>VS</span>${portrait(app.away)}`}
        </div>
        <h3>${TEAM[app.home].name}${cup ? '' : ` <span>vs</span> ${TEAM[app.away].name}`}</h3>
        <label
          >Difficulty<select data-setting="difficulty" aria-label="Difficulty">
            ${options(['easy', 'normal', 'hard'], app.settings.difficulty)}
          </select></label
        >
        <div class="field-pair">
          <label
            >Match length<select data-setting="duration" aria-label="Match length">
              ${options(
                [
                  [30, '30 seconds'],
                  [60, '60 seconds'],
                  [90, '90 seconds'],
                  [120, '120 seconds'],
                ],
                app.settings.duration,
              )}
            </select></label
          ><label
            >Stadium<select data-setting="stadium" aria-label="Stadium">
              ${environmentOptions()}
            </select></label
          >
        </div>
        <button
          class="primary wide"
          data-action="kickoff"
          aria-label="${cup ? 'Begin World Cup' : 'Kick off'}"
        >
          ${icon.play} ${cup ? 'Begin World Cup' : 'Kick off'} <span>→</span>
        </button>
        <p class="fine-print">
          ${cup
            ? '3 group matches · Top 2 qualify · Progress saved automatically'
            : 'You play on the left. Arrow keys work too.'}
        </p>
      </aside>
    </div>
  </div>`;
}
function environmentOptions() {
  return options(
    [
      ['night', 'Under the lights'],
      ['day', 'Daylight'],
      ['sunset', 'Golden hour'],
      ['rain', 'Rainy night'],
      ['heat', 'Summer heat'],
      ['final', 'Grand final'],
    ],
    app.settings.stadium,
  );
}
function showSetup(mode) {
  app.match = null;
  app.mode = mode;
  app.selection = 'home';
  app.fixture = null;
  if (app.home === app.away) app.away = TEAMS.find((t) => t.id !== app.home).id;
  setScreen('setup');
  audio.mode('menu');
}
function startMatch(fixture = null, challenge = false) {
  app.fixture = fixture;
  if (fixture) {
    app.home = app.tournament.team;
    app.away = fixture.home === app.home ? fixture.away : fixture.home;
  }
  app.match = new Match({
    challenge,
    duration: app.settings.duration,
    difficulty: app.settings.difficulty,
    knockout: fixture ? fixture.stage !== 'groups' : false,
    seed: fixture ? app.tournament.seed + fixture.id : Date.now() >>> 0,
  });
  app.recorded = false;
  app.recorder = new Recorder();
  setScreen('match');
  app.tick(0);
  audio.mode('match');
}
function saveRecords() {
  if (!save(storage, 'records', app.records))
    toast('Browser storage unavailable. Records are in memory for this session.');
}
function challengeResult() {
  const points = app.match.score[0],
    c = app.match.challenge;
  if (!app.recorded) {
    app.match.newBest = points > app.records.best;
    app.records.best = Math.max(points, app.records.best);
    app.recorded = true;
    saveRecords();
  }
  showModal(
    `<div class="result-topline">CROSSBAR CHALLENGE · TIME UP</div>
 <h2>${points} points</h2>
 <p>${c.hits} hits in ${c.attempts} attempts</p>
 <p>${app.match.newBest ? 'New personal best' : 'Personal best'} · ${app.records.best} pts</p>
 <button class="primary wide" data-action="challenge">Try again ${icon.arrow}</button>
 <button class="secondary wide" data-action="home">Back to clubhouse</button>`,
    'result',
  );
}
function performancePanel() {
  const { stats, score } = app.match,
    [a, b] = stats.teams,
    r = app.records;
  const rows = [
    ['shots', 'Shots'],
    ['target', 'On target'],
    ['headers', 'Headers'],
    ['saves', 'Saves'],
    ['bars', 'Crossbar hits'],
    ['longest', 'Longest goal · % of pitch'],
  ];
  const awards = stats.awards(score);
  return `<div class="stats-table">${rows.map(([key, label]) => `<div><b>${a[key]}</b>${label}<b>${b[key]}</b></div>`).join('')}</div>
 ${awards.length ? `<div class="awards">${awards.map((name) => `<span>★ ${name}</span>`).join('')}</div>` : ''}
 <div class="record-line">Your record · ${r.wins}W ${r.draws}D ${r.losses}L · ${r.clean} clean sheets · Best distance ${r.longest}%</div>`;
}
function finishMatch() {
  if (app.match.challenge) return challengeResult();
  const [a, b] = app.match.score;
  if (!app.recorded && app.fixture) {
    record(app.tournament, app.fixture.id, app.fixture.home === app.home ? [a, b] : [b, a]);
    saveCup();
  }
  if (!app.recorded) {
    app.match.stats.record(app.records, app.match.score);
    saveRecords();
  }
  const won = a > b;
  if (!app.recorded && won && !app.match.golden) audio.play('goalCheer');
  app.recorded = true;
  showModal(
    /* HTML */ `<div class="result-topline">FULL TIME ${app.match.golden ? '· GOLDEN GOAL' : ''}</div>
      <h2>${won ? 'That’s how it’s done.' : a === b ? 'Honours even.' : 'The next one is yours.'}</h2>
      <div class="result-score">
        <div>${img(app.home)}<b>${TEAM[app.home].name}</b></div>
        <strong>${a}<span>:</span>${b}</strong>
        <div>${img(app.away)}<b>${TEAM[app.away].name}</b></div>
      </div>
      ${performancePanel()}
      ${app.settings.replays && app.recorder.last
        ? '<button class="text-button" data-action="replay">↻ Watch last goal</button>'
        : ''}<button class="primary wide" data-action="${app.fixture ? 'hub' : 'rematch'}">
        ${app.fixture ? 'Continue World Cup' : 'Play again'} ${icon.arrow}</button
      ><button class="secondary wide" data-action="home">Back to clubhouse</button>`,
    'result',
  );
}
app.tick = (dt) => {
  if (app.replay) {
    if (app.replay.advance(dt)) stopReplay();
    return;
  }
  if (app.screen !== 'match' || !app.match || app.match.paused || app.recorded) return;
  app.accumulator += dt;
  while (app.accumulator >= FIELD.step) {
    const events = app.match.step(keyboard.intent());
    for (const e of events) {
      if (e.type === 'whistleEnd' && app.match.score[0] < app.match.score[1]) audio.play('defeat');
      else audio.event(e);
    }
    app.accumulator -= FIELD.step;
    if (!app.match.challenge && app.settings.replays && app.recorder.capture(app.match, events)) {
      startReplay();
      return;
    }
  }
  const m = app.match;
  const hudKey = [
    m.phase,
    m.score[0],
    m.score[1],
    Math.ceil(m.remaining),
    Math.ceil(m.phaseTime),
    m.golden,
    m.challenge?.feedback,
  ].join(':');
  if (app.hudKey !== hudKey) {
    app.hudKey = hudKey;
    $('#score-home').textContent = m.score[0];
    $('#score-away').textContent = m.challenge?.combo ?? m.score[1];
    $('#clock').textContent = m.golden
      ? '∞'
      : `${Math.floor(Math.ceil(m.remaining) / 60)}:${String(Math.ceil(m.remaining) % 60).padStart(2, '0')}`;
    $('#clock-label').textContent = m.golden ? 'GOLDEN GOAL' : 'MATCH TIME';
    const banner = $('#match-banner');
    if (m.challenge && m.phase === 'playing')
      banner.innerHTML = m.challenge.feedback
        ? `<span class="challenge-feedback">${m.challenge.feedback}</span>`
        : '';
    else if (m.phase === 'intro')
      banner.innerHTML = /* HTML */ `<span>GET READY</span
        ><strong>${Math.max(1, Math.ceil(m.phaseTime))}</strong
        ><small
          >${m.challenge
            ? 'HIT THE RIGHT CROSSBAR'
            : TEAM[app.home].name + ' vs ' + TEAM[app.away].name}</small
        >`;
    else if (m.phase === 'goal')
      banner.innerHTML = /* HTML */ `<span
          >${TEAM[m.lastScorer === 0 ? app.home : app.away].name.toUpperCase()}</span
        ><strong class="goal-word">GOOOAL!</strong
        ><small>${m.lastScorer === 0 ? 'THAT ONE’S YOURS.' : 'TIME FOR A COMEBACK.'}</small>`;
    else banner.innerHTML = '';
  }
  if (m.phase === 'finished' && !app.recorded) finishMatch();
};
function showModal(content, type = 'generic') {
  keyboard.clear();
  if (app.replay) {
    app.replay = null;
    app.hudKey = '';
    $('.replay-close')?.remove();
    $('#match-banner').innerHTML = '';
  }
  app.rebinding = null;
  app.modal = type;
  $('#modal-root').innerHTML = /* HTML */ `<div class="modal-backdrop">
    <section class="modal ${type}" role="dialog" aria-modal="true" aria-label="${type}">
      ${content}
    </section>
  </div>`;
  queueMicrotask(() => $('#modal-root button')?.focus());
}
function closeModal() {
  if (app.modal === 'pause') {
    togglePause();
    return;
  }
  if (app.modal === 'result') return;
  app.modal = null;
  app.rebinding = null;
  $('#modal-root').innerHTML = '';
  if (app.screen === 'match' && app.match?.phase === 'finished') finishMatch();
  else if (app.screen === 'match' && app.match?.paused) showPause();
  else render();
  bottom();
}
function showPause() {
  showModal(
    /* HTML */ `<div class="eyebrow">TAKE A BREATHER</div>
      <h2>Half-time energy.</h2>
      <p>Your match is paused. The pitch can wait.</p>
      <button class="primary wide" data-action="resume">${icon.play} Back to the pitch</button
      ><button class="secondary wide" data-action="settings">Match settings</button
      ><button class="secondary wide" data-action="restart">Restart match</button
      ><button class="text-button wide" data-action="${app.fixture ? 'hub' : 'home'}">
        Leave match
      </button>`,
    'pause',
  );
}
function togglePause() {
  if (app.replay) {
    stopReplay();
    return;
  }
  if (app.screen !== 'match' || app.match.phase === 'finished') return;
  app.match.paused = !app.match.paused;
  keyboard.clear();
  app.accumulator = 0;
  if (app.match.paused) showPause();
  else {
    app.modal = null;
    $('#modal-root').innerHTML = '';
  }
}
function startReplay() {
  if (!app.recorder?.last || !app.settings.replays) return;
  keyboard.clear();
  app.modal = null;
  $('#modal-root').innerHTML = '';
  app.replay = new Playback(app.recorder.last);
  $('#match-banner').innerHTML = '<span class="replay-badge">● &nbsp; INSTANT REPLAY</span>';
  $('#ui-root').insertAdjacentHTML(
    'beforeend',
    '<button class="replay-close secondary" data-action="stop-replay">' +
      (app.recorded ? 'Back to result →' : 'Skip replay →') +
      '</button>',
  );
}
function stopReplay() {
  if (!app.replay) return;
  app.replay = null;
  keyboard.clear();
  app.hudKey = '';
  $('.replay-close')?.remove();
  $('#match-banner').innerHTML = '';
  if (app.recorded) finishMatch();
}
function openSettings() {
  if (app.screen === 'match' && app.match.phase !== 'finished') app.match.paused = true;
  showModal(
    /* HTML */ `<button class="modal-close" data-action="close" aria-label="Close settings">×</button>
      <div class="eyebrow">YOUR GAME, YOUR WAY</div>
      <h2>Settings</h2>
      <div class="settings-grid">
        <label
          >Graphics quality<select data-setting="quality">
            ${options(['low', 'medium', 'high', 'ultra'], app.settings.quality)}
          </select></label
        ><label
          >Stadium<select data-setting="stadium">
            ${environmentOptions()}
          </select></label
        ><label
          >Music <output id="music-value">${Math.round(app.settings.music * 100)}%</output
          ><input
            type="range"
            min="0"
            max="1"
            step=".01"
            data-setting="music"
            value="${app.settings.music}" /></label
        ><label
          >Sound effects <output id="sfx-value">${Math.round(app.settings.sfx * 100)}%</output
          ><input type="range" min="0" max="1" step=".01" data-setting="sfx" value="${app.settings.sfx}"
        /></label>
      </div>
      <label class="check-label"
        ><input type="checkbox" data-setting="motion" ${app.settings.motion ? 'checked' : ''} /> Ball
        motion trails</label
      ><label class="check-label"
        ><input type="checkbox" data-setting="muted" ${app.settings.muted ? 'checked' : ''} /> Mute all
        audio</label
      >
      <label class="check-label"
        ><input type="checkbox" data-setting="replays" ${app.settings.replays ? 'checked' : ''} /> Goal
        replays</label
      >
      <h3>Keyboard controls</h3>
      <p class="fine-print">Select a control, then press a key. Arrow keys are always available.</p>
      <div class="rebind-grid">
        ${Object.entries(app.settings.controls)
          .map(
            ([action, key]) =>
              `<button class="rebind" data-rebind="${action}"><span>${action}</span><kbd>${labelKey(key)}</kbd></button>`,
          )
          .join('')}
      </div>
      <button class="text-button" data-action="reset-controls">Reset controls</button>
      <p class="fine-print">
        Changes save automatically. Low reduces effects; Ultra adds denser weather.
      </p>
      <button class="primary wide" data-action="close">Done ${icon.arrow}</button>`,
    'settings',
  );
}
function showHelp() {
  if (app.screen === 'match') app.match.paused = true;
  showModal(
    /* HTML */ `<button class="modal-close" data-action="close" aria-label="Close instructions">
        ×
      </button>
      <div class="eyebrow">A LITTLE HEAD START</div>
      <h2>Play with your head.</h2>
      <div class="help-row">
        <b>01</b>
        <div>
          <h3>Find your feet</h3>
          <p>
            Move with ${labelKey(app.settings.controls.left)} / ${labelKey(app.settings.controls.right)}
            or the arrow keys. Follow the green arrow above your player. Start on the left and score in
            the right goal.
          </p>
        </div>
      </div>
      <div class="help-row">
        <b>02</b>
        <div>
          <h3>Rise to the occasion</h3>
          <p>
            Tap ${labelKey(app.settings.controls.jump)} or ↑ to jump. Meet the ball with your head to
            send it flying. Release before jumping again.
          </p>
        </div>
      </div>
      <div class="help-row">
        <b>03</b>
        <div>
          <h3>Make it count</h3>
          <p>
            Press ${labelKey(app.settings.controls.kick)} to kick in the direction you face. A well-timed
            jump and kick can beat any keeper.
          </p>
        </div>
      </div>
      <p class="help-note">
        World Cup: 3 points for a win, 1 for a draw. The top two qualify. Tied knockout matches continue
        to a golden goal.
      </p>
      <button class="primary wide" data-action="close">Got it. Let’s play. ${icon.arrow}</button>`,
    'help',
  );
}
function renderHub() {
  const t = app.tournament,
    champion = t.champion;
  const active = document.activeElement?.dataset;
  $('#ui-root').innerHTML = hubMarkup(app, app.nextFixture, icon.play);
  const focus = active?.group
    ? '[data-group="' + app.group + '"]'
    : active?.tab
      ? '[data-tab="' + app.hubTab + '"]'
      : null;
  if (focus) $(focus)?.focus({ preventScroll: true });
  const scroll = $('.hub-scroll');
  const target = scroll.querySelector('.upcoming') || scroll.querySelector('[data-match="64"]');
  if (target) {
    const box = target.getBoundingClientRect(),
      region = scroll.getBoundingClientRect();
    if (box.bottom > region.bottom || box.top < region.top)
      scroll.scrollTop += box.top - region.top - (region.height - box.height) / 2;
    if (box.right > region.right) scroll.scrollLeft += box.right - region.right + 12;
  }
  if (champion && !app.celebrated) {
    app.celebrated = true;
    if (champion === t.team) {
      audio.mode('champion');
      const celebration = document.createElement('div');
      celebration.className = 'celebration';
      celebration.setAttribute('aria-hidden', 'true');
      celebration.innerHTML = Array.from(
        { length: 32 },
        (_, i) =>
          '<i style="left:' + ((i * 47) % 100) + '%;animation-delay:' + (i % 17) * 0.11 + 's"></i>',
      ).join('');
      $('.hub-panel').append(celebration);
    }
  }
}
function hub() {
  if (!app.tournament) {
    showSetup('cup');
    return;
  }
  app.match = null;
  app.fixture = null;
  app.group = TEAM[app.tournament.team].group;
  app.nextFixture = nextMatch(app.tournament);
  saveCup();
  app.hubTab = app.tournament.stage === 'groups' ? 'groups' : 'bracket';
  audio.mode('menu');
  setScreen('hub');
}
function newCup() {
  if (app.tournament && !app.tournament.champion) {
    showModal(
      /* HTML */ `<h2>A fresh start?</h2>
        <p>
          This replaces your saved ${TEAM[app.tournament.team].name} tournament. Your current progress
          will be lost.
        </p>
        <button class="primary wide" data-action="confirm-new-cup">Choose a new nation</button
        ><button class="secondary wide" data-action="close">Keep playing</button>`,
      'confirm',
    );
  } else showSetup('cup');
}
function credits() {
  if (app.screen === 'match') app.match.paused = true;
  showModal(
    /* HTML */ `<button class="modal-close" data-action="close" aria-label="Close credits">×</button>
      <div class="eyebrow">THE TEAM BEHIND THE TEAM</div>
      <h2>Made for the game.</h2>
      <p>
        Original characters, stadium artwork and game design. An independent arcade football game
        inspired by the big-head football genre.
      </p>
      <div class="credits-list">
        <b>Flags</b><span>flag-icons · Panayiotis Lipiridis & contributors · MIT</span><b>Typography</b
        ><span>Nunito · The Nunito Project Authors<br />Lilita One · Juan Montoreano · SIL OFL</span
        ><b>Music</b
        ><span>Happy Adventure — TinyWorlds<br />Just a random fanfare — Spring Spring · CC0</span
        ><b>Sound</b
        ><span
          >Kenney, bittermelonheart, musita182, CoolGuy198, Anthousai, Rosa-Orenes256, SpliceSound,
          FoolBoyMedia, Vogyik · CC0</span
        ><b>Engine</b><span>Phaser · Howler · Vite · Open source</span>
      </div>
      <p class="fine-print">
        No affiliation with FIFA or national football associations. No real player likenesses. Full
        sources and license texts are included in the project.
      </p>
      <button class="primary wide" data-action="close">Back to the game</button>`,
    'credits',
  );
}
const actions = {
  replay: startReplay,
  'stop-replay': stopReplay,
  home: () => {
    app.match = null;
    app.fixture = null;
    setScreen('home');
    audio.mode('menu');
  },
  single: () => showSetup('single'),
  tournament: () => (app.tournament ? hub() : showSetup('cup')),
  'select-home': () => {
    app.selection = 'home';
    renderSetup();
  },
  'select-away': () => {
    app.selection = 'away';
    renderSetup();
  },
  kickoff: () => {
    if (app.mode === 'cup') {
      app.tournament = createTournament(app.home);
      app.group = TEAM[app.home].group;
      app.celebrated = false;
      hub();
    } else startMatch();
  },
  pause: togglePause,
  resume: togglePause,
  challenge: () => startMatch(null, true),
  restart: () => startMatch(app.fixture, !!app.match.challenge),
  rematch: () => startMatch(),
  settings: openSettings,
  help: showHelp,
  credits,
  close: closeModal,
  hub,
  'play-fixture': () => {
    const f = app.nextFixture;
    if (f) startMatch(f);
  },
  'new-cup': newCup,
  'confirm-new-cup': () => showSetup('cup'),
  mute: () => {
    app.settings.muted = !app.settings.muted;
    persist();
    $('#sound-toggle').innerHTML = app.settings.muted ? icon.muted : icon.sound;
  },
  'reset-controls': () => {
    app.settings.controls = { ...DEFAULTS.controls };
    persist();
    openSettings();
  },
  fullscreen: async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await $('#stage').requestFullscreen();
    } catch {
      toast('Fullscreen is not available in this browser.');
    }
  },
};
document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  audio.unlock();
  audio.play('uiSelect');
  if (app.rebinding) {
    const label = $('[data-rebind="' + app.rebinding + '"] kbd');
    if (label) label.textContent = labelKey(app.settings.controls[app.rebinding]);
    app.rebinding = null;
  }
  if (button.dataset.action) {
    actions[button.dataset.action]?.();
    return;
  }
  if (button.dataset.team) {
    app[app.selection] = button.dataset.team;
    renderSetup();
  }
  if (button.dataset.tab) {
    app.hubTab = button.dataset.tab;
    renderHub();
  }
  if (button.dataset.group) {
    app.group = button.dataset.group;
    renderHub();
  }
  if (button.dataset.rebind) {
    app.rebinding = button.dataset.rebind;
    button.querySelector('kbd').textContent = 'Press key…';
  }
});
document.addEventListener(
  'keydown',
  (e) => {
    if (app.rebinding) {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        app.rebinding = null;
        openSettings();
        return;
      }
      if (!/^(Key[A-Z]|Digit[0-9]|Space|Arrow(Left|Right|Up|Down)|Shift(Left|Right))$/.test(e.code)) {
        toast('Use a letter, number, arrow, Space or Shift.');
        return;
      }
      const fixed = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump' };
      if (fixed[e.code] && fixed[e.code] !== app.rebinding) {
        toast('That arrow is reserved for ' + fixed[e.code] + '.');
        return;
      }
      if (Object.entries(app.settings.controls).some(([k, v]) => k !== app.rebinding && v === e.code)) {
        toast('That key is already assigned.');
        return;
      }
      app.settings.controls[app.rebinding] = e.code;
      app.rebinding = null;
      persist();
      openSettings();
    }
    if (e.key === 'Tab' && app.modal) {
      const nodes = [...$('#modal-root').querySelectorAll('button,input,select')].filter(
          (el) => !el.disabled,
        ),
        first = nodes[0],
        last = nodes.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  },
  true,
);
document.addEventListener('input', (e) => {
  const key = e.target.dataset.setting;
  if (!key) return;
  app.settings[key] =
    e.target.type === 'checkbox'
      ? e.target.checked
      : ['music', 'sfx', 'duration'].includes(key)
        ? Number(e.target.value)
        : e.target.value;
  if (key === 'replays' && !app.settings.replays && app.recorder) app.recorder = new Recorder();
  persist();
  if ($(`#${key}-value`)) $(`#${key}-value`).textContent = `${Math.round(app.settings[key] * 100)}%`;
  $('#sound-toggle').innerHTML = app.settings.muted ? icon.muted : icon.sound;
});
window.addEventListener('blur', () => {
  if (app.screen === 'match' && app.match && !app.match.paused && app.match.phase !== 'finished') {
    app.match.paused = true;
    app.accumulator = 0;
    showPause();
  }
});
document.addEventListener('visibilitychange', () => {
  if (
    document.hidden &&
    app.screen === 'match' &&
    app.match &&
    !app.match.paused &&
    app.match.phase !== 'finished'
  ) {
    app.match.paused = true;
    app.accumulator = 0;
    showPause();
  }
});
app.loadError = (key) => toast('Could not load ' + key + '. Reopen the game to retry.');
app.onReady = () => setScreen('home');
app.game = createGame('game-root', app);
if (import.meta.env.DEV) window.__NOGGIN__ = { app, startMatch, render, saveCup, audio };
