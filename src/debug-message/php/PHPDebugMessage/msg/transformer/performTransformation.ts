import type vscode from 'vscode';
import type { ArrowFunc, Block, PHPNode } from '../php-parser-utils';
import { capturedVariables, codeToOpen, type EmptyFunction } from './helpers';

interface TransformationOptions {
  tabSize: number;
}

interface FunctionParts {
  /** What is written before the body. */
  head: string;
  /** What the body holds before the log. */
  firstLines?: string[];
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

/** The statements of a block, each with the comments written before it. */
function blockParts(
  { loc, children }: Block,
  statementsBefore: number,
  source: string,
): FunctionParts {
  const { start, end } = loc!;
  const lines: string[] = [];
  let from = start.offset + 1;
  for (const { loc: childLoc } of children) {
    const text = source.slice(from, childLoc!.end.offset);
    const semicolon =
      source.slice(from + text.length).match(/^\s*;/)?.[0] ?? '';
    lines.push((text + semicolon).trim());
    from += text.length + semicolon.length;
  }
  const lastComment = source.slice(from, end.offset - 1).trim();
  return {
    head: '',
    firstLines: lines.slice(0, statementsBefore),
    lastLines: [
      ...lines.slice(statementsBefore),
      ...(lastComment ? [lastComment] : []),
    ],
    end: end.offset,
  };
}

/**
 * Performs code transformation for PHP edge cases where simple log insertion isn't sufficient.
 *
 * Handles:
 * 1. Arrow functions (fn($x) => ...) - converts to regular anonymous function with block
 * 2. Empty functions, methods and closures - adds log statement to the empty body
 * 3. Blocks written on one line - gives a line to each statement, and to the log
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
  const target = ast && codeToOpen(ast, source, line, selectedVar);
  if (!target) return source;

  const { opened } = target;
  const start = opened.loc!.start.offset;
  const { head, firstLines, lastLines, end } =
    'statementsBefore' in target
      ? blockParts(target.opened, target.statementsBefore, source)
      : opened.kind === 'arrowfunc'
        ? arrowFunctionParts(opened as ArrowFunc, source)
        : emptyFunctionParts(opened as EmptyFunction, source);

  const indent = indentAt(source, start);
  const bodyIndent = indent + ' '.repeat(options.tabSize);
  const logLines = debuggingMsg
    .trim()
    .split('\n')
    .map((logLine) => logLine.trim());
  const body = [...(firstLines ?? []), ...logLines, ...lastLines]
    .map((bodyLine) => `${bodyIndent}${bodyLine}\n`)
    .join('');
  const opening = head ? `${head} {` : '{';
  return `${source.slice(0, start)}${opening}\n${body}${indent}}${source.slice(end)}`;
}
