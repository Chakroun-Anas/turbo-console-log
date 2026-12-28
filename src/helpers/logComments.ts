/** The tag of a log that is between the HTML of a PHP page. */
const PHP_TAG = /^<\?php\s+/;

/**
 * A line of a log, commented. The comment goes inside the PHP tags: in front of
 * them, it would be text of the page.
 */
export function commentLine(line: string, commentPrefix: string): string {
  const code = line.trim();
  const tag = code.match(PHP_TAG)?.[0] ?? '';
  return `${tag}${commentPrefix} ${code.slice(tag.length)}`;
}

/** A line of a commented log, as it was before `commentLine`. */
export function uncommentLine(line: string, commentPrefix: string): string {
  const code = line.trim();
  const tag = code.match(PHP_TAG)?.[0] ?? '';
  const commented = code.slice(tag.length);
  return commented.startsWith(commentPrefix)
    ? `${tag}${commented.slice(commentPrefix.length).trim()}`
    : code;
}
