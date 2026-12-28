import { childrenOf, isWalrus } from '../oneLineBlock/boundNames';
import type { SyntaxNode } from '../python-parser-utils/types';

/** Whether `node` runs its parts for each item: a comprehension, or `any(x for x in y)`. */
function isComprehension(node: SyntaxNode): boolean {
  return (
    node.type.name !== 'ForStatement' &&
    childrenOf(node).some(({ type }) => type.name === 'for')
  );
}

/** The `x` of every `x := …` in `node`, without the ones of its lambdas. */
export function createdNames(node: SyntaxNode): SyntaxNode[] {
  if (node.type.name === 'LambdaExpression') return [];
  return isWalrus(node) && node.prevSibling
    ? [node.prevSibling]
    : childrenOf(node).flatMap(createdNames);
}

type Part = SyntaxNode | 'and' | 'or' | 'not';

/** `not a or b and c` as a flat list: `not` only applies to what follows it. */
function partsOf(node: SyntaxNode): Part[] {
  const children = childrenOf(node);
  // Not the `not` of `a is not b`
  const operator =
    node.type.name === 'UnaryExpression' ? children[0] : children[1];
  const isLogical =
    /^(Binary|Unary)Expression$/.test(node.type.name) &&
    /^(and|or|not)$/.test(operator?.type.name ?? '') &&
    children.length === (node.type.name === 'UnaryExpression' ? 2 : 3);
  if (!isLogical) return [node];
  return children.flatMap((child) =>
    child.from === operator.from
      ? [operator.type.name as 'and' | 'or' | 'not']
      : partsOf(child),
  );
}

function splitAt(parts: Part[], operator: 'and' | 'or'): Part[][] {
  const groups: Part[][] = [[]];
  for (const part of parts) {
    if (part === operator) groups.push([]);
    else groups[groups.length - 1].push(part);
  }
  return groups;
}

function createdByParts(parts: Part[], isTrue?: boolean): SyntaxNode[] {
  // `a or b` is false when both ran, `a and b` is true when both ran
  for (const [operator, whenAllRan] of [
    ['or', false],
    ['and', true],
  ] as const) {
    const groups = splitAt(parts, operator);
    if (groups.length > 1) {
      return isTrue === whenAllRan
        ? groups.flatMap((group) => createdByParts(group, isTrue))
        : createdByParts(groups[0]);
    }
  }
  const node = parts[parts.length - 1];
  if (!node || typeof node === 'string') return [];
  const isReversed = parts.length % 2 === 0;
  return alwaysCreated(
    node,
    isReversed && isTrue !== undefined ? !isTrue : isTrue,
  );
}

/**
 * The `x` of the `x := …` that have run once an expression has a value.
 *
 * @param isTrue Whether that value is true, when it is known: the block of an
 * `if` only runs then.
 */
export function alwaysCreated(
  node: SyntaxNode,
  isTrue?: boolean,
): SyntaxNode[] {
  const parts = partsOf(node);
  if (parts.length > 1) return createdByParts(parts, isTrue);

  const children = childrenOf(node);
  const after = (keyword: string): SyntaxNode[] => {
    const index = children.findIndex(({ type }) => type.name === keyword);
    return children.slice(index + 1, index + 2);
  };
  switch (node.type.name) {
    case 'LambdaExpression':
      return [];
    case 'AssignOp':
      return createdNames(node);
    case 'ParenthesizedExpression':
      return isComprehension(node)
        ? []
        : children.flatMap((child) => alwaysCreated(child, isTrue));
    case 'NamedExpression':
      return children.flatMap((child) => alwaysCreated(child, isTrue));
    case 'ConditionalExpression':
      return after('if').flatMap((test) => alwaysCreated(test));
    default:
      // The first list of a comprehension is read even when it is empty
      return (isComprehension(node) ? after('in') : children).flatMap((child) =>
        alwaysCreated(child),
      );
  }
}
