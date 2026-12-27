import type { PHPNode } from '../php-parser-utils/types';

/** A node with its location, and the nodes around it from the program down. */
export interface PlacedNode {
  node: PHPNode;
  ancestors: PHPNode[];
}

const LOOKUP_KINDS = new Set([
  'propertylookup',
  'nullsafepropertylookup',
  'staticlookup',
  'offsetlookup',
]);

/** Whether `node` reads a value out of another: `$a->b`, `A::b` or `$a['b']`. */
export function isLookup(
  node: PHPNode | undefined,
): node is PHPNode & { what: PHPNode; offset: PHPNode } {
  return Boolean(node && LOOKUP_KINDS.has(node.kind));
}

export function isCallOf(call: PHPNode | undefined, callee: PHPNode): boolean {
  return call?.kind === 'call' && (call as { what?: PHPNode }).what === callee;
}

function isNode(value: unknown): value is PHPNode {
  return Boolean(value && typeof value === 'object' && 'kind' in value);
}

/** Every node below `node`, whatever its kind. */
export function childNodes(node: PHPNode): PHPNode[] {
  return Object.entries(node)
    .filter(([key]) => !/comments$/i.test(key))
    .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
    .filter(isNode);
}

/**
 * The offset where the text of `node` starts. The parser places `$a?->b` at
 * its arrow, so the start is the one of the first link of the chain.
 */
export function startOffset(node: PHPNode): number {
  const own = node.loc!.start.offset;
  return isLookup(node) && node.what.loc
    ? Math.min(own, startOffset(node.what))
    : own;
}

export function covers(node: PHPNode, line: number): boolean {
  return Boolean(
    node.loc &&
      node.loc.start.line - 1 <= line &&
      line <= node.loc.end.line - 1,
  );
}

/** The nodes on `line`, in the order they are written. */
export function nodesOnLine(ast: PHPNode, line: number): PlacedNode[] {
  const placed: PlacedNode[] = [];
  const visit = (node: PHPNode, ancestors: PHPNode[]): void => {
    if (node.loc && !covers(node, line)) {
      // The attributes of a class or of a method are written above it
      const { attrGroups } = node as { attrGroups?: PHPNode[] };
      attrGroups?.forEach((group) => visit(group, [...ancestors, node]));
      return;
    }
    if (node.loc) placed.push({ node, ancestors });
    childNodes(node).forEach((child) => visit(child, [...ancestors, node]));
  };
  visit(ast, []);
  return placed.sort((a, b) => startOffset(a.node) - startOffset(b.node));
}
