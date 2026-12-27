# Noggin Cup 1.2.1 • Football bounce audio hotfix verification

## 1.2.1 football bounce audio hotfix

Manual play found the ground bounce sound distracting. Physics emits a bounce event only when downward impact speed exceeds 90, so rolling does not emit one. The audio router played the existing 240 ms bounce clip at the full effects level for each accepted event. Its general 90 ms guard allowed overlapping instances. Since the requested soft replacement could not be saved for listening and verification, this release uses the authorized silent-bounce fallback. Only the bounce route was removed. The asset remains packaged and credited for archive stability. No subjective sound-quality claim is made.

The new browser check feeds repeated actual physics bounces and subsequent rolling through the match audio router. It verifies several declining impact speeds, zero bounce playback requests, no loaded bounce sound instance, unchanged kick and post routes, goal and whistle cues, and working effects volume and mute. Existing asset decoding, match, challenge, replay and tournament checks remain part of the release gate.

1.2.1 release verification results follow below. The detailed 1.2.0 results that follow this section remain a historical baseline for this targeted change.

- Lint, 80 local asset checks and 49 unit tests passed. The one-million-step physics run and 500 seeded tournaments passed unchanged.
- The first Chromium suite run had 12 passes and one timing-sensitive CPU direction assertion failure. That assertion now checks the legal field bound. The full rerun passed 13/13 browser tests.
- The new standalone HTML opened from disk with networking disabled. Both fonts loaded, all 26 local audio encodings decoded, and there were no external requests, missing images or browser errors. Crossbar Challenge scored 100. A timed World Cup fixture completed, advanced to matchday two and restored the same save after reload.
- Production previews of both the build and extracted website ZIP passed in headless WebGL and Canvas. Each accepted movement and showed a running clock, with no failed requests, page errors or development interface. The web archive passed SHA-256 checks for all 91 files.
- The 147-file source ZIP passed SHA-256 entry checks. A fresh extraction installed from the local package cache, passed all 49 unit tests, and rebuilt a byte-identical standalone HTML file. The detailed 1.2.0 baseline below remains historical and does not represent new 1.2.1 testing.


Windows 10.0.26300, AMD Ryzen 7 155 with Radeon 740M, Node.js 24.22.1, Playwright 1.64.1. Tests used the installed headless browsers. The machine's graphics specification does not establish hardware acceleration. Results describe this environment and these input sequences.

## Baseline and scope

Before editing, the 1.1.0 workspace was backed up locally in `artifacts/pre-phase3-backup.zip`. Generated output and previous copies stay outside the new source archive. The baseline rerun passed 40 unit tests including 100 seeded tournaments, 10 Chromium tests, 15 full AI matches, lint and all 80 asset checks. The web build started with Canvas and forced WebGL. The baseline portable test reached gameplay but timed out waiting for a challenge score. Its check could see an empty banner before the countdown started. The match now renders the initial countdown immediately and the offline check waits for its appearance and dismissal before kicking.

The original 150,000-step seed-44 diagnostic showed up to 3.858 units of head overlap. The new stress workload adds forced contacts and bar shots. The comparison below replays that larger workload on **both** implementations. Different progressions produce different contacts, so the counts are scenario comparisons, not identical recorded trajectories.

## Physics and scoring

- A ground ball pressed between both players could stay low or vibrate. Player separation now accounts for head and torso height, the ball's cross section, both movement limits and shared horizontal velocity. Landing contact pushes a low ball aside gradually. Head and torso events rearm only after clearance, so one sustained impact cannot produce a stream of shots.
- A rising shot entering under the bar could travel through the inside roof before completing the crossing. The underside now supports the ball from below. The regression case starts at (1379.85, 574.04) with velocity (794, −550). It scores once. Whole-ball crossing, bar glances, roof drainage, soft and hard net stretches, goal latching and last-tick knockout ties are covered.
- The player solver, kick limits, field and flat view remain shared. Speed is 350, jump impulse is 735 upward and kick cooldown is 0.37 s. Ball component limits remain 880 and 835, standing kick 750 across and 555 upward, gravity 920, goal separation 1,288 and vertical span 656. The visible scale remains 0.89 × 1280/1472, about 77.4% of the original.

### Release parameters

A ball must be enclosed by both players within 3.5 units of their contact outlines for 0.24 seconds. More than 16 units of net displacement restarts the window. An upward speed beyond 200 suppresses intervention. A stationary center pinch releases on tick 29 of the 120 Hz simulation, about 242 ms. Upward speed is capped at 540 with a 30-unit ceiling margin. It retains 8% of horizontal speed, capped at ±20. Space opens for 0.22 s by up to 5 units per tick toward 102 units. At a wall the ball can move sideways up to 2.5 units per tick around the blocked head. The observed rise was about 155 units centrally and 151 under pressure by a boundary.

The one-second cooldown and 0.12 seconds of continuous clearance must both be satisfied before another lift. Neither side receives a touch, impulse bonus, statistic or sound. Players remain free to jump. Restarts clear the state. Goal celebration, pause, full time and replay do not invoke the live contact solver. Tests cover escape before threshold, moving possession, brief pinches, contact without the ball, reversed players, both arena limits, rearming, and 120/60/30 Hz presentation groupings. A live browser test checks that the ball clears both heads without a goal, shot, header or save.

### One million simulation ticks per version

Five 200,000-tick runs use seeds 44, 12026, 30521, 78043 and 90321. Each 2,000-tick cycle includes an inward pinch at the center or a boundary, maximum-speed shots near the bar, a low roll and seeded pursuit, jumps and kicks. The checker samples once per 120 Hz tick following the four ball microsteps.

| Observation | 1.1.0 | 1.2.0 |
|---|---:|---:|
| Forced trials | 500 | 500 |
| Failed clearance or sustained stall checks | 500 | 0 |
| Release activations, including forced setups | 0 | 613 |
| Goals | 1,545 | 1,943 |
| Duplicate goals, nonfinite states, bounds or speed violations | 0 | 0 |
| Maximum ball/head penetration in simulation units | 10.887 | 0.910 |
| Maximum ball/torso penetration | 5.894 | 1.116 |
| Maximum player/player and ball/post overlap | <0.000001 | <0.000001 |
| Free-flight energy flags or unsettled rolls | 0 | 0 |

The forced test expects a rise to y ≤ 606 by tick 97. The separate stall detector looks for 180 consecutive slow ticks near the players' midpoint. A failed clearance check does not establish an infinite freeze. The old failure reproduces at seed 44, tick 97. The energy check flags increases above 10 units away from players and the goals. It excludes intentional contact energy, goal-frame response and recovery. Residual simultaneous-contact penetration is below one pixel at the base 1280 × 720 rendering scale. These finite tests do not rule out every edge case.

## Difficulty and opportunities to score

The controller only issues ordinary movement, jump and kick inputs. It does not see future input or the score. Normal's nominal decision interval changed from 145 to 218 ms and prediction from 500 to 390 ms. The error window grew from 38 to 85 units, kick readiness fell from 83% to 61%, and eligible jumps now have a 65% chance. Normal can hesitate after a miss or reversal and take up to 52 ms to execute an action. [Architecture](ARCHITECTURE.md) lists all profiles.

Drills use the same seed 20261226 and 120 setups per kind and level. In 24 additional 30-second matches the tested CPU plays on the right against that version's Normal controller. A separate fixed script plays on the left in 32 matches of 30 seconds, updating its input every 150 ms. The fixed script gives the cleaner comparison across releases.

| Measurement | Previous Normal | Easy | Normal | Hard |
|---|---:|---:|---:|---:|
| Mean interval between CPU decisions, ms | 147 | 365 | 224 | 89 |
| First contact was a kick against a low shot, /120 | 46 | 1 | 13 | 79 |
| Still goal-side at 267 ms before any touch, /120 | 102 | 116 | 115 | 109 |
| Aerial first contacts on lobs, /120 | 120 | 28 | 64 | 120 |
| Jumped on lob drills, /120 | 120 | 48 | 96 | 120 |
| Mean time to first jump when taken, ms | 212 | 416 | 349 | 212 |
| Loose balls reached within 2 s, /120 | 120 | 103 | 116 | 120 |
| Mean time to reach those balls, ms | 492 | 883 | 815 | 544 |
| Early aerial contacts after a pinch, /120 | 116 | 30 | 71 | 120 |
| CPU goals for / against Normal | 50 / 36 | 37 / 87 | 51 / 50 | 77 / 26 |
| Goals attributed to a CPU shot / CPU attempts | 40 / 2,619 | 13 / 348 | 32 / 455 | 58 / 479 |
| CPU leading / trailing seconds | 359 / 186 | 125 / 337 | 192 / 219 | 364 / 101 |
| Fixed script goals for / against | 45 / 125 | 83 / 100 | 80 / 104 | 49 / 127 |

The low-shot count measures timed kicks, excluding body blocks. Goal-side counts exclude earlier contacts. The contested drill holds both inputs neutral for 36 ticks, then measures early elevated first touches before tick 108. The older build often failed to produce the same clean release. Shot conversion in this build is 3.7%, 7.0% and 12.1%. Deflections without an attributed shot can still score. Repeated contacts inflated the old attempt count, limiting direct comparison. The separate 15-match simulation finished all fixtures within its time and score guards.

The fixed script scored 35 more goals and conceded 21 fewer against Normal. It still lost on aggregate. Hard reached the ball sooner and intercepted more lobs. The tests show more attacking opportunities. No human playtest was conducted, so a human advantage, enjoyment and win rates remain unverified.

## Tournament, saves and presentation

- Seeds 1–500 completed 32,000 fixtures. Each tournament had eight groups of four, 48 group fixtures, eight round-of-16 matches, four quarter-finals, two semi-finals, a third-place playoff and a final. Checks covered stage order, unique entrants, both qualifiers, winner and semifinal-loser paths, no knockout draws, distinct first and third places, a single champion, no further advancement and a complete save round trip. Unit tests cover ranking by points, goal difference, goals, head-to-head mini-table and persisted lots, plus elimination and golden goals.
- The new loader restored **512 checkpoints generated by 1.1.0** across all 32 teams, including both sides of seven user fixtures, the initial draw and final state. Default settings also matched. Version-one keys remain unchanged. No independent 1.0.0 installation or real user save was available. Validation rejects malformed JSON, unknown versions, invalid scores, missing earlier results, forged paths, duplicate lots and identifiers encoded as arrays. Simulated unavailable storage and failed writes preserve the last valid checkpoint.
- Entering the hub now advances intervening matches before choosing the opening tab. Switching tabs does not advance fixtures. The overview prioritizes the next opponent and play button. The table retains all statistics, rank, flags, qualifying places and the selected nation. The four connected columns follow the actual draw, with a separate third-place fixture. The final banner shows the winner's flag, trophy, the user's finish and third place. The 180 ms transition and short winning celebration do not block navigation.
- Inspected the rendered menu, settings, live pitch, contact and release, net impact, instant replay, results, standings, knockout progression, champion and challenge. Compared previous and revised cup screens. Adjusted bracket spacing and available height after review. Responsive tests include 1,280, 900 and 390 CSS pixels, a long nation name, keyboard focus and internal scrolling. The production HTML was inspected at 1366 × 768.
- The renderer retains the flat turf, cached crowd, localized net springs, baked light shafts, thin heat bands behind play, layered haze and optional ball trails. Two-part player shadows, fading rain reflections and runner ripples improve contact cues. The existing trophy and a subdued gold panel supply the championship highlight. Photoscans, physically based flake shaders, parallax occlusion, leaf translucency, cascaded maps, ray-traced reflections, 3D smoke and full-scene motion blur were omitted for the fixed-camera artwork and performance budget. No new media were required.

## Application verification

The unit suite passed 49 tests in five files. Lint, module boundary checks, dependency resolution and 80 manifest entries passed. Runtime packages remain Phaser 3.90.0 and Howler 2.2.4. The baseline audit flagged the development server. Vite was patched from 8.3.5 to 8.3.7 in the manifest and lockfile, following the [Vite advisory](https://github.com/advisories/GHSA-p4f5-76q4-ffq7). The final npm audit reported zero known vulnerabilities. These scans do not certify an absence of defects.

All **36 browser runs passed** in one serial run lasting 8.8 minutes. The same 12 cases ran per browser. The 30-second test duration below includes setup, intro, celebrations, any replays and rematch. It is not a direct FPS measure.

| Engine | Passed | Whole timed match test | Audio path |
|---|---:|---:|---|
| Chromium | 12/12 | 43.6 s | Web Audio |
| Firefox | 12/12 | 45.1 s | Web Audio |
| WebKit on Windows | 12/12 | about 1.9 min | Native MP3 |

The Windows WebKit runner was much slower. The render loop limits the time simulated after a stall to 60 ms per frame. No physical Safari performance conclusion can be drawn from this runner.

The browser suite covers the clubhouse, team selection, all difficulties, six stadiums, four quality levels, rebinding, keyboard input, blur cleanup, pause, scoring, match clock, fullscreen, restarts, HUD, statistics, replay isolation and skip, persistent challenge scores, cup fixtures, qualification, save/resume and the champion. The 30-second match runs on the actual game clock. Other cases deliberately set up a known goal, contest or end-of-match score to exercise specific transitions. The seven-match championship test supplies the results. It does not simulate a human winning seven matches.

During the first cross-engine pass, the Windows WebKit build had no AudioContext and ran slowly enough to exceed three wall-clock assumptions. The 30-second match still had eight seconds of play remaining during a replay when the original timeout expired. Movement is now measured against simulation time, and slower browser waits allow the actual clock and replay to finish. All engines retain the same gameplay assertions. On Web Audio browsers the suite decodes and checks nonzero samples. Without Web Audio it verifies real playback progress and duration for each of the 13 local tracks with a supported codec. The separate Chromium offline test decodes both encodings of every track.

## Performance and repeated play

The same headless Chromium Canvas benchmark ran the rain environment at a 1920 × 1080 viewport. Each preset had 500 ms to settle, then sampled 120 intervals between Phaser postrender events. These are short runs near a 60 Hz cap. The p95 values are frame times, so lower is better.

| Preset | Internal | Previous FPS | Current FPS | Previous p95 ms | Current p95 ms |
|---|---|---:|---:|---:|---:|
| low | 960 × 540 | 59.99 | 59.49 | 17.7 | 23.2 |
| medium | 1152 × 648 | 59.97 | 59.82 | 18.1 | 21.4 |
| high | 1280 × 720 | 60.02 | 60.15 | 18.5 | 22.3 |
| ultra | 1280 × 720 | 59.97 | 59.92 | 17.9 | 22.3 |

The first comparison showed longer p95 frames despite similar average FPS. A follow-up ran the archived 1.1.0 game and the candidate consecutively with the same installed tools. Both used Canvas, rain and the same sample size.

| Preset | Previous FPS | Current FPS | Previous p95 ms | Current p95 ms |
|---|---:|---:|---:|---:|
| low | 60.06 | 59.92 | 23.8 | 24.6 |
| medium | 59.91 | 59.94 | 23.9 | 21.5 |
| high | 60.03 | 59.96 | 20.8 | 23.2 |
| ultra | 60.13 | 60.09 | 21.1 | 23.9 |

The paired mean rates differ by less than 0.15 FPS per preset. The candidate’s p95 changed by +0.8, −2.4, +2.4 and +2.8 ms from Low through Ultra. Frame pacing on High and Ultra warrants monitoring. The older build also varied across runs. These short tests establish roughly 60 FPS on average and cannot establish the cause of individual delays.

The Chromium session below lasted 67 seconds at 1366 × 840. It exercised 50 rapid restarts, quality and stadium changes, five automatic clips, ten manual replay visits with both skip and completion, repeated returns to the clubhouse and a scripted seven-match cup. The browser sampled 360 render intervals at each checkpoint and forced garbage collection before reading the JS heap.

| Restarts | FPS | p95 ms | Heap MiB | Canvases | Scene children | Textures | JS listeners | Buffered samples |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 60.02 | 21.6 | 21.62 | 1 | 55 | 51 | 221 | 81 |
| 30 | 59.97 | 23.6 | 22.11 | 1 | 55 | 51 | 221 | 81 |
| 50 | 59.95 | 21.5 | 22.17 | 1 | 55 | 51 | 221 | 81 |

No exception, failed request or sound decode error was logged in this run. The recorder stayed within 81 lead-in samples. Rewatching preserved the stored record and leaving play released the recorder and stopped the crowd loop. JS heap is a post-collection sample, excluding graphics memory. This is a bounded repeated-transition test, not a guarantee against long-term growth. The separate headless WebGL test checks startup and play only.

## Release files

- **Standalone HTML** • Opened directly with Chromium in offline mode at 1366 × 768. Loaded both fonts and all 26 non-silent audio encodings, with no missing images, browser errors or HTTP resources. Selected Japan, reloaded, started the Group C fixture, moved, kicked, paused, returned to the hub and scored 100 in Crossbar Challenge. Returned to the saved cup, played a timed 30-second fixture to full time without editing game state, continued to matchday two, reloaded and compared the complete saved object. No development interface was present. Verified that all 80 original asset byte sequences and eight license texts are embedded.
- **Hosting ZIP** • Compared all 91 extracted files with the Vite output. Ran a production preview of both `dist/` and the extracted ZIP, each with WebGL requested and then WebGL disabled. Both reached a running clock and accepted keyboard input with the expected backend, zero failed requests or page errors and no development interface. The site was tested locally and was not published.
- **Source ZIP** • The package contains 146 files including 88 public files. A fresh extraction passed the asset checks and all 49 unit tests after an offline dependency install from the local cache. Rebuilding from that copy produced a byte-identical standalone HTML file. The archive uses explicit source, public, docs, tests, tools, configuration, manifest, lockfile and Markdown paths. The packaging script checks SHA-256 per entry, known local-path and credential patterns and exclusion of caches and other builds. This is a targeted scan. No package includes the pre-release backup, user saves or browser binaries.
- Vite reported a large-chunk warning for the Phaser-inclusive script, about 1.31 MB minified or 357 kB gzip. The release retains the single bundle for the portable edition.

## Scope and limits

Desktop keyboard play is the target. Narrow views use internal scrolling. There is no touch gamepad. Browser storage is specific to the origin or file location, may be disabled, and saves completed fixtures only. A single local cup is retained. The finite automated runs did not include human balance sessions, physical Safari or mobile devices, GPU hardware measurements, or a multi-hour memory test. No critical or high-severity gameplay defect was identified in the exercised cases. See the measurements above for remaining contact error and timing limits.

## How to reproduce

Use PowerShell from the project root. The browser installation and the registry audit require network access. The game itself is local. Install only the needed browser engines if testing a subset and select them with Playwright's `--project` option. Windows WebKit's native media stack and Firefox startup needed unrestricted local browser access here.

```powershell
npm ci
npm ls --depth=0
npm audit
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD/.browsers"
npx playwright install chromium firefox webkit
npm run validate:assets
npm run lint
npm test
npm run test:sim
npm run test:balance
npm run test:stress
$env:ALL_ENGINES = '1'
npm run test:e2e -- --workers=1
npm run benchmark
npm run test:soak
npm run build:portable
npm run test:portable
npm run test:production
./tools/package-release.ps1
Expand-Archive -LiteralPath release/noggin-cup-web.zip -DestinationPath artifacts/phase3-web -Force
node tools/production-smoke.mjs artifacts/phase3-web
Expand-Archive -LiteralPath release/noggin-cup-source.zip -DestinationPath artifacts/phase3-source -Force
Push-Location artifacts/phase3-source
npm ci --offline --ignore-scripts --no-fund --no-audit
npm run validate:assets
npm test
npm run build:portable
(Get-FileHash 'release/Noggin Cup.html').Hash -eq (Get-FileHash '../../release/Noggin Cup.html').Hash
Pop-Location
```

The benchmark and soak start and stop their own local servers. Run benchmarks without another active suite. Screenshots and JSON reports go in `artifacts/`. Forced renderer comparisons can be run with `node tools/performance.mjs --canvas` or `node tools/performance.mjs --webgl`. Timing, simulated scorelines in browser sessions and memory samples can vary. The dedicated Node drills use fixed seeds.

For the baseline use the preserved 1.1.0 checkout. Before updating, run `npm ls --depth=0`, `npm run lint`, `npm run validate:assets`, `npm test`, `npm run test:e2e` with ALL_ENGINES unset, `node tools/sim-check.mjs`, `npm run benchmark`, `npm run build:portable`, `npm run test:production` and `npm run test:portable` in that checkout. The original offline challenge wait is timing-sensitive. Keep the original source separate from 1.2.0. Historical game code and browser binaries are excluded from the source ZIP.

The second timing comparison used the backed-up game with the current installed toolchain. To repeat it in this workspace, run the next commands from the 1.2.0 root. Use a fresh extraction directory. A separate 1.1.0 source release can substitute for the local backup.

```powershell
Expand-Archive -LiteralPath artifacts/pre-phase3-backup.zip -DestinationPath artifacts/bench-110
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD/.browsers"
Push-Location artifacts/bench-110
node tools/performance.mjs
Pop-Location
npm run benchmark
```

To replay the comparable 1.1.0 diagnostics from the **new** checkout, place the trusted older source tree under `artifacts/v110/src`. The optional access below only lets the counter read a world that did not yet have a recovery timer. The old stress command is expected to report the failed clearance assertions and exit with an error.

```powershell
node tools/compatibility.mjs artifacts/v110
(Get-Content -Raw tools/balance.mjs).Replace('../src/','./artifacts/v110/src/') | node --input-type=module
(Get-Content -Raw tools/stress.mjs).Replace('../src/','./artifacts/v110/src/').Replace('w.contest.cool','w.contest?.cool') | node --input-type=module
```

To repeat the optional package byte comparison, run the following after extracting the web archive as above.

```powershell
@"
import * as fs from 'node:fs';
import assert from 'node:assert/strict';
import { AUDIO_ASSETS, IMAGE_ASSETS, FLAG_ASSETS, FONT_ASSETS } from './src/config/assets.js';
const html=fs.readFileSync('release/Noggin Cup.html','utf8');
const names=[...Object.values(IMAGE_ASSETS),...Object.values(FLAG_ASSETS),...Object.values(AUDIO_ASSETS).flatMap(a=>a.src),...Object.values(FONT_ASSETS)];
for (const file of names) assert.ok(html.includes(fs.readFileSync('public/'+file).toString('base64')), file);
const licenses=fs.readdirSync('public/assets/licenses');
for(const file of licenses) assert.ok(html.includes(fs.readFileSync('public/assets/licenses/'+file,'utf8').replaceAll('&','&amp;').replaceAll('<','&lt;')),file);
const dist=fs.readdirSync('dist',{recursive:true}).filter(f=>fs.statSync('dist/'+f).isFile());
for(const file of dist)assert.ok(fs.readFileSync('dist/'+file).equals(fs.readFileSync('artifacts/phase3-web/'+file)),file);
console.log('Portable files '+names.length+', license texts '+licenses.length+', extracted files '+dist.length);
"@ | node --input-type=module
```

