import {
  childrenOf,
  parameterNames,
  readNames,
} from '../oneLineBlock/boundNames';
import { selectedNode, type Selection } from '../oneLineBlock/oneLineBlock';
import type { PythonProgram, SyntaxNode } from '../python-parser-utils/types';
import { findAncestor, offsetToLine } from '../python-parser-utils/walk';

/** Whether `node` is in a default like `size` in `def grow(size=size)`. */
function isShadowedDefault(
  parameters: SyntaxNode,
  node: SyntaxNode,
  read: string[],
  source: string,
): boolean {
  const list = childrenOf(parameters);
  const part = list.find(({ from, to }) => from <= node.from && node.to <= to);
  return (
    part?.prevSibling?.type.name === 'AssignOp' &&
    parameterNames(list).some(({ from, to }) =>
      read.includes(source.slice(from, to)),
    )
  );
}

/**
 * The place under a function or a class, for what its header reads around it and
 * cannot be read the same way in its block: a default with the name of a
 * parameter, or the type that a type parameter extends. Null for the rest.
 */
export function outOfDefinition(
  program: PythonProgram,
  source: string,
  selection: Selection,
): { line: number; indent: string } | null {
  const node = selectedNode(program, selection);
  const list =
    node &&
    findAncestor(node, ({ type }) =>
      ['ParamList', 'TypeParamList', 'Body'].includes(type.name),
    );
  if (!node || !list?.parent || list.type.name === 'Body') return null;

  const isOut =
    list.type.name === 'TypeParamList'
      ? Boolean(findAncestor(node, ({ type }) => type.name === 'TypeDef'))
      : /Definition$/.test(list.parent.type.name) &&
        isShadowedDefault(list, node, readNames(selection.expression), source);
  const { from, to } = list.parent;
  return isOut
    ? {
        line: offsetToLine(program, to - 1) + 1,
        indent: program.lines[offsetToLine(program, from)].match(/^\s*/)![0],
      }
    : null;
}
