import {
  isBuiltInNotes,
  isFreePanel,
  RELEASE,
  TURBO,
  turbo,
} from '../helpers/turbo';
import { vscode } from '../helpers/vscode';

/** The free panel, then the release panel with its built-in notes, neither of them ever blank. */
async function expectBothPanels(): Promise<void> {
  await turbo.open(TURBO);
  const free = await turbo.waitForPanel(TURBO, isFreePanel);
  await turbo.clickWhatsNew();
  // The extension gives the website eight seconds to answer.
  const release = await turbo.waitForPanel(RELEASE, isBuiltInNotes);
  for (const { text } of [...free, ...release]) {
    expect(text).not.toBe('');
  }
}

describe('Without the website, the free panel and the release panel show their content', () => {
  it('when the website is down', async () => {
    const { website } = await vscode.startFresh();
    await website.stop();
    await vscode.reopen();
    await expectBothPanels();
  });

  it('when the website answers with an error', async () => {
    const { website } = await vscode.startFresh({ website: 'fails' });
    await expectBothPanels();
    expect(website.requests).toContain('/api/releasePanel');
  });

  it('when the website never answers', async () => {
    const { website } = await vscode.startFresh({ website: 'hangs' });
    await expectBothPanels();
    expect(website.requests).toContain('/api/releasePanel');
  });
});
