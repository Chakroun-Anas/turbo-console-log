import type { TextDocument } from 'vscode';
import type { PHPNode } from '../php-parser-utils';
import { codeToOpen } from './helpers';

/**
 * Determines if a PHP code transformation is needed before inserting a debug log.
 *
 * Transformation is needed for:
 * 1. Arrow functions (fn($x) => ...) - they need to be converted to regular functions
 * 2. Functions, methods and closures with an empty body, for one of their parameters
 * 3. Blocks written on one line, for what has its value only in them
 * 4. A `return` that assigns: the log goes between the two
 *
 * @param ast - The parsed PHP AST
 * @param document - The VS Code text document
 * @param line - The line number where the variable is selected (0-based)
 * @param selectedVar - The selected expression (with or without $ prefix)
 * @param selectionColumn - Where the selection starts on its line
 * @returns true if transformation is needed, false otherwise
 */
export function needTransformation(
  ast: PHPNode,
  document: TextDocument,
  line: number,
  selectedVar: string,
  selectionColumn?: number,
): boolean {
  return Boolean(
    ast &&
      codeToOpen(ast, document.getText(), line, selectedVar, selectionColumn),
  );
}
