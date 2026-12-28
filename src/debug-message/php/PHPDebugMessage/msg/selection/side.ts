import type { PHPNode } from '../php-parser-utils/types';
import { childNodes, type PlacedNode } from './nodes';

/** The side of a statement where a log goes. */
export type Side = 'before' | 'after';

const HEADER_KINDS = new Set(['if', 'while', 'for', 'foreach']);
const FUNCTION_KINDS = new Set(['function', 'method', 'closure', 'arrowfunc']);
const LEFT_BY_BREAK = new Set(['for', 'foreach', 'while', 'do', 'switch']);

/** Whether running `node` can leave the code after it without running it. */
export function canLeave(node: PHPNode, isInLoop = false): boolean {
  if (FUNCTION_KINDS.has(node.kind)) return false;
  if (['return', 'throw', 'exit'].includes(node.kind)) return true;
  if (['break', 'continue'].includes(node.kind)) return !isInLoop;
  return childNodes(node).some((child) =>
    canLeave(child, isInLoop || LEFT_BY_BREAK.has(node.kind)),
  );
}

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

/** Whether the selection is what an assignment writes to, or `$i` in `++$i`. */
export function isWritten({ node, ancestors }: PlacedNode): boolean {
  const path = [...ancestors, node];
  return ancestors.some(
    ({ kind, left }: PHPNode & { left?: PHPNode }, index) =>
      kind === 'pre' ||
      (['assign', 'assignref'].includes(kind) && left === path[index + 1]),
  );
}

/** Whether the selection is read to decide if the body of the statement runs. */
function isInHeader(
  { node, ancestors }: PlacedNode,
  statement: PHPNode,
): boolean {
  // What a `switch` holds is in its cases, the rest is what it compares
  if (statement.kind === 'switch') return true;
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
