import {
  isConditionalExpression,
  isMemberExpression,
  walk,
  type AcornNode,
} from '../acorn-utils';
import { alwaysLeaves } from './leaves';
import { isFunction, variablesRead } from './scope';
import { isPostfix, writeOf, writtenBy } from './writes';

const withoutSpaces = (text: string): string => text.replace(/\s+/g, '');

/** What the selection reads: `user.name` when only `name` is selected. */
function readNode(nodes: AcornNode[]): AcornNode {
  const selected = nodes[nodes.length - 1];
  const parent = nodes[nodes.length - 2] as AcornNode | undefined;
  return parent &&
    isMemberExpression(parent) &&
    !(parent as { computed?: boolean }).computed &&
    parent.property === selected
    ? parent
    : selected;
}

/** The variables and the properties whose change changes the selected value. */
function pathsRead(node: AcornNode, code: string): string[] {
  const paths = variablesRead(node);
  walk(node, (inner: AcornNode): void => {
    if (isMemberExpression(inner)) {
      paths.push(withoutSpaces(code.slice(inner.start, inner.end)));
    }
  });
  return paths;
}

/**
 * Whether `node` is the part of `owner`, an `if`, a `?:` or a `switch`, that does
 * not run when the selection does.
 */
function isOtherBranch(
  node: AcornNode,
  owner: AcornNode,
  nodes: AcornNode[],
): boolean {
  if (owner.type === 'SwitchStatement') {
    const { cases } = owner as AcornNode & {
      cases: (AcornNode & { consequent: AcornNode[] })[];
    };
    const found = cases.find((it) => it === node);
    return (
      !!found && !nodes.includes(found) && found.consequent.some(alwaysLeaves)
    );
  }
  if (owner.type !== 'IfStatement' && !isConditionalExpression(owner)) {
    return false;
  }
  const { consequent, alternate } = owner as AcornNode & {
    consequent: AcornNode;
    alternate?: AcornNode | null;
  };
  return !!alternate && nodes.includes(alternate) && consequent === node;
}

/**
 * The last write in `root` that changes what the selection reads and runs
 * before it: `token = next()` for `token.type` in
 * `if ((token = next()) && token.type)`.
 */
export function writeBefore(
  root: AcornNode,
  nodes: AcornNode[],
  code: string,
): AcornNode | undefined {
  const read = readNode(nodes);
  const paths = pathsRead(read, code);
  let last: AcornNode | undefined;
  walk(root, (node: AcornNode): boolean | void => {
    if (node.start >= read.start) return true;
    if (isFunction(node) && !nodes.includes(node)) return true;
    if (nodes.some((owner) => isOtherBranch(node, owner, nodes))) return true;
    if (node.end > read.start) return;
    const isSeen = writtenBy(node).some((target) =>
      paths.includes(withoutSpaces(code.slice(target.start, target.end))),
    );
    if (isSeen && (!last || last.end < node.end)) last = node;
  });
  return last;
}

/** What gives its value to the selection in `root`: its own write, or one before it. */
export function writeSeen(
  root: AcornNode,
  nodes: AcornNode[],
  start: number,
  end: number,
  code: string,
): AcornNode | undefined {
  const own = writeOf(nodes.slice(nodes.indexOf(root)), start, end);
  return own && !isPostfix(own) ? own : writeBefore(root, nodes, code);
}
