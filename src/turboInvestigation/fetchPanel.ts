import axios from 'axios';
import { isTestMode } from '@/runTime';

export const TURBO_WEBSITE_BASE_URL = isTestMode()
  ? 'http://localhost:3000'
  : 'https://www.turboconsolelog.io';

const PAGE_PATH = '/turbo-investigation';
const ANSWER_TIMEOUT_MS = 8000;

/** What the website serves: a variant, with the path its button opens. */
export interface ServedPanel {
  variant: string;
  html: string;
  css: string;
  ctaPath: string;
}

type PanelResponse = { isOpen: false } | ({ isOpen: true } & ServedPanel);

/** The variant that counts what people do with the offline content. */
export const FALLBACK_VARIANT = 'fallback';

export function fallbackPathOf(isPro: boolean): string {
  return `${PAGE_PATH}?event=ti-panel&variant=${FALLBACK_VARIANT}-${isPro ? 'pro' : 'free'}`;
}

/**
 * The variant to show, the one asked for while it is active, or null once
 * pre-orders are closed. Rejects when the website does not answer in time, or
 * answers something else.
 */
export async function fetchPanel(
  variant: string | undefined,
  isPro: boolean,
): Promise<ServedPanel | null> {
  const { data } = await axios.get<PanelResponse>(
    `${TURBO_WEBSITE_BASE_URL}/api/turboInvestigationPanel`,
    { params: { variant, isPro }, timeout: ANSWER_TIMEOUT_MS },
  );
  if (data?.isOpen === false) return null;

  const { variant: served, html, css, ctaPath } = data ?? {};
  if (![served, html, css, ctaPath].every((part) => typeof part === 'string')) {
    throw new Error('Unexpected answer for the Turbo Investigation panel');
  }
  return { variant: served, html, css, ctaPath };
}

/** The whole address of `path`, always on Turbo's own website. */
export function toTurboUrl(path: string): string {
  const page = new URL(PAGE_PATH, TURBO_WEBSITE_BASE_URL);
  try {
    const url = new URL(path, TURBO_WEBSITE_BASE_URL);
    return url.origin === page.origin ? url.href : page.href;
  } catch {
    return page.href;
  }
}
