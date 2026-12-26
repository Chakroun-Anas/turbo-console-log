import { Position, TextDocument } from 'vscode';
import { indentUnit, leadingWhitespace } from '@/utilities/indentation';
import {
  isAssignmentExpression,
  isBlockStatement,
  isCallExpression,
  isMemberExpression,
  isMethodDefinition,
  isPropertyDefinition,
  isThisExpression,
  walk,
  type AcornNode,
  type BlockStatement,
} from '../acorn-utils';
import type { ClassNode, FieldSelection, LogPlace } from './types';

/** The body of the constructor, not of its TypeScript overloads. */
export function constructorBody(
  classNode: ClassNode,
): BlockStatement | undefined {
  return classNode.body.body
    .filter(isMethodDefinition)
    .filter(({ kind }) => kind === 'constructor')
    .map(({ value }) => (value as { body?: AcornNode }).body)
    .find((body): body is BlockStatement => !!body && isBlockStatement(body));
}

function holds(
  statement: AcornNode,
  isWanted: (node: AcornNode) => boolean,
): boolean {
  let found = false;
  walk(statement, (node): boolean | void => {
    if (isWanted(node)) found = true;
    return found || /^Function|^Class/.test(node.type);
  });
  return found;
}

/** The statement of the constructor that calls the one of the parent. */
export function parentCall(body: BlockStatement): AcornNode | undefined {
  return body.body.find((statement) =>
    holds(
      statement,
      (node) => isCallExpression(node) && node.callee.type === 'Super',
    ),
  );
}

/** The last statement of the constructor that gives its value to the field. */
export function fieldAssignment(
  body: BlockStatement,
  { field }: FieldSelection,
  sourceCode: string,
): AcornNode | undefined {
  const nameOf = (node: AcornNode): string =>
    sourceCode.slice(node.start, node.end);
  return [...body.body]
    .reverse()
    .find((statement) =>
      holds(
        statement,
        (node) =>
          isAssignmentExpression(node) &&
          isMemberExpression(node.left) &&
          isThisExpression(node.left.object) &&
          nameOf(node.left.property) === nameOf(field.key),
      ),
    );
}

const indentAt = (document: TextDocument, offset: number): string =>
  leadingWhitespace(document.lineAt(document.positionAt(offset).line).text);

/**
 * The place at the top of the constructor or after `previous`, one of its
 * statements. A body written on one line is opened, a statement a line.
 */
export function placeInConstructor(
  document: TextDocument,
  body: BlockStatement,
  previous: AcornNode | undefined,
  tabSize: number,
): LogPlace {
  const lineOf = (offset: number): number => document.positionAt(offset).line;
  const outerIndent = indentAt(document, body.start);
  const indent = outerIndent + indentUnit(document, outerIndent, tabSize);
  const index = previous ? body.body.indexOf(previous) + 1 : 0;
  const previousEnd = previous?.end ?? body.start + 1;
  const next = body.body[index] as AcornNode | undefined;
  const nextStart = next?.start ?? body.end - 1;

  if (lineOf(previousEnd) < lineOf(nextStart)) {
    return {
      kind: 'line',
      line: lineOf(previousEnd) + 1,
      indent: next ? indentAt(document, next.start) : indent,
    };
  }

  const sourceCode = document.getText();
  if (lineOf(body.start) < lineOf(body.end)) {
    const nextIndent = next ? indent : outerIndent;
    return {
      kind: 'rewrite',
      line: lineOf(previousEnd) + 1,
      indent,
      start: previousEnd,
      end: nextStart,
      textWith: (log) => `\n${log}\n${nextIndent}`,
    };
  }

  // Each statement with the comment in front of it
  let end = body.start + 1;
  const lines = body.body.map((statement) => {
    const text = sourceCode.slice(end, statement.end).trim();
    end = statement.end;
    return indent + text;
  });
  const comment = sourceCode.slice(end, body.end - 1).trim();
  if (comment) lines.push(indent + comment);
  return {
    kind: 'rewrite',
    line: lineOf(body.start) + 1 + index,
    indent,
    start: body.start,
    end: body.end,
    textWith: (log) =>
      ['{', ...lines.slice(0, index), log, ...lines.slice(index)].join('\n') +
      `\n${outerIndent}}`,
  };
}

/** The place in a constructor created after the last field of the class. */
export function placeInNewConstructor(
  document: TextDocument,
  { classNode, field }: FieldSelection,
  tabSize: number,
): LogPlace {
  const sourceCode = document.getText();
  const fields = classNode.body.body.filter(isPropertyDefinition);
  const lastField = fields[fields.length - 1] ?? field;
  const line = document.positionAt(lastField.end).line;
  const fieldIndent = indentAt(document, fields[0]?.start ?? field.start);
  const classIndent = indentAt(document, classNode.start);
  const memberIndent =
    fieldIndent.length > classIndent.length
      ? fieldIndent
      : classIndent + indentUnit(document, classIndent, tabSize);

  // A comment stays with its field, code goes under the constructor
  const lineEnd = document.offsetAt(
    new Position(line, document.lineAt(line).text.length),
  );
  const rest = sourceCode.slice(lastField.end, lineEnd);
  const isCode = !/^\s*;?\s*(\/\/.*|\/\*.*\*\/\s*)?$/.test(rest);
  const start = isCode ? lastField.end : lineEnd;
  const end = isCode ? start + rest.length - rest.trimStart().length : start;
  const nextIndent = rest.trim().startsWith('}') ? classIndent : memberIndent;
  return {
    kind: 'rewrite',
    line: line + 3,
    indent: memberIndent + indentUnit(document, memberIndent, tabSize),
    start,
    end,
    textWith: (log) =>
      `\n\n${memberIndent}constructor() {\n${log}\n${memberIndent}}` +
      (isCode ? `\n${nextIndent}` : ''),
  };
}
