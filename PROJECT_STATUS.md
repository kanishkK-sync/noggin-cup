# Noggin Cup 1.2.1

The football's ground bounce is silent after the audio hotfix. Other match sounds and music retain their previous routes. See the [test report](TEST_REPORT.md) for the 1.2.1 regression results.

**Release candidate for desktop keyboards.** The workspace contains Quick match, World Cup 2014 and Crossbar Challenge. No new game mode, service or runtime dependency was added.

## What changed

- Sustained two-player pins lift the ball after about 242 ms. A clearance requirement and cooldown prevent continuous lifts.
- Normal commits later and misses more challenges. Easy, Normal and Hard all use the same movement, jump, kick and ball limits.
- The cup overview now leads with the next fixture. Qualification, bracket paths, the third-place match and the champion are visible without advancing the save by changing tabs.
- Version-one checkpoints remain readable. The audited build uses Vite 8.3.7 and retains the existing 80 local assets.

## Where to start

Open [Noggin Cup.html](<release/Noggin Cup.html>) offline or extract [the hosting ZIP](release/noggin-cup-web.zip) to a static site. The [source ZIP](release/noggin-cup-source.zip) includes build instructions, tests, tools, notices and the dependency lockfile. These release files are generated separately and are excluded from the source archive.

## Evidence and limits

All 49 unit tests and all 36 browser runs passed across Chromium, Firefox and WebKit. The release passed a million seeded physics ticks, 500 full tournaments and restoration of 512 previous-release checkpoints. The [test report](TEST_REPORT.md) gives the actual profiles, baselines, browser conditions and commands.

The improvement on Normal is measured against scripted input. Human win rates are unknown. Tests found small transient ball/contact overlap. Windows headless WebKit ran slowly. A physical Safari device, hardware GPU performance and a multi-hour session remain untested. Local file saves depend on browser storage policy. No hosted deployment was made.
