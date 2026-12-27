import type { SyntaxNode } from '@lezer/common';
import { isWalrus } from '../oneLineBlock/boundNames';
import type { PythonProgram } from './types';

/** Convert a 0-based line number to its character offset in the source. */
export function lineToOffset(program: PythonProgram, line: number): number {
  return program.lineOffsets[Math.min(line, program.lineOffsets.length - 1)];
}

/** Convert a character offset to a 0-based line number. */
export function offsetToLine(program: PythonProgram, offset: number): number {
  let lo = 0;
  let hi = program.lineOffsets.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (program.lineOffsets[mid] <= offset) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/**
 * Resolve the innermost node that covers the given 0-based line.
 *
 * Resolves from the first non-whitespace character of the line rather than
 * column 0. Column 0 of an indented line (e.g. a class method's `def`) lands in
 * the leading indentation, which belongs to the enclosing container's body and
 * sits *before* the statement node starts — so `tree.resolve` would return the
 * outer container and ancestor walks would miss the real statement (e.g. drop a
 * method's name from the enclosing context). Mirrors `findStatementAtLine`.
 */
export function resolveNodeAtLine(
  program: PythonProgram,
  line: number,
): SyntaxNode {
  const rawOffset = lineToOffset(program, line);
  const lineText = program.lines[line] ?? '';
  const firstNonWS = lineText.search(/\S/);
  const offset = firstNonWS >= 0 ? rawOffset + firstNonWS : rawOffset;
  return program.tree.resolve(offset, 1);
}

/**
 * Walk up from `node` until the predicate matches, or return null.
 */
export function findAncestor(
  node: SyntaxNode,
  predicate: (n: SyntaxNode) => boolean,
): SyntaxNode | null {
  let current: SyntaxNode | null = node;
  while (current) {
    if (predicate(current)) return current;
    current = current.parent;
  }
  return null;
}

/**
 * Find the first child of `node` with the given type name.
 */
export function findChild(
  node: SyntaxNode,
  typeName: string,
): SyntaxNode | null {
  let child = node.firstChild;
  while (child) {
    if (child.type.name === typeName) return child;
    child = child.nextSibling;
  }
  return null;
}

/**
 * Collect all children of `node` with the given type name.
 */
export function findChildren(node: SyntaxNode, typeName: string): SyntaxNode[] {
  const results: SyntaxNode[] = [];
  let child = node.firstChild;
  while (child) {
    if (child.type.name === typeName) results.push(child);
    child = child.nextSibling;
  }
  return results;
}

/**
 * Return the 0-based line number immediately after the statement that
 * contains selectionLine ends. Used by all assignment-type line resolvers.
 */
export function afterStatementEndLine(
  program: PythonProgram,
  selectionLine: number,
): number {
  const stmt = findStatementAtLine(program, selectionLine);
  return stmt ? offsetToLine(program, stmt.to - 1) + 1 : selectionLine + 1;
}

/**
 * First child of a suite (Body / MatchBody) that has a line of its own: not the
 * `:`, nor a comment on the line of the `:`, which belongs to the header.
 */
export function firstSuiteChild(
  program: PythonProgram,
  suite: SyntaxNode,
): SyntaxNode | null {
  const headerLine = offsetToLine(program, suite.from);
  let child = suite.firstChild;
  while (child) {
    const isInHeader =
      child.type.name === ':' ||
      (child.type.name === 'Comment' &&
        offsetToLine(program, child.from) === headerLine);
    if (!isInHeader) return child;
    child = child.nextSibling;
  }
  return null;
}

/** Whether `child`, the first statement of the suite of `owner`, documents it. */
function isDocstring(owner: SyntaxNode | null, child: SyntaxNode): boolean {
  return (
    ['FunctionDefinition', 'ClassDefinition'].includes(
      owner?.type.name ?? '',
    ) &&
    child.type.name === 'ExpressionStatement' &&
    ['String', 'ContinuedString'].includes(child.firstChild?.type.name ?? '')
  );
}

/**
 * The 0-based line where a log goes at the top of a suite: its first line, or
 * the one under the docstring, which only documents when it stays the first
 * statement (comments may be above it). Null when the suite has nothing in it.
 */
function topOfSuiteLine(
  program: PythonProgram,
  suite: SyntaxNode,
): number | null {
  const first = firstSuiteChild(program, suite);
  if (!first) return null;
  let statement: SyntaxNode | null = first;
  while (statement?.type.name === 'Comment') statement = statement.nextSibling;
  return statement && isDocstring(suite.parent, statement)
    ? offsetToLine(program, statement.to - 1) + 1
    : offsetToLine(program, first.from);
}

/**
 * The suite of the statement on `headerLine` whose top is `logLine`, or null
 * when a log on that line is not at the top of one.
 */
export function suiteWithTopAt(
  program: PythonProgram,
  headerLine: number,
  logLine: number,
): SyntaxNode | null {
  const stmt = findStatementAtLine(program, headerLine);
  const body = stmt && findChild(stmt, 'Body');
  return body &&
    offsetToLine(program, body.from) >= headerLine &&
    topOfSuiteLine(program, body) === logLine
    ? body
    : null;
}

/**
 * Within `root`, find the suite of the clause whose header is on `line`: the
 * header of `with … as x:`, `except … as e:` or `case …:` starts after the
 * suite before it and stops at the `:`. Pre-order, returns the first match.
 */
function findSuiteOfHeader(
  program: PythonProgram,
  root: SyntaxNode,
  line: number,
): SyntaxNode | null {
  const isSuite = ['Body', 'MatchBody'].includes(root.type.name);
  if (isSuite && root.firstChild?.type.name === ':') {
    // A `def` or a `class` over several lines reads its values out of its suite
    const isDefinition = /^(Function|Class)Definition$/.test(
      root.parent?.type.name ?? '',
    );
    let header = root;
    while (
      !isDefinition &&
      header.prevSibling &&
      !header.prevSibling.type.name.endsWith('Body')
    ) {
      header = header.prevSibling;
    }
    const isInHeader =
      offsetToLine(program, header.from) <= line &&
      line <= offsetToLine(program, root.from);
    if (isInHeader) return root;
  }
  let child = root.firstChild;
  while (child) {
    const found = findSuiteOfHeader(program, child, line);
    if (found) return found;
    child = child.nextSibling;
  }
  return null;
}

/**
 * Line resolver for the WanderingExpression fallback (statements matching no
 * specific checker). Beyond the plain "after the statement" default it handles:
 *  - `match` subject (selection on the `match` header line): the subject exists
 *    before evaluation, so log BEFORE the match — like an if/while condition.
 *  - a variable bound by a clause header on the selection line — `with … as`,
 *    `except … as`, a `case` pattern — log INSIDE that clause's suite, not after
 *    the whole statement (which would be out of scope / a NameError).
 *  - `raise`: nothing runs after it, so log BEFORE it, like a `return`.
 */
export function wanderingExpressionLine(
  program: PythonProgram,
  selectionLine: number,
): number {
  const stmt = findStatementAtLine(program, selectionLine);
  if (!stmt) return selectionLine + 1;

  if (stmt.type.name === 'RaiseStatement') {
    return offsetToLine(program, stmt.from);
  }

  if (
    stmt.type.name === 'MatchStatement' &&
    offsetToLine(program, stmt.from) === selectionLine
  ) {
    return offsetToLine(program, stmt.from);
  }

  const suite = findSuiteOfHeader(program, stmt, selectionLine);
  if (suite) {
    const top = topOfSuiteLine(program, suite);
    if (top !== null) return top;
  }

  return afterStatementEndLine(program, selectionLine);
}

/**
 * Return the 0-based line at the top of the given node's `Body` (a
 * `FunctionDefinition`, `ForStatement`, etc.), under the docstring if there is
 * one. Used to insert a log at the top of a function/loop body. Falls back to
 * the line after the node's header when the body is empty.
 */
export function firstBodyStatementLine(
  program: PythonProgram,
  stmt: SyntaxNode,
): number {
  const headerLine = offsetToLine(program, stmt.from);
  const body = findChild(stmt, 'Body');
  const first = body && firstSuiteChild(program, body);
  if (!body || !first) return headerLine + 1;

  // Single-line suite (e.g. `def f(x): return x`): the body sits on the header
  // line itself, so there is no separate line to insert into. Fall back to
  // after the statement rather than ABOVE the header (which would reference a
  // not-yet-in-scope name).
  if (offsetToLine(program, first.from) === offsetToLine(program, body.from)) {
    return offsetToLine(program, stmt.to - 1) + 1;
  }
  return topOfSuiteLine(program, body) ?? headerLine + 1;
}

/**
 * Returns true if the condition of an if/while statement contains a walrus
 * assignment (`:=`). Such a name is bound *during* condition
 * evaluation — like a loop variable — so a log referencing it must be inserted
 * inside the body, never before the statement (which would be a NameError). The
 * search is bounded to the condition (before the Body) so a walrus that appears
 * inside the body itself does not count.
 */
export function conditionContainsWalrus(stmt: SyntaxNode): boolean {
  const body = findChild(stmt, 'Body');
  const bound = body ? body.from : stmt.to;
  const search = (node: SyntaxNode): boolean => {
    let child = node.firstChild;
    while (child) {
      if (child.from >= bound) break;
      if (isWalrus(child)) return true;
      if (search(child)) return true;
      child = child.nextSibling;
    }
    return false;
  };
  return search(stmt);
}

/**
 * When decorators are present, Lezer nests the FunctionDefinition/ClassDefinition
 * inside a `DecoratedStatement` (children: Decorator…, FunctionDefinition). The
 * statement-level node is then the DecoratedStatement, which hides the def from
 * def/class-aware checks (e.g. function-parameter detection) and has no `Body`
 * child. Unwrap it so callers always see the underlying definition.
 */
function unwrapDecoratedStatement(node: SyntaxNode): SyntaxNode {
  if (node.type.name !== 'DecoratedStatement') return node;
  return (
    findChild(node, 'FunctionDefinition') ??
    findChild(node, 'ClassDefinition') ??
    node
  );
}

/**
 * Find the statement-level node (direct child of Script or Body) that
 * contains the given 0-based line.
 */
export function findStatementAtLine(
  program: PythonProgram,
  line: number,
): SyntaxNode | null {
  // Resolve from the first non-whitespace character to avoid landing inside
  // leading indentation, which would cause tree.resolve() to return an outer
  // container node (e.g. FunctionDefinition) instead of the inner statement.
  const rawOffset = lineToOffset(program, line);
  const lineText = program.lines[line] ?? '';
  const firstNonWS = lineText.search(/\S/);
  const offset = firstNonWS >= 0 ? rawOffset + firstNonWS : rawOffset;
  let node: SyntaxNode | null = program.tree.resolve(offset, 1);

  while (node) {
    const parentName = node.parent?.type.name;
    if (parentName === 'Script' || parentName === 'Body') {
      return unwrapDecoratedStatement(node);
    }
    node = node.parent;
  }
  return null;
}
