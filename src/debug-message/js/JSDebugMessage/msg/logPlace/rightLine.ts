import {
  nodesAround,
  statementEnd,
  statementHeads,
  walk,
  type AcornNode,
} from '../acorn-utils';
import { innermostFunction, ownerOfThis, resolve } from './scope';
import {
  bodyUnder,
  covers,
  headWithValue,
  isBodyWithoutBraces,
  statementsOf,
} from './surroundings';
import { endsInComment, offsetOfLine } from './text';
import type { LoggedSelection } from './types';
import { writeOf } from './writes';

const LEAVING_TYPES = new Set([
  'ReturnStatement',
  'ThrowStatement',
  'BreakStatement',
  'ContinueStatement',
]);

/** The nodes a log at `offset` would be in, outermost first. */
function nodesAt({ ast, code }: LoggedSelection, offset: number): AcornNode[] {
  const nodes: AcornNode[] = [ast];
  walk(ast, (node: AcornNode): boolean | void => {
    if (node === ast) return;
    if (node.start >= offset || statementEnd(node, code) <= offset) return true;
    nodes.push(node);
  });
  return nodes;
}

/** The `case` a log written after its last statement belongs to. */
function caseBefore(node: AcornNode, offset: number): AcornNode | undefined {
  const { cases } = node as AcornNode & { cases?: AcornNode[] };
  return node.type === 'SwitchStatement'
    ? cases?.filter(({ start }) => start < offset).pop()
    : undefined;
}

/** Whether the code never goes on after the statement. */
export function alwaysLeaves(statement: AcornNode): boolean {
  if (LEAVING_TYPES.has(statement.type)) return true;
  const { consequent, alternate, body } = statement as AcornNode & {
    consequent?: AcornNode;
    alternate?: AcornNode | null;
    body?: AcornNode[];
  };
  if (statement.type === 'BlockStatement') return !!body?.some(alwaysLeaves);
  return (
    statement.type === 'IfStatement' &&
    !!alternate &&
    alwaysLeaves(consequent!) &&
    alwaysLeaves(alternate)
  );
}

/** Whether a statement can be written there, and stays out of the way of others. */
function isPlaceForStatement(
  { code }: LoggedSelection,
  container: AcornNode,
  offset: number,
): boolean {
  const statements = statementsOf(container);
  if (!statements) return false;
  const directives = statements.filter(
    (statement) => (statement as { directive?: string }).directive,
  );
  if (directives.some(({ start }) => start >= offset)) return false;

  const previous = statements.filter(
    (node) => statementEnd(node, code) <= offset,
  );
  const from = previous.length
    ? statementEnd(previous[previous.length - 1], code)
    : container.start;
  return !endsInComment(code.slice(from, offset));
}

/** Whether the log runs in the same branch as the selection, or around it. */
function isInSameBranch(selection: LoggedSelection, path: AcornNode[]) {
  const selected = selection.nodes[selection.nodes.length - 1];
  const index = path.findIndex((node) => !selection.nodes.includes(node));
  if (index === -1) return true;
  const owner = path[index - 1];
  if (index !== path.length - 1 || !owner) return false;
  if (statementHeads(owner)) return bodyUnder(owner) === path[index];
  const { body } = owner as { body?: AcornNode };
  return body === path[index] && !covers(body, selected);
}

/** Whether every variable of the log is the selected one, with its value. */
function hasSameVariables(
  selection: LoggedSelection,
  path: AcornNode[],
  offset: number,
): boolean {
  const { ast, code, names, nodes } = selection;
  return names.every((name) => {
    const { id, declaration } = resolve(nodes, name) ?? {};
    if (resolve(path, name)?.id !== id) return false;
    if (!declaration) return true;

    const around = nodesAround(ast, declaration.start, declaration.end);
    const parent = around[around.lastIndexOf(declaration) - 1];
    if (parent && bodyUnder(parent) && path.includes(parent)) return true;
    const isVar = (declaration as { kind?: string }).kind === 'var';
    if (isVar && !nodes.includes(declaration)) return true;
    return (
      innermostFunction(around) !== innermostFunction(path) ||
      statementEnd(declaration, code) <= offset ||
      // The log is in a function of the value, as the selection is
      path.includes(declaration)
    );
  });
}

/** Whether the code of the selection leaves before it gets to the log. */
function isLeftBefore(
  { nodes, code }: LoggedSelection,
  path: AcornNode[],
  offset: number,
): boolean {
  const logged = innermostFunction(path);
  const inFunction = nodes.slice(logged ? nodes.indexOf(logged) + 1 : 0);
  const inner = innermostFunction(inFunction);
  const reached = inner
    ? inFunction.slice(0, inFunction.indexOf(inner))
    : inFunction;
  return reached.some((statement, index) => {
    const siblings = index > 0 && statementsOf(reached[index - 1]);
    const isBody =
      index > 0 && isBodyWithoutBraces(reached[index - 1], statement);
    const following = siblings
      ? siblings.slice(siblings.indexOf(statement))
      : isBody
        ? [statement]
        : [];
    return following.some(
      (node) => statementEnd(node, code) <= offset && alwaysLeaves(node),
    );
  });
}

/** Whether the assignment of the selected variable or property has run. */
function isWritten(
  { nodes, start, end }: LoggedSelection,
  path: AcornNode[],
  offset: number,
): boolean {
  const write = writeOf(nodes, start, end);
  if (!write || statementHeads(write)) return true;
  const writer = innermostFunction(nodes.slice(0, nodes.indexOf(write)));
  return write.end <= offset && (!writer || path.includes(writer));
}

/**
 * Whether a log at the start of the zero-based `line` prints the selected value:
 * it can be written there, it reads the same variables, and it runs when the
 * selected code does.
 */
export function isRightLine(selection: LoggedSelection, line: number): boolean {
  const { ast, code, nodes, readsThis } = selection;
  const offset = offsetOfLine(code, line);
  if (offset < ast.start || offset > ast.end) return false;

  const path = nodesAt(selection, offset);
  const switchCase = caseBefore(path[path.length - 1], offset);
  if (switchCase) path.push(switchCase);
  const container = path[path.length - 1];

  const head = headWithValue(selection);
  if (head && bodyUnder(head) !== container) return false;
  if (head?.type === 'DoWhileStatement') {
    const last = statementsOf(container)?.slice(-1)[0];
    const isLast = !last || statementEnd(last, code) <= offset;
    if (!isLast && !alwaysLeaves(last)) return false;
  }
  return (
    isPlaceForStatement(selection, container, offset) &&
    isInSameBranch(selection, path) &&
    hasSameVariables(selection, path, offset) &&
    (!readsThis || ownerOfThis(nodes) === ownerOfThis(path)) &&
    isWritten(selection, path, offset) &&
    !isLeftBefore(selection, path, offset)
  );
}
