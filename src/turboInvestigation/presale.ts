// The last day of Turbo Investigation's pre-orders. Must mirror closesAt in the
// website's src/constants/turboInvestigation.ts: there is no shared package
// between the two repos, so each pins the date in a test.
export const TURBO_INVESTIGATION_CLOSES_AT = new Date('2027-01-14T23:59:00Z');

export function isTurboInvestigationPresaleOpen(
  atMs: number = Date.now(),
): boolean {
  return atMs < TURBO_INVESTIGATION_CLOSES_AT.getTime();
}
