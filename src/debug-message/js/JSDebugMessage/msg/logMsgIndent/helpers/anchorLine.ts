import type { AcornNode } from '../../acorn-utils/types';
import { outsideBracelessBodies } from '../../acorn-utils/enclosingStatement';
import { innermostNode } from './innermostNode';
import { STATEMENT_LIKE_TYPES } from './nodeTypes';

/**
 * The line whose indent the log follows: the first line of the statement
 * holding the selection. A selection on a continuation line of a multi-line
 * statement is indented deeper than the statement, so its own indent says
 * nothing about where the log belongs. Neither does the indent of a body
 * without braces: the log goes around the whole `if` or loop.
 */
export function anchorLine(ast: AcornNode, selectedVarLine: number): number {
  const statement = innermostNode(
    ast,
    STATEMENT_LIKE_TYPES,
    (first, last) => first <= selectedVarLine && selectedVarLine <= last,
  );
  if (!statement) return selectedVarLine;
  const { loc } = outsideBracelessBodies(ast, statement);
  return loc ? loc.start.line - 1 : selectedVarLine;
}
