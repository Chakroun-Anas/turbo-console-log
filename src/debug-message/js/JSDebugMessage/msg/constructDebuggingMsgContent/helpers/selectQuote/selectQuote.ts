/**
 * Selects the appropriate quote character based on the content.
 */

/** Whether `content` can be written between two `quote` as it is. */
function fits(quote: string, content: string): boolean {
  if (content.includes(quote)) return false;
  return quote === '`' ? !content.includes('${') : !content.includes('\n');
}

function preferredQuote(defaultQuote: string, content: string): string {
  // If the variable starts with `{`, it's likely an object literal → use backticks
  if (content.trim().startsWith('{')) {
    return '`';
  }
  if (content.includes('"')) {
    return '`';
  }
  if (content.includes("'")) {
    return '"';
  }
  return defaultQuote;
}

/**
 * Selects the appropriate quote character based on the content.
 * @param defaultQuote The default quote character from settings
 * @param content The content to be quoted
 * @returns The appropriate quote character: the backtick when none fits, for a
 * content that `quotable` escapes
 */
export function selectQuote(defaultQuote: string, content: string): string {
  const quotes = [preferredQuote(defaultQuote, content), '"', "'"];
  return quotes.find((quote) => fits(quote, content)) ?? '`';
}

/** The content as it is written between two `quote`. */
export function quotable(content: string, quote: string): string {
  return quote !== '`' || fits(quote, content)
    ? content
    : content.replace(/\\|`|\$(?=\{)/g, '\\$&');
}
