import {
  isAssignmentExpression,
  isConditionalExpression,
  isIdentifier,
  isLogicalExpression,
  isMemberExpression,
  walk,
  type AcornNode,
  type MemberExpression,
} from '../acorn-utils';
import { loggedNode } from './loggedSelection';
import { withoutComments } from './text';
import type { LoggedSelection, LogPlace } from './types';
import { writeOf } from './writes';

/** `user.name` for `user?.name`, `user!.name` and the same over several lines. */
function pathOf(node: AcornNode, code: string): string {
  return code
    .slice(node.start, node.end)
    .replace(/\s+/g, '')
    .replace(/\?\.(?=\[)/g, '')
    .replace(/\?\./g, '.')
    .replace(/!(?=[.[]|$)/g, '');
}

function isEmpty(node: AcornNode): boolean {
  const { value, raw } = node as { value?: unknown; raw?: string };
  return (
    (value === null && raw === 'null') ||
    (isIdentifier(node) && node.name === 'undefined')
  );
}

/** The paths that have a value when `test` holds, or when it does not. */
function provenBy(test: AcornNode, holds: boolean, code: string): string[] {
  const { type, operator, argument, left, right } = test as AcornNode & {
    operator?: string;
    argument?: AcornNode;
    left?: AcornNode;
    right?: AcornNode;
  };
  if (type === 'ChainExpression') {
    const { expression } = test as AcornNode & { expression: AcornNode };
    return provenBy(expression, holds, code);
  }
  if (type === 'UnaryExpression') {
    return operator === '!' ? provenBy(argument!, !holds, code) : [];
  }
  if (type === 'LogicalExpression') {
    return operator === (holds ? '&&' : '||')
      ? [...provenBy(left!, holds, code), ...provenBy(right!, holds, code)]
      : [];
  }
  if (type === 'BinaryExpression') {
    const isDifferent = operator === '!==' || operator === '!=';
    const isSame = operator === '===' || operator === '==';
    return isEmpty(right!) && (holds ? isDifferent : isSame)
      ? [pathOf(left!, code)]
      : [];
  }
  return holds && (isIdentifier(test) || isMemberExpression(test))
    ? provenChain(test, code)
    : [];
}

/** `order?.user.name` has a value: `order` has one too. */
function provenChain(node: AcornNode, code: string): string[] {
  const proven = [pathOf(node, code)];
  let link = node;
  while (isMemberExpression(link)) {
    const { object, optional } = link as MemberExpression & {
      optional?: boolean;
    };
    if (optional) proven.push(pathOf(object, code));
    link = object;
  }
  return proven;
}

/** What a node checks before it runs the part of it that holds the selection. */
function checkBefore(
  node: AcornNode,
  child: AcornNode,
): { test: AcornNode; holds: boolean } | undefined {
  if (isLogicalExpression(node) && node.right === child) {
    return node.operator === '??'
      ? undefined
      : { test: node.left, holds: node.operator === '&&' };
  }
  const { test, consequent, alternate } = node as AcornNode & {
    test?: AcornNode;
    consequent?: AcornNode;
    alternate?: AcornNode | null;
  };
  const chooses = node.type === 'IfStatement' || isConditionalExpression(node);
  if (!chooses || !test || (child !== consequent && child !== alternate)) {
    return undefined;
  }
  return { test, holds: child === consequent };
}

/** The code of `node`, with a `?.` after each object that `proven` holds. */
function guarded(node: AcornNode, proven: string[], code: string): string {
  const links: number[] = [];
  walk(node, (inner: AcornNode): boolean | void => {
    if (isAssignmentExpression(inner)) return true;
    if (!isMemberExpression(inner)) return;
    const { object, property, optional } = inner as MemberExpression & {
      optional?: boolean;
    };
    if (optional || !proven.includes(pathOf(object, code))) return;
    const between = withoutComments(code.slice(object.end, property.start));
    links.push(object.end + between.search(/[.[]/));
  });
  return links
    .sort((first, second) => second - first)
    .reduce(
      (text, link) => {
        const at = link - node.start;
        const mark = text[at] === '[' ? '?.' : '?';
        return text.slice(0, at) + mark + text.slice(at);
      },
      code.slice(node.start, node.end),
    );
}

/**
 * What the log prints: `expression`, with a `?.` after what the code checks
 * before it reads the selection, when the log is out of reach of this check.
 * In front of `if (user && user.isAdmin)`, `user.isAdmin` would throw.
 */
export function guardedExpression(
  selection: LoggedSelection,
  expression: string,
  place: { start: number; end: number; kind: LogPlace['kind'] },
): string {
  const { nodes, code, start, end } = selection;
  const node = loggedNode(selection, expression);
  if (!node || writeOf(nodes, start, end)) return expression;

  const isChecked = (owner: AcornNode, branch: AcornNode): boolean =>
    (branch.start <= place.start && place.start <= branch.end) ||
    // The log goes in the braces this branch gets
    (place.kind === 'rewrite' &&
      owner.type === 'IfStatement' &&
      place.start <= branch.start &&
      branch.end <= place.end);
  const proven = nodes.flatMap((owner, index) => {
    const branch = nodes[index + 1];
    const check = branch && checkBefore(owner, branch);
    return check && !isChecked(owner, branch)
      ? provenBy(check.test, check.holds, code)
      : [];
  });
  const text = guarded(node, proven, code);
  // Unchanged, it may have been written over several lines
  return text === code.slice(node.start, node.end) ? expression : text;
}
