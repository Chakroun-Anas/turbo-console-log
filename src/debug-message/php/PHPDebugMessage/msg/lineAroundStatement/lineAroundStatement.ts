import type { PHPNode } from '../php-parser-utils/types';
import {
  isInMember,
  isWritten,
  leaves,
  lineUnderHeader,
  placeAround,
  statementAround,
  type PlacedNode,
} from '../selection';

/** Whether the selection is declared in the signature of a function. */
function isParameter({ node, ancestors }: PlacedNode): boolean {
  return [...ancestors, node].some(({ kind }) => kind === 'parameter');
}

/** Whether the statement is a class, or a function that an attribute is on. */
function hasMembers({ kind }: PHPNode): boolean {
  return ['class', 'interface', 'trait', 'enum', 'function'].includes(kind);
}

/** The text up to the `?>` that ends a statement without `;`, on a line under it. */
function tagThatEnds(
  { kind, loc }: PHPNode,
  source: string,
): string | undefined {
  const { offset } = loc!.end;
  if (!['expressionstatement', 'echo'].includes(kind)) return undefined;
  return source[offset - 1] === ';'
    ? undefined
    : source.slice(offset).match(/^\s*\n\s*\?>/)?.[0];
}

/** Whether `line` is in a block of the statement: a loop, a branch, a `try`. */
function isInBlockOf(statement: PHPNode, line: number): boolean {
  const { body, alternate, catches, always } = statement as {
    body?: PHPNode | PHPNode[];
    alternate?: PHPNode;
    catches?: PHPNode[];
    always?: PHPNode;
  };
  // Nothing runs in a `switch` before its first `case`
  if (statement.kind === 'switch') return false;
  if (Array.isArray(body)) return true;
  if (alternate && isInBlockOf(alternate, line)) return true;
  return [body, alternate, always, ...(catches ?? []).map(blockOf)].some(
    (block) => isInBlock(block, line),
  );
}

function isInBlock(block: PHPNode | undefined, line: number): boolean {
  if (block?.kind !== 'block' || !block.loc) return false;
  const { children } = block as { children?: PHPNode[] };
  const openingLine = block.loc.start.line - 1;
  // Without braces, the block starts at its first statement
  const startsWithStatement =
    children?.[0]?.loc?.start.line === openingLine + 1;
  return (
    (startsWithStatement ? openingLine <= line : openingLine < line) &&
    line <= block.loc.end.line - 1
  );
}

function blockOf(node: PHPNode): PHPNode | undefined {
  return (node as { body?: PHPNode }).body;
}

/**
 * Keeps a log next to the statement of its selection: never inside it, where
 * it breaks the file, and before one that leaves, after which it never runs.
 *
 * @param selection The selected expression and the nodes around it
 * @param proposedLine The line found for the type of the log
 * @param source The code of the file
 * @returns `proposedLine` when it is right, else the first line of the
 * statement, or the line after it when it writes to the selection. A statement
 * in a block written on one line gives way to the one that holds the block.
 */
export function lineAroundStatement(
  selection: PlacedNode,
  proposedLine: number,
  source: string,
): number {
  const underHeader = lineUnderHeader(selection, source);
  if (underHeader !== undefined) return underHeader;

  const statement = statementAround(selection);
  if (!statement?.loc || isParameter(selection)) return proposedLine;

  const lineOf = (wanted: 'before' | 'after'): number => {
    const place = placeAround(selection, statement, wanted, source);
    const { start, end } = place.statement.loc!;
    if (place.side === 'before') return start.line - 1;
    const closingTag = tagThatEnds(place.statement, source);
    if (closingTag === undefined) return end.line;
    return isWritten(selection)
      ? end.line + closingTag.split('\n').length - 1
      : lineOf('before');
  };
  const lineBefore = (): number => lineOf('before');
  const lineAfter = (): number => lineOf('after');
  const firstLine = statement.loc.start.line - 1;
  const nextLine = statement.loc.end.line;

  if (leaves(selection, statement)) return lineBefore();
  if (isWritten(selection)) return lineAfter();
  if (isInMember(selection) && hasMembers(statement)) return lineAfter();
  if (proposedLine === firstLine) return lineBefore();
  if (proposedLine === nextLine) return lineAfter();
  if (isInBlockOf(statement, proposedLine)) return proposedLine;

  const isMultiLine = nextLine - firstLine > 1;
  return isMultiLine && !isWritten(selection) ? lineBefore() : lineAfter();
}
