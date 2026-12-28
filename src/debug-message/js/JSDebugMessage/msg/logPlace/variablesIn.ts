const QUOTED = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g;
const WORD = /(?<![\p{L}\p{N}_$.#])[\p{L}_$][\p{L}\p{N}_$]*/gu;
const NOT_VARIABLES =
  /^(this|super|null|true|false|undefined|new|typeof|void|delete|in|instanceof|await|yield|import|as|satisfies)$/;

/**
 * `expression` with spaces instead of its texts, every character at its place:
 * the words of `'Trust this folder'` are not code. What a template reads
 * (`${user.name}`) stays.
 */
export function withoutTexts(expression: string): string {
  const blank = (text: string): string => text.replace(/[^\n]/g, ' ');
  return expression
    .replace(QUOTED, blank)
    .replace(/`(?:\\.|[^`\\])*`/g, (template) =>
      template
        .split(/(\$\{[^{}]*\})/)
        .map((part, index) => (index % 2 === 1 ? part : blank(part)))
        .join('')
        .replace(/\$\{/g, '  '),
    );
}

/** Whether the code of `expression` reads `this`, or its parent class. */
export function readsThis(expression: string): boolean {
  return /(?<![\w$.])(this|super)(?![\w$])/.test(withoutTexts(expression));
}

/** The variables a path reads: `steps` and `name` in `steps[name].calls`. */
export function variablesInPath(path: string): string[] {
  const words = withoutTexts(path).match(WORD) ?? [];
  return [...new Set(words)].filter((word) => !NOT_VARIABLES.test(word));
}
