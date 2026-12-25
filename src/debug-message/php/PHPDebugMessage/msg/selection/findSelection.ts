import type { PHPNode } from '../php-parser-utils/types';
import { nodesOnLine, startOffset, type PlacedNode } from './nodes';

/** Without spaces nor the `;` the parser leaves at the end of an expression. */
function bareText(text: string): string {
  return text.replace(/\s+/g, '').replace(/;$/, '');
}

/**
 * The first place on `line` where `selectedVar` is written, or null when the
 * selection is not an expression of its own.
 */
export function findSelection(
  ast: PHPNode,
  source: string,
  line: number,
  selectedVar: string,
): PlacedNode | null {
  const wanted = bareText(selectedVar);
  return (
    nodesOnLine(ast, line).find(
      ({ node }) =>
        bareText(source.slice(startOffset(node), node.loc!.end.offset)) ===
        wanted,
    ) ?? null
  );
}
