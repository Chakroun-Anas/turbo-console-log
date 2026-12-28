/**
 * Selects the appropriate quote character based on the content for PHP.
 */

/**
 * Selects the appropriate quote character based on the content.
 * For PHP, we need to consider single vs double quotes and escaping.
 * @param defaultQuote The default quote character from settings
 * @param content The content to be quoted
 * @returns The appropriate quote character
 */
export function selectQuote(defaultQuote: string, content: string): string {
  // PHP backticks execute a shell command. Use a literal string instead.
  if (defaultQuote !== '"' && defaultQuote !== "'") {
    return "'";
  }

  // In PHP, double quotes allow variable interpolation, single quotes don't
  // If content contains double quotes, use single quotes
  if (content.includes('"')) {
    return "'";
  }
  // If content contains single quotes, use double quotes
  if (content.includes("'")) {
    return '"';
  }

  return defaultQuote;
}

export function quoteMessage(
  message: string,
  defaultQuote: string,
  selectedVar = message,
): string {
  const quote = selectQuote(defaultQuote, selectedVar);
  const text = quote === "'" ? escapeSingleQuotedString(message) : message;
  return `${quote}${text}${quote}`;
}

export function escapeSingleQuotedString(value: string): string {
  // Only backslashes and apostrophes need escaping in PHP single-quoted strings.
  return value.replace(/['\\]/g, '\\$&');
}
