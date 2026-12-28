import { tokTypes as tt } from 'acorn';

/** The parser the plugin extends: the TypeScript one, that has no types. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Parser = any;

const OPENING = new Set([tt.parenL, tt.bracketL, tt.braceL, tt.dollarBraceL]);
const CLOSING = new Set([tt.parenR, tt.bracketR, tt.braceR]);

/** Words in front of a type that are a part of it: `keyof Props`. */
const TYPE_OPERATORS = new Set(['keyof', 'renders', 'implies', 'asserts']);
/** Types written as a function: `component(title: string) renders Box`. */
const FUNCTION_LIKE = new Set(['component', 'hook']);

/**
 * Skips what is between the current opening bracket and its closing one, both
 * included. In a type, every `<` has its `>`.
 */
export function skipBrackets(parser: Parser): void {
  let depth = 0;
  do {
    if (parser.type === tt.eof) parser.unexpected();
    if (OPENING.has(parser.type) || isAngle(parser, '<')) depth++;
    else if (CLOSING.has(parser.type) || isAngle(parser, '>')) depth--;
    parser.next();
  } while (depth > 0);
}

export function isAngle(parser: Parser, angle: '<' | '>'): boolean {
  return parser.type === tt.relational && parser.value === angle;
}

/** Whether `word` is here: some of them have a token of their own (`declare`). */
export function isWord(parser: Parser, word: string): boolean {
  return parser.value === word && parser.tsIsIdentifier();
}

/**
 * Skips a Flow type: a log only needs to know where it ends. With
 * `isArrowReturn`, the `=>` after the type is the one of the arrow function
 * whose value it describes: `(id): string => …`.
 */
export function skipFlowType(parser: Parser, isArrowReturn = false): void {
  skipUnion(parser, isArrowReturn);
  if (parser.type === tt._extends && !parser.hasPrecedingLineBreak()) {
    // `T extends string ? Text : Other`
    parser.next();
    skipUnion(parser, isArrowReturn);
    parser.expect(tt.question);
    skipFlowType(parser);
    parser.expect(tt.colon);
    skipFlowType(parser, isArrowReturn);
  }
}

function skipUnion(parser: Parser, isArrowReturn: boolean): void {
  if (isUnionOperator(parser)) parser.next();
  skipOperand(parser, isArrowReturn);
  while (isUnionOperator(parser)) {
    parser.next();
    skipOperand(parser, isArrowReturn);
  }
}

function isUnionOperator(parser: Parser): boolean {
  return parser.type === tt.bitwiseOR || parser.type === tt.bitwiseAND;
}

function skipOperand(parser: Parser, isArrowReturn: boolean): void {
  skipPrefixes(parser);
  if (isAngle(parser, '<')) skipBrackets(parser); // `<T>(T) => T`
  skipPrimary(parser);
  skipSuffixes(parser);

  if (parser.type === tt.arrow && !isArrowReturn) {
    parser.next();
    skipFlowType(parser);
  } else if (isWord(parser, 'is') && !parser.hasPrecedingLineBreak()) {
    parser.next(); // `value is string`
    skipFlowType(parser, isArrowReturn);
  }
}

function skipPrefixes(parser: Parser): void {
  while (
    parser.type === tt.question ||
    parser.type === tt.coalesce || // `??string`
    parser.type === tt._typeof ||
    parser.type === tt.plusMin ||
    isTypeOperator(parser)
  ) {
    const isRenders = parser.value === 'renders';
    parser.next();
    if (isRenders && parser.type === tt.star) parser.next(); // `renders* Row`
  }
}

/** `keyof Props`, but not the type named `keyof` in `keyof | string`. */
function isTypeOperator(parser: Parser): boolean {
  if (parser.type !== tt.name || !TYPE_OPERATORS.has(parser.value)) {
    return false;
  }
  const { type } = parser.lookahead();
  return (
    type === tt.name ||
    type === tt.question ||
    type === tt.star ||
    type === tt.parenL ||
    type === tt.braceL ||
    type.keyword !== undefined
  );
}

function skipPrimary(parser: Parser): void {
  const { type, value } = parser;
  if (type === tt.parenL || type === tt.braceL || type === tt.bracketL) {
    skipBrackets(parser);
    return;
  }
  const isName = parser.tsIsIdentifier() || type.keyword !== undefined;
  const isValue = type === tt.num || type === tt.string || type === tt.star;
  if (!isName && !isValue) parser.unexpected();
  parser.next();

  if (
    value === 'interface' &&
    (parser.type === tt.braceL || parser.type === tt._extends)
  ) {
    // `interface extends Element { … }`
    while (parser.type !== tt.braceL && parser.type !== tt.eof) parser.next();
    skipBrackets(parser);
  } else if (FUNCTION_LIKE.has(value) && parser.type !== tt.arrow) {
    if (isAngle(parser, '<')) skipBrackets(parser);
    if (parser.type !== tt.parenL) return;
    skipBrackets(parser);
    if (isWord(parser, 'renders')) skipOperand(parser, true);
  }
}

/** `.Name`, `<T>`, `[]`, `['key']` and `?.['key']`, as many as there are. */
function skipSuffixes(parser: Parser): void {
  for (;;) {
    if (parser.type === tt.dot) {
      parser.next();
      parser.next();
    } else if (parser.type === tt.questionDot) {
      parser.next();
    } else if (
      isAngle(parser, '<') ||
      (parser.type === tt.bracketL && !parser.hasPrecedingLineBreak())
    ) {
      skipBrackets(parser);
    } else {
      return;
    }
  }
}
