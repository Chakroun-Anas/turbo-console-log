import { parser } from '@lezer/python';
import type { SyntaxNode } from '../python-parser-utils/types';

export function childrenOf(node: SyntaxNode): SyntaxNode[] {
  const children: SyntaxNode[] = [];
  for (let child = node.firstChild; child; child = child.nextSibling) {
    children.push(child);
  }
  return children;
}

export function descendants(node: SyntaxNode): SyntaxNode[] {
  return [node, ...childrenOf(node).flatMap(descendants)];
}

/** The variables and properties in `node`: `x` and `self.y` in `x, self.y`. */
export function namesIn(node: SyntaxNode): SyntaxNode[] {
  return descendants(node).filter(({ type }) =>
    ['VariableName', 'MemberExpression'].includes(type.name),
  );
}

/** Whether `node` is the `:=` of `x := 1`, in a call too: `f(x := 1)`. */
export function isWalrus({ type, from, to }: SyntaxNode): boolean {
  return type.name === 'AssignOp' && to - from === ':='.length;
}

/** The variables that running `expression` reads: `user` and `x` in `user.f(x)`. */
export function readNames(expression: string): string[] {
  return descendants(parser.parse(expression).topNode)
    .filter(({ type }) => type.name === 'VariableName')
    .map(({ from, to }) => expression.slice(from, to));
}

/** What a statement gives a value to. */
export function writtenNames(statement: SyntaxNode): SyntaxNode[] {
  return descendants(statement).flatMap((node) => {
    if (isWalrus(node)) return node.prevSibling ? [node.prevSibling] : [];
    if (!['AssignStatement', 'UpdateStatement'].includes(node.type.name)) {
      return [];
    }
    // Every name before the last operator: `a = b = 1` writes both
    const children = childrenOf(node);
    const operator = children
      .filter(({ type }) => ['AssignOp', 'UpdateOp'].includes(type.name))
      .pop();
    return children
      .filter(({ type, to }) =>
        Boolean(operator && type.name !== 'TypeDef' && to <= operator.from),
      )
      .flatMap(namesIn);
  });
}

/** The names of the parameters in a list, without what the defaults read. */
export function parameterNames(list: SyntaxNode[]): SyntaxNode[] {
  return list.filter(
    ({ type }, index) =>
      type.name === 'VariableName' && list[index - 1]?.type.name !== 'AssignOp',
  );
}

/** The children written between the previous block of the statement and `body`. */
function headerOf(body: SyntaxNode): SyntaxNode[] {
  const header: SyntaxNode[] = [];
  for (
    let part = body.prevSibling;
    part && part.type.name !== 'Body';
    part = part.prevSibling
  ) {
    header.unshift(part);
  }
  return header;
}

/** The names that get their value when `body` starts: parameters, loop items, `as` names. */
export function boundNames(body: SyntaxNode): SyntaxNode[] {
  const header = headerOf(body);
  const typeOf = (node?: SyntaxNode): string => node?.type.name ?? '';

  switch (body.parent?.type.name) {
    case 'FunctionDefinition':
      return header
        .filter((node) => typeOf(node) === 'ParamList')
        .flatMap((list) => parameterNames(childrenOf(list)));
    case 'ForStatement':
      return header
        .slice(0, header.findIndex((node) => typeOf(node) === 'in') + 1)
        .flatMap(namesIn);
    case 'WithStatement':
    case 'TryStatement':
      return header
        .filter((_, index) => typeOf(header[index - 1]) === 'as')
        .flatMap(namesIn);
    case 'MatchClause':
      return header
        .flatMap(descendants)
        .filter((node) => typeOf(node) === 'CapturePattern')
        .flatMap(namesIn);
    default:
      // `if (match := find()):`
      return header.flatMap(writtenNames);
  }
}
