# End-to-end tests

What a user of the free extension sees and clicks, in a real VS Code: Turbo's icons, the free panel
and the release panel. The extension is built and installed as a release is, and a fake website on
the same machine stands in for turboconsolelog.io: nothing here calls the live site.

The tests check behaviour, not wording, because the text of the panels changes with each release.

They run before every release.

| File                        | What it checks                                                                                                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `01-freshInstall.e2e.ts`    | After a first install, the free panel opens with its content, and there is no release icon                                                                                      |
| `02-websiteDown.e2e.ts`     | Both panels show their content when the website is down, fails or never answers                                                                                                 |
| `03-update.e2e.ts`          | After an update with new release notes, the release icon and its badge show until "Got it", which opens nothing and is final. An update without new release notes shows no icon |
| `04-whatsNew.e2e.ts`        | "What's New", at the top of the free panel, opens the release notes, and "Got it" goes back to the free panel                                                                   |
| `05-figures.e2e.ts`         | The badge and the figures of the free panel match the logs of the project, in each language and each folder, without what Git ignores or what only looks like a log             |
| `06-noLogs.e2e.ts`          | Without any log, the free panel has its content, no badge and no figure                                                                                                         |
| `07-links.e2e.ts`           | Each button and article of the free panel opens the right page, which the tests record instead of opening it                                                                    |
| `08-commandPalette.e2e.ts`  | A free user finds "Activate Turbo Pro Bundle" and "What's New" in the Command Palette, and no command of Turbo Pro                                                              |
| `alone/largeProject.e2e.ts` | In a project of 20,000 files, the icon and the figures come once the logs are counted. It prints how long that took                                                             |

## For a new release

There is nothing to update for a new version number, new texts or a new release panel: the versions
come from `package.json`, `RELEASE_PANEL_VERSIONS` (`src/helpers/shouldShowReleasePanel.ts`) and the
history of the project, and the fake website serves its own notes.

A release does not need a panel of its own. It then offers the newest one to users who have not
seen it, so the update tests start from the last release that did not have that panel.

These changes to the extension need a change here:

| Change                                                                             | Where                                               |
| ---------------------------------------------------------------------------------- | --------------------------------------------------- |
| The id of a container of views, the icon of "What's New", or how "Got it" is wired | `helpers/turbo.ts`                                  |
| An address the panels ask on the website, or the shape of its answer               | `helpers/FakeWebsite.ts`                            |
| The HTML classes of the figures, or how a button opens a page                      | `figures` and `clickEachLink` in `helpers/turbo.ts` |
| A button that leads elsewhere than the page of Turbo Pro or an article             | `specs/07-links.e2e.ts`                             |
| What an icon or a button does                                                      | The test of that behaviour, in `specs/`             |

A new version of VS Code can also move what `helpers/turbo.ts` looks for in its window: the tests
always run the latest stable one.

## Run

Build what the tests run, after each change to the extension. This writes to `.vscode-test/e2e` and
needs a Unix shell, like the other build scripts:

```bash
npm run test:e2e:prepare
```

It builds this copy of the project, with its uncommitted changes, and the older release a user
updates from, which it finds in the Git history (`-- --older=<ref>` names another one).

Then run the tests, all of them or one file:

```bash
npm run test:e2e
```

```bash
npm run test:e2e -- --spec 03-update
```

The large project measures time, so it has its own command, to run with nothing beside it:

```bash
npm run test:e2e:large-project
```

VS Code windows open on the screen while they run. On a Linux machine without one, start the command
with `xvfb-run --auto-servernum`. The first run downloads VS Code and its driver.

| Variable              | What it does                                           |
| --------------------- | ------------------------------------------------------ |
| `E2E_AT_ONCE=<n>`     | How many VS Codes run side by side (default: 2)        |
| `E2E_BUILDS=<folder>` | Tests other builds than `.vscode-test/e2e/builds`      |
| `E2E_LOGS=<folder>`   | Where the logs and a screenshot of each failed test go |
