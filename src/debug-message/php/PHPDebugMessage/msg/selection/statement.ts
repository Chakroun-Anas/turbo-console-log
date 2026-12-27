import type { PHPNode } from '../php-parser-utils/types';
import type { PlacedNode } from './nodes';

/**
 * The statements that `parent` holds, between which a log can go. Nothing runs
 * between the cases of a `switch`.
 */
export function statementsIn(parent: PHPNode | undefined): PHPNode[] {
  const { children } = (parent ?? {}) as { children?: PHPNode[] };
  return Array.isArray(children)
    ? children.filter(({ kind }) => kind !== 'case')
    : [];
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
    if (statementsIn(path[i - 1]).includes(path[i]) && path[i].loc) {
      return path[i];
    }
  }
  return null;
}
