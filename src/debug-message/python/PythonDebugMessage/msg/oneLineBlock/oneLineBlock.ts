import type { PythonProgram, SyntaxNode } from '../python-parser-utils/types';
import {
  findAncestor,
  firstSuiteChild,
  lineToOffset,
  offsetToLine,
} from '../python-parser-utils/walk';
import type { SplitReturn } from '../splitReturn';
import {
  boundNames,
  childrenOf,
  namesIn,
  readNames,
  writtenNames,
} from './boundNames';

/** A block written on the line of its header, and where the log goes in it. */
export interface BlockToOpen {
  body: SyntaxNode;
  statements: SyntaxNode[];
  /** The number of statements that go before the log. */
  statementsBefore: number;
  /** The `return` of the block that the log goes in the middle of. */
  split?: SplitReturn;
}

/** Where a log goes: next to the statement that holds the block, or in it. */
type Place = { line: number } | { toOpen: BlockToOpen };

export interface Selection {
  /** What is selected in the editor. */
  text: string;
  /** What is logged: `user.name` for a double-click on `name`. */
  expression: string;
  /** 0-based line. */
  line: number;
  column?: number;
}

const LEAVING_STATEMENTS = new Set([
  'ReturnStatement',
  'RaiseStatement',
  'BreakStatement',
  'ContinueStatement',
]);

/** Whether the code under the statement is not reached from it. */
export function leaves({ type }: SyntaxNode): boolean {
  return LEAVING_STATEMENTS.has(type.name);
}

/** The statements of a block, one by one when `;` separates them. */
export function statementsOf(node: SyntaxNode): SyntaxNode[] {
  return childrenOf(node).flatMap((child) => {
    if (child.type.name === 'StatementGroup') return statementsOf(child);
    return [':', ';', 'Comment'].includes(child.type.name) ? [] : [child];
  });
}

export function selectedNode(
  program: PythonProgram,
  { text, line, column }: Selection,
): SyntaxNode | null {
  const start =
    column ??
    (program.lines[line] ?? '').search(
      new RegExp(`(?<!\\w)${text.replace(/[^\w\s]/g, '\\$&')}(?!\\w)`),
    );
  return start < 0
    ? null
    : program.tree.resolve(lineToOffset(program, line) + start, 1);
}

/** The block the selection is in, or the one its header opens. */
function blockOf(node: SyntaxNode): SyntaxNode | null {
  let part: SyntaxNode | null = node;
  while (part && part.type.name !== 'Body') {
    for (let next = part.nextSibling; next; next = next.nextSibling) {
      if (next.type.name === 'Body') return next;
    }
    part = part.parent;
  }
  return part;
}

function isOnHeaderLine(program: PythonProgram, body: SyntaxNode): boolean {
  const first = firstSuiteChild(program, body);
  return Boolean(
    first &&
      offsetToLine(program, first.from) === offsetToLine(program, body.from),
  );
}

/**
 * Where to log a selection that belongs to a block written on the line of its
 * header (`if ready: count = 1`). The block has no line for a log: it goes next
 * to the whole statement, or in the block when only the block has the value.
 * Null when the usual rules apply.
 *
 * @param split The `return` that creates the selected name
 */
export function placeInOneLineBlock(
  program: PythonProgram,
  source: string,
  selection: Selection,
  split: SplitReturn | null,
): Place | null {
  const node = selectedNode(program, selection);
  const body = node && blockOf(node);
  if (!node || !body?.parent || !isOnHeaderLine(program, body)) return null;

  const { expression } = selection;
  const names = [expression, ...readNames(expression)];
  const isSelected = ({ from, to }: SyntaxNode): boolean =>
    names.includes(source.slice(from, to));
  const isBound = boundNames(body).some(isSelected);
  const statements = statementsOf(body);

  if (node.from < body.from) {
    if (!isBound) return null;
    const isDocstring =
      body.parent.type.name === 'FunctionDefinition' &&
      statements[0]?.firstChild?.type.name === 'String';
    return {
      toOpen: { body, statements, statementsBefore: isDocstring ? 1 : 0 },
    };
  }

  const index = statements.findIndex(
    ({ from, to }) => from <= node.from && node.to <= to,
  );
  if (index < 0) return null;
  if (split) {
    return { toOpen: { body, statements, statementsBefore: index + 1, split } };
  }
  const statementsBefore = leaves(statements[index]) ? index : index + 1;
  // In `name = name.strip()`, only the first `name` is the one written
  const isWritten =
    statements.slice(0, index).flatMap(writtenNames).some(isSelected) ||
    writtenNames(statements[index]).some(
      ({ from, to }) => from <= node.from && node.to <= to,
    );
  // `send(user.name)` in `if user: send(user.name)` needs the condition
  const isProtected =
    !/^[\w.]+$/.test(expression) ||
    (expression.includes('.') &&
      childrenOf(body.parent)
        .filter(({ type }) => type.name !== 'Body')
        .flatMap(namesIn)
        .some(isSelected));
  const hasToBeInside =
    isBound ||
    isProtected ||
    ['FunctionDefinition', 'ClassDefinition'].includes(body.parent.type.name) ||
    (isWritten && statements.slice(statementsBefore).some(leaves));
  if (hasToBeInside) return { toOpen: { body, statements, statementsBefore } };

  const statement =
    findAncestor(body.parent, ({ type }) => type.name.endsWith('Statement')) ??
    body.parent;
  return {
    line: isWritten
      ? offsetToLine(program, statement.to - 1) + 1
      : offsetToLine(program, statement.from),
  };
}
