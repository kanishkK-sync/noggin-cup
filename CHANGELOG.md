# Changelog

## 1.2.1 — Football bounce audio hotfix

- Silenced football-to-ground impacts. The previous bounce clip played at the full effects volume and its 240 ms duration could overlap because the shared playback guard was only 90 ms. Consecutive low bounces became distracting.
- Kept the existing physics events, all other sound routes, music, settings and saved data unchanged. The unused bounce asset remains in the local asset manifest so the archive layout stays stable.
- Added a browser regression covering repeated bounces, rolling, other sound routes, mute and effects volume.

## 1.2.0 — Release candidate

- Resolved sustained two-player pins with a timed vertical release and symmetric separation. Preserved normal shots, jump controls and pitch dimensions.
- Reduced repeated contact impulses and fixed rising shots under the crossbar.
- Retuned all three opponents. Normal takes longer to commit, misses some interceptions and recovers more slowly after a failed challenge.
- Reworked the cup overview, standings, knockout path, third-place match and final presentation. Added clearer progress and keyboard focus in scrollable views.
- Refined wet-pitch reflections, foot ripples and landing shadows. Kept the existing scene and graphics presets.
- Tightened save validation without changing version-one keys. Displayed the countdown as soon as a match opens.
- Patched Vite to 8.3.7. Added repeatable stress, balance, compatibility, browser, soak and packaging checks.

## 1.1.0 — Phase 2

- Reduced kick and top speeds, added air and roll resistance and retuned AI interception.
- Enlarged the playing area, reduced players and contact geometry, redrew faces and replaced the overhead grass markings with a straight turf strip.
- Updated all six stadium looks and added local net motion, roof drainage and whole-ball goal detection.
- Added optional cinematic replays, a 60-second Crossbar Challenge, match statistics, awards and personal records.
- Preserved v1 cups, added save validation and expanded regression coverage.

## 1.0.0 — 2026-12-25

- Replaced the environment-only scaffold with a playable original arcade football game.
- Added fixed-step compound-body physics, directional kicks, jumping, collision handling, score/clock rules and golden goal.
- Added three AI reaction profiles with equal player physics.
- Added all 32 national teams, configurable match settings and original SVG character artwork.
- Implemented the complete 64-fixture 2014-format tournament, tie breakers, bracket, third place and champion presentation.
- Added persistent tournament checkpoints and settings, validated saves, keyboard rebinding, focus-loss pause and fullscreen.
- Added six stadium environments, four graphics presets, adaptive internal resolution, original layered stadium art, weather, reflections, net ripples, confetti and goal replay.
- Integrated the existing local music and effects through Howler with autoplay unlock, mute and separate volumes.
- Added unit, browser, asset, simulation and performance checks, release packaging and project documentation.
