import * as vscode from 'vscode';
import { GlobalStateKey } from '@/entities';
import { makeExtensionContext } from '@/jest-tests/mocks/helpers';
import { activateTurboInvestigation } from '@/turboInvestigation';
import { TURBO_INVESTIGATION_CLOSES_AT } from '@/turboInvestigation/presale';
import { TurboInvestigationLauncher } from '@/turboInvestigation/TurboInvestigationLauncher';
import { TurboInvestigationPanel } from '@/turboInvestigation/TurboInvestigationPanel';

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW_MS = Date.parse('2026-12-14T09:00:00Z');
const FOCUS_COMMAND = 'turboConsoleLogInvestigationPanel.focus';
const IS_SHOWN = 'turboConsoleLog:isInvestigationShown';
const IS_LAUNCHER_MODE = 'turboConsoleLog:isInvestigationLauncherMode';

const getCommands = vscode.commands.getCommands as jest.Mock;
const executeCommand = vscode.commands.executeCommand as jest.Mock;
const createTreeView = vscode.window.createTreeView as jest.Mock;
const registerWebviewViewProvider = vscode.window
  .registerWebviewViewProvider as jest.Mock;

const settle = () => new Promise((resolve) => setImmediate(resolve));

async function start(state: Record<string, unknown> = {}) {
  let onVisibility: (event: { visible: boolean }) => void = () => undefined;
  const launcher = {
    badge: undefined as vscode.ViewBadge | undefined,
    onDidChangeVisibility: jest.fn((listener) => {
      onVisibility = listener;
      return { dispose: jest.fn() };
    }),
    dispose: jest.fn(),
  };
  createTreeView.mockReturnValue(launcher);
  const context = makeExtensionContext({
    subscriptions: [],
    globalState: {
      get: (key: string) => state[key],
      update: async (key: string, value: unknown) => {
        state[key] = value;
      },
    } as unknown as vscode.ExtensionContext['globalState'],
  });

  activateTurboInvestigation(context);
  await settle();

  return {
    state,
    context,
    launcher,
    setLauncherVisible: (visible: boolean) => onVisibility({ visible }),
  };
}

/** The context keys as VS Code holds them after the calls made so far. */
const contextKeys = () =>
  Object.fromEntries(
    executeCommand.mock.calls
      .filter(([command]) => command === 'setContext')
      .map(([, key, value]) => [key, value]),
  );

describe('activateTurboInvestigation', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW_MS, doNotFake: ['setImmediate'] });
    getCommands.mockReset().mockResolvedValue([FOCUS_COMMAND]);
    executeCommand.mockReset();
    createTreeView.mockReset();
    registerWebviewViewProvider
      .mockReset()
      .mockReturnValue({ dispose: jest.fn() });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    ['a free user', {}],
    ['a Pro owner', { 'license-key': 'LICENSE', 'pro-bundle': 'BUNDLE' }],
  ])('shows the icon, with its badge, to %s', async (_, state) => {
    const { launcher, context } = await start(state);

    expect(createTreeView).toHaveBeenCalledWith(
      TurboInvestigationLauncher.viewType,
      { treeDataProvider: expect.any(TurboInvestigationLauncher) },
    );
    expect(registerWebviewViewProvider).toHaveBeenCalledWith(
      TurboInvestigationPanel.viewType,
      expect.any(TurboInvestigationPanel),
    );
    expect(launcher.badge).toEqual({
      value: 1,
      tooltip: 'New: Turbo Investigation',
    });
    expect(contextKeys()).toEqual({
      [IS_SHOWN]: true,
      [IS_LAUNCHER_MODE]: true,
    });
    expect(context.subscriptions).toHaveLength(3);
  });

  it('is shown until the last minute of the pre-orders, then gone', async () => {
    jest.setSystemTime(TURBO_INVESTIGATION_CLOSES_AT.getTime() - 1);
    await start();
    expect(contextKeys()[IS_SHOWN]).toBe(true);

    executeCommand.mockClear();
    createTreeView.mockClear();
    registerWebviewViewProvider.mockClear();
    getCommands.mockClear();
    jest.setSystemTime(TURBO_INVESTIGATION_CLOSES_AT);
    await start();

    expect(getCommands).not.toHaveBeenCalled();
    expect(executeCommand).not.toHaveBeenCalled();
    expect(createTreeView).not.toHaveBeenCalled();
    expect(registerWebviewViewProvider).not.toHaveBeenCalled();
  });

  describe('the badge', () => {
    it('counts its 7 days from the first time', async () => {
      const { state } = await start();
      expect(state[GlobalStateKey.TURBO_INVESTIGATION_FIRST_SEEN]).toBe(NOW_MS);

      jest.setSystemTime(NOW_MS + 7 * DAY_MS - 1);
      expect((await start(state)).launcher.badge).toBeDefined();
      expect(state[GlobalStateKey.TURBO_INVESTIGATION_FIRST_SEEN]).toBe(NOW_MS);

      jest.setSystemTime(NOW_MS + 7 * DAY_MS);
      expect((await start(state)).launcher.badge).toBeUndefined();
      expect(contextKeys()).toEqual({
        [IS_SHOWN]: true,
        [IS_LAUNCHER_MODE]: false,
      });
    });

    it('is gone once the panel was opened', async () => {
      const { launcher } = await start({
        [GlobalStateKey.TURBO_INVESTIGATION_FIRST_SEEN]: NOW_MS,
        [GlobalStateKey.TURBO_INVESTIGATION_HAS_OPENED]: true,
      });

      expect(launcher.badge).toBeUndefined();
      expect(contextKeys()[IS_LAUNCHER_MODE]).toBe(false);
    });

    it('goes away at the first click, which brings the panel', async () => {
      const { launcher, setLauncherVisible } = await start();

      setLauncherVisible(false);
      expect(launcher.badge).toBeDefined();
      expect(contextKeys()[IS_LAUNCHER_MODE]).toBe(true);

      setLauncherVisible(true);
      expect(launcher.badge).toBeUndefined();
      expect(contextKeys()).toEqual({
        [IS_SHOWN]: true,
        [IS_LAUNCHER_MODE]: false,
      });
    });
  });

  it('leaves alone a window that was not reloaded since the update', async () => {
    getCommands.mockResolvedValue(['turboConsoleLogFreemiumPanel.focus']);
    await start();

    expect(createTreeView).not.toHaveBeenCalled();
    expect(registerWebviewViewProvider).not.toHaveBeenCalled();
    expect(executeCommand).not.toHaveBeenCalled();
  });

  it.each([
    [
      'the list of commands',
      () => getCommands.mockRejectedValue(new Error('no answer')),
    ],
    [
      'the registration',
      () =>
        registerWebviewViewProvider.mockImplementation(() => {
          throw new Error('already registered');
        }),
    ],
  ])('never throws, and hides its icon, when %s fails', async (_, fail) => {
    fail();

    await expect(start()).resolves.toBeDefined();
    expect(contextKeys()).toEqual({});
  });
});
