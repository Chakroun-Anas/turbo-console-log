import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { buildFolder, E2E_ROOT } from './helpers/builds';

/**
 * Prepares the two builds the end-to-end tests run, as the Marketplace would give them:
 * `npm run test:e2e:prepare -- [options]`.
 *
 *   --source=<folder>  the copy of the project under test (default: this one, with its changes)
 *   --older=<ref>      the release a user updates from (default: the last one whose newest release
 *                      panel is not that of the code under test, so that the update brings a new one)
 */
const options = new Map(
  process.argv.slice(2).map((argument) => {
    const [name, value = ''] = argument.replace(/^--/, '').split('=');
    return [name, value];
  }),
);

const run = (cwd: string, command: string, ...args: string[]) =>
  execFileSync(command, args, { cwd, stdio: 'inherit' });

/** The files of a release, whose packages are installed once. */
function checkOut(ref: string): string {
  const commit = git('rev-parse', `${ref}^{commit}`);
  const source = path.join(E2E_ROOT, 'sources', commit);
  if (!fs.existsSync(path.join(source, 'node_modules'))) {
    fs.mkdirSync(source, { recursive: true });
    const archive = `${source}.tar`;
    run('.', 'git', 'archive', '--output', archive, commit);
    run('.', 'tar', '-xf', archive, '-C', source);
    fs.rmSync(archive);
    run(source, 'npm', 'ci', '--ignore-scripts', '--no-audit', '--no-fund');
  }
  return source;
}

/** Builds with the release's own command, and keeps what the extension needs to run. */
function build(source: string, folder: string): void {
  run(source, 'npm', 'run', 'vscode:prepublish');
  fs.rmSync(folder, { recursive: true, force: true });
  for (const packaged of ['package.json', 'out', 'images']) {
    fs.cpSync(path.join(source, packaged), path.join(folder, packaged), {
      recursive: true,
    });
  }
}

const readManifest = (folder: string) =>
  JSON.parse(fs.readFileSync(path.join(folder, 'package.json'), 'utf8'));

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8' }).trim();

const RELEASE_PANELS_FILE = 'src/helpers/shouldShowReleasePanel.ts';

/** The newest version with a release panel of its own, in the text of RELEASE_PANELS_FILE. */
function newestReleasePanel(code: string): string | undefined {
  const [, list = ''] =
    code.match(/RELEASE_PANEL_VERSIONS\s*=\s*\[([^\]]*)\]/) ?? [];
  return list.match(/\d+\.\d+\.\d+/g)?.at(-1);
}

/** The commit of the last release whose newest release panel is not `panel`. */
function lastReleaseBefore(panel: string): string {
  const releases = git(
    'log',
    '--format=%H',
    '-G"version":',
    '--',
    'package.json',
  );
  for (const commit of releases.split('\n')) {
    const files = git('ls-tree', '--name-only', commit, RELEASE_PANELS_FILE);
    if (
      files &&
      newestReleasePanel(git('show', `${commit}:${RELEASE_PANELS_FILE}`)) !==
        panel
    ) {
      return commit;
    }
  }
  throw new Error('No older release found: name one with --older=<ref>');
}

const isOlder = (version: string, than: string) =>
  version.localeCompare(than, 'en', { numeric: true }) < 0;

const source = path.resolve(options.get('source') || '.');
const panel = newestReleasePanel(
  fs.readFileSync(path.join(source, RELEASE_PANELS_FILE), 'utf8'),
);
if (!panel) {
  throw new Error(`${RELEASE_PANELS_FILE} names no version with a panel`);
}
const [tested, older] = [buildFolder('tested'), buildFolder('older')];
build(checkOut(options.get('older') || lastReleaseBefore(panel)), older);
build(source, tested);

// Until a release gets its number, its code still has the one of the release before.
const manifest = readManifest(tested);
if (isOlder(manifest.version, panel)) {
  manifest.version = panel;
  fs.writeFileSync(
    path.join(tested, 'package.json'),
    JSON.stringify(manifest, null, 2),
  );
}
const { version: olderVersion } = readManifest(older);
if (!isOlder(olderVersion, manifest.version)) {
  throw new Error(`${olderVersion} is not older than ${manifest.version}`);
}
console.log(
  `Prepared: ${olderVersion}, updated to ${manifest.version}, with the release panel of ${panel}`,
);
