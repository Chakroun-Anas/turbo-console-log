import {
  TURBO_INVESTIGATION_CLOSES_AT,
  isTurboInvestigationPresaleOpen,
} from '@/turboInvestigation/presale';

describe('the last day of the pre-orders', () => {
  it('is the same as on the website', () => {
    expect(TURBO_INVESTIGATION_CLOSES_AT.toISOString()).toBe(
      '2027-01-14T23:59:00.000Z',
    );
  });

  it('is open until that minute, and closed from it on', () => {
    const closesAtMs = TURBO_INVESTIGATION_CLOSES_AT.getTime();

    expect(isTurboInvestigationPresaleOpen(closesAtMs - 1)).toBe(true);
    expect(isTurboInvestigationPresaleOpen(closesAtMs)).toBe(false);
  });
});
