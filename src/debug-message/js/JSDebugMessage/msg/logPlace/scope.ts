import {
  isBlockStatement,
  isCatchClause,
  isIdentifier,
  isVariableDeclaration,
  parameterList,
  patternBindingIdentifiers,
  walk,
  type AcornNode,
  type Identifier,
  type VariableDeclaration,
} from '../acorn-utils';

const FUNCTION_TYPES = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
]);

/** Where `this` and `var` are not the ones of the code around. */
const OWN_THIS_TYPES = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'PropertyDefinition',
  'StaticBlock',
]);

export function isFunction(node: AcornNode): boolean {
  return FUNCTION_TYPES.has(node.type);
}

/** A function without a body: an overload, an abstract method. */
export function isSignature(node: AcornNode): boolean {
  return /^TSDeclare(Function|Method)$/.test(node.type);
}

function parametersOf(node: AcornNode): AcornNode[] {
  return isSignature(node)
    ? (node as AcornNode & { params: AcornNode[] }).params
    : (parameterList(node) ?? []);
}

export function innermostFunction(nodes: AcornNode[]): AcornNode | undefined {
  return nodes.filter(isFunction).pop();
}

/** The node whose `this` is the one read in the last of `nodes`. */
export function ownerOfThis(nodes: AcornNode[]): AcornNode | undefined {
  return nodes.filter(({ type }) => OWN_THIS_TYPES.has(type)).pop();
}

/** A declared name, and the statement that gives it its value. */
export type Binding = {
  id: Identifier;
  /** Undefined for a name that has its value from the start: an import. */
  declaration?: AcornNode;
};

function variablesOf(declaration: VariableDeclaration): Binding[] {
  return declaration.declarations.flatMap(({ id }) =>
    patternBindingIdentifiers(id).map((name) => ({ id: name, declaration })),
  );
}

/** The names a statement declares for the statements next to it. */
export function declaredBy(statement: AcornNode): Binding[] {
  const { declaration, specifiers, id } = statement as AcornNode & {
    declaration?: AcornNode | null;
    specifiers?: { local: Identifier }[];
    id?: AcornNode | null;
  };
  if (/^Export/.test(statement.type)) {
    return declaration ? declaredBy(declaration) : [];
  }
  if (isVariableDeclaration(statement)) return variablesOf(statement);
  if (statement.type === 'ImportDeclaration') {
    return (specifiers ?? []).map(({ local }) => ({ id: local }));
  }
  if (!id || !isIdentifier(id)) return [];
  switch (statement.type) {
    case 'FunctionDeclaration':
      return [{ id }];
    case 'ClassDeclaration':
    case 'TSEnumDeclaration':
    case 'TSImportEqualsDeclaration':
      return [{ id, declaration: statement }];
    default:
      return [];
  }
}

/** The `var` of a function: they exist in the whole of it. */
function hoisted(owner: AcornNode): Binding[] {
  const found: Binding[] = [];
  walk(owner, (node: AcornNode): boolean | void => {
    if (node !== owner && (isFunction(node) || node.type === 'ClassBody')) {
      return true;
    }
    if (isVariableDeclaration(node) && node.kind === 'var') {
      found.push(...variablesOf(node));
    }
  });
  return found;
}

function bindingsIn(node: AcornNode): Binding[] {
  const { id, body, cases, init, left } = node as AcornNode & {
    id?: AcornNode | null;
    body?: AcornNode | AcornNode[];
    cases?: { consequent: AcornNode[] }[];
    init?: AcornNode | null;
    left?: AcornNode;
  };
  if (isFunction(node) || isCatchClause(node) || isSignature(node)) {
    const parameters = parametersOf(node).flatMap((parameter) =>
      patternBindingIdentifiers(parameter).map((name) => ({ id: name })),
    );
    if (!isFunction(node)) return parameters;
    const own =
      node.type === 'FunctionExpression' && id && isIdentifier(id)
        ? [{ id }]
        : [];
    return [...parameters, ...hoisted(node), ...own];
  }
  switch (node.type) {
    case 'Program':
    case 'StaticBlock':
      return [...(body as AcornNode[]).flatMap(declaredBy), ...hoisted(node)];
    case 'BlockStatement':
    case 'TSModuleBlock':
      return (body as AcornNode[]).flatMap(declaredBy);
    case 'SwitchStatement':
      return (cases ?? []).flatMap(({ consequent }) =>
        consequent.flatMap(declaredBy),
      );
    case 'ForStatement':
    case 'ForInStatement':
    case 'ForOfStatement': {
      const head = init ?? left;
      return head ? declaredBy(head) : [];
    }
    case 'ClassExpression':
      return id && isIdentifier(id) ? [{ id }] : [];
    default:
      return [];
  }
}

/**
 * Whether the last of `nodes` is in the decorator of a parameter of the function
 * at `index`: it runs with the class, and does not read the parameters.
 */
export function isDecoratingParameterOf(
  nodes: AcornNode[],
  index: number,
): boolean {
  if (!isFunction(nodes[index])) return false;
  const inFunction = nodes.slice(index + 1);
  const decorator = inFunction.findIndex(({ type }) => type === 'Decorator');
  return decorator !== -1 && !inFunction.slice(0, decorator).some(isFunction);
}

/** What `name` is in the last of `nodes`. Undefined for a global. */
export function resolve(nodes: AcornNode[], name: string): Binding | undefined {
  for (let index = nodes.length - 1; index >= 0; index--) {
    if (isDecoratingParameterOf(nodes, index)) continue;
    const found = bindingsIn(nodes[index]).find(({ id }) => id.name === name);
    if (found) return found;
  }
  return undefined;
}

/** The variables `expression` reads, without the parameters of its functions. */
export function variablesRead(expression: AcornNode): string[] {
  const names = new Set<string>();
  const visit = (node: AcornNode, own: string[]): void => {
    if (/^TS(?!As|Satisfies|NonNull|TypeAssertion)/.test(node.type)) return;
    if (isIdentifier(node)) {
      if (!own.includes(node.name)) names.add(node.name);
      return;
    }
    const inner = isFunction(node)
      ? [...own, ...bindingsIn(node).map(({ id }) => id.name)]
      : isBlockStatement(node)
        ? [...own, ...bindingsIn(node).map(({ id }) => id.name)]
        : own;
    const { computed } = node as { computed?: boolean };
    for (const [key, value] of Object.entries(node)) {
      const isName =
        (key === 'property' && node.type === 'MemberExpression') ||
        (key === 'key' && node.type !== 'PrivateIdentifier');
      if ((isName && !computed) || key === 'loc' || key === 'parent') continue;
      for (const child of Array.isArray(value) ? value : [value]) {
        if (child && typeof child === 'object' && 'type' in child) {
          visit(child as AcornNode, inner);
        }
      }
    }
  };
  visit(expression, []);
  return [...names];
}
