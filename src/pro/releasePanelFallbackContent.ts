import { DynamicFreemiumPanelContent } from './TurboProShowcasePanel/types';
import { TURBO_CAMPAIGN, isCampaignLive } from './campaign';

const TURBO_WEBSITE_BASE_URL = 'https://www.turboconsolelog.io';

// Built-in content of the release panel, shown when the website's
// /api/releasePanel endpoint does not answer or has no release notes. Each entry
// mirrors variant A of the server-side RELEASE_PANEL_VARIANTS for its version:
// edit both together.
//
// The server normally absolutizes urls and appends UTM params (its
// enrichContentUrls step); that step is skipped on this path, so the urls below
// are pre-absolutized and tagged variant=fallback to match the 'fallback' label
// this path already reports in its shown/CTA-click telemetry.
function releaseTracking(version: string): string {
  return (
    '?utm_source=extension' +
    '&utm_medium=release-panel' +
    `&utm_campaign=release-v${version.replace(/\./g, '-')}` +
    '&utm_content=variant-fallback' +
    `&event=releasePanel_${version}` +
    '&variant=fallback' +
    `&releaseVersion=${version}`
  );
}

const RELEASE_3330_TRACKING = releaseTracking('3.33.0');

const RELEASE_3330_NOTES: Array<DynamicFreemiumPanelContent> = [
  {
    type: 'paragraph',
    component: {
      title: '🎯 86 Fixes in Turbo Core',
      content:
        'Your logs land in the right place, with the right label, in JavaScript, TypeScript, PHP and Python. Checked on 3.3 million log insertions in real projects.',
    },
    order: 1,
    audience: 'everyone',
  },
  {
    type: 'paragraph',
    component: {
      title: '🚀 20 Fixes in Turbo Pro',
      content:
        "On Windows, the tree lists the logs of a file before you save it. When VS Code starts with many uncommitted files, your Pro panels no longer wait for Git to compare them one by one. Expand All goes down to the last folder. Commit cleanup covers git commit -a, and runs before your team's own hook. Search reads long logs to the end.",
    },
    order: 2,
    audience: 'everyone',
  },
  {
    type: 'paragraph',
    component: {
      title: '✨ Release Notes First',
      content:
        "This panel now starts with what's new in Turbo. Reopen it whenever you like, from the What's New button at the top of Turbo's panel.",
    },
    order: 3,
    audience: 'everyone',
  },
  {
    type: 'article',
    component: {
      title: 'v3.33.0: 86 Bugs Hunted Down in Turbo Core 🎯',
      description: 'How we looked for the wrong logs, and what we fixed.',
      illustrationSrc: `${TURBO_WEBSITE_BASE_URL}/assets/turbo-full-ast-engine-wide.png`,
      illustrationFocus: 'top',
      url: `${TURBO_WEBSITE_BASE_URL}/articles/release-3330${RELEASE_3330_TRACKING}`,
    },
    order: 4,
    audience: 'everyone',
  },
];

/** The offer of the moment, for free users. Empty when there is none. */
function campaignOffer(tracking: string): Array<DynamicFreemiumPanelContent> {
  if (!isCampaignLive()) return [];
  return [
    {
      type: 'countdown',
      component: {
        eventName: TURBO_CAMPAIGN.eventName,
        targetDateUTC: TURBO_CAMPAIGN.countdownTarget,
        illustrationSrc: `${TURBO_WEBSITE_BASE_URL}/assets/turbo-pro-christmas-wide-illustration.png`,
        CTA: {
          text: `Get ${TURBO_CAMPAIGN.percentage}% Off Turbo Pro`,
          url: `${TURBO_WEBSITE_BASE_URL}/pro${tracking}`,
        },
      },
      order: 5,
      audience: 'free',
    },
  ];
}

export const RELEASE_PANEL_FALLBACK_CONTENT: Record<
  string,
  Array<DynamicFreemiumPanelContent>
> = {
  // A getter, so the offer's end date is checked each time the panel is built.
  get '3.33.0'() {
    return [...RELEASE_3330_NOTES, ...campaignOffer(RELEASE_3330_TRACKING)];
  },
};
