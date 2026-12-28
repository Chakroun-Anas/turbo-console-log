import { vscode } from './vscode';

/** Turbo's two icons in the activity bar, by the container of views each one opens. */
export const TURBO = 'turboConsoleLogProPanelContainer';
export const RELEASE = 'turboConsoleLogReleasePanelContainer';

/** What a panel shows now. */
export interface Panel {
  text: string;
  headings: number;
  /** Whether it has the "Got it" button, which only the release panel has. */
  hasGotIt: boolean;
}

/** The figures of the free panel, as it shows them, without the words around them. */
export interface Figures {
  /** Null when the panel has no figures at all. */
  total: string | null;
  /** The logs of each folder that is open. */
  folders: Record<string, string>;
  /** The logs of each log function, and their share of the total. */
  functions: Record<string, string>;
  /** For each folder: its files with logs, then the logs of the folder inside that has the most. */
  insights: string[];
}

/** A button or a card of the free panel, and the pages that a click on it opened. */
export interface ClickedLink {
  isArticle: boolean;
  text: string;
  opened: string[];
}

/** Turbo Console Log in the VS Code that is open, seen and used as a user does. */
export const turbo = {
  /** Turbo's icons in the activity bar, each with the text of its badge, or null for none. */
  async icons(): Promise<Record<string, string | null>> {
    return browser.execute(() => {
      const icons: Record<string, string | null> = {};
      for (const label of document.querySelectorAll(
        '.part.activitybar .action-item .action-label',
      )) {
        const [, container] =
          label.className.match(/workbench-view-extension-(\w+)/) ?? [];
        if (container && /turbo/i.test(container)) {
          const badge = label
            .closest('.action-item')
            ?.querySelector<HTMLElement>('.badge');
          icons[container] = badge?.offsetParent
            ? (badge.textContent?.trim() ?? '')
            : null;
        }
      }
      return icons;
    });
  },

  /** The text of what Turbo Console Log puts in the status bar. */
  async statusBar(): Promise<string[]> {
    return browser.execute(() =>
      [
        ...document.querySelectorAll(
          '.part.statusbar .statusbar-item[id*="turbo-console-log" i]',
        ),
      ].map((item) => item.textContent?.trim() ?? ''),
    );
  },

  /** Waits for the icon of `container`, which comes once the extension has started. */
  async waitForIcon(container: string): Promise<void> {
    await browser.waitUntil(async () => container in (await turbo.icons()), {
      timeout: 30_000,
      interval: 200,
      timeoutMsg: `${container} has no icon in the activity bar`,
    });
  },

  /** Waits for the icon of `container` and gives its badge, which comes a moment after it. */
  async badge(container: string): Promise<string | null> {
    await turbo.waitForIcon(container);
    await browser.pause(1_000);
    return (await turbo.icons())[container];
  },

  /** Which container of views the side bar shows, or null when it is closed. */
  async sideBar(): Promise<string | null> {
    return browser.execute(() => {
      const shown = [
        ...document.querySelectorAll<HTMLElement>(
          '.part.sidebar .composite[id]',
        ),
      ].find((composite) => composite.offsetParent && composite.offsetHeight);
      return shown?.id.replace('workbench.view.extension.', '') ?? null;
    });
  },

  /** Clicks the icon of `container`, unless its panel is already open: a click would close it. */
  async open(container: string): Promise<void> {
    await turbo.waitForIcon(container);
    await browser.waitUntil(
      async () => {
        if ((await turbo.sideBar()) === container) {
          return true;
        }
        await browser
          .$(
            // The whole item: the badge covers the middle of the icon.
            `.part.activitybar .action-item:has(.action-label[class*="workbench-view-extension-${container}"])`,
          )
          .click();
        return false;
      },
      {
        timeout: 15_000,
        interval: 1_000,
        timeoutMsg: `${container} did not open in the side bar`,
      },
    );
  },

  /** Clicks "What's New", the rocket at the top of the free panel. */
  async clickWhatsNew(): Promise<void> {
    await clickWhenReady(
      () => browser.$('.part.sidebar a.action-label.codicon-rocket').click(),
      'The panel has no "What\'s New" button',
    );
  },

  /** Clicks the line "What's New in v...", inside the free panel. */
  async clickWhatsNewLine(): Promise<void> {
    await clickWhenReady(
      () =>
        insidePanel(() => browser.$('[onclick="showReleasePanel()"]').click()),
      'The panel has no "What\'s New" line',
    );
  },

  async clickGotIt(): Promise<void> {
    await clickWhenReady(
      () => insidePanel(() => browser.$('[onclick="dismiss()"]').click()),
      'The panel has no "Got it" button',
    );
  },

  /** What the panel in the side bar shows, or null while VS Code is loading it. */
  async panel(): Promise<Panel | null> {
    try {
      return await insidePanel(() =>
        browser.execute(() => ({
          text: document.body.innerText.trim(),
          headings: document.querySelectorAll('h1, h2, h3, h4').length,
          hasGotIt: document.querySelector('[onclick="dismiss()"]') !== null,
        })),
      );
    } catch {
      // The page is replaced when its content changes.
      return null;
    }
  },

  /** The figures the free panel shows, once it is open. */
  async figures(): Promise<Figures> {
    let figures: Figures | null = null;
    await browser.waitUntil(
      async () => {
        figures = await readFigures().catch(() => null);
        return figures !== null;
      },
      { timeout: 10_000, timeoutMsg: 'The panel has no content' },
    );
    return figures!;
  },

  /** Clicks, one after the other, all that opens a page in the free panel. */
  async clickEachLink(): Promise<ClickedLink[]> {
    return insidePanel(async () => {
      const clicked: ClickedLink[] = [];
      for (const link of await browser
        .$$('[onclick*="openUrl"], a[href^="http"]')
        .getElements()) {
        if (!(await link.isDisplayed())) {
          continue;
        }
        const before = (await vscode.openedPages()).length;
        const text = (await link.getText()).trim();
        await link.click();
        await browser.waitUntil(
          async () => (await vscode.openedPages()).length > before,
          { timeout: 5_000, timeoutMsg: `"${text}" opened no page` },
        );
        clicked.push({
          isArticle: ((await link.getAttribute('class')) ?? '').includes(
            'article',
          ),
          text,
          opened: (await vscode.openedPages()).slice(before),
        });
      }
      return clicked;
    });
  },

  /**
   * Waits until the side bar shows the panel of `container` with content that `isExpected`, and
   * gives everything it showed until then.
   */
  async waitForPanel(
    container: string,
    isExpected: (panel: Panel) => boolean,
    timeout = 20_000,
  ): Promise<Panel[]> {
    const shown: Panel[] = [];
    await browser
      .waitUntil(
        async () => {
          if ((await turbo.sideBar()) !== container) {
            return false;
          }
          const panel = await turbo.panel();
          if (panel) {
            shown.push(panel);
          }
          return panel !== null && isExpected(panel);
        },
        { timeout, interval: 100 },
      )
      .catch(async () => {
        throw new Error(
          `${container} did not show what was expected. The side bar shows ${await turbo.sideBar()}, the panel ${JSON.stringify(shown.at(-1))}`,
        );
      });
    return shown;
  },
};

/** Enough to read, whatever the words are: a panel that is loading or empty has a line at most. */
const hasContent = ({ text, headings }: Panel) =>
  headings > 0 && text.length > 200;

export const isFreePanel = (panel: Panel) =>
  hasContent(panel) && !panel.hasGotIt;

/** The release notes that come with the extension, for when the website does not answer. */
export const isBuiltInNotes = (panel: Panel) =>
  hasContent(panel) && panel.hasGotIt;

/** Runs `action` inside the panel of the side bar, a page of its own two frames deep. */
async function insidePanel<T>(action: () => Promise<T>): Promise<T> {
  for (const frame of await browser.$$('iframe.webview.ready').getElements()) {
    if (!(await frame.isDisplayed())) {
      continue;
    }
    await browser.switchFrame(frame);
    try {
      const page = browser.$('#active-frame');
      await page.waitForExist({ timeout: 2_000 });
      await browser.switchFrame(page);
      return await action();
    } finally {
      await browser.switchFrame(null);
    }
  }
  throw new Error('The side bar shows no panel');
}

/** The figures of the free panel, or null while its page is being replaced and has nothing in it. */
async function readFigures(): Promise<Figures | null> {
  return insidePanel(() =>
    browser.execute(() => {
      if (!document.querySelector('h1, h2, h3, h4')) {
        return null;
      }
      const figures: Figures = {
        total:
          document
            .querySelector('.log-count-badge')
            ?.textContent?.match(/[\d.]+K?/)?.[0] ?? null,
        folders: {},
        functions: {},
        insights: [
          ...document.querySelectorAll('.impact-card .impact-metric'),
        ].map((figure) => figure.textContent?.trim() ?? ''),
      };
      for (const folder of document.querySelectorAll('.repo-bar')) {
        figures.folders[
          folder.querySelector('.repo-name')?.textContent?.trim() ?? ''
        ] =
          folder
            .querySelector('.repo-count')
            ?.textContent?.match(/[\d.]+K?/)?.[0] ?? '';
      }
      for (const card of document.querySelectorAll('.log-type-card')) {
        figures.functions[
          card.querySelector('.log-type-name')?.textContent?.trim() ?? ''
        ] =
          `${card.querySelector('.log-type-count')?.textContent?.trim()}, ${card.querySelector('.log-type-percentage')?.textContent?.trim()}`;
      }
      return figures;
    }),
  );
}

/** Clicks what VS Code may draw again at any moment, which makes a click on it fail. */
async function clickWhenReady(
  click: () => Promise<void>,
  timeoutMsg: string,
): Promise<void> {
  await browser.waitUntil(
    () =>
      click().then(
        () => true,
        () => false,
      ),
    { timeout: 10_000, interval: 200, timeoutMsg },
  );
}
