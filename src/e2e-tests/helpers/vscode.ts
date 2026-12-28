import { Key } from 'webdriverio';
import type { Build } from './builds';
import { type Behaviour, FakeWebsite } from './FakeWebsite';
import {
  isRunning,
  OPENED_PAGES,
  type ProjectFiles,
  TestMachine,
} from './testMachine';

/** How long VS Code may take to show its window, or to close, while others run beside it. */
const WINDOW_TIMEOUT_MS = 60_000;

let openWebsite: FakeWebsite | undefined;

/** A machine whose VS Code is open, and the website its Turbo Console Log calls. */
export interface Started {
  machine: TestMachine;
  website: FakeWebsite;
}

export interface StartOptions {
  build?: Build;
  website?: Behaviour;
  project?: ProjectFiles;
  /** The folders of the project to open side by side, instead of the project itself. */
  folders?: string[];
}

/** VS Code itself: opening and closing it, on a machine with Turbo Console Log. */
export const vscode = {
  /**
   * Opens VS Code on a machine where Turbo Console Log was just installed: nothing is left of the
   * test before, and the fake website is open.
   */
  async startFresh(options: StartOptions = {}): Promise<Started> {
    const machine = TestMachine.current();
    await openWebsite?.stop();
    const website = new FakeWebsite();
    website.behaviour = options.website ?? 'answers';
    openWebsite = website;
    await website.start();
    await vscode.reopen(() => {
      machine.reset(options.project);
      if (options.folders) {
        machine.openFolders(options.folders);
      }
      machine.installExtension(options.build ?? 'tested', website.address);
    });
    return { machine, website };
  },

  /** Closes VS Code, runs `whileClosed`, and opens it again on the same project and profile. */
  async reopen(whileClosed: () => void = () => undefined): Promise<void> {
    // Read first: VS Code deletes the file that holds it when it starts to close, and keeps its
    // profile open until its process ends.
    const pid = TestMachine.current().vscodeProcess();
    // The driver stays up, so that the same worker can open VS Code again.
    await browser.deleteSession({ shutdownDriver: false });
    const deadline = Date.now() + WINDOW_TIMEOUT_MS;
    while (pid !== undefined && isRunning(pid)) {
      if (Date.now() > deadline) {
        throw new Error('VS Code did not close');
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    whileClosed();
    await browser.reloadSession();
    await browser
      .$('.monaco-workbench')
      .waitForDisplayed({ timeout: WINDOW_TIMEOUT_MS });
    // VS Code connects to the tests a moment after its window shows.
    await browser.waitUntil(
      async () => {
        try {
          return await browser.executeWorkbench(() => true);
        } catch {
          return false;
        }
      },
      {
        timeout: WINDOW_TIMEOUT_MS,
        interval: 200,
        timeoutMsg: 'VS Code did not connect to the tests',
      },
    );
  },

  /** The pages the extension asked VS Code to open in a browser, since VS Code started. */
  async openedPages(): Promise<string[]> {
    return browser.executeWorkbench(
      (_vscode, name: string) =>
        ((globalThis as Record<string, unknown>)[name] as string[]) ?? [],
      OPENED_PAGES,
    );
  },

  /** Whether the Command Palette offers the command `title` to who types it. */
  async paletteOffers(title: string): Promise<boolean> {
    await browser.keys(Key.F1);
    const input = browser.$('.quick-input-widget input[type="text"]');
    await input.waitForDisplayed();
    await input.addValue(title);
    const isOffered = await browser
      .waitUntil(
        () =>
          browser.execute(
            (wanted) =>
              [
                ...document.querySelectorAll(
                  '.quick-input-widget .monaco-list-row',
                ),
              ].some((row) => row.textContent?.includes(wanted)),
            title,
          ),
        { timeout: 3_000, interval: 200 },
      )
      .catch(() => false);
    await browser.keys(Key.Escape);
    await input.waitForDisplayed({ reverse: true });
    return isOffered === true;
  },
};
