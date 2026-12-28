import type { PythonInsertionCase } from './types';

/** A method under `code`, that has to keep its class and its name. */
function methodUnder(name: string, code: string): PythonInsertionCase {
  const lines = [
    'class Loader:',
    ...code.split('\n').map((line) => (line ? `    ${line}` : line)),
    '',
    '    def load(self, path):',
    '        rows = read(path)',
    '        return rows',
    '',
  ];
  return {
    name: `the names of the label survive ${name}`,
    code: lines.join('\n'),
    line: lines.length - 2,
    selectedVar: 'rows',
    selectionColumn: 8,
    logLine: lines.length - 1,
    log: '        print("🚀 ~ Loader ~ load ~ rows:", rows)',
  };
}

const inFunction = `async def run(pool, urls):
    async with pool.open(1) as (reader, writer):
        first = await reader.read(urls)
        writer.close()
    with patch("a") as get, patch("b") as (
        left,
        right,
    ):
        both = left + right
    return both
`;

const settings = `def read_settings(path):
    try:
        text = path.read_text()
    except OSError, ValueError, KeyError:
        text = path.name
    size = len(text)
    return size
`;

/** Syntax that the parser has no rule for. */
const newerSyntaxCases: PythonInsertionCase[] = [
  methodUnder(
    'a `with` that gives several names',
    'def open(self):\n    with connect() as (host, port):\n        if host is None:\n            return port\n        self.host = host',
  ),
  methodUnder(
    'an `except` with a list of errors',
    'def open(self):\n    try:\n        connect()\n    except OSError, ValueError, KeyError:\n        return None\n    except Exception:\n        return 1\n    finally:\n        close()',
  ),
  methodUnder(
    'the default of a type parameter',
    'def first[T: dict[str, int] = dict[str, int], U = T](self, x: T) -> U:\n    return x[0]\n\nclass Rows[**P = [int], *Ts = *tuple[int]]:\n    size = 0',
  ),
  methodUnder(
    'an unpacked type',
    'def call(self, target: Callable[[*Ts], None], *args: *Ts):\n    target(*args)',
  ),
  methodUnder(
    'a name given inside a pattern',
    'def check(self, node):\n    match node:\n        case Call(func=Name() as result, args=[]):\n            return result',
  ),
  methodUnder(
    'empty brackets in patterns',
    'def check(self, node):\n    match node:\n        case ():\n            return 1\n        case [] | ({},):\n            return 2\n        case _:\n            return 3',
  ),
  methodUnder(
    'a star in the names of a comprehension',
    'def names(self, rows):\n    if rows:\n        return [name for name, *_ in rows if name]\n    return {last for *_, last in rows}',
  ),
  methodUnder(
    'a raw f-string with escaped braces',
    'pattern = (\n    rf"\\{{\\{{-?(?P<path>(?:{STEP})+)-?\\}}\\}}"\n)',
  ),
  methodUnder(
    'hundreds of commented fields',
    Array.from({ length: 700 }, (_, i) => `# Field ${i}.\nf${i}: int`).join(
      '\n',
    ),
  ),
  {
    name: 'a name given by `as (a, b)` is logged in the block',
    code: inFunction,
    line: 2,
    selectedVar: 'reader',
    logLine: 3,
    log: '        print("🚀 ~ run ~ reader:", reader)',
  },
  {
    name: 'a value of the header of `as (a, b)` is logged in the block',
    code: inFunction,
    line: 2,
    selectedVar: 'pool',
    logLine: 3,
    log: '        print("🚀 ~ run ~ pool:", pool)',
  },
  {
    name: 'a header over several lines does not get the log in its brackets',
    code: inFunction,
    line: 6,
    selectedVar: 'left',
    logLine: 9,
    log: '        print("🚀 ~ run ~ left:", left)',
  },
  {
    name: 'code in the block of `as (a, b)` is logged after its statement',
    code: inFunction,
    line: 3,
    selectedVar: 'first',
    logLine: 4,
    log: '        print("🚀 ~ run ~ first:", first)',
  },
  {
    name: 'code after `except A, B, C` is logged after its statement',
    code: settings,
    line: 6,
    selectedVar: 'size',
    logLine: 7,
    log: '    print("🚀 ~ read_settings ~ size:", size)',
  },
  {
    name: 'a call over several lines after a typed name with a dot',
    code: `def connect(pool):
    with server() as (port, _), pool(1) as worker:
        client: socket.socket = worker.submit(
            create,
            port,
        )
    return client
`,
    line: 3,
    selectedVar: 'worker',
    logLine: 7,
    log: '        print("🚀 ~ connect ~ worker:", worker)',
  },
  {
    name: 'a type alias over several lines',
    code: `type Handler[*Ts] = dict[
    Signal[*Ts] | str,
    list[int],
]
`,
    line: 2,
    selectedVar: 'Signal',
    logLine: 5,
    log: 'print("🚀 ~ Signal:", Signal)',
  },
];

export default newerSyntaxCases;
