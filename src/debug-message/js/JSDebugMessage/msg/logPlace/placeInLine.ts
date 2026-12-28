import { TextDocument } from 'vscode';
import { indentUnit } from '@/utilities/indentation';
import type { AcornNode } from '../acorn-utils';
import { indentAt } from './placeInBlock';
import { statementsOf } from './surroundings';
import type { LogPlace } from './types';

/**
 * The place after `previous`, one of the statements of a `case` or of a file, or
 * in front of all of them: the line they share with other code is cut there.
 */
export function placeInLine(
  document: TextDocument,
  owner: AcornNode,
  previous: AcornNode | undefined,
  tabSize: number,
): LogPlace | undefined {
  const [first] = statementsOf(owner) ?? [];
  if (!first) return undefined;
  const code = document.getText();
  const from = previous?.end ?? startOfLine(code, first.start);
  const to = from + code.slice(from).search(/\S|$/);
  const beside = previous ?? first;
  const lineIndent = indentAt(document, beside.start);
  // The statements of a `case` are written under it, once on their own line
  const isOnLineOfOwner = startOfLine(code, beside.start) === beside.start;
  const indent =
    owner.type !== 'Program' && isOnLineOfOwner
      ? lineIndent + indentUnit(document, lineIndent, tabSize)
      : lineIndent;
  const nextIndent = /^(case\b|default\b|\})/.test(code.slice(to))
    ? lineIndent
    : indent;
  return {
    kind: 'rewrite',
    line: document.positionAt(from).line + 1,
    indent,
    start: from,
    end: to,
    textWith: (log) => `\n${log}\n${nextIndent}`,
  };
}

/** Where the line of `offset` starts when only spaces are in front of it. */
function startOfLine(code: string, offset: number): number {
  const start = code.lastIndexOf('\n', offset - 1) + 1;
  return code.slice(start, offset).trim() === '' ? start : offset;
}
