import { TextDocument } from 'vscode';
import { indentUnit } from '@/utilities/indentation';
import { statementHeads, type AcornNode } from '../acorn-utils';
import { moveLines } from './moveLines';
import { indentAt } from './placeInBlock';
import { withoutComments } from './text';
import type { LogPlace } from './types';

/**
 * The place before or after `body`, the only statement of a loop, an `if` or an
 * `else` written without braces: it gets some.
 */
export function placeInBraces(
  document: TextDocument,
  owner: AcornNode,
  body: AcornNode,
  side: 'before' | 'after',
  tabSize: number,
): LogPlace {
  const sourceCode = document.getText();
  const outerIndent = indentAt(document, owner.start);
  const indent = outerIndent + indentUnit(document, outerIndent, tabSize);

  const moved = moveLines(sourceCode, body, body.start, body.end, indent);
  const code = indent + moved;
  return side === 'before'
    ? braces(document, owner, body, indent, undefined, code)
    : braces(document, owner, body, indent, code, undefined);
}

/**
 * The braces around `body`, with the log between the code before it and the code
 * after it. The comments above the body stay above its code.
 */
export function braces(
  document: TextDocument,
  owner: AcornNode,
  body: AcornNode,
  indent: string,
  before: string | undefined,
  after: string | undefined,
): LogPlace {
  const sourceCode = document.getText();
  const start = headEnd(sourceCode, owner, body);
  // The comments between the head and the body
  const [besideHead, ...comments] = sourceCode
    .slice(start, body.start)
    .split('\n')
    .map((line) => line.trim());
  const above = comments.filter(Boolean).map((line) => indent + line);
  const opening = besideHead ? `{ ${besideHead}` : '{';
  const first = before === undefined ? [] : [...above, before];
  const last =
    after === undefined
      ? []
      : before === undefined
        ? [...above, after]
        : [after];
  return {
    kind: 'rewrite',
    line:
      document.positionAt(start).line +
      ['', ...first].join('\n').split('\n').length,
    indent,
    start,
    end: body.end,
    textWith: (log) =>
      ` ${opening}\n` +
      [...first, log, ...last].join('\n') +
      `\n${indentAt(document, owner.start)}}`,
  };
}

/** Where the head of `owner` stops: after its `)`, its `else` or its `do`. */
function headEnd(
  sourceCode: string,
  owner: AcornNode,
  body: AcornNode,
): number {
  const { alternate, consequent } = owner as AcornNode & {
    alternate?: AcornNode | null;
    consequent?: AcornNode;
  };
  const inHead = (statementHeads(owner) ?? []).filter(
    ({ end }) => end <= body.start,
  );
  const from =
    alternate === body
      ? consequent!.end
      : Math.max(owner.start, ...inHead.map(({ end }) => end));
  const head = withoutComments(sourceCode.slice(from, body.start)).trimEnd();
  return from + head.length;
}
