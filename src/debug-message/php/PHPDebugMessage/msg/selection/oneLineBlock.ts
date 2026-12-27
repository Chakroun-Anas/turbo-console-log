import type { Block, PHPNode } from '../php-parser-utils/types';
import { childNodes, type PlacedNode } from './nodes';
import { canLeave, isWritten, sideOfStatement, type Side } from './side';
import { statementAround, statementsIn } from './statement';
import { changesValueOf, writeSeen } from './writes';

/** A block that has to be opened to hold a log. */
export interface BlockToOpen {
  block: Block;
  /** The loop or the `if` that runs this block, when it has no braces. */
  bareIn?: PHPNode;
  /** The statements of the block that go before the log. */
  statementsBefore: number;
  /** Where the line that several statements share is cut to hold the log. */
  cutAt?: number;
}

/** A statement and the side of it where a log goes. */
export interface PlaceInCode {
  statement: PHPNode;
  side: Side;
  /** The block the log needs, when no line outside of it is right. */
  toOpen?: BlockToOpen;
}

const FUNCTION_KINDS = new Set(['function', 'method', 'closure']);
const ASSIGNMENT_KINDS = new Set(['assign', 'assignref']);

function bodyOf(owner: PHPNode): Block | undefined {
  const { body } = owner as { body?: Block };
  return body?.kind === 'block' && body.loc ? body : undefined;
}

/** Without braces (a `case`, an `endif`), a block starts at its first statement. */
function hasBraces({ loc, children: [first] }: Block): boolean {
  return Boolean(first?.loc && loc!.start.offset < first.loc.start.offset);
}

/** Whether the braces leave no line for a log on this side of the statement. */
function isStuckIn(block: Block, statement: PHPNode, side: Side): boolean {
  if (!hasBraces(block)) return false;
  const edge = side === 'before' ? 'start' : 'end';
  return block.loc![edge].line === statement.loc![edge].line;
}

function variableNames(node: PHPNode | undefined): string[] {
  if (!node) return [];
  const { name } = node as { name?: unknown };
  const own =
    node.kind === 'variable' && typeof name === 'string' ? [name] : [];
  return [...own, ...childNodes(node).flatMap(variableNames)];
}

/** The variables that get a value from an assignment in `node`. */
function writtenNames(node: PHPNode): string[] {
  const { left } = node as { left?: PHPNode };
  const own = ASSIGNMENT_KINDS.has(node.kind) ? variableNames(left) : [];
  return [...own, ...childNodes(node).flatMap(writtenNames)];
}

/** The variables that get a value before the block of `owner` starts. */
function boundNames(owner: PHPNode): string[] {
  const { key, value, variable, body, alternate } = owner as {
    [part: string]: PHPNode | undefined;
  } & PHPNode;
  switch (owner.kind) {
    case 'catch':
      return variableNames(variable);
    case 'foreach':
      return [...variableNames(key), ...variableNames(value)];
    case 'for':
    case 'while':
    case 'if':
      return childNodes(owner)
        .filter((node) => node !== body && node !== alternate)
        .flatMap(writtenNames);
    default:
      return [];
  }
}

/** Whether only the block of `owner` has the value of the selection. */
function hasOwnValueIn(owner: PHPNode, selected: PHPNode): boolean {
  if (FUNCTION_KINDS.has(owner.kind)) return true;
  const names = variableNames(selected);
  return boundNames(owner).some((name) => names.includes(name));
}

/** The statements between the one at `index` and the end, or the start, of its line. */
function besideOnLine(
  statements: PHPNode[],
  index: number,
  side: Side,
): PHPNode[] {
  const [step, near, far] =
    side === 'before'
      ? ([-1, 'end', 'start'] as const)
      : ([1, 'start', 'end'] as const);
  const beside: PHPNode[] = [];
  let { line } = statements[index].loc![far];
  for (let i = index + step; statements[i]?.loc; i += step) {
    const { kind, loc } = statements[i];
    if (kind === 'inline' || loc![near].line !== line) break;
    beside.push(statements[i]);
    ({ line } = loc![far]);
  }
  return beside;
}

/** Whether the statement is written on the line of the `case` it is in. */
function isBesideCase(owner: PHPNode | undefined, statement: PHPNode): boolean {
  if (owner?.kind !== 'case') return false;
  const { test, loc } = owner as { test?: PHPNode } & PHPNode;
  return (test?.loc?.end ?? loc!.start).line === statement.loc!.start.line;
}

/**
 * Where a log goes on one side of `statement`. Written on the line of the
 * braces around it, the statement has no line there: the log goes next to the
 * statement that holds the block, unless only the block has the value. On a
 * line that several statements share, the log goes next to all of them, unless
 * one changes the value or leaves.
 */
export function placeAround(
  selection: PlacedNode,
  statement: PHPNode,
  side: Side,
  source: string,
): PlaceInCode {
  const { node, ancestors } = selection;
  const path = [...ancestors, node];
  let place: PlaceInCode = { statement, side };

  for (let i = path.indexOf(statement); i > 0; i--) {
    const [owner, block, placed] = [path[i - 2], path[i - 1], path[i]];
    const statements = statementsIn(block);
    const index = statements.indexOf(placed);
    if (index === -1 || !placed.loc) continue;

    const beside = besideOnLine(statements, index, side);
    const farthest = beside[beside.length - 1] ?? placed;
    place = { statement: farthest, side };
    const isStuck =
      block.kind === 'block' &&
      Boolean(block.loc) &&
      isStuckIn(block as Block, farthest, side);

    const isLeftBeside = side === 'after' && beside.some((s) => canLeave(s));
    if (isLeftBeside && !isWritten(selection)) {
      return placeAround(selection, statement, 'before', source);
    }
    const [edge, line] =
      side === 'before'
        ? [placed.loc.start, farthest.loc!.start.line]
        : [placed.loc.end, farthest.loc!.end.line];
    const isFar = edge.line !== line;
    const hasToBeHere =
      isLeftBeside ||
      beside.some((other) => changesValueOf(node, other, source)) ||
      (isStuck ? hasOwnValueIn(owner, node) : isFar);
    if (hasToBeHere) {
      const toOpen = {
        block: block as Block,
        statementsBefore: side === 'before' ? index : index + 1,
      };
      return {
        statement: placed,
        side,
        toOpen: isStuck ? toOpen : { ...toOpen, cutAt: edge.offset },
      };
    }
    const hasLine =
      !isStuck && !(side === 'before' && isBesideCase(owner, farthest));
    if (hasLine) return place;
  }
  return place;
}

/** Whether the header of `owner` gives its value to the selection. */
function isGivenBy(
  owner: PHPNode,
  selection: PlacedNode,
  source: string,
): boolean {
  if (owner.kind === 'catch' || owner.kind === 'foreach') {
    const names = variableNames(selection.node);
    return boundNames(owner).some((name) => names.includes(name));
  }
  const { body, alternate } = owner as { body?: PHPNode; alternate?: PHPNode };
  return (
    ['for', 'while', 'if'].includes(owner.kind) &&
    childNodes(owner)
      .filter((part) => part !== body && part !== alternate)
      .some((part) => writeSeen(part, selection, source) !== undefined)
  );
}

/**
 * The first line (0-based) of the body whose header gives its value to the
 * selection: a parameter, a `catch`, a loop, an `if` that assigns. Undefined
 * when the selection has its value elsewhere, or when there is no such line.
 */
export function lineUnderHeader(
  selection: PlacedNode,
  source: string,
): number | undefined {
  const path = [...selection.ancestors, selection.node];
  for (let i = path.length - 1; i > 0; i--) {
    const owner = path[i - 1];
    if (statementsIn(owner).includes(path[i])) return undefined;

    const block = bodyOf(owner);
    if (!block || block === path[i]) continue;
    if (path[i].kind !== 'parameter' && !isGivenBy(owner, selection, source)) {
      continue;
    }
    const [first] = block.children;
    // `foreach (…):` has no brace, its body starts after the header
    const isOpened = source[block.loc!.start.offset] === '{';
    const header = childNodes(owner)
      .filter((part) => part !== block && part.loc)
      .filter(({ loc }) => loc!.end.offset <= (first?.loc?.start.offset ?? 0));
    const lastLine = isOpened
      ? block.loc!.start.line
      : Math.max(...header.map(({ loc }) => loc!.end.line));
    return first?.loc?.start.line === lastLine ? undefined : lastLine;
  }
  return undefined;
}

/**
 * The body under a header that declares the selection: a parameter, the
 * variable of a `catch` or of a loop. Undefined when it has a line for a log
 * under its opening brace, or when the selection is not declared there.
 */
function bodyToOpen({ node, ancestors }: PlacedNode): BlockToOpen | undefined {
  const path = [...ancestors, node];
  const names = variableNames(node);
  for (let i = path.length - 1; i > 0; i--) {
    const owner = path[i - 1];
    if (statementsIn(owner).includes(path[i])) return undefined;

    const block = bodyOf(owner);
    if (!block || block === path[i]) continue;
    const isDeclaredHere =
      path[i].kind === 'parameter' ||
      boundNames(owner).some((name) => names.includes(name));
    if (!isDeclaredHere) continue;

    const [first] = block.children;
    return first?.loc && isStuckIn(block, first, 'before')
      ? { block, statementsBefore: 0 }
      : undefined;
  }
  return undefined;
}

const BARE_BODY_OWNERS = new Set(['foreach', 'for', 'while', 'if']);

/** The statement that a loop or an `if` runs, when it is written without braces. */
function bareBodyOf(owner: PHPNode): PHPNode | undefined {
  const { body, shortForm } = owner as { body?: PHPNode; shortForm?: boolean };
  return BARE_BODY_OWNERS.has(owner.kind) &&
    !shortForm &&
    body?.kind !== 'block'
    ? body
    : undefined;
}

/**
 * The body without braces of the loop, or the `if`, whose header gives its
 * value to the selection: outside of this body, the value is another one.
 */
function bareBodyToOpen(selection: PlacedNode): BlockToOpen | undefined {
  const { node, ancestors } = selection;
  const path = [...ancestors, node];
  const names = variableNames(node);
  for (let i = path.length - 1; i > 0; i--) {
    const owner = path[i - 1];
    if (statementsIn(owner).includes(path[i])) return undefined;

    const body = bareBodyOf(owner);
    if (!body?.loc || !boundNames(owner).some((name) => names.includes(name))) {
      continue;
    }
    const isAfter =
      path[i] === body && sideOfStatement(selection, body) === 'after';
    return {
      block: { kind: 'block', children: [body], loc: body.loc },
      bareIn: owner,
      statementsBefore: isAfter ? 1 : 0,
    };
  }
  return undefined;
}

/**
 * The block that has to be opened to log the selection: one written on one
 * line, or without braces.
 */
export function blockToOpen(
  selection: PlacedNode,
  source: string,
): BlockToOpen | undefined {
  const underHeader = bodyToOpen(selection) ?? bareBodyToOpen(selection);
  if (underHeader) return underHeader;

  const statement = statementAround(selection);
  if (!statement) return undefined;
  const side = sideOfStatement(selection, statement);
  return placeAround(selection, statement, side, source).toOpen;
}
