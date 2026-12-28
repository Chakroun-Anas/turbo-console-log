/** What a `?>` can be written in without closing the PHP code. */
const TEXT_OR_COMMENT = new RegExp(
  [
    /'(?:\\[\s\S]|[^'\\])*'/,
    /"(?:\\[\s\S]|[^"\\])*"/,
    /<<<[^\S\n]*(['"]?)([A-Za-z_]\w*)\1\n[\s\S]*?\n[^\S\n]*\2\b/,
    /\/\*[\s\S]*?\*\//,
    // A line comment stops at the closing tag
    /(?:\/\/|#(?!\[))(?:(?!\?>)[^\n])*/,
    /\?>/,
  ]
    .map(({ source }) => source)
    .join('|'),
  'g',
);

const OPENING_TAG = /<\?(?:php\b|=)/gi;

/**
 * Whether `offset` is in the HTML of a page, where a line of code would be
 * shown as text. Code without any tag is PHP.
 */
export function isInHtml(source: string, offset: number): boolean {
  let position = 0;
  for (;;) {
    OPENING_TAG.lastIndex = position;
    const opening = OPENING_TAG.exec(source);
    if (!opening) return position > 0;
    if (offset <= opening.index) return true;

    const closing = closingTag(source, opening.index + opening[0].length);
    if (closing === -1 || offset < closing + 2) return false;
    position = closing + 2;
  }
}

/** The offset of the `?>` of the PHP code that starts at `position`, or -1. */
function closingTag(source: string, position: number): number {
  TEXT_OR_COMMENT.lastIndex = position;
  for (;;) {
    const found = TEXT_OR_COMMENT.exec(source);
    if (!found) return -1;
    if (found[0] === '?>') return found.index;
  }
}
