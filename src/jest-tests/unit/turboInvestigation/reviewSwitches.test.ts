import {
  getForcedVariant,
  isActingAsPro,
} from '@/turboInvestigation/reviewSwitches';

describe('the switches of the review', () => {
  const realEnv = process.env;

  beforeEach(() => {
    process.env = {
      ...realEnv,
      TURBO_TEST_TI_VARIANT: 'E',
      TURBO_TEST_PRO: '1',
    };
  });

  afterEach(() => {
    process.env = realEnv;
  });

  it.each([undefined, 'production'])(
    'are ignored outside test mode (%s)',
    (runMode) => {
      delete process.env.TURBO_RUN_MODE;
      if (runMode) process.env.TURBO_RUN_MODE = runMode;

      expect(getForcedVariant()).toBeUndefined();
      expect(isActingAsPro()).toBe(false);
    },
  );

  it('choose the variant and act as a Pro owner in test mode', () => {
    process.env.TURBO_RUN_MODE = 'test';

    expect(getForcedVariant()).toBe('E');
    expect(isActingAsPro()).toBe(true);
  });

  it('change nothing in test mode when they are not set', () => {
    process.env.TURBO_RUN_MODE = 'test';
    process.env.TURBO_TEST_TI_VARIANT = '';
    delete process.env.TURBO_TEST_PRO;

    expect(getForcedVariant()).toBeUndefined();
    expect(isActingAsPro()).toBe(false);
  });
});
