/** Comments that tell a tool what to do with the next line. */
const FOR_NEXT_LINE =
  /@ts-(ignore|expect-error)|-disable-next-line|prettier-ignore|biome-ignore|oxlint-disable-next|deno-(lint|fmt)-ignore|(istanbul|c8|v8) ignore next|@__PURE__|\$FlowFixMe|\$FlowIgnore/;

const isComment = (line: string): boolean =>
  /^\s*(\/\/|\/\*((?!\*\/).)*\*\/\s*$)/.test(line);

/**
 * `line`, or the one of the comment above it that is about the next line only:
 * a log between the two would take the place of the code.
 */
export function lineAboveToolComment(code: string, line: number): number {
  const lines = code.split('\n');
  let first = line;
  for (let above = line - 1; above >= 0 && isComment(lines[above]); above--) {
    if (FOR_NEXT_LINE.test(lines[above])) first = above;
  }
  return first;
}

/**
 * Whether the code after the log would be read as the rest of it: a log without
 * a semicolon in front of `[a, b] = [b, a]`, `(() => {})()` or `<App />`.
 */
export function joinsNextCode(codeAfter: string): boolean {
  const next = codeAfter.replace(/^(\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)+/, '');
  return /^([([`/*,.]|<(?!\/)|[+-](?![+-]))/.test(next);
}
