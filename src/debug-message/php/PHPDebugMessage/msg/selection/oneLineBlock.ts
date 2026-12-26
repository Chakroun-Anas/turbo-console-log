import type { Block, PHPNode } from '../php-parser-utils/types';
import { childNodes, type PlacedNode } from './nodes';
import { sideOfStatement, type Side } from './side';
import { statementAround } from './statement';

/** A block that has to be opened to hold a log. */
export interface BlockToOpen {
  block: Block;
  /** The loop or the `if` that runs this block, when it has no braces. */
  bareIn?: PHPNode;
  /** The statements of the block that go before the log. */
  statementsBefore: number;
}

/** A statement and the side of it where a log goes. */
export interface PlaceInCode {
  statement: PHPNode;
  /** The block the log needs, when no line outside of it is right. */
  toOpen?: BlockToOpen;
}

const FUNCTION_KINDS = new Set(['function', 'method', 'closure']);
const LEAVING_KINDS = new Set(['return', 'throw', 'exit', 'break', 'continue']);
const ASSIGNMENT_KINDS = new Set(['assign', 'assignref']);

function listedIn(parent: PHPNode | undefined): PHPNode[] {
  const { children } = (parent ?? {}) as { children?: PHPNode[] };
  return Array.isArray(children) ? children : [];
}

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

/** Whether nothing after the statement runs. */
function alwaysLeaves(statement: PHPNode): boolean {
  const { expression } = statement as { expression?: PHPNode };
  return LEAVING_KINDS.has((expression ?? statement).kind);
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

/** Whether a log outside of the block misses the value the selection has in it. */
function hasToBeInside(
  selected: PHPNode,
  owner: PHPNode,
  { block, statementsBefore }: BlockToOpen,
): boolean {
  if (FUNCTION_KINDS.has(owner.kind)) return true;

  const names = variableNames(selected);
  const isSelected = (name: string): boolean => names.includes(name);
  if (boundNames(owner).some(isSelected)) return true;

  const before = block.children.slice(0, statementsBefore);
  const after = block.children.slice(statementsBefore);
  return (
    after.some(alwaysLeaves) && before.flatMap(writtenNames).some(isSelected)
  );
}

/**
 * Where a log goes on one side of `statement`. Written on the line of the
 * braces around it, the statement has no line there: the log goes next to the
 * statement that holds the block, unless only the block has the value.
 */
export function placeAround(
  { node, ancestors }: PlacedNode,
  statement: PHPNode,
  side: Side,
): PlaceInCode {
  const path = [...ancestors, node];
  let placed = statement;

  for (let i = path.indexOf(statement); i > 0; i--) {
    const [owner, block] = [path[i - 2], path[i - 1] as Block];
    if (!listedIn(block).includes(path[i]) || !path[i].loc) continue;
    placed = path[i];
    if (block.kind !== 'block' || !block.loc) return { statement: placed };
    if (!isStuckIn(block, placed, side)) return { statement: placed };

    const index = block.children.indexOf(placed);
    const toOpen = {
      block,
      statementsBefore: side === 'before' ? index : index + 1,
    };
    if (hasToBeInside(node, owner, toOpen))
      return { statement: placed, toOpen };
  }
  return { statement: placed };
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
    if (listedIn(owner).includes(path[i])) return undefined;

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
    if (listedIn(owner).includes(path[i])) return undefined;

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
export function blockToOpen(selection: PlacedNode): BlockToOpen | undefined {
  const underHeader = bodyToOpen(selection) ?? bareBodyToOpen(selection);
  if (underHeader) return underHeader;

  const statement = statementAround(selection);
  if (!statement) return undefined;
  const side = sideOfStatement(selection, statement);
  return placeAround(selection, statement, side).toOpen;
}
