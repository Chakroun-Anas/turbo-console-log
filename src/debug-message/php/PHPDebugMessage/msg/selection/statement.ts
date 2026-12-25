import type { PHPNode } from '../php-parser-utils/types';
import type { PlacedNode } from './nodes';

/** Whether `parent` holds `node` in a list of statements, between which a log can go. */
function listsStatement(parent: PHPNode, node: PHPNode): boolean {
  const { children } = parent as { children?: PHPNode[] };
  return Array.isArray(children) && children.includes(node);
}

/**
 * The innermost statement around a selection that a log can go before. The
 * body of an `if` without braces is not one: the log would take its place.
 */
export function statementAround({
  node,
  ancestors,
}: PlacedNode): PHPNode | null {
  const path = [...ancestors, node];
  for (let i = path.length - 1; i > 0; i--) {
    if (listsStatement(path[i - 1], path[i]) && path[i].loc) return path[i];
  }
  return null;
}
