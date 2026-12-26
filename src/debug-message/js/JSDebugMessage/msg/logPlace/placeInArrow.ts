import { TextDocument } from 'vscode';
import type { AcornNode, ArrowFunctionExpression } from '../acorn-utils';
import { moveLines } from './moveLines';
import { indentAt } from './placeInBlock';
import { withoutComments } from './text';
import type { LogPlace } from './types';
import { writeOf } from './writes';

const LEADING_COMMENT = /^\s*(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/;

/** The comments between the arrow and its value, and what follows them. */
function commentsAfter(text: string): { comments: string[]; rest: string } {
  const comments: string[] = [];
  let rest = text;
  for (;;) {
    const comment = rest.match(LEADING_COMMENT);
    if (!comment) return { comments, rest };
    comments.push(comment[1].trimEnd());
    rest = rest.slice(comment[0].length);
  }
}

/** Whether the value of the arrow is what the selected variable gets: `body += chunk`. */
function assignsSelection(
  body: AcornNode,
  selection?: { start: number; end: number },
): boolean {
  const isCounted =
    body.type === 'UpdateExpression' && (body as { prefix?: boolean }).prefix;
  return (
    !!selection &&
    (body.type === 'AssignmentExpression' || !!isCounted) &&
    writeOf([body], selection.start, selection.end) === body
  );
}

/**
 * The place in an arrow function that has no block: it gets one, that logs and
 * returns the same value. A variable the arrow assigns is logged once it has
 * its value.
 */
export function placeInArrow(
  document: TextDocument,
  arrow: ArrowFunctionExpression,
  tabSize: number,
  selection?: { start: number; end: number },
): LogPlace & { kind: 'rewrite' } {
  const sourceCode = document.getText();
  const { body } = arrow;
  const arrowEnd = endOfArrow(sourceCode, arrow);
  const outerIndent = indentAt(document, arrow.start);
  const indent = outerIndent + ' '.repeat(tabSize);

  const between = sourceCode.slice(arrowEnd, body.start);
  const { comments, rest } = commentsAfter(between);
  const parenthesis = rest.indexOf('(');
  // `({ id })` needs its parentheses after an arrow, not after a `return`. A
  // value over several lines keeps them, unless a `;` ends the statement or the
  // arrow is an argument that returns an object.
  const isOverLines = sourceCode.slice(body.start, body.end).includes('\n');
  const next = sourceCode[arrow.end] ?? '';
  const isBare =
    next === ';' || (body.type === 'ObjectExpression' && /[),\]}]/.test(next));
  const isWrapped =
    parenthesis !== -1 &&
    (rest.trim() !== '(' ||
      sourceCode.slice(body.end, arrow.end).trim() !== ')' ||
      (isOverLines && !isBare));
  const valueIndent = isWrapped ? `${indent}  ` : indent;
  const from = isWrapped
    ? skipSpaces(sourceCode, body.start - rest.length + parenthesis + 1)
    : body.start;
  const to = isWrapped ? arrow.end - 1 : body.end;
  const value = moveLines(sourceCode, body, from, to, valueIndent).trimEnd();

  const before: string[] = [];
  const after = [...comments.map((comment) => indent + comment)];
  if (assignsSelection(body, selection)) {
    const target = (body as AcornNode & { left?: AcornNode }).left;
    const { start, end } =
      target ?? (body as AcornNode & { argument: AcornNode }).argument;
    before.push(...after.splice(0), `${indent}${value};`);
    after.push(`${indent}return ${sourceCode.slice(start, end)};`);
  } else if (isWrapped) {
    after.push(`${indent}return (\n${valueIndent}${value}\n${indent});`);
  } else {
    after.push(`${indent}return ${value};`);
  }

  return {
    kind: 'rewrite',
    line:
      document.positionAt(arrowEnd).line +
      1 +
      (before.length && before.join('\n').split('\n').length),
    indent,
    start: arrowEnd,
    end: arrow.end,
    textWith: (log) =>
      [' {', ...before, log, ...after, `${outerIndent}}`].join('\n'),
  };
}

/** Where the `=>` stops: after the parameters, their types and the comments. */
function endOfArrow(
  sourceCode: string,
  { start, body, params, returnType }: ArrowFunctionExpression,
): number {
  const from = Math.max(
    start,
    ...params.map(({ end }) => end),
    returnType?.end ?? start,
  );
  const head = withoutComments(sourceCode.slice(from, body.start));
  return from + head.indexOf('=>') + 2;
}

function skipSpaces(text: string, offset: number): number {
  return offset + text.slice(offset).search(/\S/);
}
