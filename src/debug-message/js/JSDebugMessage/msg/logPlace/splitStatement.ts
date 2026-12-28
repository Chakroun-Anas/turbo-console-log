import {
  isIdentifier,
  isMemberExpression,
  walk,
  type AcornNode,
} from '../acorn-utils';
import { moveLines } from './moveLines';
import { innermostFunction } from './scope';
import type { LoggedSelection } from './types';
import { isPostfix, writeOf } from './writes';

/** The code on each side of the log, once a statement is cut in two. */
export type SplitStatement = { before: string; after: string };

type LeavingStatement = AcornNode & { argument?: AcornNode | null };

const RUNS_CODE =
  /^(Call|New|Await|Yield|Assignment|Update|TaggedTemplate|Import)Expression$/;

/** Whether the target of a write can be read again without running code. */
function isReadable(target: AcornNode): boolean {
  let readable = isIdentifier(target) || isMemberExpression(target);
  walk(target, ({ type }): void => {
    if (RUNS_CODE.test(type)) readable = false;
  });
  return readable;
}

/**
 * The target of `value` when the whole of it gives its value to the selection:
 * `this.reads` in `++this.reads`.
 */
export function writtenTarget(
  value: AcornNode,
  selection: { start: number; end: number },
): AcornNode | undefined {
  const { left, argument } = value as AcornNode & {
    left?: AcornNode;
    argument?: AcornNode;
  };
  const target = value.type === 'AssignmentExpression' ? left : argument;
  return target &&
    /^(Assignment|Update)Expression$/.test(value.type) &&
    !isPostfix(value) &&
    writeOf([value], selection.start, selection.end) === value &&
    isReadable(target)
    ? target
    : undefined;
}

/** A name for the value of a `return` that `code` does not use. */
export function freeName(code: string): string {
  const isUsed = (name: string): boolean =>
    new RegExp(`(?<![\\w$])${name}(?![\\w$])`).test(code);
  const names = ['result', 'returned', 'returnValue'];
  let count = 1;
  while (isUsed(names[0])) {
    names.shift();
    if (names.length === 0) names.push(`result${++count}`);
  }
  return names[0];
}

/**
 * Cuts a `return` or a `throw` in two, for a value the code only has once the
 * returned one is there: `return (known = read());` becomes `known = read();`
 * and `return known;`.
 */
export function splitStatement(
  { code, ast, nodes, start, end }: LoggedSelection,
  statement: AcornNode,
  indent: string,
): SplitStatement | undefined {
  const { argument } = statement as LeavingStatement;
  if (!argument) return undefined;
  const text = code.slice(statement.start, statement.end);
  const [keyword] = text.match(/^\w+/)!;
  const semicolon = text.endsWith(';') ? ';' : '';
  const valueEnd = statement.end - semicolon.length;
  const moved = (from: number, to: number): string =>
    moveLines(code, argument, from, to, indent).trimEnd();

  const around =
    code.slice(statement.start + keyword.length, argument.start) +
    code.slice(argument.end, valueEnd);
  const target = writtenTarget(argument, { start, end });
  if (target && /^[\s()]*$/.test(around)) {
    return {
      before: moved(argument.start, argument.end) + semicolon,
      after: `${keyword} ${code.slice(target.start, target.end)}${semicolon}`,
    };
  }

  const owner = innermostFunction(nodes.slice(0, nodes.indexOf(statement)));
  const { start: from, end: to } = owner ?? ast;
  const name = freeName(code.slice(from, to));
  const value = moved(statement.start + keyword.length, valueEnd).trimStart();
  // `return a, b` gives `b`, and `const result = a, b` declares two variables
  const isBareList =
    argument.type === 'SequenceExpression' && /^[^()]*$/.test(around);
  return {
    before: `const ${name} = ${isBareList ? `(${value})` : value}${semicolon}`,
    after: `${keyword} ${name}${semicolon}`,
  };
}
