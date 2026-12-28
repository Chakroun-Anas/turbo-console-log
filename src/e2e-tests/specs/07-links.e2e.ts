import { isFreePanel, TURBO, turbo } from '../helpers/turbo';
import { vscode } from '../helpers/vscode';

describe('The buttons of the free panel', () => {
  it('open the page of Turbo Pro, and the articles open their own page', async () => {
    const { website } = await vscode.startFresh();
    await turbo.open(TURBO);
    await turbo.waitForPanel(TURBO, isFreePanel);
    const links = await turbo.clickEachLink();

    expect(links.some(({ isArticle }) => isArticle)).toBe(true);
    expect(links.some(({ isArticle }) => !isArticle)).toBe(true);
    for (const { isArticle, text, opened } of links) {
      const pages = opened.map((page) => new URL(page));
      const seen = pages.map(({ origin, pathname }) => origin + pathname);
      expect({ text, seen }).toEqual({
        text,
        seen: [
          isArticle
            ? expect.stringMatching(/^http:\/\/127\.0\.0\.1:\d+\/articles\/.+/)
            : `${website.address}/pro`,
        ],
      });
      // Tells the website that the visit comes from the panel.
      expect(pages[0].searchParams.get('utm_source')).toBe('panel');
    }
  });
});
