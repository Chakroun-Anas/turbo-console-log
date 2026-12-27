import { DynamicFreemiumPanel, DynamicFreemiumPanelContent } from '../types';
import { contentByType } from '../contentByType';
import { getCommonStyles } from '../styles/getCommonStyles';
import { getJavaScript } from '../javascript/javascript';
import { isCampaignLive } from '@/pro/campaign';
import { getChristmasStyles } from '../styles/getChristmasStyles';
import {
  getChristmasLightsHtml,
  getChristmasSnowHtml,
} from './getChristmasDecorations';

/**
 * The offers of the release panel, with a way out for people who already
 * bought Pro but have not activated it on this machine.
 */
function getPromotionsHtml(
  panel: DynamicFreemiumPanel,
  promotions: Array<DynamicFreemiumPanelContent>,
): string {
  if (promotions.length === 0) return '';
  const { topContentHtml, articlesHtml } = contentByType({
    ...panel,
    content: promotions,
  });
  const offersHtml = `${topContentHtml}${articlesHtml}`;
  // An offer that has ended renders nothing.
  if (!offersHtml) return '';
  return `
        <!-- Offers, for free users only -->
        <section class="section">
          ${offersHtml}
          <div style="text-align:center; margin-top:12px;">
            <a onclick="activatePro()" style="cursor:pointer; color:var(--vscode-textLink-foreground); font-size:12px;">Already bought Pro? Activate it</a>
          </div>
        </section>`;
}

/**
 * Generate dynamic HTML when dynamic content is available
 * @param dynamicContent The dynamic content to render
 * @param options.promotions Offers of the release panel, shown below its notes
 * @returns Complete HTML string for dynamic content
 */
export function getDynamicHtml(
  dynamicContent: DynamicFreemiumPanel,
  variant?: string,
  options?: {
    dismissible?: boolean;
    promotions?: Array<DynamicFreemiumPanelContent>;
  },
): string {
  // Separate content by type for different placement
  const { topContentHtml, articlesHtml } = contentByType(dynamicContent);
  const promotions = options?.promotions ?? [];
  const promotionsHtml = getPromotionsHtml(dynamicContent, promotions);

  // v3.31.0 Christmas decorations: only while the campaign is live and only
  // when the content carries the campaign countdown, so the after-deadline
  // release panel content (no countdown) stays undecorated.
  const christmas =
    isCampaignLive() &&
    [...dynamicContent.content, ...promotions].some(
      (item) => item.type === 'countdown',
    );

  // Opt-in close button: only the release panel passes `dismissible`, so
  // it never leaks into the shared freemium panel. Calls dismiss() (see
  // getJavaScript) which posts { command: 'dismiss' } to flip isNewRelease off.
  const dismissBarHtml = options?.dismissible
    ? `
        <div style="display:flex; justify-content:flex-end; margin-bottom:12px;">
          <button onclick="dismiss()" title="Close the release notes" style="padding:6px 12px; background:transparent; color:var(--vscode-foreground); border:1px solid var(--vscode-panel-border); border-radius:4px; cursor:pointer; font-family:var(--vscode-font-family); font-size:12px; opacity:0.85;">Got it</button>
        </div>`
    : '';

  return `
  <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        ${getCommonStyles()}
        ${christmas ? getChristmasStyles() : ''}
      </style>
    </head>
    <body>
      ${christmas ? getChristmasSnowHtml() : ''}
      <div class="container">
        ${christmas ? getChristmasLightsHtml() : ''}
        ${dismissBarHtml}
        <!-- All Content in Order (except articles) -->
        ${topContentHtml}

        <!-- Articles Section -->
        ${
          articlesHtml
            ? `
        <section class="section">
          <h3>📚 Featured Turbo Articles</h3>
          <div class="articles-grid">
            ${articlesHtml}
          </div>
        </section>
        `
            : ''
        }
        ${promotionsHtml}

        <!-- Footer -->
        <footer class="footer">
          © 2026 Turbo Console Log • Built with ❤️ by Turbo Unicorn 🦄
        </footer>
      </div>

      <script>
        ${variant ? `const PANEL_VARIANT = '${variant}';` : ''}
        ${getJavaScript()}
      </script>
    </body>
  </html>
  `;
}
