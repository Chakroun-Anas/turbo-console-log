import { TextDocument } from 'vscode';
import { LogContextMetadata } from '@/entities';
import {
  type AcornNode,
  type ObjectLiteralKey,
  type Property,
  findEnumMember,
  findObjectLiteralKey,
  findPropertyAccessByName,
  isIdentifier,
  readsBlocklessArrowParameter,
  selectionStart,
  walk,
} from '../../acorn-utils';
import { needTransformation } from '../../transformer';

/**
 * Helper to get text from source code at node position
 */
function getNodeText(node: AcornNode, sourceCode: string): string {
  if (node.start !== undefined && node.end !== undefined) {
    return sourceCode.substring(node.start, node.end);
  }
  return '';
}

export function rawPropertyAccessChecker(
  ast: AcornNode,
  document: TextDocument,
  selectionLine: number,
  selectedText: string,
  selectionColumn?: number,
): RawPropertyAccessCheck {
  // Find the selection in the line
  const startOffset = selectionStart(
    document,
    selectionLine,
    selectedText,
    selectionColumn,
  );
  if (startOffset === undefined) {
    return { isChecked: false };
  }
  const endOffset = startOffset + selectedText.length;

  const sourceCode = document.getText();

  if (!ast) {
    return { isChecked: false };
  }

  // 1) Object literal key: e.g., `mother: {...}` or `age: 28`
  //    (destructuring patterns like `const { fullName } = person;` never match)
  const objectKey = findObjectLiteralKey(
    ast,
    startOffset,
    endOffset,
    selectedText,
  );
  if (objectKey) {
    return checked(objectKeyPath(objectKey, sourceCode));
  }

  // 2) A member of an enum: `List = 'list'`
  const member = findEnumMember(ast, startOffset, endOffset);
  if (member) {
    return checked(
      `${member.enumName}${accessTo(member.id, false, sourceCode)}`,
    );
  }

  // 3) Property access: e.g., `person.family.mother` or `person['age']`
  const path = propertyAccessPath(
    ast,
    document,
    selectionLine,
    selectedText,
    selectionColumn,
  );
  return path === undefined ? { isChecked: false } : checked(path);
}

/**
 * What to log for the name of a property selected alone (`files` in
 * `event.target.files`): the whole chain, or the name as a string when the
 * chain holds a call, that a log would run a second time. Undefined when the
 * selection is not a property.
 */
export function propertyAccessPath(
  ast: AcornNode,
  document: TextDocument,
  selectionLine: number,
  selectedText: string,
  selectionColumn?: number,
): string | undefined {
  const access = findPropertyAccessByName(
    ast,
    document,
    selectionLine,
    selectedText,
    selectionColumn,
  );
  if (!access) return undefined;
  // Unless the arrow is opened for the log, its parameters are out of reach
  if (
    readsBlocklessArrowParameter(ast, access) &&
    !needTransformation(
      ast,
      document,
      selectionLine,
      selectedText,
      selectionColumn,
    )
  ) {
    return undefined;
  }
  return (
    loggableText(access, document.getText()) ?? JSON.stringify(selectedText)
  );
}

type RawPropertyAccessCheck = {
  isChecked: boolean;
  metadata?: LogContextMetadata;
};

function checked(deepObjectPath: string): RawPropertyAccessCheck {
  return {
    isChecked: true,
    metadata: { deepObjectPath } as LogContextMetadata,
  };
}

/**
 * The expression that reads the selected key:
 * - a declared root: `person.family.mother`
 * - a member-assigned root: `this.state.ready`, `module.exports.a`
 * - no root: a key is not a binding, so the property's value is logged
 *   (`id: user.id` logs `user.id`). A value that cannot be logged again
 *   (`stamp: now()`) is replaced by the key name as a string: the bare key
 *   would be an undeclared identifier and throw a ReferenceError at runtime.
 */
function objectKeyPath(key: ObjectLiteralKey, sourceCode: string): string {
  const path = key.keyPath
    .map((property) => accessTo(property.key, property.computed, sourceCode))
    .join('');
  switch (key.root.kind) {
    case 'declaration':
      return key.root.name + path;
    case 'assignment':
      return getNodeText(key.root.target, sourceCode) + path;
    case 'none':
      return (
        loggableValue(key.property, sourceCode) ??
        JSON.stringify(getNodeText(key.property.key, sourceCode))
      );
  }
}

/** What reads the property `key` of an object: `.name`, `['in-progress']`, `[404]`. */
function accessTo(
  key: AcornNode,
  isComputed: boolean,
  sourceCode: string,
): string {
  if (isComputed) return `[${getNodeText(key, sourceCode)}]`;
  if (isIdentifier(key)) return `.${key.name}`;
  const { value } = key as { value?: unknown };
  return typeof value === 'string' && /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(value)
    ? `.${value}`
    : `[${getNodeText(key, sourceCode)}]`;
}

/**
 * Types whose evaluation has side effects: logging a value that contains one
 * would run it a second time (`id: nextId()`).
 */
const SIDE_EFFECT_TYPES = new Set([
  'CallExpression',
  'NewExpression',
  'ImportExpression',
  'TaggedTemplateExpression',
  'AwaitExpression',
  'YieldExpression',
  'UpdateExpression',
  'AssignmentExpression',
]);

/**
 * The value's source when it can be logged as is: an expression that is not a
 * function and does not re-run side effects. A multi-line value is joined onto
 * one line (the log label repeats it) unless it holds a template literal or a
 * comment, whose content a join would change. Undefined otherwise.
 */
function loggableValue(
  property: Property,
  sourceCode: string,
): string | undefined {
  if (property.method || property.kind !== 'init') return undefined;
  return loggableText(property.value, sourceCode);
}

function loggableText(
  value: AcornNode,
  sourceCode: string,
): string | undefined {
  const text = getNodeText(value, sourceCode);
  if (!text) return undefined;

  let loggable = true;
  let hasTemplate = false;
  walk(value, (node: AcornNode): boolean | void => {
    if (node.type === 'TemplateLiteral') hasTemplate = true;
    if (
      SIDE_EFFECT_TYPES.has(node.type) ||
      node.type === 'FunctionExpression' ||
      node.type === 'ArrowFunctionExpression' ||
      node.type === 'ClassExpression' ||
      (node.type === 'UnaryExpression' &&
        (node as { operator?: string }).operator === 'delete')
    ) {
      loggable = false;
    }
    return !loggable;
  });
  if (!loggable) return undefined;
  if (!text.includes('\n')) return text;
  if (hasTemplate || /\/[/*]|\\\r?\n/.test(text)) return undefined;
  // A chain continues at its dot: `user\n  .name` is `user.name`
  return text.replace(/\s*\r?\n\s*(?=\??\.)/g, '').replace(/\s*\r?\n\s*/g, ' ');
}
