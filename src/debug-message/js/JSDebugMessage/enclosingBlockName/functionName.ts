import {
  isArrowFunctionExpression,
  isFunctionDeclaration,
  isFunctionExpression,
  isIdentifier,
  isMethodDefinition,
  isProperty,
  isVariableDeclarator,
  type AcornNode,
} from '../msg/acorn-utils';

/** The name written in the code of a method: `load`, or `#load`. */
function methodName(key: AcornNode): string | undefined {
  if (isIdentifier(key)) return key.name;
  return key.type === 'PrivateIdentifier'
    ? `#${(key as AcornNode & { name: string }).name}`
    : undefined;
}

/**
 * The name of the function `node` is: its own, the one of the variable that
 * holds it, or the one of a method of a class or of an object (`load() {}`).
 */
export function functionName(
  node: AcornNode,
  parent?: AcornNode,
): string | undefined {
  if (
    isFunctionDeclaration(node) ||
    isFunctionExpression(node) ||
    isArrowFunctionExpression(node) ||
    node.type === 'TSDeclareFunction' // An overload
  ) {
    const { id } = node as { id?: AcornNode | null };
    if (id && isIdentifier(id)) return id.name;
    const holder =
      parent && isVariableDeclarator(parent)
        ? (parent as unknown as { id: AcornNode }).id
        : undefined;
    return holder && isIdentifier(holder) ? holder.name : undefined;
  }
  if (isMethodDefinition(node)) {
    const { key, kind } = node as unknown as { key: AcornNode; kind: string };
    return kind === 'constructor' ? 'constructor' : methodName(key);
  }
  if (isProperty(node) && (node.method || node.kind !== 'init')) {
    return node.computed ? undefined : methodName(node.key);
  }
  return undefined;
}
