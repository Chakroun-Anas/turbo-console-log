import { Position, TextDocument } from 'vscode';
import type { AcornNode, MemberExpression } from './types';
import { isIdentifier, isMemberExpression } from './guards';
import { walk } from './walk';

/** The property name a member expression spells out: `a.name`, `a['name']`, `a.#name`. */
function propertyName({
  property,
  computed,
}: MemberExpression): string | undefined {
  if (!computed) return (property as { name?: string }).name;
  // `groups[key]` reads the variable `key`, it has no property of that name
  const { value } = property as { value?: unknown };
  return property.type === 'Literal' && typeof value === 'string'
    ? value
    : undefined;
}

/**
 * The property access (`event.target.files`) whose property is the selected
 * `name`. `column` tells which `name` of the line is selected; without it the
 * first one is. Undefined when that one is not a property.
 */
export function findPropertyAccessByName(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  name: string,
  column?: number,
): MemberExpression | undefined {
  const start = document.offsetAt(new Position(line, column ?? 0));
  const end =
    column === undefined
      ? start + document.lineAt(line).text.length
      : start + name.length;
  const wanted = name.replace(/^#/, '');
  const properties = new Set<AcornNode>();
  let first: { start: number; access?: MemberExpression } | undefined;

  const consider = (node: AcornNode, access?: MemberExpression): void => {
    if (node.start >= end || node.end <= start) return;
    if (!first || node.start < first.start)
      first = { start: node.start, access };
  };

  walk(ast, (node: AcornNode): boolean | void => {
    if (node.start >= end || node.end <= start) return true;
    // A name in a type is not a value: `user: State['user']`
    if (/^TS(Type|Qualified|Interface|Indexed|Property)/.test(node.type)) {
      return node.type !== 'TSTypeAssertion';
    }
    if (isMemberExpression(node)) {
      properties.add(node.property);
      if (propertyName(node) === wanted) consider(node.property, node);
    } else if (
      isIdentifier(node) &&
      node.name === wanted &&
      !properties.has(node)
    ) {
      consider(node);
    }
  });

  return first?.access;
}
