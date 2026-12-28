import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildFolder, CACHE_FOLDER, LOGS_FOLDER } from './helpers/builds';
import { electronChromedriver } from './helpers/electronChromedriver';
import { machinesRoot, TestMachine, WHOLE_FOLDER } from './helpers/testMachine';

// The workers inherit it, so that a run shares one folder.
process.env.E2E_RUN_ID ??= String(process.pid);

/**
 * The end-to-end tests of the free extension: what a user sees and clicks, in a real VS Code. The
 * website is a fake one on this machine: nothing here calls turboconsolelog.io. How to run them is
 * in README.md.
 */
export const config: WebdriverIO.Config = {
  runner: 'local',
  tsConfigPath: './tsconfig.json',
  // Those in `alone/` measure time: each is started by its own command, with nothing beside it.
  specs: ['./specs/*.e2e.ts'],
  maxInstances: Number(process.env.E2E_AT_ONCE || 2),
  // When VS Code closes, wdio-vscode-service keeps a rejected promise that nothing handles until
  // the reopened VS Code is asked for its first answer.
  execArgv: ['--disable-warning=PromiseRejectionHandledWarning'],
  capabilities: [
    {
      browserName: 'vscode',
      browserVersion: 'stable',
      'wdio:enforceWebDriverClassic': true,
      'wdio:vscodeOptions': {
        // Required by the service, and dropped by the machine's launcher: the extension is
        // installed on the machine instead, as for a user.
        extensionPath: process.cwd(),
        userSettings: {
          'chat.disableAIFeatures': true,
          'extensions.autoCheckUpdates': false,
          'extensions.autoUpdate': false,
          'http.proxySupport': 'off',
          'telemetry.telemetryLevel': 'off',
          'update.mode': 'none',
          'workbench.enableExperiments': false,
          // Another VS Code beside this one can take the focus at any moment.
          'workbench.quickOpen.closeOnFocusLost': false,
          'workbench.secondarySideBar.defaultVisibility': 'hidden',
          'workbench.startupEditor': 'none',
        },
        // Chromium's sandbox needs kernel features that a container does not grant.
        ...(os.platform() === 'linux'
          ? { vscodeArgs: { noSandbox: true } }
          : {}),
      },
    },
  ],
  services: [['vscode', { cachePath: CACHE_FOLDER }]],
  framework: 'mocha',
  mochaOpts: { ui: 'bdd', timeout: 180_000 },
  reporters: ['spec'],
  logLevel: 'warn',
  outputDir: LOGS_FOLDER,
  waitforTimeout: 10_000,

  onPrepare() {
    for (const build of ['tested', 'older'] as const) {
      if (!fs.existsSync(buildFolder(build))) {
        throw new Error(
          `${buildFolder(build)} is missing: run "npm run test:e2e:prepare" first`,
        );
      }
    }
  },

  /** Each spec file starts in its own worker, on a machine of its own. */
  async onWorkerStart(workerId, capabilities) {
    const vscodeCapabilities = capabilities as WebdriverIO.Capabilities;
    const vscodeOptions = vscodeCapabilities['wdio:vscodeOptions'];
    if (!vscodeOptions?.binary) {
      return;
    }
    // VS Code's macOS executable is now named Code, and wdio-vscode-service 8.0.0 still points
    // at its old name, Electron.
    const renamed = path.join(path.dirname(vscodeOptions.binary), 'Code');
    const binary =
      !fs.existsSync(vscodeOptions.binary) && fs.existsSync(renamed)
        ? renamed
        : vscodeOptions.binary;
    if (os.platform() !== 'darwin') {
      vscodeCapabilities['wdio:chromedriverOptions'] = {
        binary: await electronChromedriver(binary, CACHE_FOLDER),
      };
    }
    const machine = new TestMachine(workerId);
    machine.writeLauncher(binary);
    machine.reset();
    vscodeOptions.binary = machine.launcher;
    vscodeOptions.storagePath = machine.root;
    vscodeOptions.workspacePath = machine.project;
  },

  /** Keeps what VS Code showed when a test failed, next to the logs. */
  async afterTest(test, _context, { passed }) {
    if (!passed) {
      const name = `${test.parent} ${test.title}`.replace(/[^\w]+/g, '-');
      await browser.saveScreenshot(path.join(LOGS_FOLDER, `${name}.png`));
    }
  },

  onComplete() {
    fs.rmSync(machinesRoot(), WHOLE_FOLDER);
  },
};
