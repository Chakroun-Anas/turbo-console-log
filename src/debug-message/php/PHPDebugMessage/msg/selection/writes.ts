import type { PHPNode } from '../php-parser-utils/types';
import { onlyReads } from './fullExpression';
import { childNodes, isLookup, startOffset, type PlacedNode } from './nodes';

const FUNCTION_KINDS = new Set(['function', 'method', 'closure', 'arrowfunc']);

/** What `node` itself gives a value to: `$a` in `$a = 1` and `++$a`, not in `$a++`. */
function targetOf(node: PHPNode): PHPNode | undefined {
  const { left, what } = node as { left?: PHPNode; what?: PHPNode };
  if (node.kind === 'assign' || node.kind === 'assignref') return left;
  return node.kind === 'pre' ? what : undefined;
}

function textOf(node: PHPNode, source: string): string {
  return source
    .slice(startOffset(node), node.loc!.end.offset)
    .replace(/\s+/g, '');
}

/** The variables and the properties whose change changes the value of `node`. */
function pathsRead(node: PHPNode, source: string): string[] {
  const own =
    node.loc && (node.kind === 'variable' || isLookup(node))
      ? [textOf(node, source)]
      : [];
  return [
    ...own,
    ...childNodes(node).flatMap((child) => pathsRead(child, source)),
  ];
}

/** What `node` itself changes, before or after its value is read. */
function changedBy(node: PHPNode): PHPNode[] {
  const { what, key, value } = node as {
    [part: string]: PHPNode | undefined;
  } & PHPNode;
  const parts =
    node.kind === 'post'
      ? [what]
      : node.kind === 'foreach'
        ? [key, value]
        : [targetOf(node)];
  return parts.filter((part): part is PHPNode => Boolean(part));
}

/** Whether running `statement` changes the value of `selected`. */
export function changesValueOf(
  selected: PHPNode,
  statement: PHPNode,
  source: string,
): boolean {
  const read = pathsRead(selected, source).filter((text) => text !== '$this');
  const isChangedIn = (node: PHPNode): boolean =>
    !FUNCTION_KINDS.has(node.kind) &&
    (changedBy(node)
      .flatMap((target) => pathsRead(target, source))
      .some((text) => read.includes(text)) ||
      childNodes(node).some(isChangedIn));
  return read.length > 0 && isChangedIn(statement);
}

/** The writes of `node`, without the ones of its functions. */
function writesIn(node: PHPNode): PHPNode[] {
  if (FUNCTION_KINDS.has(node.kind)) return [];
  const own = targetOf(node)?.loc && node.loc ? [node] : [];
  return [...own, ...childNodes(node).flatMap(writesIn)];
}

/**
 * What gives its value to the selection in `root`, a part of a statement: the
 * assignment it is the target of, or one that runs before it is read.
 */
export function writeSeen(
  root: PHPNode,
  { node, ancestors }: PlacedNode,
  source: string,
): PHPNode | undefined {
  const path = [...ancestors, node];
  const inRoot = path.slice(path.indexOf(root));
  if (
    !path.includes(root) ||
    inRoot.some(({ kind }) => FUNCTION_KINDS.has(kind))
  )
    return undefined;

  const own = inRoot.find((around, index) => {
    const target = targetOf(around);
    return target !== undefined && target === inRoot[index + 1];
  });
  if (own) return own;

  const paths = pathsRead(node, source).filter((text) => text !== '$this');
  return writesIn(root).find(
    (write) =>
      write.loc!.end.offset <= startOffset(node) &&
      paths.includes(textOf(targetOf(write)!, source)),
  );
}

/** The text of the target when the whole of `value` is the write of it. */
export function writtenTarget(
  value: PHPNode,
  write: PHPNode,
  source: string,
): string | undefined {
  const target = targetOf(value);
  return value === write && target && onlyReads(target)
    ? source.slice(startOffset(target), target.loc!.end.offset)
    : undefined;
}
