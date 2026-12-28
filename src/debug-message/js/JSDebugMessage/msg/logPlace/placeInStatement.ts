import { indentUnit } from '@/utilities/indentation';
import { isBlockStatement, type AcornNode } from '../acorn-utils';
import { indentAt, linesOf, openedBlock } from './placeInBlock';
import { braces } from './placeInBraces';
import { splitStatement } from './splitStatement';
import { isBodyWithoutBraces } from './surroundings';
import type { LoggedSelection, LogPlace } from './types';

/**
 * The place between the value of a `return`, or of a `throw`, and the moment it
 * leaves. Undefined when the statement has no value.
 */
export function placeInStatement(
  selection: LoggedSelection,
  statement: AcornNode,
  parent: AcornNode,
  tabSize: number,
): LogPlace | undefined {
  const { document, code } = selection;
  const lineOf = (offset: number): number => document.positionAt(offset).line;
  const isBare = isBodyWithoutBraces(parent, statement);
  const isOnOneLine =
    isBlockStatement(parent) && lineOf(parent.start) === lineOf(parent.end);
  const outerIndent = indentAt(
    document,
    isBare || isOnOneLine ? parent.start : statement.start,
  );
  const indent =
    isBare || isOnOneLine
      ? outerIndent + indentUnit(document, outerIndent, tabSize)
      : outerIndent;

  const split = splitStatement(selection, statement, indent);
  if (!split) return undefined;
  const before = indent + split.before;
  const after = indent + split.after;
  if (isBare) {
    return braces(document, parent, statement, indent, before, after);
  }
  if (isOnOneLine) {
    const lines = linesOf(code, parent, indent);
    const index = parent.body.indexOf(statement);
    // A comment stays in front of the value
    const comment = lines[index].slice(
      indent.length,
      statement.start - statement.end,
    );
    return openedBlock(
      document,
      parent,
      indent,
      [...lines.slice(0, index), indent + comment + split.before],
      [after, ...lines.slice(index + 1)],
    );
  }

  const lineStart = code.lastIndexOf('\n', statement.start - 1) + 1;
  const isFirst = code.slice(lineStart, statement.start).trim() === '';
  const start = isFirst ? lineStart : statement.start;
  const opening = isFirst ? '' : '\n';
  return {
    kind: 'rewrite',
    line: lineOf(statement.start) + (opening + before).split('\n').length,
    indent,
    start,
    end: statement.end,
    textWith: (log) => `${opening}${before}\n${log}\n${after}`,
  };
}
