import { TextDocument } from 'vscode';
import type {
  AcornNode,
  AssignmentExpression,
  VariableDeclarator,
} from './types';
import {
  isAssignmentExpression,
  isIdentifier,
  isMemberExpression,
  isProperty,
  isVariableDeclarator,
} from './guards';
import { parameterList, patternBindsName } from './bindings';
import {
  findEnclosingStatement,
  isInStatementHead,
} from './enclosingStatement';
import { nodesAround } from './nodesAround';
import { findSelectedName } from './selectedName';
import { selectionStart } from './selectionStart';

const PATTERN_TYPES = new Set([
  'ObjectPattern',
  'ArrayPattern',
  'AssignmentPattern',
  'RestElement',
]);

/** Whether the last of `nodes` is a variable read by the code around it. */
function isRead(nodes: AcornNode[]): boolean {
  const node = nodes[nodes.length - 1];
  const parent = nodes[nodes.length - 2];
  if (!node || !parent || !isIdentifier(node)) return false;
  // The key and the value of `{ user }` are both on the way to it
  if (nodes.slice(-4, -1).some(({ type }) => PATTERN_TYPES.has(type))) {
    return false;
  }
  if (isVariableDeclarator(parent)) {
    return (parent as VariableDeclarator).id !== node;
  }
  if (isAssignmentExpression(parent)) return parent.left !== node;
  if (isMemberExpression(parent)) {
    return parent.computed || parent.property !== node;
  }
  if (isProperty(parent)) {
    return parent.computed || parent.shorthand || parent.key !== node;
  }
  return !(parameterList(parent) ?? []).includes(node);
}

/** Whether `target` gets a value under `name`: `name = …` or `this.name = …`. */
function isAssignedAs(target: AcornNode, name: string): boolean {
  const assigned =
    isMemberExpression(target) && !target.computed ? target.property : target;
  return isIdentifier(assigned) && assigned.name === name;
}

/**
 * Whether the last of `nodes` is a property that receives the same value as the
 * variable before it: `path = analyzer.path = new Path()`.
 */
function isAssignedTogether(nodes: AcornNode[]): boolean {
  const [outer, assignment, target] = nodes.slice(-4);
  return (
    !!target &&
    isAssignmentExpression(assignment) &&
    assignment.left === target &&
    (isAssignmentExpression(outer) || isVariableDeclarator(outer))
  );
}

/**
 * Whether the selection is in the value given to a variable of the same name,
 * without being that variable, which has no value yet. In the callback of
 * `const user = await load((user) => …)`, it can be:
 * - a variable read there
 * - a parameter: `const format = (format) => …`
 * - a property or a key: `item.messages` in `const messages = all.filter(…)`
 */
export function isReadInOwnValue(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  name: string,
  column?: number,
): boolean {
  const start = selectionStart(document, line, name, column);
  if (!ast || start === undefined) return false;

  const nodes = nodesAround(ast, start, start + name.length);
  const selected = findSelectedName(ast, document, line, name, column);
  const isOwnName = selected !== undefined && selected.kind !== 'variable';
  if (isOwnName ? isAssignedTogether(nodes) : !isRead(nodes)) return false;

  return nodes.some((node, index) => {
    if (isVariableDeclarator(node)) {
      const { id, init } = node as VariableDeclarator;
      return init === nodes[index + 1] && patternBindsName(id, name);
    }
    // The step of a loop, `node = node.next`, is not a statement
    if (
      isAssignmentExpression(node) &&
      nodes[index - 1]?.type === 'ExpressionStatement'
    ) {
      const { left, right } = node as AssignmentExpression;
      return right === nodes[index + 1] && isAssignedAs(left, name);
    }
    return false;
  });
}

/** Whether the selection is in what decides of a statement: an `if` test. */
export function isInCondition(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  name: string,
  column?: number,
): boolean {
  const start = selectionStart(document, line, name, column);
  if (!ast || start === undefined) return false;

  const node = nodesAround(ast, start, start + name.length).pop();
  const enclosing = node && findEnclosingStatement(ast, node);
  return !!enclosing && isInStatementHead(enclosing.statement, node);
}
