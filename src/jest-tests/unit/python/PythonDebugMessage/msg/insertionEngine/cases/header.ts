import type { PythonInsertionCase } from './types';

const sameContent = `def same_content(left, right):
    with (
        open(left) as first,
        open(right) as second,
    ):
        return first.read() == second.read()`;

const readNumber = `def read_number(text):
    try:
        return int(text)
    except (
        TypeError,
        ValueError,
    ) as error:
        return error`;

/** What a header over several lines gives a value to is logged in its block. */
const headerCases: PythonInsertionCase[] = [
  {
    name: 'the first file of a with in parentheses is logged in its body',
    code: sameContent,
    line: 3,
    selectedVar: 'first',
    logLine: 6,
    log: '        print("🚀 ~ same_content ~ first:", first)',
  },
  {
    name: 'the last file of a with in parentheses is logged in its body',
    code: sameContent,
    line: 4,
    selectedVar: 'second',
    logLine: 6,
    log: '        print("🚀 ~ same_content ~ second:", second)',
  },
  {
    name: 'the exception of an except over several lines is logged in its body',
    code: readNumber,
    line: 7,
    selectedVar: 'error',
    logLine: 8,
    log: '        print("🚀 ~ read_number ~ error:", error)',
  },
  {
    name: 'the target of a for over several lines is logged in its body',
    code: `for (
    key,
    value,
) in rows:
    save(key, value)`,
    line: 3,
    selectedVar: 'value',
    logLine: 5,
    log: '    print("🚀 ~ value:", value)',
  },
  {
    name: 'a pattern over several lines is logged in the body of its case',
    code: `match point:
    case (
        left,
        top,
    ):
        draw(left, top)
    case _:
        pass`,
    line: 3,
    selectedVar: 'left',
    logLine: 6,
    log: '        print("🚀 ~ left:", left)',
  },
  {
    name: 'a default read from the class is logged out of the method',
    code: `class Box:
    config = Config()
    def grow(
        self,
        by=config.size,
    ):
        return by
    def reset(self):
        pass`,
    line: 5,
    selectedVar: 'config.size',
    logLine: 8,
    log: '    print("🚀 ~ Box ~ grow ~ config.size:", config.size)',
  },
  {
    name: 'a list read by a comprehension is still logged',
    code: `names = [user['name'] for user in users if user['active']]
print(names)`,
    line: 1,
    selectedVar: 'users',
    logLine: 2,
    log: 'print("🚀 ~ users:", users)',
  },
  {
    name: 'a value read by a lambda is still logged',
    code: `total = lambda price, rate=tax: price * rate * count
print(total)`,
    line: 1,
    selectedVar: 'tax',
    logLine: 2,
    log: 'print("🚀 ~ tax:", tax)',
  },
  {
    name: 'a list with the name of the item of its comprehension is still logged',
    code: `row = [row.id for row in row]`,
    line: 1,
    selectedVar: 'row',
    selectionColumn: 25,
    logLine: 2,
    log: 'print("🚀 ~ row:", row)',
  },
];

export default headerCases;
