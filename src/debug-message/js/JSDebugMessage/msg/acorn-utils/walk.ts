import type { AcornNode } from './types';

const NOT_CHILDREN = new Set(['type', 'start', 'end', 'loc', 'parent']);

/** Calls `visit` for each node right under `node`. */
export function walkChildren(
  node: AcornNode,
  visit: (child: AcornNode) => void,
): void {
  for (const key in node) {
    if (NOT_CHILDREN.has(key)) continue;
    const value = (node as unknown as Record<string, unknown>)[key];
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item && typeof item === 'object' && 'type' in item) {
        visit(item as AcornNode);
      }
    }
  }
}

/**
 * Recursively walks an Acorn AST tree, calling the visitor function for each node.
 * The visitor can return true to stop traversal early.
 *
 * @param node - The AST node to start walking from
 * @param visitor - Function called for each node. Return true to stop traversal.
 */
export function walk(
  node: AcornNode,
  visitor: (node: AcornNode) => void | boolean,
): void {
  if (visitor(node) === true) return;
  walkChildren(node, (child) => walk(child, visitor));
}
