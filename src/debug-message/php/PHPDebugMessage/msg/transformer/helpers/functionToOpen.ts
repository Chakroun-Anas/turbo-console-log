import type {
  ArrowFunc,
  Block,
  Closure,
  Function as PHPFunction,
  Method,
  PHPNode,
  ShortHook,
} from '../../php-parser-utils';
import type { PlacedNode } from '../../selection';

export type EmptyFunction = (PHPFunction | Method | Closure) & { body: Block };

const FUNCTION_KINDS = ['function', 'method', 'closure', 'arrowfunc'];

/** Whether the function is written `{}` on one line, with at most a comment in it. */
function isEmptyOnOneLine(node: PHPNode): node is EmptyFunction {
  const { body } = node as { body?: Block };
  return Boolean(
    body?.loc &&
      body.loc.start.line === body.loc.end.line &&
      body.children.every(({ kind }) => kind === 'noop'),
  );
}

export function isShortHook<T extends PHPNode>(node: T): node is T & ShortHook {
  return 'shortBody' in node;
}

/**
 * The function to rewrite so that it can hold a log for the selection: the
 * arrow function or the short hook where it is written, or the empty function it is a parameter
 * of. Null when a log can go on a line of its own.
 */
export function functionToOpen({
  ancestors,
}: PlacedNode): ArrowFunc | EmptyFunction | ShortHook | null {
  const owner = [...ancestors]
    .reverse()
    .find(({ kind }) => FUNCTION_KINDS.includes(kind));
  if (!owner?.loc) return null;
  if (owner.kind === 'arrowfunc') return owner as ArrowFunc;
  if (isShortHook(owner)) return owner;
  return isEmptyOnOneLine(owner) ? owner : null;
}
