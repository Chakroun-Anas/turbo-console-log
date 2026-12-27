import { RELEASE_PANEL_FALLBACK_CONTENT } from '@/pro/releasePanelFallbackContent';
import { splitReleasePanelContent } from '@/pro/releasePanelContent';
import { RELEASE_PANEL_VERSIONS } from '@/helpers/shouldShowReleasePanel';
import { TURBO_CAMPAIGN } from '@/pro/campaign';
import { CountDownPanelComponent } from '@/pro/TurboProShowcasePanel/types';

const END_MS = TURBO_CAMPAIGN.countdownTarget.getTime();
const LIVE = new Date(END_MS - 60_000);
const AFTER = new Date(END_MS + 1000);

const content = () => RELEASE_PANEL_FALLBACK_CONTENT['3.33.0'];

describe('RELEASE_PANEL_FALLBACK_CONTENT', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(AFTER);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('has release notes for every version with a release panel', () => {
    for (const version of RELEASE_PANEL_VERSIONS) {
      const { notes } = splitReleasePanelContent(
        RELEASE_PANEL_FALLBACK_CONTENT[version],
      );
      expect(notes).not.toEqual([]);
    }
  });

  it('opens with the notes the founder wrote, then the article', () => {
    const inOrder = [...content()].sort((a, b) => a.order! - b.order!);

    expect(
      inOrder.map(({ component }) => (component as { title: string }).title),
    ).toEqual([
      '🎯 86 Fixes in Turbo Core',
      '🚀 20 Fixes in Turbo Pro',
      '✨ Release Notes First',
      'v3.33.0: 86 Bugs Hunted Down in Turbo Core 🎯',
    ]);
  });

  it('holds release notes only when no offer is live', () => {
    expect(splitReleasePanelContent(content()).promotions).toEqual([]);
  });

  it('adds the offer, for free users, while it is live', () => {
    jest.setSystemTime(LIVE);

    const { notes, promotions } = splitReleasePanelContent(content());

    expect(notes).toHaveLength(4);
    expect(promotions).toHaveLength(1);
    expect(promotions[0]).toMatchObject({
      type: 'countdown',
      audience: 'free',
    });
    const offer = promotions[0].component as CountDownPanelComponent;
    expect(offer.targetDateUTC).toBe(TURBO_CAMPAIGN.countdownTarget);
    expect(offer.CTA.url).toMatch(
      /^https:\/\/www\.turboconsolelog\.io\/pro\?.*variant=fallback&releaseVersion=3\.33\.0$/,
    );
  });

  it('checks the end of the offer on every read', () => {
    jest.setSystemTime(LIVE);
    expect(content()).toHaveLength(5);

    jest.setSystemTime(AFTER);
    expect(content()).toHaveLength(4);
  });

  it('links to the article of the release, tracked as the fallback', () => {
    const json = JSON.stringify(content());

    expect(json).toContain(
      'https://www.turboconsolelog.io/articles/release-3330?',
    );
    expect(json).toContain('utm_campaign=release-v3-33-0');
    expect(json).toContain('event=releasePanel_3.33.0');
    expect(json).not.toContain('\u2014');
  });
});
