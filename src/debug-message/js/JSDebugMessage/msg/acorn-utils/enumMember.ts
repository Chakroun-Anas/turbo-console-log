import { isIdentifier } from './guards';
import { nodesAround } from './nodesAround';
import type { AcornNode } from './types';

/** The member of an enum whose name covers the `[start, end]` offsets. */
export function findEnumMember(
  ast: AcornNode,
  start: number,
  end: number,
): { enumName: string; id: AcornNode } | undefined {
  const nodes = nodesAround(ast, start, end);
  const index = nodes.findIndex(({ type }) => type === 'TSEnumMember');
  if (index < 1) return undefined;
  const { id } = nodes[index] as AcornNode & { id: AcornNode };
  const { id: enumId } = nodes[index - 1] as AcornNode & { id: AcornNode };
  return nodes.includes(id) && isIdentifier(enumId)
    ? { enumName: enumId.name, id }
    : undefined;
}
