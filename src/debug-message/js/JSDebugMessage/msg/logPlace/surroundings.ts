import {
  isInStatementHead,
  statementHeads,
  type AcornNode,
} from '../acorn-utils';
import {
  innermostFunction,
  isDecoratingParameterOf,
  isFunction,
} from './scope';
import type { LoggedSelection } from './types';
import { writeSeen } from './writeBefore';
import { namesWrittenIn } from './writes';

type Parts = AcornNode & {
  body?: AcornNode | AcornNode[];
  consequent?: AcornNode | AcornNode[];
  alternate?: AcornNode | null;
  params?: AcornNode[];
  param?: AcornNode | null;
  cases?: AcornNode[];
};

export function covers(outer: AcornNode, inner: AcornNode): boolean {
  return outer.start <= inner.start && inner.end <= outer.end;
}

/** The statements `node` holds one under the other. */
export function statementsOf(node: AcornNode): AcornNode[] | undefined {
  const { body, consequent } = node as Parts;
  switch (node.type) {
    case 'Program':
    case 'BlockStatement':
    case 'StaticBlock':
    case 'TSModuleBlock':
      return body as AcornNode[];
    case 'SwitchCase':
      return consequent as AcornNode[];
    default:
      return undefined;
  }
}

/** The statement around the selection in a block: the whole of an `else if` chain. */
export function statementInBlock(nodes: AcornNode[]): AcornNode | undefined {
  for (let index = nodes.length - 1; index > 0; index--) {
    if (statementsOf(nodes[index - 1])?.includes(nodes[index])) {
      return nodes[index];
    }
  }
  return undefined;
}

/** The code a loop or an `if` runs when its head says so. */
export function bodyUnder(statement: AcornNode): AcornNode | undefined {
  const { body, consequent } = statement as Parts;
  if (statement.type === 'IfStatement') return consequent as AcornNode;
  return statementHeads(statement) && statement.type !== 'SwitchStatement'
    ? (body as AcornNode)
    : undefined;
}

/** Whether `child` is what a loop or an `if` runs, written without braces. */
export function isBodyWithoutBraces(
  parent: AcornNode,
  child: AcornNode,
): boolean {
  const isBody =
    bodyUnder(parent) === child || (parent as Parts).alternate === child;
  return (
    isBody &&
    child.type !== 'BlockStatement' &&
    statementHeads(parent) !== undefined
  );
}

/** The function, or the `catch`, that declares the selection or a default value around it. */
export function ownerOfParameter({
  nodes,
}: LoggedSelection): AcornNode | undefined {
  for (let index = nodes.length - 1; index > 0; index--) {
    const owner = nodes[index - 1];
    const { params, param } = owner as Parts;
    if (isDecoratingParameterOf(nodes, index - 1)) return undefined;
    if ([...(params ?? []), param].includes(nodes[index])) return owner;
    if (isFunction(owner)) return undefined;
  }
  return undefined;
}

/**
 * The loop or the `if` whose head gives its value to what is logged: `match` in
 * `while ((match = next()))`, `i` in `for (let i = 0; …)`. A `do … while` tests
 * what its body has just changed.
 */
export function headWithValue(
  selection: LoggedSelection,
): AcornNode | undefined {
  const { nodes, names, readsThis, start, end, code } = selection;
  const selected = nodes[nodes.length - 1];
  const inFunction = nodes.slice(
    nodes.lastIndexOf(innermostFunction(nodes)!) + 1,
  );
  const statement = inFunction.reverse().find(statementHeads);
  if (!statement || !bodyUnder(statement)) return undefined;
  if (!isInStatementHead(statement, selected)) return undefined;
  if (statement.type === 'DoWhileStatement') {
    return names.length > 0 || readsThis ? statement : undefined;
  }

  const { left } = statement as { left?: AcornNode };
  if (left && !covers(left, selected)) return undefined;
  const written = left
    ? namesWrittenIn({ ...statement, body: undefined } as AcornNode)
    : statementHeads(statement)!.flatMap(namesWrittenIn);
  return names.some((name) => written.includes(name)) ||
    statementHeads(statement)!.some((head) =>
      writeSeen(head, nodes, start, end, code),
    )
    ? statement
    : undefined;
}

/** Whether the test of a `do … while` gives its value to what is logged. */
export function isWrittenInTest(
  { nodes, start, end, code }: LoggedSelection,
  head: AcornNode,
): boolean {
  const { test } = head as AcornNode & { test: AcornNode };
  return (
    head.type === 'DoWhileStatement' &&
    writeSeen(test, nodes, start, end, code) !== undefined
  );
}
