import { TextDocument } from 'vscode';
import { indentUnit, leadingWhitespace } from '@/utilities/indentation';
import type { AcornNode, BlockStatement } from '../acorn-utils';
import { endsInComment, offsetOfLine } from './text';
import type { LogPlace } from './types';

/** The indent of the line `offset` is on. */
export const indentAt = (document: TextDocument, offset: number): string =>
  leadingWhitespace(document.lineAt(document.positionAt(offset).line).text);

/** The last `'use server'` of a function: they have to stay in front of its code. */
export function lastDirective({ body }: BlockStatement): AcornNode | undefined {
  return body
    .filter((statement) => (statement as { directive?: string }).directive)
    .pop();
}

/**
 * The place at the top of the block or after `previous`, one of its statements.
 * A block written on one line is opened, a statement a line.
 */
export function placeInBlock(
  document: TextDocument,
  body: BlockStatement,
  previous: AcornNode | undefined,
  tabSize: number,
): LogPlace {
  const lineOf = (offset: number): number => document.positionAt(offset).line;
  const outerIndent = indentAt(document, body.start);
  const indent = outerIndent + indentUnit(document, outerIndent, tabSize);
  const index = previous ? body.body.indexOf(previous) + 1 : 0;
  const previousEnd = previous?.end ?? body.start + 1;
  const next = body.body[index] as AcornNode | undefined;
  const nextStart = next?.start ?? body.end - 1;
  const sourceCode = document.getText();

  // The first line under the previous code and the comment written after it
  let line = lineOf(previousEnd) + 1;
  while (line <= lineOf(nextStart)) {
    const lineStart = offsetOfLine(sourceCode, line);
    if (!endsInComment(sourceCode.slice(previousEnd, lineStart))) {
      return {
        kind: 'line',
        line,
        indent: next ? indentAt(document, next.start) : indent,
      };
    }
    line++;
  }

  if (lineOf(body.start) < lineOf(body.end)) {
    const nextIndent = next ? indent : outerIndent;
    return {
      kind: 'rewrite',
      line: lineOf(previousEnd) + 1,
      indent,
      start: previousEnd,
      end: nextStart,
      textWith: (log) => `\n${log}\n${nextIndent}`,
    };
  }

  const lines = linesOf(sourceCode, body, indent);
  return openedBlock(
    document,
    body,
    indent,
    lines.slice(0, index),
    lines.slice(index),
  );
}

/** A line for each statement of a block, with the comment in front of it. */
export function linesOf(
  sourceCode: string,
  body: BlockStatement,
  indent: string,
): string[] {
  let end = body.start + 1;
  const lines = body.body.map((statement) => {
    const text = sourceCode.slice(end, statement.end).trim();
    end = statement.end;
    return indent + text;
  });
  const comment = sourceCode.slice(end, body.end - 1).trim();
  return comment ? [...lines, indent + comment] : lines;
}

/** The place in a block written on one line, between two parts of its code. */
export function openedBlock(
  document: TextDocument,
  { start, end }: BlockStatement,
  indent: string,
  before: string[],
  after: string[],
): LogPlace {
  const outerIndent = indentAt(document, start);
  return {
    kind: 'rewrite',
    line:
      document.positionAt(start).line +
      ['', ...before].join('\n').split('\n').length,
    indent,
    start,
    end,
    textWith: (log) =>
      ['{', ...before, log, ...after].join('\n') + `\n${outerIndent}}`,
  };
}
