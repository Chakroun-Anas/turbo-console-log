import { TextDocument } from 'vscode';
import { leadingWhitespace } from '@/utilities/indentation';
import {
  STATEMENT_TYPES,
  isClassDeclaration,
  isIdentifier,
  isVariableDeclaration,
  isVariableDeclarator,
  patternBindsName,
  statementLines,
  type AcornNode,
  type VariableDeclarator,
} from '../acorn-utils';
import type { LogPlace } from '../logPlace';
import type { FieldSelection } from './types';

const FUNCTION_TYPES = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
]);

/** The nodes around the class, closest first. */
function aroundClass({ classNode, nodes }: FieldSelection): AcornNode[] {
  return nodes.slice(0, nodes.indexOf(classNode)).reverse();
}

/** The statement of the class, when no function or field separates them. */
function classStatement(selection: FieldSelection): AcornNode | undefined {
  const { classNode } = selection;
  if (isClassDeclaration(classNode)) {
    // With a decorator the class starts before the `export` around it
    const [parent] = aroundClass(selection);
    return parent && /^Export/.test(parent.type) ? parent : classNode;
  }
  for (const node of aroundClass(selection)) {
    if (FUNCTION_TYPES.has(node.type) || node.type === 'ClassBody') break;
    if (STATEMENT_TYPES.has(node.type)) return node;
  }
  return undefined;
}

/** The name that reads the class after its statement. */
export function className(selection: FieldSelection): string | undefined {
  const { classNode } = selection;
  const [parent] = aroundClass(selection);
  const id = isClassDeclaration(classNode)
    ? (classNode as { id?: AcornNode | null }).id
    : parent && isVariableDeclarator(parent)
      ? (parent as VariableDeclarator).id
      : undefined;
  return id && isIdentifier(id) ? id.name : undefined;
}

/** The line before the class, above its decorators, or right after it. */
export function lineAroundClass(
  selection: FieldSelection,
  ast: AcornNode,
  document: TextDocument,
  side: 'before' | 'after',
): LogPlace | undefined {
  const statement = classStatement(selection);
  if (!statement) return undefined;
  const line = statementLines(ast, document, statement)[side];
  if (line === undefined) return undefined;

  const firstLine = document.positionAt(statement.start).line;
  const indent = leadingWhitespace(document.lineAt(firstLine).text);
  return { kind: 'line', line, indent };
}

/** Whether a variable of this name only exists once the class is declared. */
export function existsAfterClassOnly(
  selection: FieldSelection,
  name: string,
): boolean {
  const { classNode } = selection;
  if (name === className(selection)) return true;

  return aroundClass(selection)
    .flatMap((node) => {
      const { body } = node as AcornNode & { body?: unknown };
      return Array.isArray(body) ? (body as AcornNode[]) : [];
    })
    .filter((statement) => statement.start > classNode.end)
    .map(
      (statement) =>
        (statement as { declaration?: AcornNode | null }).declaration ??
        statement,
    )
    .some((statement) =>
      isVariableDeclaration(statement)
        ? statement.declarations.some(({ id }) => patternBindsName(id, name))
        : isClassDeclaration(statement) &&
          patternBindsName((statement as { id?: AcornNode }).id ?? null, name),
    );
}
