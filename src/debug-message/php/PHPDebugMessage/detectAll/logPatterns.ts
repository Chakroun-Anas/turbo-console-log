/** The tag in front of a log that is between the HTML of a page. */
const OWN_TAG = '(?:(<\\?php)\\s+)?';

export type LogPatterns = { active: RegExp; commented: RegExp };

/**
 * What the first line of a log looks like, with or without its own tags. Finds
 * the tag, then the log function.
 */
export function logPatterns(logFunctions: string[]): LogPatterns {
  const names = logFunctions
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  return {
    active: new RegExp(`^\\s*${OWN_TAG}(${names})(?=\\s*\\()`),
    commented: new RegExp(`^\\s*${OWN_TAG}(?://|#)\\s*(${names})(?=\\s*\\()`),
  };
}

/**
 * Whether the lines of a log can be removed: when a tag opens them, they have
 * to close it, or it is the tag of the code that follows.
 */
export function hasItsOwnTags(tag: string | undefined, lastLine: string) {
  return !tag || lastLine.trimEnd().endsWith('?>');
}
