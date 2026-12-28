import { Position, TextDocument } from 'vscode';
import { indentUnit } from '@/utilities/indentation';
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
import { indentAt, type LogPlace } from '../logPlace';
import type { ClassNode, FieldSelection } from './types';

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
