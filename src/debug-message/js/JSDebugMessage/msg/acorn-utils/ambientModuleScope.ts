/** Scope flag the TypeScript plugin gives to `global`, `module` and `namespace` bodies. */
const TS_MODULE_SCOPE = 1024;
/** Acorn flags of the scopes a `var` stops at: program, function, class static block. */
const VAR_SCOPE = 1 | 2 | 256;

type Scope = { flags: number };

/**
 * Parser plugin that keeps the names of a `declare global`, `declare module` or
 * `namespace` body inside that body. The TypeScript plugin lets a `var` written
 * there reach the file's own scope, so `declare global { var prisma }` followed
 * by `const prisma` was refused as a duplicate, although TypeScript accepts it.
 * Real duplicates are still refused, in the file and in the body.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ambientModuleScope(Parser: any): any {
  return class extends Parser {
    declareName(name: string, bindingType: number, pos: number): void {
      const outerScopes: Scope[] = this.scopeStack;
      const moduleIndex = enclosingModuleIndex(outerScopes);
      if (moduleIndex === -1) {
        super.declareName(name, bindingType, pos);
        return;
      }
      this.scopeStack = outerScopes.slice(moduleIndex);
      try {
        super.declareName(name, bindingType, pos);
      } finally {
        this.scopeStack = outerScopes;
      }
    }

    checkLocalExport(id: { name: string }): void {
      // The check only knows the file's own names, not those of the body.
      if (enclosingModuleIndex(this.scopeStack) === -1) {
        super.checkLocalExport(id);
      }
    }
  };
}

/** Index of the module body the current scope hoists to, -1 when there is none. */
function enclosingModuleIndex(scopes: Scope[]): number {
  for (let index = scopes.length - 1; index >= 0; index--) {
    if (scopes[index].flags === TS_MODULE_SCOPE) {
      return index;
    }
    if (scopes[index].flags & VAR_SCOPE) {
      return -1;
    }
  }
  return -1;
}
