import { isTestMode } from '@/runTime';

// For the review of the variants, in test mode only: which variant to ask the
// local website for, and whether to act as a Turbo Pro owner.

export function getForcedVariant(): string | undefined {
  return isTestMode()
    ? process.env.TURBO_TEST_TI_VARIANT || undefined
    : undefined;
}

export function isActingAsPro(): boolean {
  return isTestMode() && process.env.TURBO_TEST_PRO === '1';
}
