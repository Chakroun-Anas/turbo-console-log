import type {
  ArrowFunc,
  Block,
  PHPNode,
  ShortHook,
} from '../../php-parser-utils';
import { blockToOpen, findSelection } from '../../selection';
import { functionToOpen, type EmptyFunction } from './functionToOpen';

/** The code to rewrite so that it can hold a log. */
export type CodeToOpen =
  | { opened: ArrowFunc | EmptyFunction | ShortHook }
  | { opened: Block; bareIn?: PHPNode; statementsBefore: number };

/**
 * What to rewrite to log the selection where it has its value: a function
 * without a body to log in, or a block written on one line. Null when the log
 * can go on a line of its own.
 *
 * @param selectedVar The selected expression, with or without its `$`
 */
export function codeToOpen(
  ast: PHPNode,
  source: string,
  line: number,
  selectedVar: string,
): CodeToOpen | null {
  const selection =
    findSelection(ast, source, line, selectedVar) ??
    findSelection(ast, source, line, `$${selectedVar}`);
  if (!selection) return null;

  const opened = functionToOpen(selection);
  if (opened) return { opened };
  const toOpen = blockToOpen(selection);
  if (!toOpen) return null;
  const { block, bareIn, statementsBefore } = toOpen;
  // `if (…): … endif;` has no braces to open
  if (!bareIn && source[block.loc!.start.offset] !== '{') return null;
  return { opened: block, bareIn, statementsBefore };
}
