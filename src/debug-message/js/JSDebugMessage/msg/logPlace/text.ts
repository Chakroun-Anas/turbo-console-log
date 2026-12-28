/** The offset of the start of a zero-based line, the end of the file after it. */
export function offsetOfLine(code: string, line: number): number {
  let offset = 0;
  for (let index = 0; index < line; index++) {
    const lineEnd = code.indexOf('\n', offset);
    if (lineEnd === -1) return code.length;
    offset = lineEnd + 1;
  }
  return offset;
}

/** The text with spaces instead of its comments, every character at its place. */
export function withoutComments(text: string): string {
  return text.replace(/\/\/[^\n]*|\/\*[\s\S]*?(\*\/|$)/g, (comment) =>
    comment.replace(/[^\n]/g, ' '),
  );
}

/** Whether a comment is still open at the end of `text`, that holds no string. */
export function endsInComment(text: string): boolean {
  return text.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '').includes('/*');
}
