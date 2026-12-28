import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { type Build, buildFolder, LIVE_WEBSITE } from './builds';
import { writeLauncher } from './launcher';

/**
 * Every worker's machine, in a short path: VS Code opens a socket in its profile folder, and macOS
 * refuses a socket path longer than 103 characters. The real path, because `/tmp` is a link on
 * macOS. Each run has its own folder, so that two runs can go side by side.
 */
export const machinesRoot = () =>
  path.join(
    fs.realpathSync(process.platform === 'win32' ? os.tmpdir() : '/tmp'),
    `turbo-e2e-${process.env.E2E_RUN_ID}`,
  );

/** Windows refuses to delete a file that a program still holds, for a moment after it ended. */
export const WHOLE_FOLDER = {
  recursive: true,
  force: true,
  maxRetries: 20,
  retryDelay: 100,
};

const EXTENSION_ID = 'chakrounanas.turbo-console-log';

/** The files of a project, by their path in it. */
export type ProjectFiles = Record<string, string>;

const SMALL_PROJECT: ProjectFiles = {
  'cart.ts': "const total = 1;\nconsole.log('total', total);\n",
};

/** Where the test copy of the extension keeps the pages it would have opened in a browser. */
export const OPENED_PAGES = 'turboE2eOpenedPages';
const RECORD_PAGE = `(page=>{(globalThis.${OPENED_PAGES}??=[]).push(page.toString(true));return Promise.resolve(true)})(`;

export function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/**
 * The computer of the developer a test plays: a home folder, a VS Code profile, the installed
 * extension and one project. Each wdio worker has its own, so that the spec files can run side by
 * side, and nothing on it comes from or goes to the real home folder.
 */
export class TestMachine {
  readonly root: string;
  readonly project: string;
  private readonly home: string;
  /** The folder wdio-vscode-service writes the profile in, under `settings`. */
  private readonly profile: string;
  private readonly extensions: string;
  private readonly workspaceFile: string;

  constructor(workerId: string) {
    this.root = path.join(machinesRoot(), workerId);
    this.home = path.join(this.root, 'home');
    this.project = path.join(this.root, 'project');
    this.profile = path.join(this.root, 'settings');
    this.extensions = path.join(this.root, 'extensions');
    this.workspaceFile = path.join(this.root, 'project.code-workspace');
  }

  /** The machine of the worker that runs this spec file. */
  static current(): TestMachine {
    const workerId = process.env.WDIO_WORKER_ID;
    if (!workerId) {
      throw new Error('A test machine belongs to a wdio worker');
    }
    return new TestMachine(workerId);
  }

  /** The command that starts VS Code on this machine, instead of `vscodeBinary` itself. */
  get launcher(): string {
    return path.join(
      this.root,
      process.platform === 'win32' ? 'vscode.exe' : 'vscode.sh',
    );
  }

  writeLauncher(vscodeBinary: string): void {
    writeLauncher(this.launcher, {
      vscodeBinary,
      home: this.home,
      workspaceFile: this.workspaceFile,
      // The first one turns the test mode of the extension on. wdio sets the others for its own
      // Node processes.
      hiddenVariables: ['TURBO_RUN_MODE', 'NODE_OPTIONS', 'TSX_TSCONFIG_PATH'],
    });
  }

  /** A new home folder and profile, with one project and no Turbo Console Log installed. */
  reset(project: ProjectFiles = SMALL_PROJECT): void {
    fs.rmSync(this.workspaceFile, { force: true });
    for (const folder of [this.home, this.project, this.extensions]) {
      fs.rmSync(folder, WHOLE_FOLDER);
      fs.mkdirSync(folder, { recursive: true });
    }
    // The settings hold the port of the service's bridge.
    const settings = path.join(this.profile, 'User', 'settings.json');
    const written = fs.existsSync(settings)
      ? fs.readFileSync(settings, 'utf8')
      : undefined;
    fs.rmSync(this.profile, WHOLE_FOLDER);
    if (written) {
      fs.mkdirSync(path.dirname(settings), { recursive: true });
      fs.writeFileSync(settings, written);
    }
    this.writeProject(project);
    this.installBridge();
  }

  writeProject(files: ProjectFiles): void {
    for (const [name, content] of Object.entries(files)) {
      const file = path.join(this.project, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content);
    }
  }

  /** From the next start, VS Code opens these folders of the project, side by side. */
  openFolders(folders: string[]): void {
    fs.writeFileSync(
      this.workspaceFile,
      JSON.stringify({
        folders: folders.map((folder) => ({ path: `project/${folder}` })),
      }),
    );
  }

  /**
   * Installs Turbo Console Log as the Marketplace does, replacing the installed version. The copy
   * calls `website` instead of turboconsolelog.io, and nothing is installed if any other address
   * of the live site is left in it. It records the pages it opens instead of starting a browser. With
   * `asNextVersion`, it is an update that changes nothing but
   * the version number, as a release without release notes of its own.
   */
  installExtension(
    build: Build,
    website: string,
    options: { asNextVersion?: boolean } = {},
  ): void {
    for (const installed of fs.readdirSync(this.extensions)) {
      // With the list VS Code keeps of what is installed.
      if (
        installed.startsWith(EXTENSION_ID) ||
        installed === 'extensions.json' ||
        installed === '.obsolete'
      ) {
        fs.rmSync(path.join(this.extensions, installed), WHOLE_FOLDER);
      }
    }
    // VS Code starts from this copy of the list. It drops it when it installs an update itself, and
    // would otherwise sometimes start with the version that is gone, and no extension at all.
    fs.rmSync(path.join(this.profile, 'CachedProfilesData'), WHOLE_FOLDER);
    const source = buildFolder(build);
    const manifest = JSON.parse(
      fs.readFileSync(path.join(source, 'package.json'), 'utf8'),
    );
    if (options.asNextVersion) {
      const [major, minor, patch] = manifest.version.split('.').map(Number);
      manifest.version = `${major}.${minor}.${patch + 1}`;
    }
    const folder = path.join(
      this.extensions,
      `${EXTENSION_ID}-${manifest.version}`,
    );
    fs.cpSync(source, folder, { recursive: true });
    fs.writeFileSync(
      path.join(folder, 'package.json'),
      JSON.stringify(manifest),
    );
    const code = fs
      .readFileSync(path.join(folder, 'out', 'extension.js'), 'utf8')
      .replaceAll(LIVE_WEBSITE, website)
      .replace(/[\w$.]+\.openExternal\(/g, RECORD_PAGE);
    const live = code
      .replaceAll('support@turboconsolelog.io', '')
      .match(/.{0,40}(turboconsolelog\.io|stripe\.com).{0,20}/);
    if (live) {
      fs.rmSync(folder, WHOLE_FOLDER);
      throw new Error(`The test copy still holds a live address: ${live[0]}`);
    }
    fs.writeFileSync(path.join(folder, 'out', 'extension.js'), code);
  }

  /** The process of the VS Code open on this machine, or undefined when it is closed. */
  vscodeProcess(): number | undefined {
    try {
      const pid = Number(
        fs.readFileSync(path.join(this.profile, 'code.lock'), 'utf8'),
      );
      return isRunning(pid) ? pid : undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * The extension that connects VS Code to the tests (`browser.executeWorkbench`), which
   * wdio-vscode-service otherwise starts with the options the launcher drops.
   */
  private installBridge(): void {
    const bridge = pathToFileURL(
      path.resolve('node_modules/wdio-vscode-service/dist/proxy/index.js'),
    ).href;
    const folder = path.join(this.extensions, 'turbo-e2e-tests.bridge-1.0.0');
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(
      path.join(folder, 'package.json'),
      JSON.stringify({
        name: 'bridge',
        publisher: 'turbo-e2e-tests',
        version: '1.0.0',
        engines: { vscode: '^1.94.0' },
        activationEvents: ['*'],
        main: './extension.js',
      }),
    );
    fs.writeFileSync(
      path.join(folder, 'extension.js'),
      `const vscode = require('vscode');
exports.activate = () => {
  void import(${JSON.stringify(bridge)}).then(({ run }) => run(vscode));
};
`,
    );
  }
}
