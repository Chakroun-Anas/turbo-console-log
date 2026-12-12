import { TURBO_CAMPAIGN, isCampaignLive } from '@/pro/campaign';

describe('TURBO_CAMPAIGN', () => {
  // Pinned on purpose: the website's src/constants/campaign.ts carries the same
  // values, pinned by its own test. A mismatch means the extension counts down
  // to a date the checkout does not honour.
  it('holds the v3.31.0 Christmas values, identical to the website', () => {
    expect(TURBO_CAMPAIGN.code).toBe('CHRISTMAS40');
    expect(TURBO_CAMPAIGN.percentage).toBe(40);
    expect(TURBO_CAMPAIGN.countdownTarget.toISOString()).toBe(
      '2026-12-26T00:00:00.000Z',
    );
    expect(TURBO_CAMPAIGN.eventName).toBe('Christmas: 40% Off Turbo Pro');
  });
});

describe('isCampaignLive', () => {
  const targetMs = TURBO_CAMPAIGN.countdownTarget.getTime();

  it('is live strictly before the countdown target', () => {
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(targetMs - 1);
    expect(isCampaignLive()).toBe(true);
    nowSpy.mockRestore();
  });

  it('is not live at the exact countdown target millisecond', () => {
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(targetMs);
    expect(isCampaignLive()).toBe(false);
    nowSpy.mockRestore();
  });

  it('is not live after the countdown target', () => {
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(targetMs + 1);
    expect(isCampaignLive()).toBe(false);
    nowSpy.mockRestore();
  });

  it('is live for a timestamp well before the countdown target', () => {
    const nowSpy = jest
      .spyOn(Date, 'now')
      .mockReturnValue(targetMs - 24 * 60 * 60 * 1000);
    expect(isCampaignLive()).toBe(true);
    nowSpy.mockRestore();
  });

  it('is not live for a timestamp well after the countdown target', () => {
    const nowSpy = jest
      .spyOn(Date, 'now')
      .mockReturnValue(targetMs + 24 * 60 * 60 * 1000);
    expect(isCampaignLive()).toBe(false);
    nowSpy.mockRestore();
  });
});
