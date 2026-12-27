import { TextDocument } from 'vscode';
import {
  isTransparentWrapper,
  walkChildren,
  type AcornNode,
} from '../msg/acorn-utils';
import { className, functionName } from './functionName';

/**
 * Finds the names of the innermost class and function around the selection.
 * @param ast The pre-parsed AST
 * @param document The text document
 * @param selectionLine The line number to find enclosing blocks for
 * @param selectionOffset Where the selection starts, when it is known: a line
 * may hold functions the selection is not in
 * @returns Object with className and functionName
 */
export function findEnclosingBlocks(
  ast: AcornNode,
  document: TextDocument,
  selectionLine: number,
  selectionOffset?: number,
): { className: string; functionName: string } {
  const found = { className: '', functionName: '' };
  if (!ast) return found;
  const lineOf = (offset: number): number => document.positionAt(offset).line;

  const isAround = ({ start, end }: AcornNode): boolean =>
    selectionOffset === undefined
      ? lineOf(start) <= selectionLine && selectionLine <= lineOf(end)
      : start <= selectionOffset && selectionOffset < end;

  let depthOfClass = -1;
  let depthOfFunction = -1;
  const visit = (node: AcornNode, depth: number, holder?: AcornNode): void => {
    if (!isAround(node)) return;
    const nameOfClass = className(node, holder);
    if (nameOfClass && depth > depthOfClass) {
      depthOfClass = depth;
      found.className = nameOfClass;
    }
    const nameOfFunction = functionName(node, holder);
    if (nameOfFunction && depth > depthOfFunction) {
      depthOfFunction = depth;
      found.functionName = nameOfFunction;
    }
    // `const Cart = (class { … } as Shape)`: the class is held by `Cart`
    const held = isTransparentWrapper(node) ? holder : node;
    walkChildren(node, (child) => visit(child, depth + 1, held));
  };
  visit(ast, 0);
  return found;
}
