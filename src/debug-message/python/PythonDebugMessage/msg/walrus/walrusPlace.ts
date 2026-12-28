import { childrenOf, readNames } from '../oneLineBlock/boundNames';
import { selectedNode, type Selection } from '../oneLineBlock/oneLineBlock';
import type { PythonProgram, SyntaxNode } from '../python-parser-utils/types';
import {
  findAncestor,
  firstSuiteChild,
  offsetToLine,
} from '../python-parser-utils/walk';
import { alwaysCreated, createdNames } from './createdNames';

const LEAVING = /^(Return|Raise|Break|Continue)Statement$/;

/** `if`, `elif` or `while`: what it tests, and the block that runs when it is true. */
interface Clause {
  test: SyntaxNode;
  body: SyntaxNode;
}

function clausesOf(statement: SyntaxNode): Clause[] {
  if (!/^(If|While)Statement$/.test(statement.type.name)) return [];
  const children = childrenOf(statement);
  return children.flatMap((test, index) => {
    const isTest = /^(if|elif|while)$/.test(children[index - 1]?.type.name);
    const body = children[index + 1];
    return isTest && body?.type.name === 'Body' ? [{ test, body }] : [];
  });
}

/** Whether nothing under the block runs once the block has run. */
function alwaysLeaves(body: SyntaxNode): boolean {
  let last = body.lastChild;
  while (last && ['Comment', ';'].includes(last.type.name)) {
    last = last.prevSibling;
  }
  if (last?.type.name === 'StatementGroup') return alwaysLeaves(last);
  return LEAVING.test(last?.type.name ?? '');
}

/**
 * Where to log a value that `:=` creates in the statement of the selection. It
 * has no value above the statement, and may have none when the expression stops
 * before the `:=`: `null` when the usual rules apply.
 *
 * @returns The line of the log, or `'inside'` when no line is sure to have it.
 */
export function walrusPlace(
  program: PythonProgram,
  source: string,
  selection: Selection,
): { line: number } | 'inside' | null {
  const node = selectedNode(program, selection);
  const statement =
    node &&
    findAncestor(node, ({ parent }) =>
      ['Script', 'Body', 'StatementGroup'].includes(parent?.type.name ?? ''),
    );
  if (!node || !statement) return null;

  const read = readNames(selection.expression);
  const nameOf = ({ from, to }: SyntaxNode): string => source.slice(from, to);
  const createdIn = (nodes: SyntaxNode[]): SyntaxNode[] =>
    nodes
      .flatMap(createdNames)
      .filter(
        (name) =>
          read.includes(nameOf(name)) &&
          name.from < node.from + selection.text.length,
      );
  const hasAll = (needed: SyntaxNode[], ran: SyntaxNode[]): boolean =>
    needed.every((name) => ran.map(nameOf).includes(nameOf(name)));

  const clauses = clausesOf(statement);
  const index = clauses.findIndex(
    ({ test }) => test.from <= node.from && node.to <= test.to,
  );
  if (index < 0) {
    const isSimple = !childrenOf(statement).some(({ type }) =>
      type.name.endsWith('Body'),
    );
    const needed = isSimple ? createdIn([statement]) : [];
    return hasAll(needed, alwaysCreated(statement)) ? null : 'inside';
  }

  const { test, body } = clauses[index];
  const testsBefore = clauses.slice(0, index).map((clause) => clause.test);
  const needed = createdIn([...testsBefore, test]);
  if (needed.length === 0) return null;

  const inBody = [
    ...testsBefore.flatMap((before) => alwaysCreated(before, false)),
    ...alwaysCreated(test, true),
  ];
  const first = firstSuiteChild(program, body);
  if (first && hasAll(needed, inBody)) {
    return { line: offsetToLine(program, first.from) };
  }

  const isAlone =
    statement.type.name === 'IfStatement' &&
    childrenOf(statement).filter(({ type }) => type.name === 'Body').length ===
      1;
  return isAlone &&
    alwaysLeaves(body) &&
    hasAll(needed, alwaysCreated(test, false))
    ? { line: offsetToLine(program, statement.to - 1) + 1 }
    : 'inside';
}
