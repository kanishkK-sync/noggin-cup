https://kanishkk-sync.github.io/noggin-cup/

# Noggin Cup

**Small players. Big moments.**

An independent arcade football game inspired by classic browser football games. Choose one of 32 nations, challenge three AI difficulties, or take your team through a full 64-match international tournament.

![Noggin Cup live gameplay](docs/screenshots/match.jpg)

The public repository is [kanishkK-sync/noggin-cup](https://github.com/kanishkK-sync/noggin-cup). Publication and deployment checks are recorded in [the publication report](docs/PUBLICATION.md).

## On the pitch

- Physics-driven 2D play, responsive goal nets and a vertical release when both players trap the ball.
- Quick matches against Easy, Normal or Hard, with six stadium environments.
- Eight groups, connected knockout rounds, a third-place playoff and a final. Tied knockouts use golden goal.
- Cinematic goal replays, Crossbar Challenge, match statistics and awards.
- Local tournament saves, adjustable graphics and audio, and an offline edition that runs from a single HTML file.

Ground-bounce audio is intentionally disabled. Other effects and music remain available.

<details>
<summary>More screenshots</summary>

**Clubhouse**

![Main menu](docs/screenshots/menu.jpg)

**Group standings**

![World Cup group standings](docs/screenshots/groups.jpg)

**Knockout draw**

![Knockout bracket](docs/screenshots/bracket.jpg)

**Crossbar Challenge**

![Crossbar Challenge](docs/screenshots/challenge.jpg)

</details>

## Controls

| Action | Keys |
|---|---|
| Move | A / D or Left / Right arrows |
| Jump | W or Up arrow |
| Kick | Space |
| Pause or skip a replay | Escape |

Rebind controls in Settings. Release jump before jumping again. Your player starts on the left, even when listed as the away team in the schedule. Desktop keyboard play is the supported gameplay interface.

## Run locally

Use **Node.js 24.22.1** and npm.

```sh
npm ci
npm run dev
```

Open the address Vite prints, usually http://127.0.0.1:5173.

```sh
npm run build
npm run preview
npm run build:portable
```

The static site is in `dist/`. Serve it over HTTP. The portable build writes `release/Noggin Cup.html`, which can be opened directly from disk without a server.

Saves use browser local storage. The hosted and offline editions have separate storage. Keep the same browser and file location to resume an offline tournament. Completed fixtures are saved. Closing during a match returns to the last checkpoint.

## Verify

```sh
npm run lint
npm run validate:assets
npm test
```

On PowerShell, install Chromium and run browser checks with these commands.

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD/.browsers"
npx playwright install chromium
npm run test:e2e -- --project=chromium
npm run build:portable
npm run test:portable
npm run test:production
```

On Linux or macOS, use `export PLAYWRIGHT_BROWSERS_PATH="$PWD/.browsers"` first. Linux CI installs Chromium's OS dependencies with `npx playwright install --with-deps chromium`.

The regression baseline is 49 unit tests and 13 Chromium browser tests. See [TEST_REPORT.md](TEST_REPORT.md) for historical measurements and [docs/PUBLICATION.md](docs/PUBLICATION.md) for the latest publication checks. The manual Extended verification workflow runs the longer physics, tournament and balance simulations.

## Inside the game

Phaser 3 handles 2D WebGL and Canvas rendering. Howler handles local audio. Vite builds the JavaScript modules and HTML/CSS interface. Vitest and Playwright test the rules and browser flows.

`src/sim/` owns fixed-step physics, `src/ai/` chooses opponent inputs, `src/match/` manages games and replays, and `src/tournament/` manages fixtures and standings. Rendering, menus, audio and save validation are separate modules. Read [ARCHITECTURE.md](ARCHITECTURE.md) for the design and graphics tradeoffs.

## Status and contributions

Stable v1.2.1. Maintenance focuses on reproducible bugs and necessary fixes. See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and [CHANGELOG.md](CHANGELOG.md).

Human balance feedback is limited. Hardware GPU performance has not been comprehensively tested, and speed varies across browsers and devices. Narrow menus support scrolling, but the game has no touch gamepad.

## Credits and license

Original code, documentation and project artwork use the [MIT License](LICENSE). Third-party flags use MIT, fonts use SIL OFL 1.1, and supplied audio uses CC0. Their notices remain in `public/assets/licenses/` and the release files. [CREDITS.md](CREDITS.md) links to the complete asset-by-asset provenance.

Noggin Cup is independent and is not affiliated with Y8, FIFA or another commercial game developer.
