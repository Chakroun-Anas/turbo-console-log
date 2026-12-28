import type { AcornNode } from '../../acorn-utils/types';
import { outsideBracelessBodies } from '../../acorn-utils/enclosingStatement';
import { innermostNode } from './innermostNode';
import { CLASS_MEMBER_TYPES, STATEMENT_LIKE_TYPES } from './nodeTypes';

/**
 * The line whose indent the log follows: the first line of the statement
 * holding the selection. A selection on a continuation line of a multi-line
 * statement is indented deeper than the statement, so its own indent says
 * nothing about where the log belongs. Neither does the indent of a body
 * without braces: the log goes around the whole `if` or loop. A log above the
 * class follows the class, not the member that holds the selection.
 */
export function anchorLine(
  ast: AcornNode,
  selectedVarLine: number,
  logMsgLine: number = selectedVarLine,
): number {
  const around = (types: Set<string>): AcornNode | undefined =>
    innermostNode(
      ast,
      types,
      (first, last) => first <= selectedVarLine && selectedVarLine <= last,
    );
  const member = around(CLASS_MEMBER_TYPES);
  const classNode = around(new Set(['ClassDeclaration']));
  const isAboveClass =
    member && classNode?.loc && logMsgLine < classNode.loc.start.line;
  const statement = isAboveClass ? classNode : around(STATEMENT_LIKE_TYPES);
  if (!statement) return selectedVarLine;
  const { loc } = outsideBracelessBodies(ast, statement);
  return loc ? loc.start.line - 1 : selectedVarLine;
}
