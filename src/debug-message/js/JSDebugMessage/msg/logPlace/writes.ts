import {
  isArrayPattern,
  isAssignmentExpression,
  isAssignmentPattern,
  isIdentifier,
  isMemberExpression,
  isObjectPattern,
  isProperty,
  isRestElement,
  isTransparentWrapper,
  isVariableDeclaration,
  isVariableDeclarator,
  type AcornNode,
  type VariableDeclarator,
  walk,
} from '../acorn-utils';
import { isFunction } from './scope';

/** The variables and the properties a target gives a value to. */
function assignedIn(target: AcornNode | null | undefined): AcornNode[] {
  if (!target) return [];
  if (isIdentifier(target) || isMemberExpression(target)) return [target];
  if (isTransparentWrapper(target)) return assignedIn(target.expression);
  if (isAssignmentPattern(target)) return assignedIn(target.left);
  if (isRestElement(target)) return assignedIn(target.argument);
  if (isArrayPattern(target)) return target.elements.flatMap(assignedIn);
  if (isObjectPattern(target)) {
    return (target.properties as AcornNode[]).flatMap((property) =>
      assignedIn(isProperty(property) ? property.value : property),
    );
  }
  if (isVariableDeclaration(target)) {
    return target.declarations.flatMap(({ id }) => assignedIn(id));
  }
  return [];
}

/** What `node` itself, not the code in it, gives a value to. */
export function writtenBy(node: AcornNode): AcornNode[] {
  if (isAssignmentExpression(node)) return assignedIn(node.left);
  if (isVariableDeclarator(node)) {
    return assignedIn((node as VariableDeclarator).id);
  }
  switch (node.type) {
    case 'UpdateExpression':
      return assignedIn((node as AcornNode & { argument: AcornNode }).argument);
    case 'ForInStatement':
    case 'ForOfStatement':
      return assignedIn((node as AcornNode & { left: AcornNode }).left);
    default:
      return [];
  }
}

/** Whether the code reads the old value: `count++`. */
export function isPostfix(write: AcornNode): boolean {
  return (
    write.type === 'UpdateExpression' && !(write as { prefix?: boolean }).prefix
  );
}

/** The names of the variables that get a value when `node` runs. */
export function namesWrittenIn(node: AcornNode): string[] {
  const names: string[] = [];
  walk(node, (inner: AcornNode): boolean | void => {
    if (isFunction(inner)) return true;
    for (const target of writtenBy(inner)) {
      if (isIdentifier(target)) names.push(target.name);
    }
  });
  return names;
}

/**
 * The node that gives its value to the selection, the last of `nodes`: a
 * variable (`total` in `total += 1`) or a property (`port`, or the whole
 * `app.port`, in `app.port = 80`). Undefined when the selection is only read.
 */
export function writeOf(
  nodes: AcornNode[],
  start: number,
  end: number,
): AcornNode | undefined {
  return [...nodes].reverse().find((node) =>
    writtenBy(node).some((target) => {
      const isWhole = target.start === start && target.end === end;
      const property = isMemberExpression(target) && target.property;
      const isProperty =
        property &&
        !(target as { computed?: boolean }).computed &&
        property.start === start &&
        property.end === end;
      return isWhole || isProperty || holdsType(target, start, end);
    }),
  );
}

/** `name: string` is one node, and only `name` is selected. */
function holdsType(target: AcornNode, start: number, end: number): boolean {
  return (
    isIdentifier(target) &&
    target.start === start &&
    start + target.name.length === end
  );
}
