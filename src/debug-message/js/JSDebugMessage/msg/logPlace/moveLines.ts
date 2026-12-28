import { leadingWhitespace } from '@/utilities/indentation';
import { walk, type AcornNode } from '../acorn-utils';

/**
 * The first line of the code in `[start, end]` moves to `newIndent`: moves the
 * lines after it by the same amount. The content of the multi-line strings of
 * `node` stays as written, since moving it would change their value.
 */
export function moveLines(
  sourceCode: string,
  node: AcornNode,
  start: number,
  end: number,
  newIndent: string,
): string {
  const firstLine = sourceCode.lastIndexOf('\n', start - 1) + 1;
  const oldIndent = leadingWhitespace(sourceCode.slice(firstLine, start));
  const strings: AcornNode[] = [];
  walk(node, (inner): boolean | void => {
    if (inner.type !== 'TemplateLiteral' && inner.type !== 'Literal') return;
    strings.push(inner);
    return true;
  });

  let lineStart = start;
  return sourceCode
    .slice(start, end)
    .split('\n')
    .map((line, index) => {
      const from = lineStart;
      lineStart += line.length + 1;
      const isInString = strings.some(
        (text) => text.start < from && from < text.end,
      );
      if (index === 0 || isInString) return line;
      if (line.trim() === '' || !line.startsWith(oldIndent)) return line;
      return newIndent + line.slice(oldIndent.length);
    })
    .join('\n');
}
