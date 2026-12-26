import { tokTypes as tt } from 'acorn';
import type { AcornNode } from './types';

const AT_SIGN = '@'.charCodeAt(0);

type DeclareName = [name: string, bindingType: number, pos: number];

/**
 * Parser plugin for valid TypeScript that the TypeScript plugin refuses:
 * `<T extends X>() => …` in a `.tsx` file, a function type inside JSX braces,
 * an interface that starts with `<T>(…)`, a decorator after a type without
 * `;`, and a value named like a type the file imports. It also completes two
 * nodes: the parameters of `async <T>(id: T) => …`, that were left out, and an
 * exported class, that started after its decorators.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function typeScriptSyntax(Parser: any): any {
  return class extends Parser {
    /** The names of the import being read, until its kind is known. */
    importedNames?: DeclareName[];
    /** The parameters of the function being read, when they come first. */
    parametersRead?: AcornNode[];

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
      this.expect(tt.braceR);
      return members;
    }

    parseImportSpecifier(): AcornNode {
      return this.importRead(() => super.parseImportSpecifier());
    }

    parseImportDefaultSpecifier(): AcornNode {
      return this.importRead(() => super.parseImportDefaultSpecifier());
    }

    parseImportNamespaceSpecifier(): AcornNode {
      return this.importRead(() => super.parseImportNamespaceSpecifier());
    }

    /** A type that is imported leaves its name free for a value. */
    importRead(readSpecifier: () => AcornNode): AcornNode {
      const names: DeclareName[] = [];
      this.importedNames = names;
      let specifier: AcornNode;
      try {
        specifier = readSpecifier();
      } finally {
        this.importedNames = undefined;
      }
      const isType =
        this.importOrExportOuterKind === 'type' ||
        (specifier as { importKind?: string }).importKind === 'type';
      for (const name of names) {
        if (isType) this.currentScope().exportOnlyBindings.push(name[0]);
        else this.declareName(...name);
      }
      return specifier;
    }

    declareName(...name: DeclareName): void {
      if (this.importedNames) this.importedNames.push(name);
      else super.declareName(...name);
    }
  };
}
