import fs from 'node:fs';
import path from 'node:path';
import { buildFolder } from '../helpers/builds';
import { TURBO, turbo } from '../helpers/turbo';
import { vscode } from '../helpers/vscode';

interface Command {
  command: string;
  title: string;
}

/** The commands of the extension, with the titles this release gives them. */
const COMMANDS: Command[] = JSON.parse(
  fs.readFileSync(path.join(buildFolder('tested'), 'package.json'), 'utf8'),
).contributes.commands;

const FREE_COMMANDS = [
  'turboConsoleLog.activateTurboProBundle',
  'turboConsoleLog.showReleasePanel',
];

describe('The Command Palette of a free user', () => {
  it('offers to activate Turbo Pro and "What\'s New", and no command of Turbo Pro', async () => {
    const proCommands = COMMANDS.filter(({ command }) =>
      command.startsWith('turboConsoleLogPro.'),
    );
    expect(proCommands.length).toBeGreaterThan(0);
    await vscode.startFresh();
    await turbo.waitForIcon(TURBO);

    for (const id of FREE_COMMANDS) {
      const { title } = COMMANDS.find(({ command }) => command === id)!;
      expect([title, await vscode.paletteOffers(title)]).toEqual([title, true]);
    }
    for (const { title } of proCommands) {
      expect([title, await vscode.paletteOffers(title)]).toEqual([
        title,
        false,
      ]);
    }
  });
});
