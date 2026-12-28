import type { PHPNode, Program } from '../../php-parser-utils/types';
import { walk } from '../../php-parser-utils/walk';
import { STATEMENT_KINDS } from './nodeKinds';

/**
 * The first line of the statement around `line` that a log at `logLine` goes
 * next to: the innermost one, or the outermost of the ones the log is under.
 */
export function statementFirstLine(
  ast: Program,
  line: number,
  logLine = line,
): number | undefined {
  let firstLine: number | undefined;
  let isUnder = false;
  walk(ast, (node: PHPNode): boolean | void => {
    if (!node.loc) return;
    if (line < node.loc.start.line - 1 || line > node.loc.end.line - 1) {
      return false;
    }
    if (!STATEMENT_KINDS.has(node.kind) || isUnder) return;
    firstLine = node.loc.start.line - 1;
    isUnder = node.loc.end.line - 1 < logLine;
  });
  return firstLine;
}
