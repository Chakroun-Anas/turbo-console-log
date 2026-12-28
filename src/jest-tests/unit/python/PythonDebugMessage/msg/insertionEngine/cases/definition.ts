import type { PythonInsertionCase } from './types';

const handlers = `def handlers(actions):
    for action in actions:
        async def handler(data, action=action):
            return await run(action, data)

        register(handler)
`;

const oneLine = `scale = 2
def grow(size, scale=scale): return size * scale
grow(1)
`;

const generic = `def first[T: Base[int]](rows: T) -> T:
    """The first row."""
    return rows[0]
`;

const stub = `if checking:
    def cached[T: Base](rows: T) -> T:
        """Stub."""

run()
`;

const store = `match target:
    case Kind.PUBLIC | Kind.shared.PRIVATE:
        save(target)
    case Call(func=node.name):
        call(target)
`;

const classVariables = `limit = 10


class Page:
    size = 3
    first, (last, *rest) = bounds
    from settings import theme as style

    class Kind:
        pass

    def read(self, start=size, end=limit):
        return start

    @cached
    @checked
    async def load(
        self,
        size,
        kind: Kind = Kind.main,
        order=sort(last),
    ) -> Kind:
        return kind

    if limit:
        def size(self, name=size): return name

    def show(self, look=style):
        def later(count=size):
            return count
        return later

    class Row(Base, metaclass=rest):
        pass
`;

/** What the line of a definition or of a `case` reads. */
const definitionCases: PythonInsertionCase[] = [
  {
    name: 'a default with the name of its parameter is logged out of the function',
    code: handlers,
    line: 3,
    selectedVar: 'action',
    selectionColumn: 39,
    logLine: 5,
    log: '        print("🚀 ~ handler ~ action:", action)',
  },
  {
    name: 'the parameter before a default of its name is logged in the function',
    code: handlers,
    line: 3,
    selectedVar: 'action',
    selectionColumn: 32,
    logLine: 4,
    log: '            print("🚀 ~ handler ~ action:", action)',
  },
  {
    name: 'a default with the name of its parameter in a one-line function',
    code: oneLine,
    line: 2,
    selectedVar: 'scale',
    selectionColumn: 21,
    logLine: 3,
    log: 'print("🚀 ~ grow ~ scale:", scale)',
  },
  {
    name: 'the type that a type parameter extends is logged out of the function',
    code: generic,
    line: 1,
    selectedVar: 'Base[int]',
    logLine: 4,
    log: 'print("🚀 ~ first ~ Base[int]:", Base[int])',
  },
  {
    name: 'a log under a function with only a docstring is out of it',
    code: stub,
    line: 2,
    selectedVar: 'Base',
    logLine: 4,
    log: '    print("🚀 ~ cached ~ Base:", Base)',
  },
  {
    name: 'a value of an enum in a pattern is logged with the enum',
    code: store,
    line: 2,
    selectedVar: 'PUBLIC',
    logLine: 3,
    log: '        print("🚀 ~ Kind.PUBLIC:", Kind.PUBLIC)',
  },
  {
    name: 'a property in the middle of a pattern is logged with its object',
    code: store,
    line: 2,
    selectedVar: 'shared',
    logLine: 3,
    log: '        print("🚀 ~ Kind.shared:", Kind.shared)',
  },
  {
    name: 'a property compared by a pattern of a call is logged with its object',
    code: store,
    line: 4,
    selectedVar: 'name',
    logLine: 5,
    log: '        print("🚀 ~ node.name:", node.name)',
  },
  {
    name: 'a default that reads a class variable is logged under the method',
    code: classVariables,
    line: 12,
    selectedVar: 'size',
    logLine: 14,
    log: '    print("🚀 ~ Page ~ read ~ size:", size)',
  },
  {
    name: 'a default that reads a variable of the file is logged in the method',
    code: classVariables,
    line: 12,
    selectedVar: 'limit',
    logLine: 13,
    log: '        print("🚀 ~ Page ~ read ~ limit:", limit)',
  },
  {
    name: 'a parameter whose default reads a class variable is logged in the method',
    code: classVariables,
    line: 12,
    selectedVar: 'start',
    logLine: 13,
    log: '        print("🚀 ~ Page ~ read ~ start:", start)',
  },
  {
    name: 'a parameter with the name of a class variable is logged in the method',
    code: classVariables,
    line: 19,
    selectedVar: 'size',
    logLine: 23,
    log: '        print("🚀 ~ Page ~ load ~ size:", size)',
  },
  {
    name: 'a type that is in the class is logged under the method',
    code: classVariables,
    line: 20,
    selectedVar: 'Kind',
    selectionColumn: 14,
    logLine: 24,
    log: '    print("🚀 ~ Page ~ load ~ Kind:", Kind)',
  },
  {
    name: 'a call with a class variable is logged under the method',
    code: classVariables,
    line: 21,
    selectedVar: 'sort(last)',
    logLine: 24,
    log: '    print("🚀 ~ Page ~ load ~ sort(last):", sort(last))',
  },
  {
    name: 'a returned type that is in the class is logged under the method',
    code: classVariables,
    line: 22,
    selectedVar: 'Kind',
    logLine: 24,
    log: '    print("🚀 ~ Page ~ load ~ Kind:", Kind)',
  },
  {
    name: 'a default with the name of its method is logged above it',
    code: classVariables,
    line: 26,
    selectedVar: 'size',
    selectionColumn: 28,
    logLine: 26,
    log: '        print("🚀 ~ Page ~ size ~ size:", size)',
  },
  {
    name: 'a default that reads a name imported in the class',
    code: classVariables,
    line: 28,
    selectedVar: 'style',
    logLine: 32,
    log: '    print("🚀 ~ Page ~ show ~ style:", style)',
  },
  {
    name: 'a class variable is not read by a function in a method',
    code: classVariables,
    line: 29,
    selectedVar: 'size',
    logLine: 30,
    log: '            print("🚀 ~ Page ~ later ~ size:", size)',
  },
  {
    name: 'a class variable in the header of a class is logged under that class',
    code: classVariables,
    line: 33,
    selectedVar: 'rest',
    logLine: 35,
    log: '    print("🚀 ~ Row ~ rest:", rest)',
  },
];

export default definitionCases;
