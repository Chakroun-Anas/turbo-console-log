import { TextDocument } from 'vscode';
import type { AcornNode, Identifier } from './types';
import { isIdentifier, isMemberExpression, isProperty } from './guards';
import { parameterList, patternBindingIdentifiers } from './bindings';
import { nodesAround } from './nodesAround';
import { selectionStart } from './selectionStart';

/**
 * What the selected name is in the code:
 * - `parameter`: declared by a function (or a `catch`), `id` in `(id) => …`
 * - `property`: read from an object, `id` in `user.id`
 * - `key`: of an object literal, `id` in `{ id: 1 }`
 * - `variable`: any other one, declared, written or read
 */
export type SelectedNameKind = 'parameter' | 'property' | 'key' | 'variable';

export type SelectedName = {
  kind: SelectedNameKind;
  /** The nodes the name is in, outermost first, the name itself excluded. */
  around: AcornNode[];
};

/**
 * The name at the exact place of the selection: several of the same line can be
 * written the same. Undefined without a `column`, or when the selection is not
 * a plain name (`user.id`, a text, a JSX attribute).
 */
export function findSelectedName(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  name: string,
  column?: number,
): SelectedName | undefined {
  const start =
    column === undefined
      ? undefined
      : selectionStart(document, line, name, column);
  if (!ast || start === undefined) return undefined;

  const nodes = nodesAround(ast, start, start + name.length);
  const node = nodes[nodes.length - 1];
  if (!node || !isIdentifier(node) || node.name !== name) return undefined;
  const around = nodes.slice(0, -1);
  return { kind: kindOf(node, around), around };
}

function kindOf(node: Identifier, around: AcornNode[]): SelectedNameKind {
  if (isParameterName(node, around)) return 'parameter';
  const parent = around[around.length - 1];
  if (!parent) return 'variable';
  if (isMemberExpression(parent) && !parent.computed) {
    return parent.property === node ? 'property' : 'variable';
  }
  if (
    isProperty(parent) &&
    !parent.computed &&
    !parent.shorthand &&
    parent.key === node &&
    around[around.length - 2]?.type === 'ObjectExpression'
  ) {
    return 'key';
  }
  return 'variable';
}

function isParameterName(node: Identifier, around: AcornNode[]): boolean {
  return around.some((outer) =>
    (parameterList(outer) ?? []).some((parameter) =>
      patternBindingIdentifiers(parameter).some(
        ({ start, name }) => start === node.start && name === node.name,
      ),
    ),
  );
}
