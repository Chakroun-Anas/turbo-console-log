import { TextDocument } from 'vscode';
import type { AcornNode } from '../acorn-utils';
import {
  className,
  existsAfterClassOnly,
  lineAroundClass,
} from './classSurroundings';
import {
  constructorBody,
  fieldAssignment,
  parentCall,
  placeInNewConstructor,
} from './constructorPlace';
import { placeInBlock } from '../logPlace';
import { fieldSelection } from './fieldSelection';
import { loggedExpression } from './loggedExpression';
import type { ClassFieldLog, FieldSelection } from './types';

const TYPE_NODE = /^TS(?!AsExpression|Satisfies|NonNull|TypeAssertion)/;

/**
 * The log of a selection in a class field. No statement can be written between
 * the fields of a class, so the log goes where the value can be read:
 * - in the constructor for what belongs to an object (`this.http`), created
 *   when the class has none and no parent to call;
 * - after the class for a static field (`Player.count`);
 * - before the class for a variable from outside of it.
 * Undefined when the selection is not in a field, or in a function of it.
 */
export function classFieldLog(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  selectedVar: string,
  tabSize: number,
  selectionColumn?: number,
): ClassFieldLog | undefined {
  const selection = fieldSelection(
    ast,
    document,
    line,
    selectedVar,
    selectionColumn,
  );
  if (!selection) return undefined;

  const { field, nodes } = selection;
  const inField = nodes.slice(nodes.indexOf(field) + 1);
  if (inField.some(({ type }) => TYPE_NODE.test(type))) {
    return { reason: `${selectedVar} is a type, it has no value to log.` };
  }

  const expression = loggedExpression(
    selection,
    ast,
    document,
    line,
    selectedVar,
    selectionColumn,
  );
  const [name] = expression.match(/^[\p{L}_$][\p{L}\p{N}_$]*/u) ?? [];
  const isFromOutside =
    !/\b(this|super)\b|\(/.test(expression) &&
    !(name && existsAfterClassOnly(selection, name));
  if (isFromOutside) {
    const place = lineAroundClass(selection, ast, document, 'before');
    if (place) return { expression, place };
  }

  return field.static
    ? logAfterClass(selection, ast, document, expression)
    : logInConstructor(
        selection,
        document,
        expression,
        tabSize,
        inField[0] === field.key || inField.length === 0,
      );
}

/** `this` is the class in a static field: `this.count` is `Player.count`. */
function logAfterClass(
  selection: FieldSelection,
  ast: AcornNode,
  document: TextDocument,
  expression: string,
): ClassFieldLog {
  if (/\.#/.test(expression)) {
    return { reason: `${expression} can only be read inside of its class.` };
  }
  const name = className(selection);
  const place = lineAroundClass(selection, ast, document, 'after');
  if (!name || !place) {
    return { reason: `the class of this static field has no name to read it.` };
  }

  // TypeScript only lets a private field be read out of its class by brackets
  const isHidden = ({ accessibility }: { accessibility?: string }): boolean =>
    accessibility === 'private' || accessibility === 'protected';
  const hidden = selection.classNode.body.body
    .filter((member) => isHidden(member as { accessibility?: string }))
    .map((member) => (member as { key?: { name?: string } }).key?.name);
  return {
    expression: expression.replace(
      /\bthis\b(?:\.([\w$]+))?/g,
      (_match, member?: string) => {
        if (!member) return name;
        return hidden.includes(member)
          ? `${name}['${member}']`
          : `${name}.${member}`;
      },
    ),
    place,
  };
}

function logInConstructor(
  selection: FieldSelection,
  document: TextDocument,
  expression: string,
  tabSize: number,
  isFieldItself: boolean,
): ClassFieldLog {
  const { classNode, field } = selection;
  const body = constructorBody(classNode);
  const call = body && parentCall(body);
  const assignment =
    body && !field.value
      ? fieldAssignment(body, selection, document.getText())
      : undefined;

  if (isFieldItself && !field.value && !assignment) {
    return {
      reason: `${expression} has no value yet in the class. Select it where it is used.`,
    };
  }
  if (classNode.superClass && !call) {
    return {
      reason: `${expression} can only be logged in the constructor of its class, and there is none that calls super(). Add it, then log again.`,
    };
  }
  return {
    expression,
    place: body
      ? placeInBlock(document, body, assignment ?? call, tabSize)
      : placeInNewConstructor(document, selection, tabSize),
  };
}
