import axios from 'axios';
import * as vscode from 'vscode';
import { activate, deactivate } from '@/extension';
import { activateProMode } from '@/helpers';
import { showNotification } from '@/ui';
import { isOnline } from '@/pro/utilities/isOnline';
import { makeFakeVsCode, makeWebviewView } from '@/jest-tests/mocks/helpers';

jest.mock('axios');
jest.mock('@/ui');
jest.mock('@/pro/utilities/isOnline');
jest.mock('@/notifications', () => ({
  ...jest.requireActual('@/notifications/NotificationEvent'),
  showNotification: jest.fn(),
}));
jest.mock('@/helpers/setupNotificationListeners');
jest.mock('@/telemetry/telemetryService', () => {
  const service = new Proxy({}, { get: () => jest.fn(async () => undefined) });
  return { createTelemetryService: () => service };
});

const VERSION = '3.33.0';
const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date('2027-01-05T10:00:00Z');
const PRO_VIEWS = [
  'turboConsoleLogProView',
  'turboConsoleLogLogFiltersView',
  'turboConsoleLogLogCleanupConfigView',
];
const RELEASE_LAUNCHER = 'turboConsoleLogReleasePanelLauncher';
const RELEASE_PANEL = 'turboConsoleLogReleasePanel';
const FREE_LAUNCHER = 'turboConsoleLogFreemiumLauncher';
const TURBO_CONTAINER =
  'workbench.view.extension.turboConsoleLogProPanelContainer';
const BUNDLE = 'exports.turboConsoleLogPro = async () => {};';

const UPDATED = { EXTENSION_VERSION_HISTORY: ['3.32.0'] };
const PRO = {
  ...UPDATED,
  'license-key': 'TCLP-KEY',
  'pro-bundle': BUNDLE,
  version: '3.32.0',
};

type Machine = ReturnType<typeof makeFakeVsCode>;

async function openWindow(machine: Machine, version = VERSION) {
  deactivate();
  machine.openWindow(version);
  await activate(machine.context);
}

/** Opens the release panel of the side bar, as a click on its icon does. */
async function openReleaseIcon(machine: Machine) {
  const page = makeWebviewView();
  await machine
    .webviewProvider(RELEASE_PANEL)!
    .resolveWebviewView(page.view, {} as never, {} as never);
  return page;
}

async function activatePro(machine: Machine) {
  (vscode.window.showInputBox as jest.Mock).mockResolvedValue('TCLP-KEY');
  await machine.run('turboConsoleLog.activateTurboProBundle');
  // VS Code does not wait for the end of a command either.
  await new Promise(setImmediate);
}

describe('The release panel, from one window to the next', () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
    jest.setSystemTime(NOW);
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    (isOnline as jest.Mock).mockResolvedValue(true);
    (axios.get as jest.Mock).mockImplementation(async (url: string) => {
      if (url.endsWith('/api/activateTurboProBundle')) {
        return { data: { turboProBundle: BUNDLE } };
      }
      throw new Error('no answer');
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('for a free user', () => {
    it('never shows its icon after a first install, today or later', async () => {
      const machine = makeFakeVsCode();

      await openWindow(machine);
      expect(machine.shownViews()).toEqual([FREE_LAUNCHER]);
      expect(machine.badgeOf(RELEASE_LAUNCHER)).toBeUndefined();

      jest.setSystemTime(NOW.getTime() + DAY_MS);
      await openWindow(machine);
      expect(machine.shownViews()).toEqual([FREE_LAUNCHER]);

      // A patch without a panel of its own still points to this release.
      await openWindow(machine, '3.33.1');
      expect(machine.shownViews()).toEqual([FREE_LAUNCHER]);
    });

    it.each([
      ['the version before', UPDATED],
      ['a much older version', { EXTENSION_VERSION_HISTORY: ['3.9.0'] }],
      ['a version older than the history', { IS_NEW_USER: false }],
      [
        'a version that only kept which release notes were shown',
        { 'IS_NOTIFICATION_SHOWN_3.0.0': true },
      ],
    ])('shows its icon and badge after an update from %s', async (_, state) => {
      const machine = makeFakeVsCode(state);

      await openWindow(machine);

      expect(machine.shownViews()).toEqual([RELEASE_LAUNCHER]);
      expect(machine.badgeOf(RELEASE_LAUNCHER)?.value).toBe(1);
    });

    it('stops showing it 3 days after the update', async () => {
      const machine = makeFakeVsCode({ IS_NEW_USER: false });
      await openWindow(machine);

      jest.setSystemTime(NOW.getTime() + 2 * DAY_MS);
      await openWindow(machine);
      expect(machine.shownViews()).toEqual([RELEASE_LAUNCHER]);

      jest.setSystemTime(NOW.getTime() + 3 * DAY_MS);
      await openWindow(machine);
      expect(machine.shownViews()).toEqual([FREE_LAUNCHER]);
    });

    it('closes with "Got it", opens nothing else, and never comes back', async () => {
      const machine = makeFakeVsCode(UPDATED);
      await openWindow(machine);
      const page = await openReleaseIcon(machine);

      await page.send({ command: 'dismiss' });

      expect(machine.shownViews()).toEqual([FREE_LAUNCHER]);
      expect(machine.executed()).toEqual([]);

      await openWindow(machine);
      expect(machine.shownViews()).toEqual([FREE_LAUNCHER]);
    });

    it('adds nothing to the status bar', async () => {
      await openWindow(makeFakeVsCode(UPDATED));

      expect(vscode.window.createStatusBarItem).not.toHaveBeenCalled();
    });
  });

  describe('for a Pro user', () => {
    it('shows no icon and no badge after an update, only the Pro panel', async () => {
      const machine = makeFakeVsCode(PRO);

      await openWindow(machine);

      expect(machine.shownViews()).toEqual(PRO_VIEWS);
      expect(machine.badgeOf(RELEASE_LAUNCHER)).toBeUndefined();
    });
  });

  describe('when the user opens the panel with "What\'s New"', () => {
    const FREE = {
      EXTENSION_VERSION_HISTORY: [VERSION],
      [`HAS_SHOWN_RELEASE_PANEL_${VERSION}`]: true,
    };

    async function openWhatsNew(state: Record<string, unknown>) {
      const machine = makeFakeVsCode(state);
      await openWindow(machine);
      await machine.run('turboConsoleLog.showReleasePanel');
      return { machine, page: await openReleaseIcon(machine) };
    }

    it.each([
      ['the free panel', FREE, [], [FREE_LAUNCHER]],
      ['the Pro panel', PRO, PRO_VIEWS, PRO_VIEWS],
      // An update whose icon was not opened yet.
      ['the free panel after an update', UPDATED, [], [FREE_LAUNCHER]],
    ])(
      'goes back to %s with "Got it"',
      async (_, state, viewsMeanwhile, viewsAfter) => {
        const { machine, page } = await openWhatsNew(state);
        // The Pro views are never taken away, so they keep their state.
        expect(machine.shownViews()).toEqual([
          ...viewsMeanwhile,
          RELEASE_PANEL,
        ]);
        expect(machine.executed()).not.toContain(TURBO_CONTAINER);

        await page.send({ command: 'dismiss' });

        expect(machine.shownViews()).toEqual(viewsAfter);
        expect(machine.executed().slice(-1)).toEqual([TURBO_CONTAINER]);
      },
    );

    it.each([
      ['a free user', FREE, [FREE_LAUNCHER]],
      ['a Pro user', PRO, PRO_VIEWS],
    ])(
      'drops the release icon when %s goes elsewhere, and opens nothing',
      async (_, state, viewsAfter) => {
        const { machine, page } = await openWhatsNew(state);

        page.hide();

        expect(machine.shownViews()).toEqual(viewsAfter);
        expect(machine.executed()).not.toContain(TURBO_CONTAINER);
      },
    );
  });

  describe('when a free user activates Pro', () => {
    it('drops the pending release icon and badge, and opens the Pro panel', async () => {
      const machine = makeFakeVsCode(UPDATED);
      await openWindow(machine);
      expect(machine.shownViews()).toEqual([RELEASE_LAUNCHER]);

      await activatePro(machine);

      expect(machine.shownViews()).toEqual(PRO_VIEWS);
      expect(machine.badgeOf(RELEASE_LAUNCHER)).toBeUndefined();
      expect(machine.executed()).toContain(TURBO_CONTAINER);
      expect(showNotification).toHaveBeenCalledWith(
        '🎉 Turbo Console Log Pro Activated!',
        10000,
      );

      await openWindow(machine);
      expect(machine.shownViews()).toEqual(PRO_VIEWS);
    });

    it('offers a reload, and says why, only when Pro already ran in this window', async () => {
      // Its bundle is the one of this version: an update would download another.
      const machine = makeFakeVsCode({ ...PRO, version: VERSION });
      await openWindow(machine);
      (vscode.window.showInformationMessage as jest.Mock).mockResolvedValue(
        'Reload now',
      );

      await activatePro(machine);

      expect(vscode.window.showInformationMessage).toHaveBeenCalledWith(
        expect.stringMatching(/Pro Activated!.*already running.*reload/),
        'Reload now',
      );
      expect(machine.executed()).toContain('workbench.action.reloadWindow');
      expect(showNotification).not.toHaveBeenCalled();
    });

    it('stays on Pro when the first count of the logs ends after the activation', async () => {
      const machine = makeFakeVsCode({
        EXTENSION_VERSION_HISTORY: [VERSION],
        [`HAS_SHOWN_RELEASE_PANEL_${VERSION}`]: true,
      });
      machine.openWindow(VERSION);
      const starting = activate(machine.context);
      await machine.context.globalState.update('license-key', 'TCLP-KEY');
      await machine.context.globalState.update('pro-bundle', BUNDLE);
      activateProMode();
      await starting;

      expect(machine.shownViews()).toEqual(PRO_VIEWS);
    });

    it('keeps the free panel when the bundle does not start', async () => {
      (axios.get as jest.Mock).mockResolvedValue({
        data: { turboProBundle: 'throw new Error("damaged")' },
      });
      const machine = makeFakeVsCode({
        EXTENSION_VERSION_HISTORY: [VERSION],
        [`HAS_SHOWN_RELEASE_PANEL_${VERSION}`]: true,
      });
      await openWindow(machine);

      await activatePro(machine);

      expect(machine.shownViews()).toEqual([FREE_LAUNCHER]);
      expect(machine.state.has('license-key')).toBe(false);
    });
  });
});
