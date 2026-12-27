import type { PHPNode } from '../php-parser-utils/types';
import { childNodes, type PlacedNode } from './nodes';

const FUNCTION_KINDS = new Set(['function', 'method', 'closure', 'arrowfunc']);
/** What a class holds beside its methods. */
const MEMBER_KINDS = new Set([
  'propertystatement',
  'classconstant',
  'enumcase',
  'traituse',
  'attrgroup',
]);
const INSIDE_ONLY = ['selfreference', 'staticreference', 'parentreference'];

/** The nodes from the member that holds the selection, or undefined in a function. */
function pathInMember({ node, ancestors }: PlacedNode): PHPNode[] | undefined {
  const path = [...ancestors, node];
  for (let i = path.length - 1; i >= 0; i--) {
    if (MEMBER_KINDS.has(path[i].kind)) return path.slice(i);
    if (FUNCTION_KINDS.has(path[i].kind)) return undefined;
  }
  return undefined;
}

/**
 * Whether the selection is between the methods of a class, or in an attribute,
 * where no code can be added.
 */
export function isInMember(selection: PlacedNode): boolean {
  return pathInMember(selection) !== undefined;
}

function readsItsClass(node: PHPNode): boolean {
  const { name } = node as { name?: unknown };
  return (
    INSIDE_ONLY.includes(node.kind) ||
    (node.kind === 'name' && /^(self|static|parent)$/i.test(String(name))) ||
    childNodes(node).some(readsItsClass)
  );
}

/** Whether the selection is in the signature of a method that has no code. */
function isInSignatureOnly({ ancestors }: PlacedNode): boolean {
  const owner = [...ancestors]
    .reverse()
    .find(({ kind }) => FUNCTION_KINDS.has(kind));
  return owner?.kind === 'method' && !('shortBody' in owner)
    ? !(owner as { body?: PHPNode | null }).body
    : false;
}

/** Why a member of a class has no value to log, undefined when it has one. */
export function whyNoValue(
  selection: PlacedNode,
  selectedVar: string,
): string | undefined {
  if (isInSignatureOnly(selection)) {
    return `${selectedVar} has no value here, this method has no code to log it in.`;
  }
  const path = pathInMember(selection);
  if (!path) return undefined;

  const isValue = path.some((node, index) => {
    const { value, args } = node as { value?: unknown; args?: unknown[] };
    const next = path[index + 1];
    return (
      next !== undefined &&
      (value === next || (Array.isArray(args) && args.includes(next)))
    );
  });
  if (!isValue) {
    return `${selectedVar} has no value where it is declared, select it in a method.`;
  }
  return readsItsClass(selection.node)
    ? `${selectedVar} can only be read in its class, select it in a method.`
    : undefined;
}
