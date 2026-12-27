import { placeInOneLineBlock } from '../oneLineBlock';
import type { BlockToOpen, Selection } from '../oneLineBlock/oneLineBlock';
import type { PythonProgram } from '../python-parser-utils/types';
import { placeInGroup, returnToSplit, type SplitReturn } from '../splitReturn';
import { outOfDefinition } from './outOfDefinition';

/** On a line of the file, or in code that has to be written over more lines. */
type Place =
  | { line: number; indent?: string }
  | { toOpen: BlockToOpen }
  | { split: SplitReturn };

/**
 * Where the log goes when the kind of statement is not enough to tell. Null when
 * the usual rules apply.
 *
 * @param walrus The line that has the value, when `:=` creates it
 */
export function specialPlace(
  program: PythonProgram,
  source: string,
  selection: Selection,
  walrus: { line: number } | null,
): Place | null {
  const outside = outOfDefinition(program, source, selection);
  if (outside) return outside;

  const split = returnToSplit(program, source, selection);
  return (
    placeInOneLineBlock(program, source, selection, split) ??
    walrus ??
    (split ? { split } : placeInGroup(program, source, selection))
  );
}
