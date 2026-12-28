import type {
  ArrowFunc,
  Block,
  PHPNode,
  ShortHook,
} from '../../php-parser-utils';
import {
  blockToOpen,
  findSelection,
  returnToSplit,
  type SplitReturn,
} from '../../selection';
import { functionToOpen, type EmptyFunction } from './functionToOpen';

/** The code to rewrite so that it can hold a log. */
export type CodeToOpen =
  | { split: SplitReturn }
  | { opened: ArrowFunc | EmptyFunction | ShortHook }
  | { opened: Block; bareIn?: PHPNode; statementsBefore: number }
  | { cutAt: number; isInCase: boolean };

/**
 * What to rewrite to log the selection where it has its value: a function
 * without a body to log in, a block written on one line, or a `return` that
 * gives its value to the selection. Null when the log can go on a line of its
 * own.
 *
 * @param selectedVar The selected expression, with or without its `$`
 * @param column Where the selection starts on its line
 */
export function codeToOpen(
  ast: PHPNode,
  source: string,
  line: number,
  selectedVar: string,
  column?: number,
): CodeToOpen | null {
  const selection =
    findSelection(ast, source, line, selectedVar, column) ??
    findSelection(ast, source, line, `$${selectedVar}`, column);
  if (!selection) return null;

  const split = returnToSplit(selection, source);
  if (split) return { split };

  const opened = functionToOpen(selection);
  if (opened) return { opened };
  const toOpen = blockToOpen(selection, source);
  if (!toOpen) return null;
  const { block, bareIn, statementsBefore, cutAt } = toOpen;
  if (cutAt !== undefined) {
    const lineStart = source.lastIndexOf('\n', cutAt - 1) + 1;
    const isInCase = /^\s*(case|default)\b/.test(
      source.slice(lineStart, cutAt),
    );
    return { cutAt, isInCase };
  }
  // `if (…): … endif;` has no braces to open
  if (!bareIn && source[block.loc!.start.offset] !== '{') return null;
  return { opened: block, bareIn, statementsBefore };
}
