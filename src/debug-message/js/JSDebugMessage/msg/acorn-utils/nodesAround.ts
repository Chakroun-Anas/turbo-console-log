import type { AcornNode } from './types';
import { walk } from './walk';

/** Every node whose range covers `[start, end]`, outermost first. */
export function nodesAround(
  ast: AcornNode,
  start: number,
  end: number,
): AcornNode[] {
  const nodes: AcornNode[] = [];
  walk(ast, (node: AcornNode): boolean | void => {
    if (node.start > start || node.end < end) return true; // Skip the subtree
    nodes.push(node);
  });
  return nodes;
}
