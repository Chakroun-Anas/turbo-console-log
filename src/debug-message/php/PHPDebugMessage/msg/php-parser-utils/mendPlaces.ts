import type { PHPNode } from './types';

/** The parts that an expression can start with. */
const FIRST_PARTS = ['left', 'test', 'what', 'expression', 'expr'];

function isNode(value: unknown): value is PHPNode {
  return Boolean(value && typeof value === 'object' && 'kind' in value);
}

type Position = NonNullable<PHPNode['loc']>['start'];

/** The place of the `(` in front of an expression, when it has one. */
function bracketBefore(position: Position, source: string): Position {
  const { line, column, offset } = position;
  let length = 1;
  while (' \t'.includes(source[offset - length])) length += 1;
  return source[offset - length] === '('
    ? { line, column: column - length, offset: offset - length }
    : position;
}

/** Puts an attribute, or a group of them, around what it holds. */
function mendAttribute(node: PHPNode): void {
  const { attrs, args } = node as { attrs?: PHPNode[]; args?: PHPNode[] };
  const held = (attrs ?? args ?? []).flatMap(({ loc }) => loc ?? []);
  if (!node.loc || held.length === 0) return;
  const starts = held.map(({ start }) => start);
  const ends = held.map(({ end }) => end);
  const byOffset = (a: Position, b: Position): number => a.offset - b.offset;
  node.loc = {
    start: starts.sort(byOffset)[0],
    end: ends.sort(byOffset)[ends.length - 1],
  };
}

/**
 * Puts the start of each expression back to where its first part is. The
 * parser starts `$a instanceof B && $c` at its `&&`, `$a?->b` at its arrow and
 * `(new Order())->save()` after its bracket, and gives attributes no length.
 */
export function mendPlaces(node: PHPNode, source: string): void {
  Object.values(node)
    .flat()
    .filter(isNode)
    .forEach((child) => mendPlaces(child, source));

  if (node.kind === 'attrgroup' || node.kind === 'attribute') {
    mendAttribute(node);
    return;
  }
  const parts = node as unknown as Record<string, unknown>;
  for (const part of FIRST_PARTS.map((key) => parts[key]).filter(isNode)) {
    if (!node.loc || !part.loc) continue;
    const { parenthesizedExpression } = part as {
      parenthesizedExpression?: boolean;
    };
    const start = parenthesizedExpression
      ? bracketBefore(part.loc.start, source)
      : part.loc.start;
    if (start.offset < node.loc.start.offset) {
      node.loc = { ...node.loc, start };
    }
  }
}
