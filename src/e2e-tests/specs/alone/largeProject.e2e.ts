import path from 'node:path';
import { LOGS_FOLDER } from '../../helpers/builds';
import type { ProjectFiles } from '../../helpers/testMachine';
import { isFreePanel, TURBO, turbo } from '../../helpers/turbo';
import { vscode } from '../../helpers/vscode';

const FOLDERS = 200;
const FILES_PER_FOLDER = 100;
/** One file out of five has a log: 4,000 logs in 20,000 files. */
const FILES_PER_LOG = 5;

/** A generous limit: it catches a count that never ends, not a slow machine. */
const ICON_WITHIN_MS = 60_000;

/** About a hundred lines of code for each file. */
const CODE = Array.from(
  { length: 25 },
  (_, step) =>
    `  const step${step} = value * ${step} + items.length;\n  if (step${step} > 100) {\n    items.push(step${step});\n  }\n`,
).join('');

function largeProject(): ProjectFiles {
  const files: ProjectFiles = {};
  for (let index = 0; index < FOLDERS * FILES_PER_FOLDER; index++) {
    const log =
      index % FILES_PER_LOG === 0 ? "  console.log('value', value);\n" : '';
    files[
      `module${Math.floor(index / FILES_PER_FOLDER)}/file${index % FILES_PER_FOLDER}.ts`
    ] =
      `export function run${index}(value: number, items: number[]) {\n${log}${CODE}  return items;\n}\n`;
  }
  return files;
}

describe('In a very large project', () => {
  it('the icon and the panel come with the right figures once the logs are counted', async () => {
    await vscode.startFresh({ project: largeProject() });
    // Since the window opened.
    const elapsed = () => browser.execute(() => Math.round(performance.now()));
    const connected = await elapsed();
    let icons = await turbo.icons();
    const picture = path.join(LOGS_FOLDER, 'large-project-meanwhile.png');
    const hadToWait = !(TURBO in icons);
    if (hadToWait) {
      await browser.saveScreenshot(picture);
    }
    // Until its icon comes, the user sees nothing of Turbo: no icon, so no half-counted figure.
    while (!(TURBO in icons)) {
      expect(icons).toEqual({});
      if ((await elapsed()) > ICON_WITHIN_MS) {
        throw new Error('The icon of Turbo did not come');
      }
      await browser.pause(50);
      icons = await turbo.icons();
    }
    const shown = await elapsed();
    expect(await turbo.badge(TURBO)).toBe('4K');
    await turbo.open(TURBO);
    await turbo.waitForPanel(TURBO, isFreePanel);
    expect(await turbo.figures()).toEqual({
      total: '4K',
      folders: { project: '4000' },
      functions: { 'console.log': '4000, 100%' },
      insights: ['4000'],
    });
    console.log(
      `Large project: the icon came ${shown} ms after the window opened ${hadToWait ? `(the tests saw none from ${connected} ms; picture: ${picture})` : '(before the tests could look)'}`,
    );
  });
});
