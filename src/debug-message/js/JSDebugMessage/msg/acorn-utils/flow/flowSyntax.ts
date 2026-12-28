import { tokTypes as tt } from 'acorn';
import type { AcornNode } from '../types';
import {
  isAngle,
  isWord,
  skipBrackets,
  skipFlowType,
  type Parser as FlowParser,
} from './flowType';

/** What `declare` puts in front of: nothing of it is in the code that runs. */
const DECLARED_WITH_BODY = new Set(['class', 'interface', 'enum']);

/**
 * Parser plugin that reads Flow, the types of the React repository. Flow and
 * TypeScript write most types the same way, so it extends the TypeScript
 * parser: types are skipped, and what only Flow has is added. That is
 * `?Type`, `opaque type`, `import typeof`, `(value: Type)`, `+name: Type`,
 * `declare …`, `component` and `hook`.
 */
export function flowSyntax(Parser: FlowParser): FlowParser {
  return class extends Parser {
    /** The type being read is the one of the value of an arrow function. */
    isArrowReturn = false;
    /** The parameters being read are the ones of a `component`. */
    isComponent = false;

    // ─── Types ───────────────────────────────────────────────────────────

    /** `@@iterator` is a name in a type. */
    getTokenFromCode(code: number): void {
      if (this.inType && this.input.startsWith('@@', this.pos)) {
        this.pos += 2;
        this.readWord();
        return;
      }
      super.getTokenFromCode(code);
    }

    tsParseType(): AcornNode {
      return this.typeSkippedBy(() => skipFlowType(this, this.isArrowReturn));
    }

    /**
     * What `skip` goes over, as one type. The names in it are kept: a selection
     * there has to be found in a type, not in the code around it.
     */
    typeSkippedBy(skip: () => void): AcornNode {
      const node = this.startNode();
      const start = this.start;
      skip();
      const text: string = this.input.slice(start, this.lastTokEnd);
      node.names = [...text.matchAll(/[A-Za-z_$][\w$]*/g)].map(
        ({ 0: name, index }) => ({
          type: 'Identifier',
          name,
          start: start + index,
          end: start + index + name.length,
        }),
      );
      return this.finishNode(node, 'TSTypeReference');
    }

    tsParseTypeOrTypePredicateAnnotation(returnToken: unknown): AcornNode {
      return this.tsInType(() => {
        const node = this.startNode();
        this.expect(returnToken);
        node.typeAnnotation = this.tsParseType();
        if (this.type === tt.modulo) {
          this.next();
          this.expectContextual('checks');
        }
        return this.finishNode(node, 'TSTypeAnnotation');
      });
    }

    tsParseTypeParameters(): AcornNode {
      const node = this.startNode();
      const parameter = this.startNode();
      this.type = tt.relational; // `<T>(id) => …` starts as JSX does
      this.value = '<';
      this.tsInType(() => this.tsInNoContext(() => skipBrackets(this)));
      node.params = [this.finishNode(parameter, 'TSTypeParameter')];
      return this.finishNode(node, 'TSTypeParameterDeclaration');
    }

    shouldParseArrow(items: AcornNode[]): boolean {
      return this.inArrowReturn(() => super.shouldParseArrow(items));
    }

    shouldParseAsyncArrow(): boolean {
      return this.inArrowReturn(() => super.shouldParseAsyncArrow());
    }

    tsTryParseTypeOrTypePredicateAnnotation(): AcornNode | undefined {
      return this.inArrowReturn(() =>
        super.tsTryParseTypeOrTypePredicateAnnotation(),
      );
    }

    inArrowReturn<T>(read: () => T): T {
      const before = this.isArrowReturn;
      this.isArrowReturn = true;
      try {
        return read();
      } finally {
        this.isArrowReturn = before;
      }
    }

    /** What an `interface` holds: its body, both braces included. */
    tsParseInterfaceBody(): AcornNode[] {
      return [
        this.tsInType(() => this.typeSkippedBy(() => skipBrackets(this))),
      ];
    }

    // ─── Class members: `+name: Type`, `static +name: Type` ──────────────

    tsTokenCanFollowModifier(): boolean {
      return super.tsTokenCanFollowModifier() || this.type === tt.plusMin;
    }

    isClassElementNameStart(): boolean {
      return super.isClassElementNameStart() || this.type === tt.plusMin;
    }

    parseClassElementName(element: AcornNode): AcornNode {
      if (this.type === tt.plusMin) this.next();
      return super.parseClassElementName(element);
    }

    // ─── Imports and exports ─────────────────────────────────────────────

    parseImport(node: AcornNode): AcornNode {
      // `import typeof Store from './store'` is read from `typeof`
      if (this.lookahead().type === tt._typeof) this.next();
      return super.parseImport(node);
    }

    parseImportSpecifier(): AcornNode {
      if (this.type === tt._typeof) this.next();
      return super.parseImportSpecifier();
    }

    /** The names of the types are not known, `export {Props}` can be one. */
    checkLocalExport(): void {}

    shouldParseExportStatement(): boolean {
      return this.isFlowStatement() || super.shouldParseExportStatement();
    }

    parseExportDefaultDeclaration(): AcornNode {
      return this.isFlowFunction()
        ? this.parseStatement(null)
        : super.parseExportDefaultDeclaration();
    }

    parseExportDeclaration(node: AcornNode): AcornNode {
      return this.isFlowStatement()
        ? this.parseStatement(null)
        : super.parseExportDeclaration(node);
    }

    // ─── Statements ──────────────────────────────────────────────────────

    parseStatement(
      context: unknown,
      topLevel?: unknown,
      exports?: unknown,
    ): AcornNode {
      if (this.isFlowFunction()) {
        const node = this.startNode();
        this.isComponent = this.value === 'component';
        return this.parseFunctionStatement(node, false, false);
      }
      if (this.isFollowedBy('opaque', 'type')) return this.parseOpaqueType();
      if (this.isFlowDeclare()) return this.parseDeclare();
      return super.parseStatement(context, topLevel, exports);
    }

    isFlowStatement(): boolean {
      return this.isFlowFunction() || this.isFollowedBy('opaque', 'type');
    }

    /** `component Card(…) {` and `hook useCard(…) {` are functions. */
    isFlowFunction(): boolean {
      return this.isFollowedBy('component') || this.isFollowedBy('hook');
    }

    /** Whether `word` is here, with a name after it on the same line. */
    isFollowedBy(word: string, name?: string): boolean {
      if (!isWord(this, word)) return false;
      const [, spaces, next] =
        /^\w+(\s+)([\w$]+)/.exec(this.input.slice(this.start)) ?? [];
      return (
        next !== undefined &&
        !spaces.includes('\n') &&
        (name ? next === name : !['in', 'instanceof', 'as'].includes(next))
      );
    }

    /** `declare` as a statement, not a variable of this name. */
    isFlowDeclare(): boolean {
      return this.isFollowedBy('declare');
    }

    parseOpaqueType(): AcornNode {
      const node = this.startNode();
      this.next();
      this.next();
      return this.tsParseTypeAliasDeclaration(node);
    }

    /** From the name of the type: `Id: string = string;` */
    tsParseTypeAliasDeclaration(node: FlowParser): AcornNode {
      node.id = this.parseIdent();
      node.typeAnnotation = this.tsInType(() =>
        this.typeSkippedBy(() => {
          if (isAngle(this, '<')) skipBrackets(this);
          while (this.eat(tt.colon) || this.eat(tt.eq)) skipFlowType(this);
        }),
      );
      this.semicolon();
      return this.finishNode(node, 'TSTypeAliasDeclaration');
    }

    /** Skips `declare …`: `declare var DEV: boolean`, `declare class A {…}`. */
    parseDeclare(): AcornNode {
      const node = this.startNode();
      node.typeAnnotation = this.tsInType(() =>
        this.typeSkippedBy(() => {
          do {
            this.next();
          } while (this.type === tt._export || this.type === tt._default);

          if (DECLARED_WITH_BODY.has(this.value) || this.isDeclaredModule()) {
            while (this.type !== tt.braceL && this.type !== tt.eof) this.next();
            skipBrackets(this);
          } else {
            this.skipDeclaredLine();
          }
        }),
      );
      this.eat(tt.semi);
      return this.finishNode(node, 'TSTypeAliasDeclaration');
    }

    /** `declare module 'name' {`, not `declare module.exports: Type`. */
    isDeclaredModule(): boolean {
      return (
        (isWord(this, 'module') && this.lookahead().type !== tt.dot) ||
        isWord(this, 'namespace')
      );
    }

    skipDeclaredLine(): void {
      this.next();
      while (
        this.type !== tt.semi &&
        this.type !== tt.eof &&
        !this.hasPrecedingLineBreak()
      ) {
        if (this.type === tt.colon || this.type === tt.eq) {
          this.next();
          skipFlowType(this);
          if (this.type === tt.modulo) continue; // `: boolean %checks`
          if (this.type !== tt.eq) return;
        } else if (
          isAngle(this, '<') ||
          this.type === tt.parenL ||
          this.type === tt.braceL
        ) {
          skipBrackets(this);
        } else {
          this.next();
        }
      }
    }

    // ─── Components ──────────────────────────────────────────────────────

    parseFunctionParams(node: FlowParser): void {
      if (!this.isComponent) {
        super.parseFunctionParams(node);
        return;
      }
      this.isComponent = false;
      if (isAngle(this, '<'))
        node.typeParameters = this.tsParseTypeParameters();
      node.params = [];
      this.expect(tt.parenL);
      while (!this.eat(tt.parenR)) {
        node.params.push(this.parseComponentParam());
        if (this.type !== tt.parenR) this.expect(tt.comma);
      }
      if (this.isContextual('renders')) this.tsInType(() => skipFlowType(this));
    }

    /** `title`, `title: string = 'x'`, `'aria-label' as label`, `...rest`. */
    parseComponentParam(): AcornNode {
      if (this.type === tt.ellipsis) {
        return this.parseBindingListItem(this.parseRestBinding());
      }
      const { start, startLoc } = this;
      const isNamedOnly = this.type === tt.string;
      const name = isNamedOnly ? this.parseExprAtom() : this.parseIdent(true);
      const param = this.eatContextual('as') ? this.parseBindingAtom() : name;
      this.parseBindingListItem(param);
      return this.parseMaybeDefault(start, startLoc, param);
    }
  };
}
