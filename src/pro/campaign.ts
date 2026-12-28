// v3.31.0 Christmas promo: 40% off Turbo Pro, every tier and every
// currency, until the end of Christmas Day (2026-12-26T00:00:00Z, UTC). The
// same switch drives the Christmas decorations of the freemium and release
// panels and the offer of the release panel.
// countdownTarget is the sole on/off switch, checked fresh on every call to
// isCampaignLive() below, with no separate flag to fall out of sync with it.
// Must mirror the website's src/constants/campaign.ts exactly: there is no
// shared package between the two repos, so this pair is hand-maintained and is
// the single highest-risk drift point. Both repos pin the values in a test.
export const TURBO_CAMPAIGN = {
  code: 'CHRISTMAS40',
  percentage: 40,
  countdownTarget: new Date('2026-12-26T00:00:00Z'),
  eventName: 'Christmas: 40% Off Turbo Pro',
} as const;

export function isCampaignLive(atMs: number = Date.now()): boolean {
  return atMs < TURBO_CAMPAIGN.countdownTarget.getTime();
}
