import type { PythonInsertionCase } from './types';

const shipping = `def shipping(total, country):
    if country != "FR": fee = 15
    else: fee = 5
    if total > 100: fee = 0
    return fee
`;

const early = `def label(count):
    if count > 99: text = "99+"; return text
    if not count: return count
    return str(count)
`;

const trim = `if name: name = name.strip()
print(name)
`;

const loops = `for row in rows: print(row)
with open(path) as file: data = file.read()  # small
while chunk := next(parts): send(chunk)
for part in parts: size += len(part)
done()
`;

/** A block written on one line has no line for a log: it is opened when the log has to be in it. */
const oneLineBlockCases: PythonInsertionCase[] = [
  {
    name: 'a variable written in a one-line if is logged after its else',
    code: shipping,
    line: 2,
    selectedVar: 'fee',
    logLine: 4,
    log: '    print("🚀 ~ shipping ~ fee:", fee)',
  },
  {
    name: 'a variable written in a one-line else is logged after it',
    code: shipping,
    line: 3,
    selectedVar: 'fee',
    logLine: 4,
    log: '    print("🚀 ~ shipping ~ fee:", fee)',
  },
  {
    name: 'a variable written in a one-line if without else is logged after it',
    code: shipping,
    line: 4,
    selectedVar: 'fee',
    logLine: 5,
    log: '    print("🚀 ~ shipping ~ fee:", fee)',
  },
  {
    name: 'the condition of a one-line if is logged before it',
    code: shipping,
    line: 4,
    selectedVar: 'total',
    logLine: 4,
    log: '    print("🚀 ~ shipping ~ total:", total)',
  },
  {
    name: 'a value returned by a one-line if is logged before it',
    code: early,
    line: 3,
    selectedVar: 'count',
    selectionColumn: 25,
    logLine: 3,
    log: '    print("🚀 ~ label ~ count:", count)',
  },
  {
    name: 'the old value read by a one-line if is logged before it is replaced',
    code: trim,
    line: 1,
    selectedVar: 'name',
    selectionColumn: 16,
    logLine: 1,
    log: 'print("🚀 ~ name:", name)',
  },
  {
    name: 'the new value written by a one-line if is logged after it',
    code: trim,
    line: 1,
    selectedVar: 'name',
    selectionColumn: 9,
    logLine: 2,
    log: 'print("🚀 ~ name:", name)',
  },
  {
    name: 'a one-line if that returns is opened to log what it writes',
    code: early,
    line: 2,
    selectedVar: 'text',
    expected: `def label(count):
    if count > 99:
        text = "99+"
        print("🚀 ~ label ~ text:", text)
        return text
    if not count: return count
    return str(count)
`,
  },
  {
    name: 'the parameter of a one-line function is logged in its body',
    code: 'def double(value): return value * 2  # twice\n',
    line: 1,
    selectedVar: 'value',
    expected: `def double(value):
    print("🚀 ~ double ~ value:", value)
    return value * 2  # twice
`,
  },
  {
    name: 'a value read in a one-line method is logged in its body',
    code: `class Point:
    def left(self): return self.x
`,
    line: 2,
    selectedVar: 'x',
    expected: `class Point:
    def left(self):
        print("🚀 ~ Point ~ left ~ self.x:", self.x)
        return self.x
`,
  },
  {
    name: 'a function with only a docstring on its line keeps it first',
    code: 'def later(delay): """Not used yet."""\n',
    line: 1,
    selectedVar: 'delay',
    expected: `def later(delay):
    """Not used yet."""
    print("🚀 ~ later ~ delay:", delay)
`,
  },
  {
    name: 'the exception of a one-line except is logged in it',
    code: `def port(value):
\ttry: return int(value)
\texcept ValueError as err: report(err); return 0
`,
    line: 3,
    selectedVar: 'err',
    expected: `def port(value):
\ttry: return int(value)
\texcept ValueError as err:
\t\tprint("🚀 ~ port ~ err:", err)
\t\treport(err)
\t\treturn 0
`,
  },
  {
    name: 'the item of a one-line loop is logged in it',
    code: loops,
    line: 1,
    selectedVar: 'row',
    expected: loops.replace(
      'for row in rows: print(row)',
      'for row in rows:\n    print("🚀 ~ row:", row)\n    print(row)',
    ),
  },
  {
    name: 'the item read in a one-line loop is logged after the statement that reads it',
    code: loops,
    line: 1,
    selectedVar: 'row',
    selectionColumn: 23,
    expected: loops.replace(
      'for row in rows: print(row)',
      'for row in rows:\n    print(row)\n    print("🚀 ~ row:", row)',
    ),
  },
  {
    name: 'the name of a one-line with is logged in it',
    code: loops,
    line: 2,
    selectedVar: 'file',
    expected: loops.replace(
      'as file: data',
      'as file:\n    print("🚀 ~ file:", file)\n    data',
    ),
  },
  {
    name: 'a name given by a one-line while is logged in it',
    code: loops,
    line: 3,
    selectedVar: 'chunk',
    expected: loops.replace(
      'next(parts): send',
      'next(parts):\n    print("🚀 ~ chunk:", chunk)\n    send',
    ),
  },
  {
    name: 'a total written in a one-line loop is logged after it',
    code: loops,
    line: 4,
    selectedVar: 'size',
    logLine: 5,
    log: 'print("🚀 ~ size:", size)',
  },
];

export default oneLineBlockCases;
