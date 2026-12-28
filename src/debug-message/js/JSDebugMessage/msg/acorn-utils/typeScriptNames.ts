import type { AcornNode } from './types';

type DeclareName = [name: string, bindingType: number, pos: number];

/** The kind that the TypeScript plugin gives to the name of a namespace. */
const NAMESPACE = 8;

/**
 * Parser plugin for the names that TypeScript lets a file declare twice, once
 * for a type and once for a value: the ones it imports, and the ones of its
 * namespaces. It also lets a file export its enums in a list.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function typeScriptNames(Parser: any): any {
  return class extends Parser {
    /** The names of the import being read, until its kind is known. */
    importedNames?: DeclareName[];
    /** The imported names that may be the ones of types. */
    maybeTypes?: Set<string>;

    tsParseEnumDeclaration(...options: unknown[]): AcornNode {
      const declaration = super.tsParseEnumDeclaration(...options);
      this.declareExported(declaration.id.name);
      return declaration;
    }

    /** Lets the file export the name, and declare a value with it too. */
    declareExported(name: string): void {
      this.currentScope().exportOnlyBindings.push(name);
      if (this.scopeStack.length === 1) delete this.undefinedExports[name];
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
        if (isType) {
          this.declareExported(name[0]);
        } else {
          this.declareName(...name);
          (this.maybeTypes ??= new Set()).add(name[0]);
        }
      }
      return specifier;
    }

    declareName(...declared: DeclareName): void {
      const [name, bindingType] = declared;
      if (this.importedNames) {
        this.importedNames.push(declared);
      } else if (bindingType === NAMESPACE) {
        this.declareExported(name);
      } else if (this.scopeStack.length > 1 || !this.maybeTypes?.delete(name)) {
        super.declareName(...declared);
      }
    }
  };
}
