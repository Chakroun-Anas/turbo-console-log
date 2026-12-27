import type { PHPNode } from '../php-parser-utils/types';
import { nodesOnLine, startOffset, type PlacedNode } from './nodes';

/** Without spaces nor the `;` the parser leaves at the end of an expression. */
function bareText(text: string): string {
  return text.replace(/\s+/g, '').replace(/;$/, '');
}

/**
 * The place on `line` where `selectedVar` is written, or null when the selection
 * is not an expression of its own. With the `column` of the selection it is the
 * selected one, else the first of the line.
 */
export function findSelection(
  ast: PHPNode,
  source: string,
  line: number,
  selectedVar: string,
  column?: number,
): PlacedNode | null {
  const wanted = bareText(selectedVar);
  const places = nodesOnLine(ast, line).filter(
    ({ node }) =>
      bareText(source.slice(startOffset(node), node.loc!.end.offset)) ===
      wanted,
  );
  if (column === undefined) return places[0] ?? null;

  const lineStart = source.split('\n').slice(0, line).join('\n').length;
  const selected = lineStart + (line > 0 ? 1 : 0) + column;
  const isSelected = ({ node }: PlacedNode): boolean =>
    startOffset(node) <= selected && selected < node.loc!.end.offset;
  return places.find(isSelected) ?? places[0] ?? null;
}
