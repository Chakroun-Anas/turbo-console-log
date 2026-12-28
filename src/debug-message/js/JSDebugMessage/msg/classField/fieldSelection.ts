import { TextDocument } from 'vscode';
import {
  isPropertyDefinition,
  nodesAround,
  selectionStart,
  type AcornNode,
} from '../acorn-utils';
import type { ClassNode, FieldSelection } from './types';

const FUNCTION_TYPES = new Set([
  'FunctionExpression',
  'ArrowFunctionExpression',
]);

/** The class field holding the selection, unless it is in a function of it. */
export function fieldSelection(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  selectedVar: string,
  selectionColumn?: number,
): FieldSelection | undefined {
  const start = selectionStart(document, line, selectedVar, selectionColumn);
  if (!ast || start === undefined) return undefined;

  const nodes = nodesAround(ast, start, start + selectedVar.length);
  const index = nodes.map(isPropertyDefinition).lastIndexOf(true);
  const field = nodes[index];
  // The parent of a field is a class body, the parent of that is a class
  const classNode = nodes[index - 2] as ClassNode | undefined;
  if (!field || !isPropertyDefinition(field) || !classNode) return undefined;

  const isInFunction = nodes
    .slice(index + 1)
    .some(({ type }) => FUNCTION_TYPES.has(type));
  return isInFunction ? undefined : { field, classNode, nodes };
}
