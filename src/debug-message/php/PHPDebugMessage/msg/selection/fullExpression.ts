import type { PHPNode } from '../php-parser-utils/types';
import {
  childNodes,
  isCallOf,
  isLookup,
  nodesOnLine,
  startOffset,
  type PlacedNode,
} from './nodes';

const READ_KINDS = new Set([
  'variable',
  'identifier',
  'name',
  'string',
  'number',
  'selfreference',
  'staticreference',
  'parentreference',
]);

/** Whether running the expression again only reads values: no call in it, nor `$a[]`. */
export function onlyReads(node: PHPNode | false): boolean {
  if (!node) return false;
  if (isLookup(node)) return onlyReads(node.what) && onlyReads(node.offset);
  // `$types[$index - 1]`, `$a[-1]`, `$a->{'b-c'}`
  if (['bin', 'unary', 'encapsedpart'].includes(node.kind)) {
    return childNodes(node).every(onlyReads);
  }
  return READ_KINDS.has(node.kind);
}

/** Whether `name` can only be read through what is written in front of it. */
function needsItsOwner({ node, ancestors }: PlacedNode): boolean {
  const lookup = ancestors[ancestors.length - 1];
  if (!isLookup(lookup) || lookup.offset !== node) return false;
  if (isCallOf(ancestors[ancestors.length - 2], lookup)) return false;
  // `$user->$field` reads the variable `$field`, `Counter::$count` does not
  return node.kind === 'identifier' || lookup.kind === 'staticlookup';
}

/**
 * The expression to log for a selection. A double-click on `address` in
 * `$user->address->city` selects the name only: the value is `$user->address`.
 */
export function fullExpression(
  ast: PHPNode,
  source: string,
  line: number,
  selection: string,
  column?: number,
): string {
  const selectedVar = selection.replace(/\s*;\s*$/, '');
  if (!/^\$?\w+$/.test(selectedVar)) return selectedVar;

  const isVariable = selectedVar.startsWith('$');
  const selected = (node: PHPNode): boolean =>
    column === undefined ||
    (node.loc!.start.line - 1 === line && node.loc!.start.column === column);
  const written = nodesOnLine(ast, line).find(
    (placed) =>
      placed.node.kind === (isVariable ? 'variable' : 'identifier') &&
      selected(placed.node) &&
      source.slice(
        placed.node.loc!.start.offset,
        placed.node.loc!.end.offset,
      ) === selectedVar &&
      (isVariable || needsItsOwner(placed)),
  );
  if (!written || !needsItsOwner(written)) return selectedVar;

  const lookup = written.ancestors[written.ancestors.length - 1];
  if (!onlyReads(lookup)) return selectedVar;
  return source
    .slice(startOffset(lookup), written.node.loc!.end.offset)
    .replace(/\s+/g, '');
}
