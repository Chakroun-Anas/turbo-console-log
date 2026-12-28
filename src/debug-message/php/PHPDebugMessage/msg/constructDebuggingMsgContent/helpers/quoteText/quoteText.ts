/**
 * Writes a text as a PHP string that prints that same text.
 *
 * The quote is escaped, and so is `$` between double quotes, where PHP would
 * replace `$user` with its value. A backslash is left as written, so that a
 * `\n` typed in the message prefix setting still means a new line.
 *
 * @param text The text to print
 * @param quote The quote character around it, `'` or `"`
 * @returns The PHP string, quotes included
 */
export function quoteText(text: string, quote: string): string {
  const special = quote === '"' ? /["$]/g : /'/g;
  return `${quote}${text.replace(special, '\\$&')}${quote}`;
}

/**
 * The code to show in a label between two `quote`: PHP would read some of its
 * backslashes with the character after them, as in `App\new_\User`.
 */
export function keepBackslashes(code: string, quote: string): string {
  const read =
    quote === '"' ? /\\{2,}|\\(?=[nrtvefxu0-7$"]|$)/g : /\\{2,}|\\(?='|$)/g;
  return code.replace(read, (backslashes) => backslashes + backslashes);
}
