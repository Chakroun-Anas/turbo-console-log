import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { viewsShownWith } from '@/jest-tests/mocks/helpers/fakeVsCode';

const ROOT = join(__dirname, '../../..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const manifest = JSON.parse(read('package.json'));
const { commands, keybindings, menus, viewsContainers } = manifest.contributes;

type Entry = { command: string; when?: string; group?: string };

const PRO_VIEWS = [
  'turboConsoleLogProView',
  'turboConsoleLogLogFiltersView',
  'turboConsoleLogLogCleanupConfigView',
];

describe('Turbo Investigation in the package', () => {
  it('is gone: no icon, no view, no image', () => {
    expect(
      viewsContainers.activitybar.map(({ id }: { id: string }) => id),
    ).toEqual([
      'turboConsoleLogProPanelContainer',
      'turboConsoleLogReleasePanelContainer',
    ]);
    expect(read('package.json')).not.toMatch(/investigation/i);
    expect(read('.vscodeignore')).not.toMatch(/investigation/i);
    expect(existsSync(join(ROOT, 'images/turbo-investigation.png'))).toBe(
      false,
    );
  });
});

describe('Views of the package', () => {
  const PRO = {
    'turboConsoleLog:isInitialized': true,
    'turboConsoleLog:isPro': true,
  };
  const FREE = { 'turboConsoleLog:isInitialized': true };
  const PENDING = {
    'turboConsoleLog:isNewRelease': true,
    'turboConsoleLog:isReleaseLauncherMode': true,
  };

  it('shows the Pro views to a Pro user, a pending release or not', () => {
    expect(viewsShownWith(PRO)).toEqual(PRO_VIEWS);
    expect(viewsShownWith({ ...PRO, ...PENDING })).toEqual(
      expect.arrayContaining(PRO_VIEWS),
    );
  });

  it('shows a free user the release icon in place of the free panel', () => {
    expect(viewsShownWith(FREE)).toEqual(['turboConsoleLogFreemiumPanel']);
    expect(viewsShownWith({ ...FREE, ...PENDING })).toEqual([
      'turboConsoleLogReleasePanelLauncher',
    ]);
  });
});

describe('The "What\'s New" button', () => {
  const buttons: Entry[] = menus['view/title'].filter(
    ({ command }: Entry) => command === 'turboConsoleLog.showReleasePanel',
  );

  it.each(['turboConsoleLogFreemiumPanel', 'turboConsoleLogProView'])(
    'is at the top of %s',
    (view) => {
      const button = buttons.find(({ when }) => when === `view == ${view}`);
      expect(button?.group).toMatch(/^navigation/);
    },
  );

  it('has an icon, and a short name', () => {
    const command = commands.find(
      ({ command }: Entry) => command === 'turboConsoleLog.showReleasePanel',
    );
    expect(command.icon).toMatch(/^\$\(.+\)$/);
    expect(command.shortTitle).toBe("What's New");
  });

  it('stays in the Command Palette for everyone', () => {
    expect(
      menus.commandPalette.map(({ command }: Entry) => command),
    ).not.toContain('turboConsoleLog.showReleasePanel');
  });
});

describe('Commands of the package', () => {
  it('shows "Search Logs" at the top of the Pro panel, and its full name in the Command Palette', () => {
    const command = commands.find(
      ({ command }: Entry) => command === 'turboConsoleLogPro.searchLogs',
    );
    expect(command.shortTitle).toBe('Search Logs');
    expect(command.title).toBe('Turbo Console Log Pro: Search Logs');
  });

  it('has no shortcut left to activate Turbo Pro, but keeps the command', () => {
    expect(
      keybindings.filter(
        ({ command, key }: { command: string; key: string }) =>
          command === 'turboConsoleLog.activateTurboProBundle' ||
          key === 'alt+shift+p',
      ),
    ).toEqual([]);
    expect(commands).toContainEqual(
      expect.objectContaining({
        command: 'turboConsoleLog.activateTurboProBundle',
      }),
    );
  });

  it('shows every Pro command in the Command Palette only when Pro is active', () => {
    const proCommands = commands
      .map(({ command }: Entry) => command)
      .filter((command: string) => command.startsWith('turboConsoleLogPro.'));

    expect(proCommands.length).toBeGreaterThanOrEqual(7);
    for (const command of proCommands) {
      expect(menus.commandPalette).toContainEqual({
        command,
        when: 'turboConsoleLog:isPro',
      });
    }
  });
});
