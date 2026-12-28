import { Range } from 'vscode';
import type { TextDocument, TextEditorEdit } from 'vscode';
import { readNames } from '../oneLineBlock/boundNames';
import { createdNames } from '../walrus/createdNames';
import { selectedNode, type Selection } from '../oneLineBlock/oneLineBlock';
import type { PythonProgram } from '../python-parser-utils/types';
import { findAncestor, offsetToLine } from '../python-parser-utils/walk';

/** A statement, or a line of them, in two parts with the log between them. */
export interface SplitReturn {
  statement: { from: number; to: number };
  before: string;
  after: string;
}

/** A name for the returned value that `code` does not use. */
function freeName(code: string): string {
  const names = ['result', 'returned', 'return_value'];
  let count = 1;
  while (new RegExp(`\\b${names[0]}\\b`).test(code)) {
    names.shift();
    if (names.length === 0) names.push(`result_${++count}`);
  }
  return names[0];
}

/**
 * The `return` whose value creates the selected name. The name has no value
 * before it, and nothing runs after it. Null when the usual rules apply.
 */
export function returnToSplit(
  program: PythonProgram,
  source: string,
  selection: Selection,
): SplitReturn | null {
  const node = selectedNode(program, selection);
  const statement =
    node && findAncestor(node, ({ type }) => type.name === 'ReturnStatement');
  if (!statement) return null;

  const read = readNames(selection.expression);
  const isCreated = createdNames(statement).some(({ from, to }) =>
    read.includes(source.slice(from, to)),
  );
  if (!isCreated) return null;

  const owner =
    findAncestor(statement, ({ type }) => type.name === 'FunctionDefinition') ??
    program.tree.topNode;
  const name = freeName(source.slice(owner.from, owner.to));
  const value = source.slice(statement.from, statement.to).slice(6).trim();
  return {
    statement,
    before: `${name} = ${value}`,
    after: `return ${name}`,
  };
}

/** The line of the log once the `return` is cut (0-based). */
export function splitLogLine(
  program: PythonProgram,
  { statement, before }: SplitReturn,
): number {
  return offsetToLine(program, statement.from) + before.split('\n').length;
}

/** Puts the log between the two parts of a `return`. */
export function cutReturn(
  textEditor: TextEditorEdit,
  document: TextDocument,
  { statement, before, after }: SplitReturn,
  debuggingMsg: string,
  indent: string,
): void {
  textEditor.replace(
    new Range(
      document.positionAt(statement.from),
      document.positionAt(statement.to),
    ),
    `${before}\n${debuggingMsg}\n${indent}${after}`,
  );
}
