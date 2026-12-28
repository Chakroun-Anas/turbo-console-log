import type { Tree } from '@lezer/common';
import { parser } from '@lezer/python';
import { inKnownSyntax } from './knownSyntax';

/**
 * The parser closes the block it is in after 300 long reductions, to keep its
 * tree shallow. A long class with comments gets there too, and what comes next
 * leaves its class: this counts again from zero, a limited number of times.
 */
const MAX_RESTARTS = 5000;
type WithReductionCount = { bigReductionCount?: number };

function errorsIn(tree: Tree): number {
  let count = 0;
  tree.iterate({
    enter: ({ type }) => {
      if (type.isError) count++;
    },
  });
  return count;
}

function parsePatiently(source: string): Tree {
  const parse = parser.startParse(source);
  const counter = parse as WithReductionCount;
  let restarts = 0;
  for (;;) {
    const tree = parse.advance();
    if (tree) return tree;
    if ((counter.bigReductionCount ?? 0) > 200 && restarts < MAX_RESTARTS) {
      counter.bigReductionCount = 0;
      restarts++;
    }
  }
}

/**
 * The tree of a Python file. What the parser cannot read makes it lose the
 * blocks around the code that follows, down to the end of the file: the file is
 * then read a second time, with the syntax the parser knows.
 */
export function readTree(source: string): Tree {
  const tree = parser.parse(source);
  const errors = errorsIn(tree);
  if (errors === 0) return tree;
  const secondTree = parsePatiently(inKnownSyntax(source));
  return errorsIn(secondTree) < errors ? secondTree : tree;
}
