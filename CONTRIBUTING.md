# Contributing

Noggin Cup is a stable browser game maintained through focused fixes. Report a bug in the repository's Issues tab with the release version, browser, operating system, steps, expected result and what happened. Attach a game screenshot if useful. Never include private saves or personal information without reviewing them.

For a fix, fork the repository, create a branch and keep the change limited to the reported problem. Use Node.js 24.22.1 and `npm ci`. Run `npm run lint`, `npm run validate:assets`, `npm test` and the relevant browser tests before opening a pull request. Explain the cause, behavior change and verification.

Install Chromium for local browser checks with `npx playwright install chromium` after setting PLAYWRIGHT_BROWSERS_PATH to the project's .browsers directory. See README.md for complete commands. Do not commit builds, archives, dependencies, browser installations or test output.

Preserve the existing game rules and version-one save format. Add a regression for a reproducible behavioral bug. Asset additions need an original source, author, redistribution license and any required notice. Contributions to original source are under the MIT License. See SECURITY.md for reporting sensitive issues.
