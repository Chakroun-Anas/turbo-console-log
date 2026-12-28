import { Position, TextDocument } from 'vscode';
import type { AcornNode } from './types';
import { statementLines } from './enclosingStatement';
import { walk } from './walk';

/** The part of a statement that another one follows: `else`, `catch`, `while`. */
function firstPart(statement: AcornNode): AcornNode | undefined {
  const { consequent, block, body } = statement as AcornNode & {
    consequent?: AcornNode;
    block?: AcornNode;
    body?: AcornNode;
  };
  switch (statement.type) {
    case 'IfStatement':
      return consequent;
    case 'TryStatement':
      return block;
    case 'DoWhileStatement':
      return body;
    default:
      return undefined;
  }
}

/**
 * `line`, unless a log inserted there would separate the parts of a statement
 * (an `if` without braces and its `else`): then the line after the statement.
 */
export function lineOutsideStatementParts(
  ast: AcornNode,
  document: TextDocument,
  line: number,
): number {
  if (!ast || line >= document.lineCount) return line;

  const offset = document.offsetAt(new Position(line, 0));
  let innermost: AcornNode | undefined;
  walk(ast, (node: AcornNode): boolean | void => {
    if (node.start >= offset || node.end <= offset) return true;
    innermost = node;
  });
  const part = innermost && firstPart(innermost);
  if (!innermost || !part || part.end > offset) return line;

  const { after } = statementLines(ast, document, innermost);
  // The statement can be in a one-line block of another one
  return after > line ? lineOutsideStatementParts(ast, document, after) : line;
}
