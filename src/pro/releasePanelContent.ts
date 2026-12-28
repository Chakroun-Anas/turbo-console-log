import {
  DynamicFreemiumPanelContent,
  DynamicFreemiumPanelContentType,
} from './TurboProShowcasePanel/types';

export interface ReleasePanelContent {
  notes: Array<DynamicFreemiumPanelContent>;
  promotions: Array<DynamicFreemiumPanelContent>;
}

// These blocks only exist to sell, whatever the website says about them.
const PROMOTION_TYPES: DynamicFreemiumPanelContentType[] = [
  'countdown',
  'media-showcase-cta',
  'workspace-log-count',
];

const PRODUCT_PAGE_LINK = /\/(pro|turbo-investigation)(?![\w-])/;

function isReleaseNote(item: DynamicFreemiumPanelContent): boolean {
  return (
    item.audience === 'everyone' &&
    !PROMOTION_TYPES.includes(item.type) &&
    !PRODUCT_PAGE_LINK.test(JSON.stringify(item.component))
  );
}

/**
 * Tells the release notes from the promotions. In doubt an item is a promotion,
 * so that a mistake of the website never puts an ad in front of a Pro user.
 */
export function splitReleasePanelContent(
  content: Array<DynamicFreemiumPanelContent>,
): ReleasePanelContent {
  return {
    notes: content.filter(isReleaseNote),
    promotions: content.filter((item) => !isReleaseNote(item)),
  };
}
