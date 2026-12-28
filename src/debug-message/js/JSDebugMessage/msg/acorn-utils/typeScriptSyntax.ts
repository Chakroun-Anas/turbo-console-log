import { tokTypes as tt } from 'acorn';
import type { AcornNode } from './types';

const AT_SIGN = '@'.charCodeAt(0);
const LESS_THAN = '<'.charCodeAt(0);

/** What TypeScript accepts: `[symbol: string]` and `static accessor size = 1`. */
const MISTAKEN_ERROR =
  /^Tuple members must be labeled|^'accessor' modifier cannot be used with '(static|override)'/;

type DecoratedNode = AcornNode & {
  decorators?: AcornNode[];
  /** What `private readonly` is in front of. */
  parameter?: DecoratedNode;
};

/**
 * Parser plugin for valid TypeScript that the TypeScript plugin refuses:
 * `<T extends X>() => …` in a `.tsx` file, a function type inside JSX braces,
 * an interface that starts with `<T>(…)`, a decorator after a type without
 * `;`, with type arguments or with a comma after its last argument, a list of
 * children spread in JSX, JSX after an interface or a `yield`, `async type => …`,
 * `async <T>() => …` after an `await`, a `const` type parameter in a type or a
 * class, and functions, classes, tuple labels and
 * fields with a name or a modifier that TypeScript allows. It also completes
 * three nodes: the parameters of `async <T>(id: T) => …`, that were left out, an
 * exported class, that started after its decorators, and a method, whose
 * parameters held decorators written in front of them.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function typeScriptSyntax(Parser: any): any {
  return class extends Parser {
    /** The parameters of the function being read, when they come first. */
    parametersRead?: AcornNode[];

    raise(position: number, message: string): void {
      if (!MISTAKEN_ERROR.test(message)) super.raise(position, message);
    }

    /** `@Entity<User>('user',)`. */
    parseMaybeDecoratorArguments(callee: AcornNode): AcornNode {
      const typeArguments = this.tsMatchLeftRelational()
        ? this.tsParseTypeArgumentsInExpression()
        : undefined;
      if (!this.eat(tt.parenL)) return callee;
      const node = this.startNodeAtNode(callee);
      node.callee = callee;
      node.arguments = this.parseExprList(tt.parenR, true);
      if (typeArguments) node.typeArguments = typeArguments;
      return this.finishNode(node, 'CallExpression');
    }

    /** `async type => …`: the parameter is named like a word of TypeScript. */
    parseExprAtom(...options: unknown[]): AcornNode {
      const isAsyncArrow =
        this.potentialArrowAt === this.start &&
        /^async[ \t]+[\p{L}\p{N}_$]+\s*=>/u.test(
          this.input.slice(this.start, this.start + 200),
        );
      if (!isAsyncArrow) return super.parseExprAtom(...options);
      const node = this.startNode();
      this.next();
      const parameter = this.parseIdent(false);
      this.expect(tt.arrow);
      return this.parseArrowExpression(node, [parameter], true, options[1]);
    }

    /** `class Task<const T>`, as in `function run<const T>()`. */
    tsParseInOutModifiers(node: AcornNode): void {
      this.tsParseModifiers({
        modified: node,
        allowedModifiers: ['const', 'in', 'out'],
        disallowedModifiers: [],
      });
    }

    /** `type Keep = <const T>(value: T) => T`, as in `function run<const T>()`. */
    tsTryParseTypeParameters(
      parseModifiers: unknown = this.tsParseConstModifier,
    ): unknown {
      return super.tsTryParseTypeParameters(parseModifiers);
    }

    /** An `await` above the arrow function is not one of its parameters. */
    tsTryParseGenericAsyncArrowFunction(...options: unknown[]): unknown {
      const { yieldPos, awaitPos, awaitIdentPos } = this;
      Object.assign(this, { yieldPos: 0, awaitPos: 0, awaitIdentPos: 0 });
      try {
        return super.tsTryParseGenericAsyncArrowFunction(...options);
      } finally {
        Object.assign(this, { yieldPos, awaitPos, awaitIdentPos });
      }
    }

    /** `function module() {}`: a word of TypeScript is a name like the others. */
    parseFunction(
      node: AcornNode,
      kind: number,
      ...options: unknown[]
    ): unknown {
      if (this.acornTypeScript.tokenIsIdentifier(this.type)) {
        this.type = tt.name;
      }
      return super.parseFunction(node, kind, ...options);
    }

    /** `export default abstract class extends Base {}` has no name. */
    parseClassId(node: AcornNode, isStatement: boolean | string): void {
      const hasNoName = this.match(tt._extends) || this.match(tt.braceL);
      super.parseClassId(
        node,
        hasNoName && this.inAbstractClass ? 'nullableID' : isStatement,
      );
    }

    initFunction(node: AcornNode & { params?: AcornNode[] }): void {
      super.initFunction(node);
      this.parametersRead = node.params;
    }

    /** `null` stands for the parameters the node already has. */
    toAssignableList(
      list: AcornNode[] | null,
      isBinding: boolean,
    ): AcornNode[] | null | undefined {
      return list === null
        ? this.parametersRead
        : super.toAssignableList(list, isBinding);
    }

    parseExport(node: AcornNode, exports: unknown): AcornNode {
      const read = super.parseExport(node, exports) as AcornNode & {
        declaration?: AcornNode | null;
      };
      const { declaration } = read;
      if (declaration && declaration.start < read.start) {
        read.start = declaration.start;
        if (read.loc && declaration.loc) read.loc.start = declaration.loc.start;
      }
      return read;
    }

    /** The decorators of parameters run with the ones of the method. */
    parseClassMethod(...method: unknown[]): AcornNode {
      const read = super.parseClassMethod(...method) as AcornNode & {
        value: { params?: DecoratedNode[] };
        parameterDecorators?: AcornNode[];
      };
      const parameters = (read.value.params ?? []).map(
        (parameter) => parameter.parameter ?? parameter,
      );
      read.parameterDecorators = parameters.flatMap(
        ({ decorators }) => decorators ?? [],
      );
      for (const parameter of parameters) delete parameter.decorators;
      return read;
    }

    /** The word after `async` is the name of the method: `async type() {}`. */
    isAsyncProp(prop: AcornNode & { key: { name?: string } }): boolean {
      if (super.isAsyncProp(prop)) return true;
      const between = this.input.slice(this.lastTokEnd, this.start);
      return (
        prop.key.name === 'async' &&
        this.acornTypeScript.tokenIsIdentifier(this.type) &&
        !/[\r\n\u2028\u2029]/.test(between)
      );
    }

    /** Only `.mts` and `.cts` files need the comma of `<T,>() => …`. */
    reportReservedArrowTypeParam(): void {}

    /**
     * Looking ahead reads brackets, which change the context in place. The
     * state to come back to needs its own copy.
     */
    getCurLookaheadState(): { context: unknown[] } {
      const state = super.getCurLookaheadState();
      return { ...state, context: [...state.context] };
    }

    /** A `<` after `yield` starts a tag: no value is before it. */
    readToken(code: number): void {
      const isAfterYield =
        this.inGenerator && this.type === tt.name && this.value === 'yield';
      if (code === LESS_THAN && isAfterYield) this.exprAllowed = true;
      super.readToken(code);
    }

    /** A `@` after a type starts a decorator: no type has one. */
    getTokenFromCode(code: number): void {
      if (this.inType && code === AT_SIGN) {
        this.pos += 1;
        this.finishToken(this.acornTypeScript.tokTypes.at);
        return;
      }
      super.getTokenFromCode(code);
    }

    /** The first token of the body is part of a type: its `<` is not JSX. */
    tsParseInterfaceBody(): AcornNode[] {
      const isInType = this.inType;
      this.inType = true;
      this.expect(tt.braceL);
      const members = this.tsParseList('TypeMembers', () =>
        this.tsParseTypeMember(),
      );
      this.inType = isInType;
      // A `<` after the interface starts a tag
      if (!isInType) this.exprAllowed = true;
      this.expect(tt.braceR);
      return members;
    }

    /** `{...children}` between two tags. */
    jsx_parseExpressionContainer(): AcornNode {
      const isSpread = /^\{\s*\.\.\./.test(this.input.slice(this.start));
      if (!isSpread) return super.jsx_parseExpressionContainer();
      const node = this.startNode();
      this.next();
      this.expect(tt.ellipsis);
      node.expression = this.parseExpression();
      this.expect(tt.braceR);
      return this.finishNode(node, 'JSXSpreadChild');
    }
  };
}
