import { TextDocument } from 'vscode';
import type { LogContextMetadata } from '@/entities';
import {
  findObjectLiteralKey,
  isIdentifier,
  unwrapTransparent,
  type AcornNode,
} from '../acorn-utils';
import { logMessage } from '../logMessage';
import type { FieldSelection } from './types';

/** `object.key`, `object.#key` or `object['a key']`. */
export function memberOf(
  object: string,
  key: AcornNode,
  sourceCode: string,
): string {
  const text = sourceCode.slice(key.start, key.end);
  return isIdentifier(key) || key.type === 'PrivateIdentifier'
    ? `${object}.${text}`
    : `${object}[${text}]`;
}

/**
 * What the log of a selection in a class field prints, as read in the class:
 * the field itself, a key of the object it holds, or what its value reads.
 */
export function loggedExpression(
  { field, nodes }: FieldSelection,
  ast: AcornNode,
  document: TextDocument,
  line: number,
  selectedVar: string,
  selectionColumn?: number,
): string {
  const sourceCode = document.getText();
  const fieldPath = field.computed
    ? `this[${sourceCode.slice(field.key.start, field.key.end)}]`
    : memberOf('this', field.key, sourceCode);

  const part = nodes[nodes.indexOf(field) + 1];
  if (!part || (part === field.key && !field.computed)) return fieldPath;

  const { start } = nodes[nodes.length - 1];
  const key = findObjectLiteralKey(
    ast,
    start,
    start + selectedVar.length,
    selectedVar,
  );
  if (key && field.value && key.literal === unwrapTransparent(field.value)) {
    return key.keyPath.reduce(
      (path, property) => memberOf(path, property.key, sourceCode),
      fieldPath,
    );
  }

  const { metadata } = logMessage(
    ast,
    document,
    line,
    selectedVar,
    selectionColumn,
  );
  return (
    (metadata as LogContextMetadata | undefined)?.deepObjectPath ?? selectedVar
  );
}
