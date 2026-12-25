import type vscode from 'vscode';
import type { ArrowFunc, PHPNode } from '../php-parser-utils';
import {
  capturedVariables,
  functionToOpen,
  type EmptyFunction,
} from './helpers';

interface TransformationOptions {
  tabSize: number;
}

interface FunctionParts {
  /** What is written before the body. */
  head: string;
  /** What the body holds after the log. */
  lastLines: string[];
  end: number;
}

/** The indentation of the line holding `offset`. */
function indentAt(source: string, offset: number): string {
  const lineStart = source.lastIndexOf('\n', offset - 1) + 1;
  return source.slice(lineStart).match(/^[^\S\n]*/)![0];
}

function arrowFunctionParts(
  arrowFunction: ArrowFunc,
  source: string,
): FunctionParts {
  const { start, end } = arrowFunction.loc!;
  const arrow = source.lastIndexOf('=>', arrowFunction.body.loc!.start.offset);
  const signature = source
    .slice(start.offset, arrow)
    .trimEnd()
    .replace(/\bfn\b/, 'function');

  const captured = capturedVariables(arrowFunction);
  const use = captured.length > 0 ? ` use ($${captured.join(', $')})` : '';
  // The `use` goes before the return type: `function ($a) use ($b): int`
  const parametersEnd = signature.lastIndexOf(')') + 1;
  return {
    head:
      signature.slice(0, parametersEnd) + use + signature.slice(parametersEnd),
    lastLines: [`return ${source.slice(arrow + 2, end.offset).trim()};`],
    end: end.offset,
  };
}

function emptyFunctionParts(
  { loc, body }: EmptyFunction,
  source: string,
): FunctionParts {
  const { start, end } = body.loc!;
  const comment = source.slice(start.offset + 1, end.offset - 1).trim();
  return {
    head: source.slice(loc!.start.offset, start.offset).trimEnd(),
    lastLines: comment ? [comment] : [],
    end: end.offset,
  };
}

/**
 * Performs code transformation for PHP edge cases where simple log insertion isn't sufficient.
 *
 * Handles:
 * 1. Arrow functions (fn($x) => ...) - converts to regular anonymous function with block
 * 2. Empty functions, methods and closures - adds log statement to the empty body
 *
 * @param ast - The parsed PHP AST
 * @param document - The VS Code text document
 * @param line - The line number where the variable is selected (0-based)
 * @param selectedVar - The selected expression (with or without $ prefix)
 * @param debuggingMsg - The debug log statement to insert
 * @param options - Transformation options (tabSize)
 * @returns The transformed source code
 */
export function performTransformation(
  ast: PHPNode,
  document: vscode.TextDocument,
  line: number,
  selectedVar: string,
  debuggingMsg: string,
  options: TransformationOptions,
): string {
  const source = document.getText();
  const target = ast && functionToOpen(ast, source, line, selectedVar);
  if (!target) return source;

  const start = target.loc!.start.offset;
  const { head, lastLines, end } =
    target.kind === 'arrowfunc'
      ? arrowFunctionParts(target as ArrowFunc, source)
      : emptyFunctionParts(target as EmptyFunction, source);

  const indent = indentAt(source, start);
  const bodyIndent = indent + ' '.repeat(options.tabSize);
  const logLines = debuggingMsg
    .trim()
    .split('\n')
    .map((logLine) => logLine.trim());
  const body = [...logLines, ...lastLines]
    .map((bodyLine) => `${bodyIndent}${bodyLine}\n`)
    .join('');
  return `${source.slice(0, start)}${head} {\n${body}${indent}}${source.slice(end)}`;
}
