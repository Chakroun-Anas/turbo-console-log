import type { Block, PHPNode } from '../php-parser-utils/types';
import { childNodes, type PlacedNode } from './nodes';
import { writeSeen, writtenTarget } from './writes';

/** The code on each side of the log, once a `return` is cut in two. */
export interface SplitReturn {
  /** The `return`, the `throw`, or the arrow function that returns its value. */
  statement: PHPNode;
  /** What holds the statement: a block, or an `if` or a loop without braces. */
  parent: PHPNode;
  before: string;
  after: string;
}

/** A name for the returned value that `code` does not use. */
function freeName(code: string): string {
  const isUsed = (name: string): boolean =>
    new RegExp(`\\$${name}(?!\\w)`).test(code);
  const names = ['result', 'returned', 'returnValue'];
  let count = 1;
  while (isUsed(names[0])) {
    names.shift();
    if (names.length === 0) names.push(`result${++count}`);
  }
  return `$${names[0]}`;
}

/** `$a = f()` for `($a = f())`. */
function withoutParentheses(text: string): string {
  const inner = text.match(/^\(([\s\S]*)\)$/);
  return inner ? withoutParentheses(inner[1].trim()) : text;
}

/** `value`, written as `text`, before the log, and what returns it after the log. */
function splitValue(
  selection: PlacedNode,
  value: PHPNode,
  text: string,
  keyword: string,
  owner: PHPNode,
  source: string,
): { before: string; after: string } | undefined {
  const write = writeSeen(value, selection, source);
  if (!write) return undefined;
  const target = writtenTarget(value, write, source);
  if (target) {
    return {
      before: `${withoutParentheses(text)};`,
      after: `${keyword} ${target};`,
    };
  }
  const { start, end } = owner.loc!;
  const name = freeName(source.slice(start.offset, end.offset));
  return { before: `${name} = ${text};`, after: `${keyword} ${name};` };
}

/**
 * The `return`, or the `throw`, around a selection that only has its value once
 * the returned one is there: `return $this->known = read();` becomes
 * `$this->known = read();` and `return $this->known;`.
 */
export function returnToSplit(
  selection: PlacedNode,
  source: string,
): SplitReturn | undefined {
  const path = [...selection.ancestors, selection.node];
  for (let i = path.length - 1; i > 0; i--) {
    const [parent, statement] = [path[i - 1], path[i]];
    if (statement.kind === 'arrowfunc') {
      const { body } = statement as PHPNode & { body: PHPNode };
      const arrow = source.lastIndexOf('=>', body.loc!.start.offset);
      const text = source.slice(arrow + 2, statement.loc!.end.offset).trim();
      const split =
        body === path[i + 1] &&
        splitValue(selection, body, text, 'return', statement, source);
      return split ? { statement, parent, ...split } : undefined;
    }
    if (statement.kind === 'block') return undefined;
    if (statement.kind !== 'return' && statement.kind !== 'throw') continue;

    const [value] = childNodes(statement);
    // `$a ?? throw new Error()` is an expression
    const isStatement =
      parent.kind === 'program' ||
      parent.kind === 'block' ||
      (parent as { body?: Block }).body === statement;
    if (!isStatement || value !== path[i + 1]) return undefined;
    const text = source
      .slice(statement.loc!.start.offset, statement.loc!.end.offset)
      .slice(statement.kind.length)
      .replace(/;$/, '')
      .trim();
    const owner = path
      .slice(0, i)
      .reverse()
      .find(({ kind }) => /^(function|method|closure)$/.test(kind));
    const split = splitValue(
      selection,
      value,
      text,
      statement.kind,
      owner ?? path[0],
      source,
    );
    return split ? { statement, parent, ...split } : undefined;
  }
  return undefined;
}
