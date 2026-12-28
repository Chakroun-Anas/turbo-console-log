import type { TextDocument } from 'vscode';
import {
  isBlockStatement,
  nodesAround,
  selectionStart,
  type AcornNode,
  type ArrowFunctionExpression,
  type BlockStatement,
} from '../acorn-utils';
import {
  indentAt,
  lastDirective,
  placeInArrow,
  placeInBlock,
  type LogPlace,
} from '../logPlace';
import { findTransformationTarget } from './helpers';

/** The function body to rewrite for the log. Undefined when a line is enough. */
export function transformationPlace(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  selectedVar: string,
  tabSize: number,
  selectionColumn?: number,
): (LogPlace & { kind: 'rewrite' }) | undefined {
  const target = findTransformationTarget(
    ast,
    document,
    line,
    selectedVar,
    selectionColumn,
  );
  if (!target) return undefined;
  if (isBlockStatement(target.body)) {
    const directive = lastDirective(target.body);
    const place =
      directive && placeInBlock(document, target.body, directive, tabSize);
    return place?.kind === 'rewrite'
      ? place
      : placeOnBraceLine(document, target.body, tabSize);
  }
  const start = selectionStart(document, line, selectedVar, selectionColumn);
  const end = (start ?? 0) + selectedVar.length;
  return placeInArrow(
    document,
    target as ArrowFunctionExpression,
    tabSize,
    start === undefined
      ? undefined
      : { nodes: nodesAround(ast, start, end), start, end },
  );
}

/**
 * Opens a block body whose content (or closing brace) sits on its brace line
 * and puts the log on the first line of the body: `{}`, `{ return value; }`.
 */
function placeOnBraceLine(
  document: TextDocument,
  { start, end }: BlockStatement,
  tabSize: number,
): LogPlace & { kind: 'rewrite' } {
  const sourceCode = document.getText();
  const outerIndent = indentAt(document, start);
  const indent = outerIndent + ' '.repeat(tabSize);
  const inner = sourceCode.slice(start + 1, end - 1).trim();

  let rest = `${indent}${inner}\n${outerIndent}}`;
  if (inner === '') {
    rest = `${outerIndent}}`;
  } else if (sourceCode.slice(start, end).includes('\n')) {
    // The following lines keep their own layout, closing brace included.
    rest = indent + sourceCode.slice(start + 1, end).trimStart();
  }
  return {
    kind: 'rewrite',
    line: document.positionAt(start).line + 1,
    indent,
    start,
    end,
    textWith: (log) => `{\n${log}\n${rest}`,
  };
}
