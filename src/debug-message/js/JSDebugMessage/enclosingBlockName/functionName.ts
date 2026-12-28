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

type Named = AcornNode & {
  id?: AcornNode | null;
  key: AcornNode;
  computed?: boolean;
  value?: AcornNode | null;
};

/** The text of `'cart/add'`, when it reads the same in a label. */
const PLAIN_TEXT = /^[^"'`\\\n$]+$/;

/** The name written as a key: `load`, `#load` or `'cart/add'`. */
function keyName({ key, computed }: Named): string | undefined {
  if (computed) return undefined;
  if (isIdentifier(key)) return key.name;
  if (key.type === 'PrivateIdentifier') {
    return `#${(key as AcornNode & { name: string }).name}`;
  }
  const { value } = key as { value?: unknown };
  return typeof value === 'string' && PLAIN_TEXT.test(value)
    ? value
    : undefined;
}

/** The name of the variable, of the key or of the class field that holds a value. */
function holderName(holder: AcornNode | undefined): string | undefined {
  if (!holder) return undefined;
  const { id } = holder as Named;
  if (isVariableDeclarator(holder)) {
    return id && isIdentifier(id) ? id.name : undefined;
  }
  return isProperty(holder) ||
    holder.type === 'PropertyDefinition' ||
    holder.type === 'AccessorProperty'
    ? keyName(holder as Named)
    : undefined;
}

/**
 * The name of a function or of a class: its own, or the one of what holds it.
 */
function ownOrHolderName(
  node: AcornNode,
  holder?: AcornNode,
): string | undefined {
  const { id } = node as Named;
  return id && isIdentifier(id) ? id.name : holderName(holder);
}

/**
 * The name of the function `node` is: its own, the one of the variable, of the
 * key or of the class field that holds it, or the one of a method.
 */
export function functionName(
  node: AcornNode,
  holder?: AcornNode,
): string | undefined {
  if (
    isFunctionDeclaration(node) ||
    isFunctionExpression(node) ||
    isArrowFunctionExpression(node) ||
    node.type === 'TSDeclareFunction' // An overload
  ) {
    return ownOrHolderName(node, holder);
  }
  if (isMethodDefinition(node)) {
    const { kind } = node as unknown as { kind: string };
    return kind === 'constructor' ? 'constructor' : keyName(node as Named);
  }
  if (isProperty(node) && (node.method || node.kind !== 'init')) {
    return keyName(node as unknown as Named);
  }
  return undefined;
}

/** The name of the class `node` is: its own, or the one of what holds it. */
export function className(
  node: AcornNode,
  holder?: AcornNode,
): string | undefined {
  return node.type === 'ClassDeclaration' || node.type === 'ClassExpression'
    ? ownOrHolderName(node, holder)
    : undefined;
}
