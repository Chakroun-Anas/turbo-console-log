import { TextDocument } from 'vscode';
import { nodesAround, selectionStart, type AcornNode } from '../acorn-utils';
import { variablesRead } from './scope';
import type { LoggedSelection } from './types';

const withoutSpaces = (text: string): string => text.replace(/\s+/g, '');

/** Types of code that has a value, whatever is around them. */
const RUNS =
  /^TS(AsExpression|Satisfies|NonNull|TypeAssertion|Module|Enum|ParameterProperty|ExportAssignment|ImportEquals|InstantiationExpression|ExpressionWith)/;

/**
 * Whether the selection is in a type or in a function without a body: nothing
 * of it exists when the code runs.
 */
export function isInType({ nodes }: LoggedSelection): boolean {
  return nodes.some(({ type }) => /^TS/.test(type) && !RUNS.test(type));
}

/** The node written as `expression` in the code around the selection. */
export function loggedNode(
  { nodes, code }: Pick<LoggedSelection, 'nodes' | 'code'>,
  expression: string,
): AcornNode | undefined {
  const wanted = withoutSpaces(expression);
  return [...nodes]
    .reverse()
    .find(({ start, end }) => withoutSpaces(code.slice(start, end)) === wanted);
}

/**
 * @param selectedVar The selected text
 * @param expression What the log prints: the selection, or the path to it
 */
export function loggedSelection(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  selectedVar: string,
  expression: string,
  selectionColumn?: number,
): LoggedSelection | undefined {
  const start = selectionStart(document, line, selectedVar, selectionColumn);
  if (!ast || start === undefined) return undefined;
  const end = start + selectedVar.length;
  const nodes = nodesAround(ast, start, end);
  if (nodes.length === 0) return undefined;

  const code = document.getText();
  const logged = loggedNode({ nodes, code }, expression);
  const [firstName] = expression.match(/^[\p{L}_$][\p{L}\p{N}_$]*/u) ?? [];
  const names = logged
    ? variablesRead(logged)
    : firstName && firstName !== 'this'
      ? [firstName]
      : [];
  return {
    ast,
    document,
    code,
    start,
    end,
    nodes,
    names,
    readsThis: /\bthis\b/.test(expression) && !/^["'`]/.test(expression),
  };
}
