import { randomBytes } from 'crypto';
import * as vscode from 'vscode';
import { GlobalStateKey } from '@/entities';
import { isProUser } from '@/helpers/isProUser';
import { readFromGlobalState } from '@/helpers/readFromGlobalState';
import { writeToGlobalState } from '@/helpers/writeToGlobalState';
import { createTelemetryService } from '@/telemetry/telemetryService';
import {
  CLOSED_CONTENT,
  FALLBACK_CONTENT,
  LOADING_CONTENT,
  OPEN_PAGE_COMMAND,
  PanelContent,
  getPanelHtml,
} from './panelHtml';
import {
  FALLBACK_VARIANT,
  ServedPanel,
  fallbackPathOf,
  fetchPanel,
  toTurboUrl,
} from './fetchPanel';
import { isTurboInvestigationPresaleOpen } from './presale';
import { getForcedVariant, isActingAsPro } from './reviewSwitches';

/** What the panel shows: a variant or the offline content, and to whom. */
interface ShownPanel extends ServedPanel {
  isPro: boolean;
}

/**
 * The panel that presents Turbo Investigation. The website holds its variants:
 * each time the panel becomes visible, it asks for one, always the same for one
 * person while that variant is active.
 */
export class TurboInvestigationPanel implements vscode.WebviewViewProvider {
  public static readonly viewType = 'turboConsoleLogInvestigationPanel';

  private shown: ShownPanel | undefined;
  private openings = 0;

  constructor(private readonly context: vscode.ExtensionContext) {}

  resolveWebviewView(view: vscode.WebviewView): void {
    const images = vscode.Uri.joinPath(this.context.extensionUri, 'images');
    const { webview } = view;
    webview.options = { enableScripts: true, localResourceRoots: [images] };

    const frame = {
      nonce: randomBytes(16).toString('hex'),
      cspSource: webview.cspSource,
      iconUri: webview
        .asWebviewUri(vscode.Uri.joinPath(images, 'turbo-investigation.png'))
        .toString(),
    };
    const render = (content: PanelContent) => {
      const html = getPanelHtml(frame, content);
      // The same content again would only make it blink.
      if (webview.html !== html) webview.html = html;
    };

    webview.onDidReceiveMessage((message?: { command?: string }) => {
      if (message?.command === OPEN_PAGE_COMMAND) this.openPage();
    });
    view.onDidChangeVisibility(() => {
      if (view.visible) void this.open(view, render);
    });

    render(LOADING_CONTENT);
    void this.open(view, render);
  }

  private async open(
    view: vscode.WebviewView,
    render: (content: PanelContent) => void,
  ): Promise<void> {
    try {
      const opening = ++this.openings;
      void writeToGlobalState(
        this.context,
        GlobalStateKey.TURBO_INVESTIGATION_HAS_OPENED,
        true,
      );

      const panel = await this.getPanel();
      // Hidden in the meantime, or opened again: that opening counts, not this.
      if (opening !== this.openings || !view.visible) return;

      this.shown = panel ?? undefined;
      if (!panel) {
        render(CLOSED_CONTENT);
        return;
      }
      render(panel);
      this.report('shown', panel);
    } catch {
      // The view was closed while the website was answering.
    }
  }

  /** The panel to show, or null once pre-orders are closed. */
  private async getPanel(): Promise<ShownPanel | null> {
    const isPro = isActingAsPro() || isProUser(this.context);
    const keptVariant = readFromGlobalState<string>(
      this.context,
      GlobalStateKey.TURBO_INVESTIGATION_VARIANT,
    );
    try {
      const served = await fetchPanel(getForcedVariant() ?? keptVariant, isPro);
      if (!served) return null;
      if (served.variant !== keptVariant) {
        void writeToGlobalState(
          this.context,
          GlobalStateKey.TURBO_INVESTIGATION_VARIANT,
          served.variant,
        );
      }
      return { ...served, isPro };
    } catch {
      if (!isTurboInvestigationPresaleOpen()) return null;
      // Offline, or no answer: what is already there is better than less.
      return (
        this.shown ?? {
          ...FALLBACK_CONTENT,
          variant: FALLBACK_VARIANT,
          ctaPath: fallbackPathOf(isPro),
          isPro,
        }
      );
    }
  }

  /** Opens the pre-order page first: the report never delays it. */
  private openPage(): void {
    if (!this.shown) return;
    void vscode.env.openExternal(
      vscode.Uri.parse(toTurboUrl(this.shown.ctaPath)),
    );
    this.report('clicked', this.shown);
  }

  /** Sent without waiting: an error, or no answer, changes nothing here. */
  private report(
    interactionType: 'shown' | 'clicked',
    { variant, isPro }: ShownPanel,
  ): void {
    createTelemetryService()
      .reportTurboInvestigationPanelInteraction(interactionType, variant, isPro)
      .catch(() => undefined);
  }
}
