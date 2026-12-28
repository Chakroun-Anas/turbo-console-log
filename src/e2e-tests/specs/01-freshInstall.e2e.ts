import { isFreePanel, TURBO, turbo } from '../helpers/turbo';
import { vscode } from '../helpers/vscode';

describe('After a first install', () => {
  it('opens the free panel with its content, and shows no release icon', async () => {
    await vscode.startFresh();
    // The second start must not take the first one for an older version.
    for (let start = 1; start <= 2; start++) {
      await turbo.open(TURBO);
      await turbo.waitForPanel(TURBO, isFreePanel);
      expect(Object.keys(await turbo.icons())).toEqual([TURBO]);
      expect(await turbo.statusBar()).toEqual([]);
      if (start === 1) {
        await vscode.reopen();
      }
    }
  });
});
