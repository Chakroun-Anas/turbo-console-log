import * as vscode from 'vscode';
import axios from 'axios';
import { getDynamicHtml } from './TurboProShowcasePanel/html/getDynamicHtml';
import {
  DynamicFreemiumPanel,
  DynamicFreemiumPanelContent,
} from './TurboProShowcasePanel/types';
import { createTelemetryService } from '../telemetry/telemetryService';
import { writeToGlobalState } from '../helpers/writeToGlobalState';
import { GlobalStateKey } from '@/entities';
import { isTestMode } from '@/runTime';
import { isProUser } from '../helpers/isProUser';
import { RELEASE_PANEL_FALLBACK_CONTENT } from './releasePanelFallbackContent';
import { splitReleasePanelContent } from './releasePanelContent';

const TURBO_WEBSITE_BASE_URL = isTestMode()
  ? 'http://localhost:3000'
  : 'https://www.turboconsolelog.io';

export class TurboReleasePanel implements vscode.WebviewViewProvider {
  public static readonly viewType = 'turboConsoleLogReleasePanel';

  /**
   * Whether the user opened the panel with "What's New", rather than with the
   * icon shown after an update.
   */
  public isOpenedOnDemand = false;

  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly version: string,
  ) {}

  async resolveWebviewView(webviewView: vscode.WebviewView): Promise<void> {
    webviewView.webview.options = { enableScripts: true };

    webviewView.webview.html = this.getLoadingHtml(this.version);

    webviewView.webview.onDidReceiveMessage(async (message) => {
      switch (message.command) {
        case 'openUrl':
          vscode.env.openExternal(vscode.Uri.parse(message.url));
          break;
        case 'trackCtaClick': {
          const telemetryService = createTelemetryService();
          telemetryService.reportReleasePanelCtaClick(
            message.ctaUrl,
            message.variant,
            this.version,
          );
          break;
        }
        case 'activatePro':
          await vscode.commands.executeCommand(
            'turboConsoleLog.activateTurboProBundle',
          );
          break;
        case 'dismiss':
          // "Got it": the release icon goes and Turbo's normal icon is back. No
          // guard write needed: resolveWebviewView already attempted it.
          await vscode.commands.executeCommand(
            'setContext',
            'turboConsoleLog:isNewRelease',
            false,
          );
          // After an update nothing else opens. VS Code cannot tell which side
          // bar was open before "What's New", so that one goes back to Turbo's.
          if (this.isOpenedOnDemand) {
            await vscode.commands.executeCommand(
              'workbench.view.extension.turboConsoleLogProPanelContainer',
            );
          }
          break;
      }
    });

    // Unconditionally re-asserts the guard on every reveal — the local
    // self-heal path for a lost/missing guard now that the show-decision is
    // purely local (no server "already shown" check to fall back on).
    await writeToGlobalState(
      this.context,
      `${GlobalStateKey.HAS_SHOWN_RELEASE_PANEL}${this.version}`,
      true,
    );

    webviewView.onDidChangeVisibility(() => {
      if (!webviewView.visible) {
        vscode.commands.executeCommand(
          'setContext',
          'turboConsoleLog:isNewRelease',
          false,
        );
      }
    });

    webviewView.webview.html = await this.getReleaseHtml();
  }

  /**
   * Release notes for everyone, then the offer of the moment for free users.
   * The website already answers according to `isPro`, but the panel does not
   * rely on it: a promotion sent to a Pro user is not displayed.
   */
  private async getReleaseHtml(): Promise<string> {
    const isPro = isProUser(this.context);
    let { variant, content } = await this.fetchContent(isPro);
    let { notes, promotions } = splitReleasePanelContent(content);
    if (notes.length === 0) {
      variant = 'fallback';
      content = RELEASE_PANEL_FALLBACK_CONTENT[this.version] ?? [];
      ({ notes, promotions } = splitReleasePanelContent(content));
    }
    if (notes.length === 0) return this.getEmptyHtml();

    createTelemetryService().reportReleasePanelShown(variant, this.version);
    return getDynamicHtml(
      {
        tooltip: `What's New in Turbo Console Log v${this.version}`,
        date: new Date().toISOString(),
        content: notes,
      },
      variant,
      { dismissible: true, promotions: isPro ? [] : promotions },
    );
  }

  /** What the website answers, or no content when it does not. */
  private async fetchContent(isPro: boolean): Promise<{
    variant: string;
    content: Array<DynamicFreemiumPanelContent>;
  }> {
    const nothing = { variant: 'fallback', content: [] };
    try {
      const { data } = await axios.get<{
        variant: string;
        version: string;
        content: DynamicFreemiumPanel['content'];
        isDeactivated: boolean;
      }>(`${TURBO_WEBSITE_BASE_URL}/api/releasePanel`, {
        params: { version: this.version, isPro },
        timeout: 8000,
      });
      return data.isDeactivated || !Array.isArray(data.content)
        ? nothing
        : { variant: data.variant, content: data.content };
    } catch {
      return nothing;
    }
  }

  private getLoadingHtml(version: string): string {
    return `
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; font-family: var(--vscode-font-family); color: var(--vscode-foreground); }
            .loading { text-align: center; opacity: 0.7; }
          </style>
        </head>
        <body>
          <div class="loading">
            <p>Loading release v${version} notes…</p>
          </div>
        </body>
      </html>
    `;
  }

  private getEmptyHtml(): string {
    return `
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; font-family: var(--vscode-font-family); color: var(--vscode-foreground); }
            .message { text-align: center; opacity: 0.6; }
            .dismiss { margin-top: 16px; padding: 6px 12px; background: transparent; color: var(--vscode-foreground); border: 1px solid var(--vscode-panel-border); border-radius: 4px; cursor: pointer; font-family: var(--vscode-font-family); font-size: 12px; opacity: 0.85; }
          </style>
        </head>
        <body>
          <div class="message">
            <p>Release notes coming soon for v${this.version}.</p>
            <button class="dismiss" onclick="dismiss()" title="Close the release notes">Got it</button>
          </div>
          <script>
            const vscode = acquireVsCodeApi();
            function dismiss() {
              vscode.postMessage({ command: 'dismiss' });
            }
          </script>
        </body>
      </html>
    `;
  }
}
