import type { PHPNode } from '../php-parser-utils/types';
import type { PlacedNode } from './nodes';

/** The side of a statement where a log goes. */
export type Side = 'before' | 'after';

const HEADER_KINDS = new Set(['if', 'while', 'for', 'foreach', 'switch']);

/** Whether the selection is in a `return`, a `throw` or an `exit`: the code after never runs. */
export function leaves(
  { node, ancestors }: PlacedNode,
  statement: PHPNode,
): boolean {
  const path = [...ancestors, node];
  return path
    .slice(path.indexOf(statement))
    .some(({ kind }) => ['return', 'throw', 'exit'].includes(kind));
}

/** Whether the selection is what an assignment writes to. */
export function isWritten({ node, ancestors }: PlacedNode): boolean {
  const path = [...ancestors, node];
  return ancestors.some(
    (ancestor, index) =>
      ['assign', 'assignref'].includes(ancestor.kind) &&
      (ancestor as { left?: PHPNode }).left === path[index + 1],
  );
}

/** Whether the selection is read to decide if the body of the statement runs. */
function isInHeader(
  { node, ancestors }: PlacedNode,
  statement: PHPNode,
): boolean {
  if (!HEADER_KINDS.has(statement.kind)) return false;
  const path = [...ancestors, node];
  const { body, alternate } = statement as {
    body?: PHPNode;
    alternate?: PHPNode;
  };
  return ![body, alternate].includes(path[path.indexOf(statement) + 1]);
}

/** Before a statement that leaves, a condition or several lines, else after. */
export function sideOfStatement(
  selection: PlacedNode,
  statement: PHPNode,
): Side {
  if (leaves(selection, statement) || isInHeader(selection, statement)) {
    return 'before';
  }
  const { start, end } = statement.loc!;
  return start.line < end.line && !isWritten(selection) ? 'before' : 'after';
}
