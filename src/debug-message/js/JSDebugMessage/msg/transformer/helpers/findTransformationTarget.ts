import { TextDocument } from 'vscode';
import {
  isArrowFunctionExpression,
  isBlockStatement,
  isFunctionDeclaration,
  isFunctionExpression,
  isIdentifier,
  isObjectExpression,
  isProperty,
  isPropertyDefinition,
  findPropertyAccessByName,
  findSelectedName,
  nodesAround,
  readsBlocklessArrowParameter,
  selectionStart,
  patternBindingIdentifiers,
  patternBindsName,
  type AcornNode,
  type ArrowFunctionExpression,
  type BlockStatement,
  type FunctionDeclaration,
  type FunctionExpression,
} from '../../acorn-utils';
import { variablesRead, writeOf, writeSeen } from '../../logPlace';

export type TransformableFunction =
  | FunctionDeclaration
  | FunctionExpression
  | ArrowFunctionExpression;

// Undefined owner: the occurrence sits outside any function.
type Owner = TransformableFunction | undefined;

type Occurrences = {
  /** Functions binding the name through a parameter on the selection line. */
  parameterOwners: TransformableFunction[];
  /** Innermost function around each variable reference on the line. */
  referenceOwners: Owner[];
  /** Innermost function around each object-literal key on the line. */
  keyOwners: Owner[];
};

// Position data and TypeScript types never hold runtime references.
const IGNORED_KEYS = new Set([
  'type',
  'start',
  'end',
  'loc',
  'range',
  'parent',
  'typeAnnotation',
  'returnType',
  'typeParameters',
  'typeArguments',
  'superTypeParameters',
]);

/**
 * The function whose body the transformer rewrites to log `selectedVar` on the
 * zero-based `line`, or undefined when a plain line insertion is enough.
 *
 * When the column of the selection is known, only the functions around it are
 * considered: the arrow of `useMemo(() => store.id, [store])` is not opened for
 * the `store` of the list.
 *
 * Only a function that owns the selection qualifies, so a same-line arrow that
 * merely mentions the name as a member property (`state.auth.user`), an object
 * key (`{ status: v }`) or inside a nested function is left alone:
 * - a property selected alone (`price` in `(item) => item.price`) is read
 *   through a parameter: the arrow around it is rewritten;
 * - a parameter binding the name on that line wins: its function is rewritten
 *   when its body has no line of its own to receive the log (an expression
 *   body, or a block whose content or closing brace sits on the brace line);
 * - otherwise a reference whose innermost function is an expression-bodied
 *   arrow gets that arrow rewritten;
 * - an object-literal key only counts when the name has no other occurrence on
 *   the line (`(u) => ({ id: u.id })`): the key is then the selection itself.
 */
export function findTransformationTarget(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  selectedVar: string,
  selectionColumn?: number,
): TransformableFunction | undefined {
  const arrow =
    arrowAround(ast, document, line, selectedVar, selectionColumn) ??
    arrowOfProperty(ast, document, line, selectedVar, selectionColumn);
  if (arrow) return arrow;

  return (
    ownerOfName(ast, document, line, selectedVar, selectionColumn) ??
    arrowInClassField(ast, document, line, selectedVar, selectionColumn)
  );
}

function ownerOfName(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  selectedVar: string,
  selectionColumn?: number,
): TransformableFunction | undefined {
  // `item.label`, `item?.label` and `item[0]` all resolve through `item`.
  const name = selectedVar.trim().match(/^[A-Za-z_$][\w$]*/)?.[0];
  if (!name) return undefined;

  const selected = findSelectedName(ast, document, line, name, selectionColumn);
  if (selected?.kind === 'property') return undefined;
  const start =
    selectionColumn === undefined
      ? undefined
      : selectionStart(document, line, selectedVar, selectionColumn);
  const isAroundSelection = (owner: Owner): boolean =>
    start === undefined ||
    owner === undefined ||
    (owner.start <= start && start < owner.end);

  const { parameterOwners, referenceOwners, keyOwners } = collectOccurrences(
    ast,
    name,
    (node) => document.positionAt(node.start).line === line,
  );

  // `input.has(topic)` also needs the function that declares `topic`
  const selectedNodes =
    start === undefined
      ? []
      : nodesAround(ast, start, start + selectedVar.length);
  const variablesOwner = ownerOfVariables(
    selectedNodes,
    (node) => document.positionAt(node.start).line === line,
  );
  // A block on one line gets the log beside the statement of the selection
  if (variablesOwner && hasContentOnBraceLine(variablesOwner, document)) {
    return undefined;
  }
  const parameterOwner =
    variablesOwner && hasExpressionBody(variablesOwner)
      ? variablesOwner
      : smallest(parameterOwners.filter(isAroundSelection));
  if (parameterOwner) {
    if (isWrittenInBlock(parameterOwner, selectedNodes, document)) {
      return undefined;
    }
    return hasExpressionBody(parameterOwner) ||
      hasContentOnBraceLine(parameterOwner, document)
      ? parameterOwner
      : undefined;
  }
  const innermost = selected?.around.filter(isFunctionNode).pop();
  const ownersOnLine = referenceOwners.length > 0 ? referenceOwners : keyOwners;
  const owners = selected
    ? [innermost]
    : ownersOnLine.filter(isAroundSelection);
  return smallest(
    owners.filter(
      (owner): owner is TransformableFunction =>
        owner !== undefined && hasExpressionBody(owner),
    ),
  );
}

/**
 * The innermost function with a parameter on the line that an expression reads:
 * `item` in `list[item]`.
 */
function ownerOfVariables(
  nodes: AcornNode[],
  isOnLine: (node: AcornNode) => boolean,
): TransformableFunction | undefined {
  const selected = nodes[nodes.length - 1] as AcornNode | undefined;
  if (!selected || isIdentifier(selected)) return undefined;
  const names = variablesRead(selected);
  return nodes
    .filter(isFunctionNode)
    .filter(({ params }) =>
      params.some(
        (param) =>
          !nodes.includes(param) &&
          isOnLine(param) &&
          names.some((name) => patternBindsName(param, name)),
      ),
    )
    .pop();
}

/** Whether a function with a block gives its value to the selection. */
function isWrittenInBlock(
  { body }: TransformableFunction,
  nodes: AcornNode[],
  document: TextDocument,
): boolean {
  if (!body || !isBlockStatement(body) || !nodes.includes(body)) return false;
  const { start, end } = nodes[nodes.length - 1];
  const own = nodes.slice(nodes.indexOf(body));
  return (
    writeOf(own, start, end) !== undefined ||
    writeSeen(body, nodes, start, end, document.getText()) !== undefined
  );
}

/**
 * The arrow without a block that runs the selection, `flag.value` in
 * `computed(() => flag.value === 1)`: the log runs with it, each time.
 */
function arrowAround(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  selectedVar: string,
  selectionColumn?: number,
): TransformableFunction | undefined {
  if (selectionColumn === undefined) return undefined;
  const start = selectionStart(document, line, selectedVar, selectionColumn);
  if (start === undefined) return undefined;

  const nodes = nodesAround(ast, start, start + selectedVar.length);
  const owner = nodes.filter(isFunctionNode).pop();
  return owner?.body && hasExpressionBody(owner) && nodes.includes(owner.body)
    ? owner
    : undefined;
}

/** The arrow without a block whose parameter the selected property is read from. */
function arrowOfProperty(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  selectedVar: string,
  selectionColumn?: number,
): TransformableFunction | undefined {
  const access = findPropertyAccessByName(
    ast,
    document,
    line,
    selectedVar,
    selectionColumn,
  );
  if (!access || !readsBlocklessArrowParameter(ast, access)) return undefined;

  const owner = nodesAround(ast, access.start, access.end)
    .filter(isFunctionNode)
    .pop();
  return owner?.body &&
    hasExpressionBody(owner) &&
    owner.body.start <= access.start
    ? owner
    : undefined;
}

/**
 * The arrow without a block around a selection in a class field, `this.items`
 * in `count = computed(() => this.items.length)`: the only place for its log.
 */
function arrowInClassField(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  selectedVar: string,
  selectionColumn?: number,
): TransformableFunction | undefined {
  const start = selectionStart(document, line, selectedVar, selectionColumn);
  if (start === undefined) return undefined;

  const nodes = nodesAround(ast, start, start + selectedVar.length);
  const inField = nodes.slice(nodes.map(isPropertyDefinition).indexOf(true));
  const owner = inField.filter(isFunctionNode).pop();
  return isPropertyDefinition(inField[0]) &&
    !inField.some(isBlockStatement) &&
    owner?.body &&
    owner.body.start <= start &&
    hasExpressionBody(owner)
    ? owner
    : undefined;
}

function collectOccurrences(
  ast: AcornNode,
  name: string,
  isOnLine: (node: AcornNode) => boolean,
): Occurrences {
  const occurrences: Occurrences = {
    parameterOwners: [],
    referenceOwners: [],
    keyOwners: [],
  };
  const parameterBindings = new Set<AcornNode>();

  const isSelectedName = (node: AcornNode): boolean =>
    isIdentifier(node) && node.name === name && isOnLine(node);

  const visit = (node: AcornNode, owner?: TransformableFunction): void => {
    if (isFunctionNode(node)) {
      for (const param of node.params) {
        for (const id of patternBindingIdentifiers(param)) {
          parameterBindings.add(id);
          if (id.name === name && isOnLine(id)) {
            occurrences.parameterOwners.push(node);
          }
        }
      }
      owner = node;
    } else if (isIdentifier(node)) {
      if (!parameterBindings.has(node) && isSelectedName(node)) {
        occurrences.referenceOwners.push(owner);
      }
      return;
    } else if (isObjectExpression(node)) {
      for (const property of node.properties) {
        if (isProperty(property) && !property.computed) {
          if (isSelectedName(property.key)) occurrences.keyOwners.push(owner);
        }
      }
    }
    for (const child of referenceChildren(node)) visit(child, owner);
  };

  visit(ast);
  return occurrences;
}

function referenceChildren(node: AcornNode): AcornNode[] {
  const nameKeys = nonReferenceNameKeys(node);
  const fields = node as unknown as Record<string, unknown>;

  return Object.keys(fields)
    .filter((key) => !IGNORED_KEYS.has(key) && !nameKeys.includes(key))
    .flatMap((key) => {
      const value = fields[key];
      return (Array.isArray(value) ? value : [value]).filter(isAstNode);
    });
}

// Identifiers that name something rather than reference a variable:
// `obj.name`, `{ name: value }`, `name() {}`, `name = 1` in a class, labels.
function nonReferenceNameKeys(node: AcornNode): string[] {
  const { computed } = node as { computed?: boolean };
  switch (node.type) {
    case 'MemberExpression':
      return computed ? [] : ['property'];
    case 'Property':
    case 'MethodDefinition':
    case 'PropertyDefinition':
      return computed ? [] : ['key'];
    case 'LabeledStatement':
    case 'BreakStatement':
    case 'ContinueStatement':
      return ['label'];
    case 'MetaProperty':
      return ['meta', 'property'];
    default:
      return [];
  }
}

function isAstNode(value: unknown): value is AcornNode {
  return typeof value === 'object' && value !== null && 'type' in value;
}

function isFunctionNode(node: AcornNode): node is TransformableFunction {
  return (
    isFunctionDeclaration(node) ||
    isFunctionExpression(node) ||
    isArrowFunctionExpression(node)
  );
}

function hasExpressionBody(fn: TransformableFunction): boolean {
  return isArrowFunctionExpression(fn) && !isBlockStatement(fn.body);
}

/**
 * Whether the first statement of a block body, or its closing brace when it is
 * empty, sits on the line of its opening brace: `{}`, `{ return value; }`.
 */
function hasContentOnBraceLine(
  fn: TransformableFunction,
  document: TextDocument,
): boolean {
  if (!fn.body || !isBlockStatement(fn.body)) return false;
  const body: BlockStatement = fn.body;
  const firstContent = body.body[0]?.start ?? body.end - 1;
  return (
    document.positionAt(firstContent).line ===
    document.positionAt(body.start).line
  );
}

function smallest(
  functions: TransformableFunction[],
): TransformableFunction | undefined {
  return functions.reduce<TransformableFunction | undefined>(
    (best, fn) =>
      !best || fn.end - fn.start < best.end - best.start ? fn : best,
    undefined,
  );
}
