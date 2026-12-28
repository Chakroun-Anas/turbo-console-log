import { WEBSITE_NOTES_TITLE } from '../helpers/FakeWebsite';
import { isFreePanel, RELEASE, TURBO, turbo } from '../helpers/turbo';
import { vscode } from '../helpers/vscode';

describe('"What\'s New", at the top of the free panel', () => {
  it('opens the release panel in the side bar, and "Got it" goes back to the free panel', async () => {
    await vscode.startFresh();
    await turbo.open(TURBO);
    await turbo.waitForPanel(TURBO, isFreePanel);
    for (const click of [
      turbo.clickWhatsNew,
      turbo.clickWhatsNewLine,
      turbo.clickWhatsNew,
    ]) {
      await click();
      await turbo.waitForPanel(
        RELEASE,
        ({ text, hasGotIt }) => hasGotIt && text.includes(WEBSITE_NOTES_TITLE),
      );
      await turbo.clickGotIt();
      await turbo.waitForPanel(TURBO, isFreePanel);
      expect(Object.keys(await turbo.icons())).toEqual([TURBO]);
    }
  });
});
