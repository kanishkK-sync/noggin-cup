# Architecture

## Runtime

The project uses Phaser 3.90.0, Howler 2.2.4, Vite 8.3.7, Vitest 5.1.2 and Playwright 1.64.1. `npm ls --depth=0`, successful builds, and executed tests verify availability in this workspace. The 1.2.0 release updates the Vite development server to a patched version. Runtime dependencies are unchanged. Node 24.22.1 was used.

The app uses a GPU sprite/graphics renderer with a Canvas fallback and native HTML/CSS menus. The 1472 × 828 simulation maps uniformly onto a 1280 × 720 side view, independent of viewport size. Canvas-generated stadium backgrounds are uploaded only when environment or quality changes. SVG heads, boots and balls become GPU textures; procedural limbs, nets and particles animate separately.

## Modules

| Module | Responsibility |
|---|---|
| `src/main.js` | Application screens, match flow, HUD, replay controls, routing and UI actions |
| `src/data/teams.js` | 32 nations, 2014 groups, kits and character assignments |
| `src/sim/world.js` | Fixed-step movement, player and boot geometry, contact resolution and scoring |
| `src/sim/flight.js` | Free flight, gravity, friction, post, roof and net responses |
| `src/match/match.js` | Intro, playing, goal, golden-goal and full-time transitions; clock and scores |
| `src/ai/controller.js` | Seeded reaction intervals, trajectory prediction, positioning, jump/kick intents |
| `src/tournament/tournament.js` | Fixtures, tables, tie breakers, qualification, bracket, simulated results |
| `src/ui/cup.js`, `src/ui/styles/cup.css` | Tournament overview, standings, draw, fixtures and final places |
| `src/input/keyboard.js` | Input state and focus-loss cleanup |
| `src/persistence/save.js` | Settings normalization, versioned tournament saves, canonical bracket validation |
| `src/audio/audio.js` | Lazy Howler sounds, browser unlock, volume/mute and event routing |
| `src/game/createGame.js` | Phaser scene, player animation, goals, effects, quality and adaptive resolution |
| `src/game/stadium.js` | Original deterministic layered stadium artwork |
| `src/config/assets.js` | Local asset manifest |
| `tools/create-art.mjs` | Reproducible original SVG art |
| `tests/unit`, `tests/e2e` | Pure rules tests and Chromium, Firefox and WebKit integration tests |

ESLint prevents simulation, match, AI and tournament modules from importing Phaser, Howler, the UI or DOM globals. Physics never reads quality, weather, replay or audio state.

## Physics and match rules

A 120 Hz accumulator advances four ball microsteps per tick. The integrator in `src/sim/flight.js` handles drag, gravity, progressive restitution, rolling drag, spin, frame contacts and crossing. Component limits are 880 and 835 units per second. The ball radius is 17. Gravity is 920 units per second squared. A standing kick starts at 750 horizontally and 555 upward. A small share of run speed transfers on impact.

The ground is at 744. Heads, torsos and the striking foot use circle contacts. The same swing function drives boot animation and contact. Players use the same 350-unit running speed and jump impulse. Jump requires a fresh press. The 0.37-second swing cooldown and one connection per swing prevent repeated impulses. AI uses the same flight model, with capped prediction horizon and seeded timing and position error.

### Contests

The player solver orders both players by x each tick. The required spacing depends on the circular head and torso cross sections at their current heights. With a ball between them the solver also reserves room for the ball at its current height. It shares correction around the midpoint, transfers any remainder to the player away from the wall, and cancels closing relative speed. It preserves common motion. Repeated contact with the same body part does not keep generating strikes.

`RECOVERY` in `world.js` controls a small state machine in the live world. Simultaneous contact within 3.5 units on both sides of an enclosed ball must persist for 0.24 seconds with at most 16 units of excursion from the window origin. Breaking contact or moving away discards that window. A ball already rising faster than 200 units/s escapes normally.

On the 29th consecutive 120 Hz tick, a trapped ball keeps 8% of its horizontal speed, capped at ±20. The upward speed is the smaller of 540 and the speed needed to reach 30 units below the ceiling under gravity. While the ball is between the players a 0.22 second opening expands by up to five units per tick toward 102 units. At an arena limit, a correction of up to 2.5 units per tick guides the rising ball around the blocked head. There is no forced jump or input lock. A new release requires both one second of cooldown and a continuous 0.12 seconds clear. Kickoff resets the state. The lift emits no player touch, stat or scoring event. A replay displays the resulting samples and never runs this solver.

### Opponent decisions

The controller only emits move, jump and kick intents. The seeded error is centered on the target. The table gives the full width of the position error and the nominal decision interval before ±10% jitter. Readiness and jump probability apply when a kick or jump is feasible.

| Setting | Interval | Prediction | Error width | Kick readiness | Jump probability | Hesitation | Action delay up to |
|---|---:|---:|---:|---:|---:|---:|---:|
| Easy | 360 ms | 200 ms | 135 | 34% | 42% | 40% | 88 ms |
| Normal | 218 ms | 390 ms | 85 | 61% | 65% | 29% | 52 ms |
| Hard | 84 ms | 800 ms | 16 | 95% | 97% | 5% | 17 ms |

A reversal or missed strike can cost 48% of a decision interval. The controller observes player positions and ball motion. It has no score input, speed override, instantaneous teleport or bonus impulse.

### Goals and timing

The trailing edge must cross 92 or 1380 below the bar at 542. Roof support drains low-energy landings toward the field. The exposed rim distinguishes frontal post strikes from upper and lower crossbar contacts. A goal latches once. During the 2.3-second celebration the ball continues into a damped spring at the back. A Gaussian displacement centered on contact height bends only the local mesh. The renderer never feeds vertices back into physics.

Match time excludes intro, pause, celebration and replays. A last-tick knockout equalizer enters golden goal. Long rendering stalls are clamped to 60 ms. Focus loss pauses and releases keys.

## Replay, challenge and results

- `src/match/replay.js` holds at most 81 lead-in samples plus the scoring tick and 48 celebration samples in the last clip. Snapshot interpolation slows near goal contact and the camera eases toward the goal. Playback bypasses simulation, input, event audio and result commits.
- `src/match/challenge.js` runs the same world with a single player. Ball positions rotate. An active strike, right crossbar and minimum normal speed of 80 are required. A locked outcome prevents contact farming. The 60-second clock includes the short reset between attempts.
- `src/match/stats.js` counts forward kicks and headers above 120 horizontal units per second as shots. It predicts the unobstructed destination using the live solver on a copy. A save requires redirecting an opponent's goal-bound shot away from that goal. Only the first attacking crossbar impact per shot counts. Distance uses horizontal strike-to-line distance divided by the 1288-unit goal separation. Unattributed goals still count on the scoreboard.
- Long-Range Specialist requires a scoring shot from at least half the pitch away, Aerial Master a headed goal, Defensive Wall three saves, Clean Sheet no goals conceded and Comeback King a win after trailing. A single completion guard protects records and tournament results when a modal reopens.

## Tournament

48 round-robin fixtures (three matches per nation), followed by 8 round-of-16 games, 4 quarter-finals, 2 semi-finals, third place and final: exactly 64.

Ranking is points, overall goal difference, overall goals, then the tied teams' mini-table points, goal difference and goals. A persisted, seeded lot order resolves an exact tie. The game uses the 2014 sequence. [2014 competition regulations, article 41](https://www.uefa.com/multimediafiles/download/competitions/regulations/01/87/54/21/1875421_download.pdf) was consulted.

Round of 16 order: A1–B2, C1–D2, B1–A2, D1–C2, E1–F2, G1–H2, F1–E2, H1–G2. Quarter-finals pair winners of matches 49/50, 53/54, 51/52, 55/56. Semi-finals pair the first two and last two quarter-finals. Semi-final losers contest third place. Simulation is seeded per fixture; revisiting the hub cannot reroll other results. When the user is eliminated, the remaining competition is resolved and the champion shown. A semi-final loser still plays third place.

Entering the hub resolves intervening matches once and chooses the default view from the resulting stage. Rendering another tab only reads that state. Bracket columns pair matches by the path to the next round. Unknown slots identify their qualifying group or source fixture. The knockout view scrolls to the upcoming fixture or final. Small screens keep the rank and nation visible while scrolling statistics.

The existing v1 tournament key stays in place. Settings and personal records use separate keys. Missing replay preferences default to enabled. Load requires string identifiers for all 32 lots and the selected team, checks the result sequence, reconstructs the bracket, and compares fixtures, advancement and placements. Read and write failures are handled separately. Session play can continue without storage. A current in-progress match is not saved; the last completed result is the checkpoint.

## Rendering decisions

Phaser was preferred over a new Three.js/Babylon.js or WebGPU pipeline because the existing project is a small, fixed-camera arcade game, with no need to rotate around a stadium. The renderer is replaceable without changing rules. The renderer probes WebGL once and selects Canvas if the browser reports SwiftShader, llvmpipe or another known software renderer. The development benchmark supports --canvas and --webgl. Append ?renderer=canvas or ?renderer=webgl to compare the web builds. No WebGPU-only feature is required.

| Requested technique | Actual implementation / decision |
|---|---|
| Detailed stadium and turf | Original cached procedural texture with roof structure, three seating tiers, aisles, spectators, mowing stripes and grass detail |
| God rays / bloom | Baked translucent light shafts and radial bloom around floodlights; no full-screen blur |
| Contact / soft shadows | Two layers under each player. The tighter contact fades on takeoff. The broad shadow narrows with height |
| Reflections / wet surfaces | Rainy-pitch light streaks, translucent puddles and moving mirrored heads that fade with height. Screen-space ray tracing and probes are omitted |
| Rain / ripples | Animated rain and expanding ellipses. Grounded runners add foot ripples. Ultra increases rain density |
| Volumetric smoke / fog | Low-opacity drifting haze layers; no voxel volume or raymarching |
| Heat distortion | Narrow bands of the cached seating texture shift horizontally with time. Gameplay and HUD layers stay sharp |
| Per-object blur | Optional ball motion trail; players and HUD remain crisp |
| Crowd / grass / net / cloth motion | Crowd highlight motion, animated national flags, foreground grass sway, goal net deformation and procedural body/jersey movement |
| Replay cameras | Snapshot replay with slow motion and a small tracking zoom |
| PBR, clear-coat flakes, parallax occlusion, photoscans | Omitted to keep the fixed-camera illustrated style and avoid an extra material pipeline. The trophy uses the project SVG with metallic shading |
| Cascaded shadows | Unnecessary for a single fixed camera; height-dependent contact shadows are used |
| Leaf translucency | Not applicable: the stadium has no vegetation beyond pitch grass |
| Depth of field | CSS backdrop blur on menus/results only; no depth-buffer effect |
| GPU instancing / LOD / compression | Texture batching, cached backgrounds and reduced effects replace scene instancing/3D LOD; SVG/WOFF2/OGG/MP3 are local; no fetched runtime assets |

Low starts at 960×540 internal resolution; Medium at 1152×648; High/Ultra at 1280×720. A sustained slow-frame accumulator can lower rendering to 65% of base width. The camera keeps the same 1280×720 viewing area and gameplay geometry. Low disables weather particles, crowd shimmer, haze, motion trails and reflections. Medium enables weather and trails; High adds haze and grass; Ultra increases rain density. Unsupported graphics features are never required to start a match.

The tournament overlay hides the stadium and skips in-match drawing. Leaving a match clears temporary replay references. Regular transitions reuse one Phaser scene, the texture cache and the keyboard handler. Howler selects OGG or MP3, uses the native audio element where Web Audio is unavailable, and stops match loops when returning to menus.

All textures and effects are original procedural artwork or inherited local project assets. There is no external imagery, no official FIFA branding and no real player likeness. The full manifest is in `docs/CREDITS.md`. For the portable edition, `tools/portable.mjs` embeds Vite output, audio, fonts, SVG files and license text into a single HTML file. In the browser, local Blob URLs allow the Phaser loader to read SVGs offline.

## Limitations

Desktop keyboard is the gameplay target. Menus adapt to small screens, but on-screen touch controls are not included. There is one local tournament slot, no network multiplayer, no penalties, and no current-match checkpoint. These are explicit scope decisions, not placeholder buttons. Graphics are stylized 2D equivalents; no claim is made that 3D PBR, true volumetrics or SSR are implemented. Performance comparisons cover headless Chromium Canvas only. The Playwright WebKit build on Windows is not a Safari device test.
