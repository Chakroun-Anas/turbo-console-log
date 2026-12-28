import type { TextDocument } from 'vscode';
import {
  type PHPNode,
  type Program,
  isClassLike,
  isFunction,
  isIdentifier,
  isMethod,
} from '../msg/php-parser-utils';
import { childNodes } from '../msg/selection/nodes';

/** The name a class or a function is declared with. */
function declaredName(node: PHPNode): string {
  const { name } = node as { name?: PHPNode | string };
  return typeof name === 'object' && isIdentifier(name) ? name.name : '';
}

/**
 * Finds the names of the innermost class (or trait, enum, interface) and
 * function around the selection.
 * @param ast The pre-parsed PHP AST
 * @param document The text document
 * @param selectionLine The line number to find enclosing blocks for
 * @param selectionOffset Where the selection starts, when it is known: a line
 * may hold functions the selection is not in
 * @returns Object with className and functionName
 */
export function findEnclosingBlocks(
  ast: Program,
  document: TextDocument,
  selectionLine: number,
  selectionOffset?: number,
): { className: string; functionName: string } {
  const found = { className: '', functionName: '' };
  if (!ast) return found;

  const isAround = ({ loc }: PHPNode): boolean => {
    if (!loc) return false;
    return selectionOffset === undefined
      ? loc.start.line - 1 <= selectionLine && selectionLine <= loc.end.line - 1
      : loc.start.offset <= selectionOffset && selectionOffset < loc.end.offset;
  };

  let depthOfClass = -1;
  let depthOfFunction = -1;
  const visit = (node: PHPNode, depth: number): void => {
    const isClass = isClassLike(node);
    const isNamedFunction = isFunction(node) || isMethod(node);
    // The parser gives some expressions a place that is not around their code
    if ((isClass || isNamedFunction) && !isAround(node)) return;
    const name = declaredName(node);
    if (isClass && name && depth > depthOfClass) {
      [found.className, depthOfClass] = [name, depth];
    }
    if (isNamedFunction && name && depth > depthOfFunction) {
      [found.functionName, depthOfFunction] = [name, depth];
    }
    childNodes(node).forEach((child) => visit(child, depth + 1));
  };
  visit(ast, 0);
  return found;
}
