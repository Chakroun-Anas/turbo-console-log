import type { AcornNode, MemberExpression } from './types';
import {
  isArrowFunctionExpression,
  isBlockStatement,
  isIdentifier,
  isMemberExpression,
} from './guards';
import { parameterList, patternBindsName } from './bindings';
import { walk } from './walk';

/** The variables a property access reads: `rows` and `i` in `rows[i].name`. */
function variablesRead(access: MemberExpression): string[] {
  const names: string[] = [];
  const properties = new Set<AcornNode>();
  walk(access, (node: AcornNode): void => {
    if (isMemberExpression(node) && !node.computed) {
      properties.add(node.property);
    } else if (isIdentifier(node) && !properties.has(node)) {
      names.push(node.name);
    }
  });
  return names;
}

/**
 * Whether `access` reads a parameter of an arrow function without a block
 * (`state.counter` in `useSelector((state) => state.counter)`). Such a body has
 * no room for a log, and out of it the parameter does not exist.
 */
export function readsBlocklessArrowParameter(
  ast: AcornNode,
  access: MemberExpression,
): boolean {
  let arrows: AcornNode[] = [];
  walk(ast, (node: AcornNode): boolean | void => {
    if (node.start > access.start || node.end < access.end) return true;
    // A log fits in this block: the arrows around it do not matter
    if (isBlockStatement(node)) arrows = [];
    // The default value of a parameter is not in the body
    else if (isArrowFunctionExpression(node) && node.body.start <= access.start)
      arrows.push(node);
  });
  if (arrows.length === 0) return false;

  const names = variablesRead(access);
  return arrows.some((arrow) =>
    (parameterList(arrow) ?? []).some((parameter) =>
      names.some((name) => patternBindsName(parameter, name)),
    ),
  );
}
