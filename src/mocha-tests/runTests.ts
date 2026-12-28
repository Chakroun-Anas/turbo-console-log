import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { runTests } from '@vscode/test-electron';

/** What the tests of the commands expect, on top of the extension's default settings. */
const USER_SETTINGS = {
  'telemetry.telemetryLevel': 'off',
  'turboConsoleLog.includeFilename': true,
  'turboConsoleLog.includeLineNum': true,
  'turboConsoleLog.logFunction': 'myLogger',
};

async function main() {
  // A profile of its own, so that the settings of the person who runs the tests change nothing.
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'turbo-mocha-'));
  try {
    const extensionDevelopmentPath = path.resolve(__dirname, '../../');
    const extensionTestsPath = path.resolve(__dirname, './testsRunner');

    fs.mkdirSync(path.join(profile, 'User'));
    fs.writeFileSync(
      path.join(profile, 'User', 'settings.json'),
      JSON.stringify(USER_SETTINGS),
    );

    await runTests({
      version: 'stable',
      extensionDevelopmentPath,
      extensionTestsPath,
      // The test mode keeps the extension from calling the live website.
      extensionTestsEnv: { TURBO_RUN_MODE: 'test' },
      launchArgs: ['--disable-extensions', `--user-data-dir=${profile}`],
    });
  } catch (err) {
    console.error('Failed to run tests', err);
    process.exitCode = 1;
  } finally {
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 20 });
  }
}

main();
