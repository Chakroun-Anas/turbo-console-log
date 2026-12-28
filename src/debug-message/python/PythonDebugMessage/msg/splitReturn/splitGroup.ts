import {
  leaves,
  selectedNode,
  statementsOf,
  type Selection,
} from '../oneLineBlock/oneLineBlock';
import { readNames, writtenNames } from '../oneLineBlock/boundNames';
import type { PythonProgram, SyntaxNode } from '../python-parser-utils/types';
import { findAncestor, offsetToLine } from '../python-parser-utils/walk';
import type { SplitReturn } from './splitReturn';

/**
 * Where to log a selection of a line like `total = 1; return total`, when the
 * line under it is not reached or comes too late: above the line, or in the
 * middle of it for a value that the line writes. Null when the usual rules apply.
 */
export function placeInGroup(
  program: PythonProgram,
  source: string,
  selection: Selection,
): { line: number } | { split: SplitReturn } | null {
  const node = selectedNode(program, selection);
  const group =
    node && findAncestor(node, ({ type }) => type.name === 'StatementGroup');
  if (!node || !group) return null;

  const statements = statementsOf(group);
  const index = statements.findIndex(
    ({ from, to }) => from <= node.from && node.to <= to,
  );
  if (index < 0) return null;

  const read = readNames(selection.expression);
  const isRead = ({ from, to }: SyntaxNode): boolean => {
    const name = source.slice(from, to);
    return name === selection.expression || read.includes(name);
  };
  const writesHere = writtenNames(statements[index]).some(
    ({ from, to }) => from <= node.from && node.to <= to,
  );
  const writesBefore = statements
    .slice(0, index)
    .flatMap(writtenNames)
    .some(isRead);
  const after = statements.slice(index + 1);
  const comesTooLate =
    statements.slice(index).some(leaves) ||
    after.flatMap(writtenNames).some(isRead);
  if (!comesTooLate) return null;
  if (!writesHere && !writesBefore) {
    return { line: offsetToLine(program, group.from) };
  }

  const next = leaves(statements[index]) ? index : index + 1;
  const { to } = statements[statements.length - 1];
  return {
    split: {
      statement: { from: group.from, to },
      before: source.slice(group.from, statements[next - 1].to),
      after: source.slice(statements[next].from, to),
    },
  };
}
