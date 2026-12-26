import { TextDocument } from 'vscode';
import type { AcornNode, VariableDeclaration } from './types';
import { isBlockStatement, isVariableDeclaration } from './guards';
import { patternBindingIdentifiers } from './bindings';
import { nodesAround } from './nodesAround';
import { selectionStart } from './selectionStart';

type LoopNode = AcornNode & { left: AcornNode; body: AcornNode };

/** Whether `node` is a `for…of` or a `for…in`, which declare a variable. */
function isLoop(node: AcornNode): node is LoopNode {
  return node.type === 'ForOfStatement' || node.type === 'ForInStatement';
}

/** Whether the selection is the variable a loop declares: `for (const id of ids)`. */
export function isLoopVariable(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  name: string,
  column?: number,
): boolean {
  const start = selectionStart(document, line, name, column);
  if (!ast || start === undefined) return false;

  return nodesAround(ast, start, start + name.length).some(
    (node) =>
      isLoop(node) &&
      isVariableDeclaration(node.left) &&
      node.left.declarations.some(({ id }) =>
        patternBindingIdentifiers(id).some(
          (binding) => binding.start === start && binding.name === name,
        ),
      ),
  );
}

/**
 * The zero-based first line in the block of the loop that `declaration` belongs
 * to: its variables have no value before. Undefined for another declaration, a
 * loop without a block, or a block with code on the line of its brace.
 */
export function loopBodyFirstLine(
  ast: AcornNode,
  document: TextDocument,
  declaration: VariableDeclaration,
): number | undefined {
  const loop = nodesAround(ast, declaration.start, declaration.end)
    .filter(isLoop)
    .pop();
  if (loop?.left !== declaration || !isBlockStatement(loop.body)) {
    return undefined;
  }
  const brace = document.positionAt(loop.body.start);
  const afterBrace = document
    .lineAt(brace.line)
    .text.slice(brace.character + 1)
    .trim();
  return afterBrace === '' || afterBrace.startsWith('//')
    ? brace.line + 1
    : undefined;
}
