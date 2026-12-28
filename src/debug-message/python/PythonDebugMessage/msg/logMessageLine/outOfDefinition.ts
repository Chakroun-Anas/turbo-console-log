import {
  childrenOf,
  parameterNames,
  readNames,
} from '../oneLineBlock/boundNames';
import { selectedNode, type Selection } from '../oneLineBlock/oneLineBlock';
import type { PythonProgram, SyntaxNode } from '../python-parser-utils/types';
import { findAncestor, offsetToLine } from '../python-parser-utils/walk';
import { definitionReadingClass } from './classVariable';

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
 * The place out of `definition` for `expression`: under it, or above it when the
 * definition takes a name that the expression reads.
 */
function placeAround(
  program: PythonProgram,
  source: string,
  definition: SyntaxNode,
  read: string[],
): { line: number; indent: string } {
  const isRenamed = childrenOf(definition).some(
    ({ type, from, to }) =>
      type.name === 'VariableName' && read.includes(source.slice(from, to)),
  );
  const { parent } = definition;
  const { from } =
    parent?.type.name === 'DecoratedStatement' ? parent : definition;
  const firstLine = offsetToLine(program, from);
  return {
    line: isRenamed ? firstLine : offsetToLine(program, definition.to - 1) + 1,
    indent: program.lines[firstLine].match(/^\s*/)![0],
  };
}

/**
 * The place out of a function or a class, for what its header reads around it and
 * cannot be read the same way in its block: a default with the name of a
 * parameter, the type that a type parameter extends, or a variable of the class
 * around it. Null for the rest.
 */
export function outOfDefinition(
  program: PythonProgram,
  source: string,
  selection: Selection,
): { line: number; indent: string } | null {
  const node = selectedNode(program, selection);
  if (!node) return null;
  const read = readNames(selection.expression);

  const list = findAncestor(node, ({ type }) =>
    ['ParamList', 'TypeParamList', 'Body'].includes(type.name),
  );
  const isOut =
    list?.type.name === 'TypeParamList'
      ? findAncestor(node, ({ type }) => type.name === 'TypeDef')
      : list?.type.name === 'ParamList' &&
        /Definition$/.test(list.parent?.type.name ?? '') &&
        isShadowedDefault(list, node, read, source);

  const definition = isOut
    ? list?.parent
    : definitionReadingClass(node, read, source);
  return definition ? placeAround(program, source, definition, read) : null;
}
