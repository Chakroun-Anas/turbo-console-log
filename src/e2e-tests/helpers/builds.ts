import path from 'node:path';

/** Everything the end-to-end tests write, ignored by Git with `.vscode-test/`. */
export const E2E_ROOT = path.resolve('.vscode-test', 'e2e');

/**
 * What prepareBuilds.ts makes. `E2E_BUILDS` names another folder, for an extension broken on
 * purpose.
 */
export const BUILDS_ROOT = path.resolve(
  process.env.E2E_BUILDS || path.join(E2E_ROOT, 'builds'),
);

/** The extension under test, and the release a user updates from. */
export type Build = 'tested' | 'older';

export const buildFolder = (build: Build) => path.join(BUILDS_ROOT, build);

export const LOGS_FOLDER = path.resolve(
  process.env.E2E_LOGS || path.join(E2E_ROOT, 'logs'),
);
export const CACHE_FOLDER = path.join(E2E_ROOT, 'cache');

/** The address the extension calls, replaced by the fake website's in each test copy. */
export const LIVE_WEBSITE = 'https://www.turboconsolelog.io';
