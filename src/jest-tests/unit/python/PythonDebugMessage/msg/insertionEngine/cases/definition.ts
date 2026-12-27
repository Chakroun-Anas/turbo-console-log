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
];

export default definitionCases;
