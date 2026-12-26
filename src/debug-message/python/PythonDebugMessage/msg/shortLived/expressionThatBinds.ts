import { parser } from '@lezer/python';
import {
  childrenOf,
  descendants,
  namesIn,
  parameterNames,
} from '../oneLineBlock/boundNames';
import { selectedNode, type Selection } from '../oneLineBlock/oneLineBlock';
import type { PythonProgram, SyntaxNode } from '../python-parser-utils/types';

type Expression = 'comprehension' | 'lambda';

interface Binding {
  expression: Expression;
  names: SyntaxNode[];
  /** What the expression reads before it gives a value to its names. */
  readBefore: SyntaxNode[];
}

/** What `node` gives a value to, when it is a comprehension or a lambda. */
function bindingOf(node: SyntaxNode): Binding | null {
  const children = childrenOf(node);
  if (node.type.name === 'LambdaExpression') {
    const parameters = children
      .filter(({ type }) => type.name === 'ParamList')
      .flatMap(childrenOf);
    return {
      expression: 'lambda',
      names: parameterNames(parameters),
      readBefore: parameters.filter(
        (_, index) => parameters[index - 1]?.type.name === 'AssignOp',
      ),
    };
  }

  const isStatement = node.type.name === 'ForStatement';
  if (isStatement || !children.some(({ type }) => type.name === 'for')) {
    return null;
  }
  let isTarget = false;
  const targets = children.filter(({ type }) => {
    if (['for', 'in'].includes(type.name)) isTarget = type.name === 'for';
    return isTarget;
  });
  const firstIn = children.findIndex(({ type }) => type.name === 'in');
  return {
    expression: 'comprehension',
    names: targets.flatMap(namesIn),
    readBefore: children.slice(firstIn + 1, firstIn + 2),
  };
}

/**
 * The comprehension or the lambda that gives the selection its value: `user` in
 * `[user.name for user in users]`. No statement can go in it, and the value is
 * gone after it. Null when a log around the statement has the value.
 */
export function expressionThatBinds(
  program: PythonProgram,
  source: string,
  selection: Selection,
): Expression | null {
  const { expression } = selection;
  const read = descendants(parser.parse(expression).topNode)
    .filter(({ type }) => type.name === 'VariableName')
    .map(({ from, to }) => expression.slice(from, to));

  const node = selectedNode(program, selection);
  for (let parent = node?.parent; node && parent; parent = parent.parent) {
    const binding = bindingOf(parent);
    if (
      binding?.names.some(({ from, to }) =>
        read.includes(source.slice(from, to)),
      ) &&
      !binding.readBefore.some(
        ({ from, to }) => from <= node.from && node.to <= to,
      )
    ) {
      return binding.expression;
    }
  }
  return null;
}
