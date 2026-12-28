import {
  boundNames,
  childrenOf,
  namesIn,
  parameterNames,
  writtenNames,
} from '../oneLineBlock/boundNames';
import { isClassDefinition } from '../python-parser-utils/guards';
import type { SyntaxNode } from '../python-parser-utils/types';
import { findAncestor, findChild } from '../python-parser-utils/walk';

const isDefinition = ({ type }: SyntaxNode): boolean =>
  /^(Function|Class)Definition$/.test(type.name);

/** The names that the code right in a class creates, not in its methods. */
function classVariables(block: SyntaxNode): SyntaxNode[] {
  return childrenOf(block).flatMap((part) => {
    switch (part.type.name) {
      case 'FunctionDefinition':
      case 'ClassDefinition':
        return childrenOf(part).filter(
          ({ type }) => type.name === 'VariableName',
        );
      case 'ImportStatement':
        return namesIn(part);
      case 'AssignStatement':
      case 'UpdateStatement':
      case 'ExpressionStatement':
        return writtenNames(part);
      case 'Body':
        return [...boundNames(part), ...classVariables(part)];
      default:
        return classVariables(part);
    }
  });
}

/** Whether `node` is the name of the definition or of one of its parameters. */
function isDefinedName(definition: SyntaxNode, node: SyntaxNode): boolean {
  const list = findChild(definition, 'ParamList');
  return [
    ...childrenOf(definition).filter(
      ({ type }) => type.name === 'VariableName',
    ),
    ...(list ? parameterNames(childrenOf(list)) : []),
  ].some(({ from }) => from === node.from);
}

/**
 * The method or the class whose header reads a variable of the class around it:
 * `size` in `def grow(self, by=size)`. Its block cannot read that name. Null for
 * the rest.
 */
export function definitionReadingClass(
  node: SyntaxNode,
  read: string[],
  source: string,
): SyntaxNode | null {
  const definition = findAncestor(node, isDefinition);
  const body = definition && findChild(definition, 'Body');
  if (!body || node.from >= body.from || isDefinedName(definition, node)) {
    return null;
  }
  const around =
    definition.parent && findAncestor(definition.parent, isDefinition);
  if (!around || !isClassDefinition(around)) return null;

  const isRead = classVariables(around).some(
    ({ from, to }) =>
      to <= definition.from && read.includes(source.slice(from, to)),
  );
  return isRead ? definition : null;
}
