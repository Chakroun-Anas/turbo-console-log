import vscode from 'vscode';
import type { AcornNode } from '../acorn-utils';
import { transformationPlace } from './transformationPlace';

interface TransformationOptions {
  addSemicolonInTheEnd: boolean;
  tabSize: number;
}

export function performTransformation(
  ast: AcornNode,
  document: vscode.TextDocument,
  line: number,
  selectedVar: string,
  debuggingMsg: string,
  options: TransformationOptions,
  selectionColumn?: number,
): string {
  const sourceCode = document.getText();
  if (!ast) {
    return sourceCode;
  }

  // Rewrite exactly the function needTransformation decided on.
  const place = transformationPlace(
    ast,
    document,
    line,
    selectedVar,
    options.tabSize,
    selectionColumn,
  );
  if (!place) {
    return sourceCode; // No transformation applied
  }

  const logStatement = normalizeLogStatement(
    debuggingMsg,
    options.addSemicolonInTheEnd,
  );
  return (
    sourceCode.slice(0, place.start) +
    place.textWith(indentLogLines(logStatement, place.indent)) +
    sourceCode.slice(place.end)
  );
}

function normalizeLogStatement(
  debuggingMsg: string,
  addSemicolonInTheEnd: boolean,
): string {
  const trimmed = debuggingMsg.trim();
  if (addSemicolonInTheEnd && !trimmed.endsWith(';')) return trimmed + ';';
  if (!addSemicolonInTheEnd && trimmed.endsWith(';')) {
    return trimmed.slice(0, -1);
  }
  return trimmed;
}

/** A wrapped log is several lines: moves them all to the indent of the body. */
function indentLogLines(logStatement: string, indent: string): string {
  return logStatement
    .split('\n')
    .map((line) => indent + line.trimStart())
    .join('\n');
}
