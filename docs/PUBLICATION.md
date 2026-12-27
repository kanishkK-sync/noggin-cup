# Publication verification

The v1.2.1 source repository was prepared from the completed local game. A recoverable source archive was retained outside version control before repository changes. There was no previous Git history in the project and no matching repository in the authorized account.

## Scope

No gameplay or asset substitutions were made. Ground-bounce audio remains disabled. Repository changes add MIT licensing for original work, documentation, optimized screenshots, CI, deployment and source packaging support for those files.

The CPU browser assertion formerly checked only an upper bound. It now checks a finite position and both legal bounds. A specific movement direction is not guaranteed by the seeded opponent's current observation. The existing unit regression verifies increasing AI decision frequency by difficulty and that the controller cannot mutate the world. The fullscreen test also checks human movement, aspect ratio and restarts.

## License review

The 32 flag files share the retained flag-icons MIT notice. Both local font notices are SIL OFL 1.1. Every sound and music pair is listed in [the asset manifest](CREDITS.md). Source pages for all eight Freesound recordings and the Kenney pack, menu loop and fanfare were checked against their CC0 declarations. The post recording's page was checked directly when the research viewer could not load it. No audio was fetched again.

The [flag license](https://github.com/lipis/flag-icons/blob/v7.9.0/LICENSE), [Lilita notice](https://github.com/google/fonts/blob/main/ofl/lilitaone/OFL.txt) and [Nunito notice](https://github.com/google/fonts/blob/main/ofl/nunito/OFL.txt) match the supplied notices. Runtime Phaser, Howler and EventEmitter3 are MIT with notices included. Development dependency metadata and license files remain in their npm packages and are installed through the lockfile. No dependency source is vendored.

Original source and art were produced for this project. The maintainer authorized publication under MIT. Third-party licenses retain their terms. No federation endorsement, official crests or commercial game artwork is claimed.

## Automated workflows

Quality and Pages installs the lockfile, runs lint, asset checks, unit tests, all Chromium browser tests, the portable check and both production rendering checks. Only a successful main-branch quality job may deploy. Pull requests have read-only content permission. Deployment alone has Pages and OIDC write permissions.

The workflow follows [GitHub's custom Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), with maintained checkout and setup-node actions. Extended verification is manual and runs the longer simulations.

## Publication status

The local publication pass executed lint, all 80 asset checks, 49 unit tests, all 13 Chromium tests, the standalone offline test and production Canvas/WebGL checks successfully. The offline test completed a real timed fixture and restored matchday two. No runtime source or CSS changed from the pre-publication archive across 20 files.

The staged candidate scan found no credential patterns, private email address, absolute user path or generated cache/build directories. There was no earlier Git history to rewrite. Commits use the account's GitHub noreply address. All 116 installed package manifests contained license metadata. The current npm audit reported zero known vulnerabilities.

Hosted checks and release download verification are recorded as they complete. Until those results are recorded, repository creation alone is not evidence of a playable deployment.
