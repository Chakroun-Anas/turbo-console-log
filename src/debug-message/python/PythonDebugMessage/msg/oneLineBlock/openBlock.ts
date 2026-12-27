import { Range } from 'vscode';
import type { TextDocument, TextEditorEdit } from 'vscode';
import type { PythonProgram, SyntaxNode } from '../python-parser-utils/types';
import { firstSuiteChild, offsetToLine } from '../python-parser-utils/walk';
import { childrenOf } from './boundNames';
import type { BlockToOpen } from './oneLineBlock';

function indentOf(program: PythonProgram, offset: number): string {
  return program.lines[offsetToLine(program, offset)].match(/^\s*/)![0];
}

/** One level of indentation, as the first block of the file has it. */
function indentUnit(program: PythonProgram, tabSize: number): string {
  const unitIn = (node: SyntaxNode): string | undefined => {
    const first =
      node.type.name === 'Body' ? firstSuiteChild(program, node) : null;
    if (node.parent && first) {
      const outer = indentOf(program, node.parent.from);
      const inner = indentOf(program, first.from);
      if (inner.length > outer.length) return inner.slice(outer.length);
    }
    for (const child of childrenOf(node)) {
      const unit = unitIn(child);
      if (unit) return unit;
    }
    return undefined;
  };
  return unitIn(program.tree.topNode) ?? ' '.repeat(tabSize);
}

/** The text of the statements, one item for each part of a `return` cut in two. */
function textsOf({ statements, split }: BlockToOpen, source: string): string[] {
  return statements.flatMap(({ from, to }) =>
    from === split?.statement.from
      ? [split.before, split.after]
      : [source.slice(from, to)],
  );
}

/** The line of the log in the code `openBlock` writes (0-based). */
export function openedLogLine(
  program: PythonProgram,
  source: string,
  block: BlockToOpen,
): number {
  return textsOf(block, source)
    .slice(0, block.statementsBefore)
    .reduce(
      (line, text) => line + text.split('\n').length,
      offsetToLine(program, block.body.from) + 1,
    );
}

/** Gives a line to each statement of a block, and to the log. */
export function openBlock(
  textEditor: TextEditorEdit,
  document: TextDocument,
  program: PythonProgram,
  block: BlockToOpen,
  debuggingMsg: string,
  tabSize: number,
): void {
  const { body, statements, statementsBefore } = block;
  const source = document.getText();
  const last = statements[statements.length - 1];
  const lastLine = document.lineAt(document.positionAt(last.to).line).text;
  const lastColumn = document.positionAt(last.to).character;
  // Without the `;` after it, with the comment
  const afterLast = lastLine.slice(lastColumn);
  const comment = afterLast.replace(/^\s*;/, '').trimEnd();

  const lines = [...textsOf(block, source)];
  lines[lines.length - 1] += comment;
  const logLines = debuggingMsg
    .trim()
    .split('\n')
    .map((line) => line.trim());
  lines.splice(statementsBefore, 0, ...logLines);

  const indent =
    indentOf(program, body.parent!.from) + indentUnit(program, tabSize);
  textEditor.replace(
    new Range(
      document.positionAt(body.from + 1),
      document.positionAt(last.to + afterLast.length),
    ),
    lines.map((line) => `\n${indent}${line}`).join(''),
  );
}
