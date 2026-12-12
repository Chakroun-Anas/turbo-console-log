import { RELEASE_PANEL_FALLBACK_CONTENT } from '@/pro/releasePanelFallbackContent';
import {
  CountDownPanelComponent,
  DynamicFreemiumPanelContent,
} from '@/pro/TurboProShowcasePanel/types';

const LIVE = new Date('2026-12-12T12:00:00Z');
const AFTER = new Date('2026-12-26T00:00:01Z');

function serialize(content: Array<DynamicFreemiumPanelContent>): string {
  return JSON.stringify(content);
}

describe('RELEASE_PANEL_FALLBACK_CONTENT 3.31.0', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  describe('while the Christmas campaign is live', () => {
    beforeEach(() => {
      jest.useFakeTimers().setSystemTime(LIVE);
    });

    it('opens with the 40% countdown to the end of Christmas Day', () => {
      const [first] = RELEASE_PANEL_FALLBACK_CONTENT['3.31.0'];

      expect(first.type).toBe('countdown');
      const countdown = first.component as CountDownPanelComponent;
      expect(countdown.eventName).toBe('Christmas: 40% Off Turbo Pro');
      expect(new Date(countdown.targetDateUTC).toISOString()).toBe(
        '2026-12-26T00:00:00.000Z',
      );
      expect(countdown.illustrationSrc).toBe(
        'https://www.turboconsolelog.io/assets/turbo-pro-christmas-wide-illustration.png',
      );
      expect(countdown.CTA.text).toBe('Get 40% Off Turbo Pro');
      expect(countdown.CTA.url).toMatch(
        /^https:\/\/www\.turboconsolelog\.io\/pro\?.*variant=fallback&releaseVersion=3\.31\.0$/,
      );
      expect(countdown.secondaryLink?.text).toBe(
        'What keeps Turbo Core maintained',
      );
      expect(countdown.secondaryLink?.url).toMatch(
        /^https:\/\/www\.turboconsolelog\.io\/articles\/release-3310\?/,
      );
    });

    it('tracks every link as the 3.31.0 fallback', () => {
      const json = serialize(RELEASE_PANEL_FALLBACK_CONTENT['3.31.0']);

      expect(json).toContain('utm_campaign=release-v3-31-0');
      expect(json).toContain('event=releasePanel_3.31.0');
    });

    it('carries no stale or off-brand copy', () => {
      const json = serialize(RELEASE_PANEL_FALLBACK_CONTENT['3.31.0']);

      expect(json).not.toContain('30%');
      expect(json).not.toMatch(/10 days/i);
      expect(json).not.toMatch(/until Christmas/i);
      expect(json).not.toMatch(/welcome back/i);
      expect(json).not.toContain('\u2014');
    });
  });

  describe('after the deadline', () => {
    beforeEach(() => {
      jest.useFakeTimers().setSystemTime(AFTER);
    });

    it('serves the evergreen Pro overview and a Check Turbo Pro card', () => {
      const content = RELEASE_PANEL_FALLBACK_CONTENT['3.31.0'];

      expect(content.map((item) => item.type)).toEqual([
        'paragraph',
        'media-showcase-cta',
      ]);
      const json = serialize(content);
      expect(json).toContain('Check Turbo Pro');
      expect(json).not.toContain('40%');
      expect(json).not.toContain('countdown');
    });
  });

  it('re-evaluates the date gate on every read', () => {
    jest.useFakeTimers().setSystemTime(LIVE);
    expect(RELEASE_PANEL_FALLBACK_CONTENT['3.31.0'][0].type).toBe('countdown');

    jest.setSystemTime(AFTER);
    expect(RELEASE_PANEL_FALLBACK_CONTENT['3.31.0'][0].type).toBe('paragraph');
  });
});
