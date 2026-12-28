import type { PythonInsertionCase } from './types';

const inLoop = `def show(paths):
    for path in paths:
        if not path:
            print(f"{path}: empty"); continue
        size = measure(path); total = size + 1; return total
    paths = sorted(paths); return paths
`;

const guarded = `for name, user in rows:
    if user: send(user.name)
    if name != "_": names[int(name)] = user
    if name != "_": send(user)
`;

/** Statements that `;` puts on the same line, or the ones of a one-line block. */
const statementGroupCases: PythonInsertionCase[] = [
  {
    name: 'a value read before a `continue` on its line is logged before the line',
    code: inLoop,
    line: 4,
    selectedVar: 'path',
    logLine: 4,
    log: '            print("🚀 ~ show ~ path:", path)',
  },
  {
    name: 'a value read before a `return` on its line is logged before the line',
    code: inLoop,
    line: 6,
    selectedVar: 'paths',
    selectionColumn: 19,
    logLine: 6,
    log: '    print("🚀 ~ show ~ paths:", paths)',
  },
  {
    name: 'a value written before a `return` on its line is logged between them',
    code: inLoop,
    line: 6,
    selectedVar: 'paths',
    selectionColumn: 4,
    expected: inLoop.replace(
      '; return paths',
      '\n    print("🚀 ~ show ~ paths:", paths)\n    return paths',
    ),
  },
  {
    name: 'a value returned on the line that writes it is logged between them',
    code: inLoop,
    line: 5,
    selectedVar: 'total',
    selectionColumn: 55,
    expected: inLoop.replace(
      '; return total',
      '\n        print("🚀 ~ show ~ total:", total)\n        return total',
    ),
  },
  {
    name: 'a value written in the middle of the line is logged right after it',
    code: inLoop,
    line: 5,
    selectedVar: 'size',
    expected: inLoop.replace(
      '; total =',
      '\n        print("🚀 ~ show ~ size:", size)\n        total =',
    ),
  },
  {
    name: 'a value that the condition of a one-line if protects is logged in it',
    code: guarded,
    line: 2,
    selectedVar: 'name',
    selectionColumn: 23,
    expected: guarded.replace(
      ': send(user.name)',
      ':\n        send(user.name)\n        print("🚀 ~ user.name:", user.name)',
    ),
  },
  {
    name: 'a call in a one-line if only runs when the condition is true',
    code: guarded,
    line: 3,
    selectedVar: 'int(name)',
    expected: guarded.replace(
      ': names[int(name)] = user',
      ':\n        names[int(name)] = user\n        print("🚀 ~ int(name):", int(name))',
    ),
  },
  {
    name: 'a variable read in a one-line if is logged before it',
    code: guarded,
    line: 4,
    selectedVar: 'user',
    logLine: 4,
    log: '    print("🚀 ~ user:", user)',
  },
];

export default statementGroupCases;
