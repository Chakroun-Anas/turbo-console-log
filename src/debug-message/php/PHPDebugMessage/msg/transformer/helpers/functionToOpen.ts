import type {
  ArrowFunc,
  Block,
  Closure,
  Function as PHPFunction,
  Method,
  PHPNode,
} from '../../php-parser-utils';
import { findSelection } from '../../selection';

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

/**
 * The function to rewrite so that it can hold a log for the selection: the
 * arrow function where it is written, or the empty function it is a parameter
 * of. Null when a log can go on a line of its own.
 *
 * @param selectedVar The selected expression, with or without its `$`
 */
export function functionToOpen(
  ast: PHPNode,
  source: string,
  line: number,
  selectedVar: string,
): ArrowFunc | EmptyFunction | null {
  const selection =
    findSelection(ast, source, line, selectedVar) ??
    findSelection(ast, source, line, `$${selectedVar}`);
  if (!selection) return null;

  const owner = [...selection.ancestors]
    .reverse()
    .find(({ kind }) => FUNCTION_KINDS.includes(kind));
  if (!owner?.loc) return null;
  if (owner.kind === 'arrowfunc') return owner as ArrowFunc;
  return isEmptyOnOneLine(owner) ? owner : null;
}
