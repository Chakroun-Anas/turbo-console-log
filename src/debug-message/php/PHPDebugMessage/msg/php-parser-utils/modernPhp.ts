import type { Identifier, Parameter, PHPNode, ShortHook } from './types';

/** The parser of php-parser, whose methods read one part of the code each. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Parser = any;

const PHP_8_4 = 804;

const blank = (text: string): string => ' '.repeat(text.length);

/** Whether the parentheses that open at `start` hold more than one argument. */
function hasManyArguments(source: string, start: number): boolean {
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    if ('([{'.includes(source[i])) depth += 1;
    if (')]}'.includes(source[i])) depth -= 1;
    if (depth === 0) return false;
    if (depth === 1 && source[i] === ',') return true;
  }
  return false;
}

/**
 * The code with the syntax the lexer does not know written another way, every
 * character at its place: `private(set)`, `|>`, `clone($a, [...])`,
 * `new readonly class`, `Order::{$name}` and `(void)`.
 */
export function readableCode(source: string): string {
  return source
    .replace(/\b(?:public|protected|private)\(set\)/gi, blank)
    .replace(/\|>/g, '||')
    .replace(/\bclone(?=\s*\()/gi, (clone, at: number) =>
      hasManyArguments(source, source.indexOf('(', at)) ? 'array' : clone,
    )
    .replace(
      /(\bnew\s+)(readonly)(?=\s+class\b)/gi,
      (_code, before: string, readonly: string) => before + blank(readonly),
    )
    .replace(/::\{(\$\w+)\}(?!\s*\()/g, ':: $1 ')
    .replace(/\(void\)/gi, blank);
}

/** Reads the end of a node at the token the parser is at. */
function endAt(node: PHPNode, parser: Parser): void {
  if (node.loc) node.loc.end = parser.position();
}

/** Reads `get => …;`, `set(string $value) { … }` or `get;`, which has nothing in it. */
function readHook(parser: Parser, property: string): PHPNode | null {
  parser.read_attr_list();
  if (parser.token === parser.tok.T_FINAL) parser.next();
  const isReference: boolean = parser.is_reference();

  const node = parser.node();
  const name = parser.node('identifier');
  const hook: string = parser.text();
  const identifier: Identifier = parser.next() && name(`${property}::${hook}`);
  let parameters: Parameter[] = [];
  if (parser.token === '(') {
    parameters = parser.next().read_parameter_list(false);
    if (parser.expect(')')) parser.next();
  }

  // A hook has no return type of its own
  const method = (): PHPNode =>
    node('method', identifier, parameters, isReference, null, false);
  if (parser.token === '{') {
    const body = parser.read_code_block(false);
    return Object.assign(method(), { body });
  }
  if (parser.token === parser.tok.T_DOUBLE_ARROW) {
    const shortBody: PHPNode = parser.next().read_expr();
    const shortHook = Object.assign(method(), {
      hook: { property, name: hook.toLowerCase() },
      shortBody,
    }) as ShortHook;
    endAt(shortHook, parser);
    if (parser.expect(';')) parser.next();
    return shortHook;
  }
  node.destroy();
  if (parser.expect(';')) parser.next();
  return null;
}

/** Reads the hooks of a property, up to the `}` that closes them. */
function readHooks(parser: Parser, property: string): PHPNode[] {
  const hooks: PHPNode[] = [];
  parser.next();
  while (parser.token !== '}' && parser.token !== parser.EOF) {
    const hook = readHook(parser, property);
    if (hook) hooks.push(hook);
  }
  parser.expect('}');
  return hooks;
}

function nameOf({ name }: { name: string | Identifier }): string {
  return typeof name === 'string' ? name : name.name;
}

/**
 * Makes the parser read PHP 8.4: the hooks of a property, the properties of an
 * interface, a method called on `new Order()` and unions of intersections.
 */
export function readModernPhp(engine: { parser: Parser; lexer: Parser }): void {
  const { parser, lexer } = engine;
  parser.version = PHP_8_4;
  lexer.version = PHP_8_4;
  let isInInterface = false;

  const original = {
    expect: parser.expect.bind(parser),
    function: parser.read_function.bind(parser),
    memberFlags: parser.read_member_flags.bind(parser),
    parameter: parser.read_parameter.bind(parser),
    type: parser.read_type.bind(parser),
    variableList: parser.read_variable_list.bind(parser),
  };

  parser.read_type = () => {
    if (parser.token !== '(') return original.type();
    const type = parser.next().read_types();
    if (parser.expect(')')) parser.next();
    return type;
  };

  // The class only reads a property whose type starts with a name
  parser.read_member_flags = (asInterface: boolean) => {
    const flags = original.memberFlags(asInterface);
    if (!asInterface && parser.token === '(') parser.read_types();
    return flags;
  };

  parser.read_variable_list = (...args: unknown[]) => {
    parser.expect = (token: unknown) =>
      (Array.isArray(token) && token.includes(';') && parser.token === '{') ||
      original.expect(token);
    const statement = original.variableList(...args);
    parser.expect = original.expect;
    if (parser.token !== '{') return statement;

    const property = statement.properties[statement.properties.length - 1];
    property.hooks = readHooks(parser, nameOf(property));
    endAt(property, parser);
    endAt(statement, parser);
    // The class expects a property to end with a `;`
    parser.token = ';';
    return statement;
  };

  parser.read_parameter = (...args: unknown[]) => {
    const parameter = original.parameter(...args);
    if (parser.token !== '{') return parameter;
    parameter.hooks = readHooks(parser, nameOf(parameter));
    endAt(parameter, parser);
    parser.next();
    return parameter;
  };

  // An interface can hold what an abstract class can
  parser.read_interface_body = () => {
    isInInterface = true;
    const members = parser.read_class_body(true, false);
    isInInterface = false;
    return members;
  };

  parser.read_function = (
    closure: boolean,
    flags: number[],
    ...rest: unknown[]
  ) => {
    const isAbstract = isInInterface && !closure;
    return original.function(
      closure,
      isAbstract ? [flags[0], flags[1], 1] : flags,
      ...rest,
    );
  };
}
