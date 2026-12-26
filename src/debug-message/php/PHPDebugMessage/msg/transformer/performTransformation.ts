import type vscode from 'vscode';
import type { ArrowFunc, Block, PHPNode, ShortHook } from '../php-parser-utils';
import { childNodes } from '../selection';
import {
  capturedVariables,
  codeToOpen,
  isShortHook,
  type EmptyFunction,
} from './helpers';

interface TransformationOptions {
  tabSize: number;
}

interface FunctionParts {
  /** What is written before the body, up to its opening brace. */
  head: string;
  /** Where the head starts, when it is not where the opened code does. */
  start?: number;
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

/** `set => trim($value);` gives the property the value of its expression. */
function shortHookParts(
  { loc, hook, shortBody }: ShortHook,
  source: string,
): FunctionParts {
  const arrow = source.lastIndexOf('=>', shortBody.loc!.start.offset);
  const end = source.indexOf(';', shortBody.loc!.end.offset - 1);
  const value = source.slice(arrow + 2, end).trim();
  const use = hook.name === 'set' ? `$this->${hook.property} =` : 'return';
  return {
    head: source.slice(loc!.start.offset, arrow).trimEnd(),
    lastLines: [`${use} ${value};`],
    end: end + 1,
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
    head: '{',
    firstLines: lines.slice(0, statementsBefore),
    lastLines: [
      ...lines.slice(statementsBefore),
      ...(lastComment ? [lastComment] : []),
    ],
    end: end.offset,
  };
}

/** The text with spaces instead of its comments. */
function withoutComments(text: string): string {
  return text.replace(/(\/\/|#)[^\n]*|\/\*[\s\S]*?\*\//g, (comment) =>
    ' '.repeat(comment.length),
  );
}

/** The braces of a loop or an `if` that has none, from the end of its header. */
function bareBodyParts(
  owner: PHPNode,
  { loc, children: [statement] }: Block,
  statementsBefore: number,
  source: string,
): FunctionParts {
  const bodyStart = loc!.start.offset;
  // After the last expression of the header, only its `)` and comments are left
  const headerEnd = Math.max(
    owner.loc!.start.offset,
    ...childNodes(owner)
      .map((child) => child.loc?.end.offset ?? 0)
      .filter((offset) => offset <= bodyStart),
  );
  const rest = withoutComments(source.slice(headerEnd, bodyStart));
  const start = headerEnd + rest.trimEnd().length;
  const [besideHeader, ...comments] = source
    .slice(start, bodyStart)
    .split('\n')
    .map((text) => text.trim());

  const semicolon =
    source.slice(loc!.end.offset).match(/^\s*;/)?.[0].length ?? 0;
  const end = statement.loc!.end.offset + semicolon;
  const lines = [
    ...comments.filter(Boolean),
    source.slice(bodyStart, end).trim(),
  ];
  return {
    head: besideHeader ? ` { ${besideHeader}` : ' {',
    start,
    firstLines: statementsBefore > 0 ? lines : [],
    lastLines: statementsBefore > 0 ? [] : lines,
    end,
  };
}

/** The file around the log, once the code that has no line for it is opened. */
interface OpenedCode {
  before: string;
  /** The indentation of the log. */
  indent: string;
  after: string;
}

function openCode(
  ast: PHPNode,
  document: vscode.TextDocument,
  line: number,
  selectedVar: string,
  tabSize: number,
): OpenedCode | undefined {
  const source = document.getText();
  const target = ast && codeToOpen(ast, source, line, selectedVar);
  if (!target) return undefined;

  const { opened } = target;
  const {
    head,
    start = opened.loc!.start.offset,
    firstLines = [],
    lastLines,
    end,
  } = 'statementsBefore' in target
    ? target.bareIn
      ? bareBodyParts(
          target.bareIn,
          target.opened,
          target.statementsBefore,
          source,
        )
      : blockParts(target.opened, target.statementsBefore, source)
    : opened.kind === 'arrowfunc'
      ? arrowFunctionParts(opened as ArrowFunc, source)
      : isShortHook(opened)
        ? shortHookParts(opened, source)
        : emptyFunctionParts(opened as EmptyFunction, source);

  const { bareIn } = target as { bareIn?: PHPNode };
  const outerIndent = indentAt(source, bareIn?.loc!.start.offset ?? start);
  const indent = outerIndent + ' '.repeat(tabSize);
  const written = (lines: string[]): string =>
    lines.map((text) => `${indent}${text}\n`).join('');
  const opening = /^ ?\{/.test(head) ? head : `${head} {`;
  return {
    before: `${source.slice(0, start)}${opening}\n${written(firstLines)}`,
    indent,
    after: `${written(lastLines)}${outerIndent}}${source.slice(end)}`,
  };
}

/** The line of the log in the code `performTransformation` returns (0-based). */
export function transformedLogLine(
  ast: PHPNode,
  document: vscode.TextDocument,
  line: number,
  selectedVar: string,
): number {
  const code = openCode(ast, document, line, selectedVar, 0);
  return code ? code.before.split('\n').length - 1 : line;
}

/**
 * Performs code transformation for PHP edge cases where simple log insertion isn't sufficient.
 *
 * Handles:
 * 1. Arrow functions (fn($x) => ...) - converts to regular anonymous function with block
 * 2. Empty functions, methods and closures - adds log statement to the empty body
 * 3. Short property hooks (get => ...) - gives them a body
 * 4. Blocks written on one line - gives a line to each statement, and to the log
 * 5. Loops and conditions without braces - gives them some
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
  const code = openCode(ast, document, line, selectedVar, options.tabSize);
  if (!code) return document.getText();

  const log = debuggingMsg
    .trim()
    .split('\n')
    .map((logLine) => `${code.indent}${logLine.trim()}\n`)
    .join('');
  return code.before + log + code.after;
}
