import * as vscode from 'vscode';
import { GlobalStateKey } from '@/entities';
import { makeExtensionContext } from '@/jest-tests/mocks/helpers';
import { createTelemetryService } from '@/telemetry/telemetryService';
import { fetchPanel } from '@/turboInvestigation/fetchPanel';
import { OPEN_PAGE_COMMAND } from '@/turboInvestigation/panelHtml';
import { TURBO_INVESTIGATION_CLOSES_AT } from '@/turboInvestigation/presale';
import { TurboInvestigationPanel } from '@/turboInvestigation/TurboInvestigationPanel';

jest.mock('@/telemetry/telemetryService');
jest.mock('@/turboInvestigation/fetchPanel', () => ({
  ...jest.requireActual('@/turboInvestigation/fetchPanel'),
  fetchPanel: jest.fn(),
}));

const fetchPanelMock = fetchPanel as jest.MockedFunction<typeof fetchPanel>;
const report = jest.fn();
const openExternal = vscode.env.openExternal as jest.Mock;

const PAGE = 'https://www.turboconsolelog.io/turbo-investigation';

const served = (variant: string, isPro = false) => ({
  variant,
  html: `<h1>Variant ${variant}</h1>`,
  css: `.only-${variant} { margin: 0; }`,
  ctaPath: `/turbo-investigation?event=ti-panel&variant=${variant}-${isPro ? 'pro' : 'free'}`,
});

/** Lets every pending answer reach the panel. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

const never = () => new Promise<never>(() => undefined);

/** A context that keeps what is written, as VS Code does. */
function contextWith(state: Record<string, unknown> = {}) {
  return {
    state,
    context: makeExtensionContext({
      extensionUri: { fsPath: '/extension' } as vscode.Uri,
      globalState: {
        get: (key: string) => state[key],
        update: async (key: string, value: unknown) => {
          state[key] = value;
        },
      } as unknown as vscode.ExtensionContext['globalState'],
    }),
  };
}

function openPanel(
  context: vscode.ExtensionContext,
  panel = new TurboInvestigationPanel(context),
) {
  const painted: string[] = [];
  let onVisibility: () => void = () => undefined;
  let onMessage: (message?: unknown) => void = () => undefined;
  const view = {
    visible: true,
    onDidChangeVisibility: (listener: () => void) => {
      onVisibility = listener;
    },
    webview: {
      options: {} as vscode.WebviewOptions,
      cspSource: 'https://*.vscode-cdn.net',
      asWebviewUri: ({ fsPath }: vscode.Uri) => `webview:${fsPath}`,
      onDidReceiveMessage: (listener: (message?: unknown) => void) => {
        onMessage = listener;
      },
      get html() {
        return painted[painted.length - 1] ?? '';
      },
      set html(html: string) {
        painted.push(html);
      },
    },
  };
  panel.resolveWebviewView(view as unknown as vscode.WebviewView);
  return {
    panel,
    view,
    painted,
    setVisible: (visible: boolean) => {
      view.visible = visible;
      onVisibility();
    },
    send: (message?: unknown) => onMessage(message),
    clickButton: () => onMessage({ command: OPEN_PAGE_COMMAND }),
  };
}

describe('TurboInvestigationPanel', () => {
  beforeEach(() => {
    jest.useFakeTimers({
      now: new Date('2026-12-14T09:00:00Z'),
      doNotFake: ['setImmediate'],
    });
    fetchPanelMock.mockReset().mockResolvedValue(served('A'));
    report.mockReset().mockResolvedValue(undefined);
    openExternal.mockReset().mockResolvedValue(true);
    (createTelemetryService as jest.Mock).mockReturnValue({
      reportTurboInvestigationPanelInteraction: report,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('what it shows', () => {
    it('is loading, then the variant of the website', async () => {
      const { view, painted } = openPanel(contextWith().context);
      expect(view.webview.html).toContain('Loading…');

      await settle();

      expect(painted).toHaveLength(2);
      expect(view.webview.html).toContain('<h1>Variant A</h1>');
      expect(view.webview.html).toContain('.only-A { margin: 0; }');
    });

    it('can load nothing but the images of the extension', () => {
      const { view } = openPanel(contextWith().context);

      expect(view.webview.options).toEqual({
        enableScripts: true,
        localResourceRoots: [{ fsPath: '/extension/images' }],
      });
      expect(view.webview.html).toContain(
        'src="webview:/extension/images/turbo-investigation.png"',
      );
      expect(view.webview.html).toContain("default-src 'none'");
    });

    it('uses a new nonce each time it is created', () => {
      const nonceOf = () =>
        /script-src 'nonce-([0-9a-f]{32})'/.exec(
          openPanel(contextWith().context).view.webview.html,
        )?.[1];
      const first = nonceOf();

      expect(first).toBeDefined();
      expect(nonceOf()).not.toBe(first);
    });

    it('does not paint the same content again, which would make it blink', async () => {
      const { painted, setVisible } = openPanel(contextWith().context);
      await settle();
      setVisible(false);
      setVisible(true);
      await settle();

      expect(fetchPanelMock).toHaveBeenCalledTimes(2);
      expect(painted).toHaveLength(2);
    });

    it('says that pre-orders are closed, without a report or a page to open', async () => {
      fetchPanelMock.mockResolvedValue(null);
      const { view, clickButton } = openPanel(contextWith().context);
      await settle();
      clickButton();

      expect(view.webview.html).toContain('Pre-orders are closed.');
      expect(report).not.toHaveBeenCalled();
      expect(openExternal).not.toHaveBeenCalled();
    });
  });

  describe('the variant of one person', () => {
    it('is kept, and asked for the next time', async () => {
      const { state, context } = contextWith();
      openPanel(context);
      await settle();
      expect(fetchPanelMock).toHaveBeenLastCalledWith(undefined, false);
      expect(state[GlobalStateKey.TURBO_INVESTIGATION_VARIANT]).toBe('A');

      openPanel(context);
      await settle();
      expect(fetchPanelMock).toHaveBeenLastCalledWith('A', false);
    });

    it('changes when the website serves another one', async () => {
      const { state, context } = contextWith({
        [GlobalStateKey.TURBO_INVESTIGATION_VARIANT]: 'A',
      });
      fetchPanelMock.mockResolvedValue(served('F'));
      openPanel(context);
      await settle();

      expect(state[GlobalStateKey.TURBO_INVESTIGATION_VARIANT]).toBe('F');
    });

    it('is kept through an opening without an answer', async () => {
      const { state, context } = contextWith({
        [GlobalStateKey.TURBO_INVESTIGATION_VARIANT]: 'E',
      });
      fetchPanelMock.mockRejectedValue(new Error('offline'));
      openPanel(context);
      await settle();

      expect(state[GlobalStateKey.TURBO_INVESTIGATION_VARIANT]).toBe('E');
    });

    it('tells the website who is a Pro owner', async () => {
      const { context } = contextWith({
        'license-key': 'LICENSE',
        'pro-bundle': 'BUNDLE',
      });
      fetchPanelMock.mockResolvedValue(served('A', true));
      openPanel(context);
      await settle();

      expect(fetchPanelMock).toHaveBeenCalledWith(undefined, true);
      expect(report).toHaveBeenCalledWith('shown', 'A', true);
    });
  });

  describe('when the website does not answer', () => {
    beforeEach(() => {
      fetchPanelMock.mockRejectedValue(new Error('offline'));
    });

    it('shows the content of the extension, counted as "fallback"', async () => {
      const { view, clickButton } = openPanel(contextWith().context);
      await settle();
      clickButton();

      expect(view.webview.html).toContain(
        'Track every change automatically. Review it before you commit.',
      );
      expect(openExternal).toHaveBeenCalledWith(
        `${PAGE}?event=ti-panel&variant=fallback-free`,
      );
      expect(report.mock.calls).toEqual([
        ['shown', 'fallback', false],
        ['clicked', 'fallback', false],
      ]);
    });

    it('keeps the variant that is already there', async () => {
      fetchPanelMock.mockResolvedValueOnce(served('E'));
      const { view, setVisible } = openPanel(contextWith().context);
      await settle();
      setVisible(false);
      setVisible(true);
      await settle();

      expect(view.webview.html).toContain('<h1>Variant E</h1>');
      expect(report).toHaveBeenLastCalledWith('shown', 'E', false);
    });

    it('is closed after the last day', async () => {
      jest.setSystemTime(TURBO_INVESTIGATION_CLOSES_AT);
      const { view } = openPanel(contextWith().context);
      await settle();

      expect(view.webview.html).toContain('Pre-orders are closed.');
    });
  });

  describe('the button', () => {
    it('opens the page of the variant shown', async () => {
      const { clickButton } = openPanel(contextWith().context);
      await settle();
      clickButton();

      expect(openExternal).toHaveBeenCalledTimes(1);
      expect(openExternal).toHaveBeenCalledWith(
        `${PAGE}?event=ti-panel&variant=A-free`,
      );
    });

    it('opens no other website, whatever is served', async () => {
      fetchPanelMock.mockResolvedValue({
        ...served('A'),
        ctaPath: 'https://example.com/',
      });
      const { clickButton } = openPanel(contextWith().context);
      await settle();
      clickButton();

      expect(openExternal).toHaveBeenCalledWith(PAGE);
    });

    it('opens nothing for another message, nor the address it holds', async () => {
      const { send } = openPanel(contextWith().context);
      await settle();
      send(undefined);
      send({ command: 'openUrl', url: 'https://example.com/' });

      expect(openExternal).not.toHaveBeenCalled();
      expect(report).not.toHaveBeenCalledWith(
        'clicked',
        expect.anything(),
        expect.anything(),
      );
    });

    it('does nothing while the panel is loading', () => {
      fetchPanelMock.mockImplementation(never);
      openPanel(contextWith().context).clickButton();

      expect(openExternal).not.toHaveBeenCalled();
      expect(report).not.toHaveBeenCalled();
    });
  });

  describe('its analytics', () => {
    const openings = () =>
      report.mock.calls.filter(([type]) => type === 'shown').length;

    it('report an opening each time it becomes visible', async () => {
      const { setVisible } = openPanel(contextWith().context);
      await settle();
      expect(openings()).toBe(1);

      setVisible(false);
      await settle();
      expect(openings()).toBe(1);

      setVisible(true);
      await settle();
      expect(openings()).toBe(2);
      expect(report).toHaveBeenLastCalledWith('shown', 'A', false);
    });

    it('report no opening when it is hidden before the answer', async () => {
      const { setVisible } = openPanel(contextWith().context);
      setVisible(false);
      await settle();

      expect(report).not.toHaveBeenCalled();
    });

    it('report one opening when it is hidden and shown again before the answer', async () => {
      const { setVisible } = openPanel(contextWith().context);
      setVisible(false);
      setVisible(true);
      await settle();

      expect(openings()).toBe(1);
    });

    it('report a click once per click', async () => {
      const { clickButton } = openPanel(contextWith().context);
      await settle();
      report.mockClear();

      clickButton();
      expect(report.mock.calls).toEqual([['clicked', 'A', false]]);

      clickButton();
      expect(report).toHaveBeenCalledTimes(2);
    });

    it.each([
      ['fails', () => Promise.reject(new Error('offline'))],
      ['never answers', never],
    ])(
      'delay neither the panel nor the button when a report %s',
      async (_, send) => {
        report.mockImplementation(send);
        const { view, clickButton } = openPanel(contextWith().context);
        await settle();
        expect(view.webview.html).toContain('<h1>Variant A</h1>');

        clickButton();
        expect(openExternal).toHaveBeenCalledTimes(1);
        await settle();
      },
    );

    it('open the page before they report the click', async () => {
      const { clickButton } = openPanel(contextWith().context);
      await settle();
      report.mockClear();
      clickButton();

      expect(openExternal.mock.invocationCallOrder[0]).toBeLessThan(
        report.mock.invocationCallOrder[0],
      );
    });
  });

  it('remembers that it was opened, which ends the badge', () => {
    const { state, context } = contextWith();
    openPanel(context);

    expect(state[GlobalStateKey.TURBO_INVESTIGATION_HAS_OPENED]).toBe(true);
  });

  it('survives a view closed while the website answers', async () => {
    const { view } = openPanel(contextWith().context);
    Object.defineProperty(view, 'visible', {
      get: () => {
        throw new Error('Webview is disposed');
      },
    });

    await expect(settle()).resolves.toBeUndefined();
    expect(report).not.toHaveBeenCalled();
  });
});
