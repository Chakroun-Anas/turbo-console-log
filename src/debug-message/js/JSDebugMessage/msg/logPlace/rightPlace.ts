import {
  isArrowFunctionExpression,
  isBlockStatement,
  isInStatementHead,
  outsideBracelessBodies,
  statementLines,
  type AcornNode,
  type ArrowFunctionExpression,
} from '../acorn-utils';
import { bodyOfOverload } from './overload';
import { placeInArrow } from './placeInArrow';
import { indentAt, lastDirective, placeInBlock } from './placeInBlock';
import { placeInBraces } from './placeInBraces';
import { placeInLine } from './placeInLine';
import { placeInStatement } from './placeInStatement';
import { alwaysLeaves, canLeave } from './leaves';
import { isRightLine } from './rightLine';
import { resolve } from './scope';
import {
  bodyUnder,
  headWithValue,
  isBodyWithoutBraces,
  isWrittenInTest,
  ownerOfParameter,
  statementsOf,
} from './surroundings';
import { offsetOfLine } from './text';
import type { LoggedSelection, LogPlace } from './types';
import { writeSeen } from './writeBefore';
import { writeOf } from './writes';

type Side = 'before' | 'after';

/** The statement of the selection, in the block or under the head that holds it. */
type Placed = {
  statement: AcornNode;
  parent: AcornNode;
  /** The arrow function without a block between the statement and the selection. */
  arrow?: ArrowFunctionExpression;
};

function placedStatement({ nodes }: LoggedSelection): Placed | undefined {
  let arrow: ArrowFunctionExpression | undefined;
  for (let index = nodes.length - 1; index > 0; index--) {
    const [parent, node] = [nodes[index - 1], nodes[index]];
    if (
      statementsOf(parent)?.includes(node) ||
      isBodyWithoutBraces(parent, node)
    ) {
      return { statement: node, parent, arrow };
    }
    if (isArrowFunctionExpression(parent) && parent.body === node) {
      arrow ??= parent;
    }
  }
  return undefined;
}

/**
 * The side of the statement where the selection has its value. `only` when the
 * other one can never be right.
 */
function sideOf(
  selection: LoggedSelection,
  { statement }: Placed,
): { side: Side; only: boolean } {
  const { nodes, names, start, end, document } = selection;
  if (/^(Return|Throw|Break|Continue)/.test(statement.type)) {
    return { side: 'before', only: true };
  }
  const declares = names.some((name) => {
    const { id, declaration } = resolve(nodes, name) ?? {};
    return !!(
      (declaration && nodes.includes(declaration)) ||
      (id && nodes.includes(id))
    );
  });
  if (declares || writeOf(nodes, start, end)) {
    return { side: 'after', only: true };
  }
  const lineOf = (offset: number): number => document.positionAt(offset).line;
  const isMultiLine = lineOf(statement.start) < lineOf(statement.end);
  const selected = nodes[nodes.length - 1];
  return {
    side:
      isMultiLine || isInStatementHead(statement, selected)
        ? 'before'
        : 'after',
    only: false,
  };
}

/** The first line of the code a function, a `catch`, a loop or an `if` runs. */
function placeOnTop(
  { document }: LoggedSelection,
  owner: AcornNode,
  body: AcornNode,
  tabSize: number,
): LogPlace {
  if (!isBlockStatement(body)) {
    return placeInBraces(document, owner, body, 'before', tabSize);
  }
  return placeInBlock(document, body, lastDirective(body), tabSize);
}

function placeAtTheEnd(
  { document }: LoggedSelection,
  owner: AcornNode,
  body: AcornNode,
  tabSize: number,
): LogPlace {
  if (isBlockStatement(body)) {
    // Nothing runs after a `break`
    const leaving = body.body.findIndex(alwaysLeaves);
    const reached =
      leaving === -1 ? [...body.body] : body.body.slice(0, leaving);
    return placeInBlock(document, body, reached.pop(), tabSize);
  }
  return alwaysLeaves(body)
    ? placeInBraces(document, owner, body, 'before', tabSize)
    : placeInBraces(document, owner, body, 'after', tabSize);
}

/** The place in the function that declares the selection as a parameter. */
function placeForParameter(
  selection: LoggedSelection,
  owner: AcornNode,
  tabSize: number,
): LogPlace | undefined {
  const { body } = owner as { body?: AcornNode };
  if (body && isArrowFunctionExpression(owner) && !isBlockStatement(body)) {
    return placeInArrow(selection.document, owner, tabSize);
  }
  const runs = body ?? bodyOfOverload(selection, owner);
  return runs && placeOnTop(selection, owner, runs, tabSize);
}

/** The line next to the statement, around the code that has no room for it. */
function lineBeside(
  { ast, document, code }: LoggedSelection,
  statement: AcornNode,
  side: Side,
): LogPlace | undefined {
  const line = statementLines(ast, document, statement)[side];
  if (line === undefined) return undefined;
  const { start } = outsideBracelessBodies(ast, statement);
  const indent = indentAt(
    document,
    side === 'before' && line < document.lineCount
      ? offsetOfLine(code, line)
      : start,
  );
  return { kind: 'line', line, indent };
}

/** The place next to the statement in the block, or under the head, that holds it. */
function placeInside(
  { document }: LoggedSelection,
  { statement, parent }: Placed,
  side: Side,
  tabSize: number,
): LogPlace | undefined {
  if (isBodyWithoutBraces(parent, statement)) {
    return placeInBraces(document, parent, statement, side, tabSize);
  }
  const siblings = statementsOf(parent) ?? [];
  const previous =
    side === 'after' ? statement : siblings[siblings.indexOf(statement) - 1];
  return isBlockStatement(parent)
    ? placeInBlock(document, parent, previous, tabSize)
    : placeInLine(document, parent, previous, tabSize);
}

/** Where the log of the selection prints its value. Undefined when nowhere does. */
export function rightPlace(
  selection: LoggedSelection,
  tabSize: number,
): LogPlace | undefined {
  const { document, start, end, nodes, code } = selection;
  const owner = ownerOfParameter(selection);
  if (owner) return placeForParameter(selection, owner, tabSize);

  const head = headWithValue(selection);
  if (head) {
    return head.type === 'DoWhileStatement' && !isWrittenInTest(selection, head)
      ? placeAtTheEnd(selection, head, bodyUnder(head)!, tabSize)
      : placeOnTop(selection, head, bodyUnder(head)!, tabSize);
  }

  const placed = placedStatement(selection);
  if (!placed) return undefined;
  const { statement, parent, arrow } = placed;
  const isElseIf =
    isBodyWithoutBraces(parent, statement) &&
    statement.type === 'IfStatement' &&
    (parent as { alternate?: AcornNode | null }).alternate === statement;
  if (isElseIf && isInStatementHead(statement, nodes[nodes.length - 1])) {
    return placeOnTop(selection, statement, bodyUnder(statement)!, tabSize);
  }

  const { side, only } = sideOf(selection, placed);
  const otherSide = side === 'before' ? 'after' : 'before';
  const isReached = otherSide === 'before' || !canLeave(statement);
  const sides: Side[] = only || !isReached ? [side] : [side, otherSide];
  for (const wanted of sides) {
    const place = lineBeside(selection, statement, wanted);
    if (place && isRightLine(selection, place.line)) return place;
  }
  if (arrow) return placeInArrow(document, arrow, tabSize, selection);
  // A value that a `return` gives does not exist before it
  const isGivenHere =
    /^(Return|Throw)/.test(statement.type) &&
    writeSeen(statement, nodes, start, end, code);
  return isGivenHere
    ? placeInStatement(selection, statement, parent, tabSize)
    : placeInside(selection, placed, side, tabSize);
}
