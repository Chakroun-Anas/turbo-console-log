import { TextDocument } from 'vscode';
import {
  type AcornNode,
  type EnclosingStatement,
  ifBodyFirstLine,
  isInStatementHead,
  statementLines,
} from '../../acorn-utils';

/**
 * Where an expression is logged relative to its enclosing statement:
 * - in a statement head (if/loop condition, switch discriminant): before the
 *   statement; for an else-if, the top of its body
 * - in a return or throw: before it, nothing after them runs
 * - in `import x = require()`: after it, the binding does not exist before
 * - otherwise before a multi-line statement, after a single-line one
 * "Before" climbs out of labels, braceless bodies and same-line `case`/`{`
 * headers; when no line before is safe, the log goes after (statementLines).
 */
export function statementLogLine(
  ast: AcornNode,
  document: TextDocument,
  { statement, isElseIf }: EnclosingStatement,
  node: AcornNode,
): number {
  const { before, after } = statementLines(ast, document, statement);
  const beforeLine = before ?? after;

  if (isInStatementHead(statement, node)) {
    const elseIfBodyLine = isElseIf ? ifBodyFirstLine(statement) : undefined;
    return elseIfBodyLine ?? beforeLine;
  }

  switch (statement.type) {
    case 'ReturnStatement':
    case 'ThrowStatement':
      return beforeLine;
    case 'TSImportEqualsDeclaration':
      return document.positionAt(statement.end).line + 1;
  }

  return multiLineAwareLine(document, statement, beforeLine, after);
}

/** v3.18.0 rule: before a multi-line node, after a single-line one. */
export function multiLineAwareLine(
  document: TextDocument,
  node: AcornNode,
  beforeLine: number,
  afterLine = document.positionAt(node.end).line + 1,
): number {
  const startLine = document.positionAt(node.start).line;
  const endLine = document.positionAt(node.end).line;
  return startLine < endLine ? beforeLine : afterLine;
}
