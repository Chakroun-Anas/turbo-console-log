import type { PythonProgram, SyntaxNode } from '../python-parser-utils/types';
import { lineToOffset } from '../python-parser-utils/walk';
import { isWalrus } from '../oneLineBlock/boundNames';
import { isMemberExpression } from '../python-parser-utils/guards';

const READ_KINDS = new Set([
  'VariableName',
  'PropertyName',
  'Number',
  'String',
  '.',
  '[',
  ']',
  'Comment',
]);

/** Whether running the expression again only reads values: no call in it. */
function onlyReads(node: SyntaxNode): boolean {
  const isChain =
    isMemberExpression(node) || node.type.name === 'AttributePattern';
  if (!isChain) return READ_KINDS.has(node.type.name);
  for (let child = node.firstChild; child; child = child.nextSibling) {
    if (!onlyReads(child)) return false;
  }
  return true;
}

/** The parts of `node` that are code, in order: no comment, no backslash. */
function codeParts(node: SyntaxNode): SyntaxNode[] {
  if (node.type.name === 'Comment') return [];
  if (!node.firstChild || node.type.name === 'String') return [node];
  const parts: SyntaxNode[] = [];
  for (
    let child: SyntaxNode | null = node.firstChild;
    child;
    child = child.nextSibling
  ) {
    parts.push(...codeParts(child));
  }
  return parts;
}

/** The code of `node` up to `end`, on one line. */
function onOneLine(node: SyntaxNode, source: string, end: number): string {
  const parts = codeParts(node).filter(({ to }) => to <= end);
  return parts
    .map((part, index) => {
      const code = source.slice(part.from, part.to);
      if (index === 0) return code;
      const between = source.slice(parts[index - 1].to, part.from);
      return between.includes('\n') ? code : between + code;
    })
    .join('');
}

/** The `name` of `send(name=value)`: not a variable of this code. */
function isArgumentName(node: SyntaxNode): boolean {
  const next = node.nextSibling;
  return (
    node.parent?.type.name === 'ArgList' &&
    next?.type.name === 'AssignOp' &&
    !isWalrus(next)
  );
}

/**
 * The variable or property named `name` selected on `line`: the one at
 * `column`, or the first one when it is not known.
 */
function findName(
  program: PythonProgram,
  source: string,
  line: number,
  name: string,
  column?: number,
): SyntaxNode | null {
  const from = lineToOffset(program, line) + (column ?? 0);
  const to =
    column === undefined
      ? from + (program.lines[line] ?? '').length
      : from + name.length;
  let found: SyntaxNode | null = null;
  program.tree.iterate({
    from,
    to,
    enter: ({ node }) => {
      if (found) return false;
      if (
        node.from >= from &&
        ['VariableName', 'PropertyName'].includes(node.type.name) &&
        source.slice(node.from, node.to) === name &&
        !isArgumentName(node)
      ) {
        found = node;
      }
      return undefined;
    },
  });
  return found;
}

/**
 * The expression to log for a selection. A double-click on `profile` in
 * `user.profile.first_name` selects the name only: the value is `user.profile`.
 */
export function fullExpression(
  program: PythonProgram,
  source: string,
  line: number,
  selectedVar: string,
  column?: number,
): string {
  if (!/^\w+$/.test(selectedVar)) return selectedVar;

  const property = findName(program, source, line, selectedVar, column);
  const owner = property?.parent;
  if (property?.type.name !== 'PropertyName' || !owner) return selectedVar;

  const isCalled =
    owner.parent?.type.name === 'CallExpression' &&
    owner.parent.firstChild?.from === owner.from &&
    owner.parent.firstChild?.to === owner.to;
  if (isCalled || !onlyReads(owner)) return selectedVar;
  return onOneLine(owner, source, property.to);
}
