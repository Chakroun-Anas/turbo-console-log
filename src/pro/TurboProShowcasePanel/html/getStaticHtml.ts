import { getCommonStyles } from '../styles/getCommonStyles';
import { getJavaScript } from '../javascript/javascript';
import { escapeHtml } from '../renderers/escapeHtml';
import { contentByType } from '../contentByType';
import { DynamicFreemiumPanelContent } from '../types';
import { isTestMode } from '@/runTime';
import { TURBO_CAMPAIGN, isCampaignLive } from '@/pro/campaign';
import { getChristmasStyles } from '../styles/getChristmasStyles';
import {
  getChristmasLightsHtml,
  getChristmasSnowHtml,
} from './getChristmasDecorations';

const TURBO_WEBSITE_BASE_URL = isTestMode()
  ? 'http://localhost:3000'
  : 'https://www.turboconsolelog.io';

/**
 * Generate static HTML using the same structure as dynamic content
 * @param releaseVersion The release that the "What's New" line on top opens
 * @returns Complete HTML string for static content
 */
export function getStaticHtml(
  logCount: number,
  metadata?: {
    totalLogs: number;
    totalFiles: number;
    repositories: Array<{
      name: string;
      path: string;
      logCount: number;
      fileCount: number;
      topNestedFolder?: {
        relativePath: string;
        logCount: number;
        percentage: number;
      };
    }>;
    logTypeDistribution: Array<{
      type: string;
      count: number;
      percentage: number;
    }>;
  } | null,
  releaseVersion?: string,
): string {
  // Render the analytics charts only when the workspace actually has logs.
  const showAnalytics = metadata !== null && logCount > 0;

  // v3.31.0 Christmas campaign: gates the countdown layout, the Christmas
  // poster and the decorations, on the same date as the promo.
  const christmas = isCampaignLive();

  // The full Pro feature set, surfaced as a locked/disabled board inside the
  // analytics card (this replaces the old standalone "What Turbo Pro Brings"
  // list). First two are the v3.25.0 cleanup story; the rest are log management.
  const lockedFeatures = [
    {
      icon: '🧹',
      name: 'Auto-Cleanup on Commit',
      desc: 'Keep debug logs like these out of every commit',
      isNew: true,
    },
    {
      icon: '👀',
      name: 'Live Cleanup Preview',
      desc: 'See exactly what will be removed before you commit',
      isNew: true,
    },
    {
      icon: '🎯',
      name: 'Git Filter',
      desc: 'Focus on the logs in your changed files',
    },
    {
      icon: '🌲',
      name: 'Workspace Tree View',
      desc: 'Manage every log across your files in one place',
    },
    {
      icon: '🔍',
      name: 'Instant Search',
      desc: 'Find any log by content in seconds',
    },
  ];

  const testimonial = {
    quote:
      "I just can't live without this extension. The setup is super easy and flexible and the shortcut makes it super handy. The Pro Plan is super worthy for someone who uses it on a daily basis, since it unblocks organizing features you'll find yourself wanting during development.",
    author: 'Caio Lemos',
    role: 'A proud Turbo user',
  };

  // The analytics card ALWAYS renders: charts when there are logs, and always the
  // locked Pro board — so features show even for a fresh (zero-log) workspace.
  // Its "Unlock with Turbo Pro" header links straight to the Pro page.
  const workspaceLogCount: DynamicFreemiumPanelContent = {
    type: 'workspace-log-count',
    order: 0,
    component: {
      logCount: logCount,
      title: 'Your Workspace Analytics',
      description:
        'A snapshot of your workspace debug logs — the kind Turbo Pro clears from your commits.',
      metadata: showAnalytics ? metadata : null,
      lockedFeatures,
      unlockUrl: `${TURBO_WEBSITE_BASE_URL}/pro?utm_source=panel&utm_campaign=workspace_log_count&utm_medium=dynamic_panel&position=locked_board&event=freemiumPanel_auto-cleanup-launch&variant=panel-pro-unlock`,
    },
  };

  // Pro poster card and the testimonial. While the campaign is live it sits
  // right under the countdown, opens with the poster card (above the
  // testimonial) and has no button of its own: the countdown carries the one
  // CTA. After the deadline it goes back under the analytics card, with the
  // testimonial first and the regular poster card last, with its "Check Turbo
  // Pro" button.
  const turboProShowcase: DynamicFreemiumPanelContent = {
    type: 'media-showcase-cta',
    order: christmas ? -1 : 1,
    component: {
      // The regular Pro poster: the countdown above already carries the
      // Christmas illustration.
      illustrationSrcs: [
        `${TURBO_WEBSITE_BASE_URL}/assets/turbo-pro-illustration.png`,
      ],
      cardFirst: christmas,
      tagline: 'Find, filter, and clean up every debug log',
      subtitle:
        'Turbo Pro lists every debug log across your workspace in one tree, with instant search, filters, manual cleanup, and auto-cleanup on commit. It also keeps Turbo Core free. Pay once, yours forever.',
      ...(christmas
        ? {}
        : {
            cta: {
              text: 'Check Turbo Pro',
              url: `${TURBO_WEBSITE_BASE_URL}/pro?utm_source=panel&utm_campaign=workspace_log_count&utm_medium=dynamic_panel&position=after_analytics&event=freemiumPanel_auto-cleanup-launch&variant=panel-pro-cta`,
            },
          }),
      testimonial,
    },
  };

  // Rendered in the "Featured Turbo Articles" section below the Pro showcase.
  // While the campaign is live: the v3.31.0 article, which explains what a
  // Pro sale pays for. After it: back to the v3.30.0 release article.
  const releaseArticle: DynamicFreemiumPanelContent = christmas
    ? {
        type: 'article',
        order: 2,
        component: {
          title: 'v3.31.0: What Keeps Turbo Core Maintained 🎄',
          description:
            'What keeps Turbo Core maintained, and what Turbo Pro adds.',
          illustrationSrc: `${TURBO_WEBSITE_BASE_URL}/assets/turbo-pro-christmas-wide-illustration.png`,
          url: `${TURBO_WEBSITE_BASE_URL}/articles/release-3310?utm_source=panel&utm_campaign=v3310_release&utm_medium=dynamic_panel&position=article`,
        },
      }
    : {
        type: 'article',
        order: 2,
        component: {
          title: 'v3.30.0: Logs Indented Like Your Code',
          description:
            'Where a log used to get the wrong spaces, and how the engine indents it now.',
          // Landscape crop (title + rocket nose) of the article's portrait poster:
          // the 110px article card would clip the title off the full image.
          illustrationSrc: `${TURBO_WEBSITE_BASE_URL}/assets/turbo-full-ast-engine-wide.png`,
          illustrationFocus: 'top',
          url: `${TURBO_WEBSITE_BASE_URL}/articles/release-3300?utm_source=panel&utm_campaign=v3300_release&utm_medium=dynamic_panel&position=article`,
        },
      };

  // v3.31.0 Christmas campaign countdown, first. It self-hides once
  // TURBO_CAMPAIGN.countdownTarget passes (renderCountDownComponent returns ''
  // for a past target date), so no cleanup is needed when the promo ends.
  // The landscape (wide) crop is deliberate: this panel is a narrow sidebar,
  // and a portrait illustration pushes the CTA below the fold.
  const campaignCountdown: DynamicFreemiumPanelContent = {
    type: 'countdown',
    order: -2,
    component: {
      eventName: TURBO_CAMPAIGN.eventName,
      targetDateUTC: TURBO_CAMPAIGN.countdownTarget,
      illustrationSrc: `${TURBO_WEBSITE_BASE_URL}/assets/turbo-pro-christmas-wide-illustration.png`,
      CTA: {
        text: `Get ${TURBO_CAMPAIGN.percentage}% Off Turbo Pro`,
        url: `${TURBO_WEBSITE_BASE_URL}/pro?utm_source=panel&utm_campaign=v3310_promo&utm_medium=dynamic_panel&position=countdown&event=freemiumPanel_v3310-promo&variant=panel-countdown`,
      },
    },
  };

  // While the campaign is live: countdown, Pro showcase, analytics card (with
  // the locked Pro board). After it: analytics card, then the Pro showcase
  // with its CTA. The release article always comes last.
  const proOnlyContent: DynamicFreemiumPanelContent[] = [
    campaignCountdown,
    workspaceLogCount,
    turboProShowcase,
    releaseArticle,
  ];

  // Use content separation logic for Pro components
  const { topContentHtml, articlesHtml } = contentByType({
    tooltip: 'Turbo Pro Showcase',
    date: new Date(),
    content: proOnlyContent,
  });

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
        ${
          releaseVersion
            ? `<button class="whats-new" onclick="showReleasePanel()">
          <span>✨ What's New in v${escapeHtml(releaseVersion)}</span>
          <span aria-hidden="true">→</span>
        </button>`
            : ''
        }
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

        <!-- Footer -->
        <footer class="footer">
          © 2026 Turbo Console Log • Built with ❤️ by Turbo Unicorn 🦄
        </footer>
      </div>

      <script>
        ${getJavaScript()}
      </script>
    </body>
  </html>
  `;
}
