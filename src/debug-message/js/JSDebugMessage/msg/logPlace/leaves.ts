import { walk, type AcornNode } from '../acorn-utils';
import { isFunction } from './scope';

const LEAVING_TYPES = new Set([
  'ReturnStatement',
  'ThrowStatement',
  'BreakStatement',
  'ContinueStatement',
]);

/** Whether the code never goes on after the statement. */
export function alwaysLeaves(statement: AcornNode): boolean {
  if (LEAVING_TYPES.has(statement.type)) return true;
  const { consequent, alternate, body } = statement as AcornNode & {
    consequent?: AcornNode;
    alternate?: AcornNode | null;
    body?: AcornNode[];
  };
  if (statement.type === 'BlockStatement') return !!body?.some(alwaysLeaves);
  if (statement.type === 'TryStatement') {
    const { block, handler } = statement as AcornNode & {
      block: AcornNode;
      handler?: { body: AcornNode } | null;
    };
    return alwaysLeaves(block) && (!handler || alwaysLeaves(handler.body));
  }
  return (
    statement.type === 'IfStatement' &&
    !!alternate &&
    alwaysLeaves(consequent!) &&
    alwaysLeaves(alternate)
  );
}

/** Whether some of the code of the statement leaves: `if (done) return;`. */
export function canLeave(statement: AcornNode): boolean {
  let leaves = false;
  walk(statement, (node: AcornNode): boolean | void => {
    if (isFunction(node)) return true;
    if (LEAVING_TYPES.has(node.type)) leaves = true;
  });
  return leaves;
}
