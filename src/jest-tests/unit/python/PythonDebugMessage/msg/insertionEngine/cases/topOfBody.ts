import type { PythonInsertionCase } from './types';

const comments = `def read_port(value):  # from the environment
    try:
        return int(value)
    except ValueError as err:  # not a number
        return str(err)


def total(rows, path):
    # amounts are in cents
    for row in rows:  # one per line
        print(row)
    with open(path) as file:  # closed at the end
        file.read()
    while chunk := next(rows):  # until the end
        print(chunk)
    match rows:
        case [first, *rest]:  # not empty
            return first


def area(
    width,
    height,
):  # in pixels
    return width * height
`;

const docstrings = `def create_user(name, email):
    """Create a user and return it."""
    return {"name": name, "email": email}


def send(
    message,
    retries=3,
):
    """Send a message.

    Tries again when it fails.
    """

    # the queue is shared
    queue.put(message, retries)


class Hook:
    def __call__(self, event):  # called by the server
        """Do nothing by default."""

    def later(self, delay):
        delay.wait()
`;

const commentAboveDocstring = `def merge(left, right):
    # type: (Mapping, Mapping) -> Mapping
    """Merge the second one into the first."""
    left.update(right)


class Cache:
    def read(self, key):  # called often

        # the key is hashed
        # by the caller

        """Read one value.

        None when there is none.
        """
        return self.values[key]

    def drop(self, name):
        # only the name is needed
        self.values.pop(name)
        """Not a docstring."""
`;

/** Under the header, a comment on its line and the docstring stay first. */
const topOfBodyCases: PythonInsertionCase[] = [
  {
    name: 'a parameter is logged in the body under a comment after the colon',
    code: comments,
    line: 1,
    selectedVar: 'value',
    logLine: 2,
    log: '    print("🚀 ~ read_port ~ value:", value)',
  },
  {
    name: 'an exception is logged in its except under a comment after the colon',
    code: comments,
    line: 4,
    selectedVar: 'err',
    logLine: 5,
    log: '        print("🚀 ~ read_port ~ err:", err)',
  },
  {
    name: 'a comment on its own line stays under the log',
    code: comments,
    line: 8,
    selectedVar: 'rows',
    logLine: 9,
    log: '    print("🚀 ~ total ~ rows:", rows)',
  },
  {
    name: 'the item of a loop is logged in it under a comment after the colon',
    code: comments,
    line: 10,
    selectedVar: 'row',
    logLine: 11,
    log: '        print("🚀 ~ total ~ row:", row)',
  },
  {
    name: 'the name of a with is logged in it under a comment after the colon',
    code: comments,
    line: 12,
    selectedVar: 'file',
    logLine: 13,
    log: '        print("🚀 ~ total ~ file:", file)',
  },
  {
    name: 'a name given by a while is logged in it under a comment after the colon',
    code: comments,
    line: 14,
    selectedVar: 'chunk',
    logLine: 15,
    log: '        print("🚀 ~ total ~ chunk:", chunk)',
  },
  {
    name: 'a name given by a case is logged in it under a comment after the colon',
    code: comments,
    line: 17,
    selectedVar: 'first',
    logLine: 18,
    log: '            print("🚀 ~ total ~ first:", first)',
  },
  {
    name: 'a parameter on its own line is logged in the body under a comment after the colon',
    code: comments,
    line: 22,
    selectedVar: 'width',
    logLine: 25,
    log: '    print("🚀 ~ area ~ width:", width)',
  },
  {
    name: 'a parameter is logged under the docstring',
    code: docstrings,
    line: 1,
    selectedVar: 'name',
    logLine: 3,
    log: '    print("🚀 ~ create_user ~ name:", name)',
  },
  {
    name: 'a parameter is logged right under a docstring over several lines',
    code: docstrings,
    line: 7,
    selectedVar: 'message',
    logLine: 14,
    log: '    print("🚀 ~ send ~ message:", message)',
  },
  {
    name: 'a parameter is logged in a body that only has a docstring',
    code: docstrings,
    line: 20,
    selectedVar: 'event',
    logLine: 22,
    log: '        print("🚀 ~ Hook ~ __call__ ~ event:", event)',
  },
  {
    name: 'a parameter is logged under a docstring that follows a comment',
    code: commentAboveDocstring,
    line: 1,
    selectedVar: 'left',
    logLine: 4,
    log: '    print("🚀 ~ merge ~ left:", left)',
  },
  {
    name: 'a parameter is logged under a docstring that follows comments and empty lines',
    code: commentAboveDocstring,
    line: 8,
    selectedVar: 'key',
    logLine: 17,
    log: '        print("🚀 ~ Cache ~ read ~ key:", key)',
  },
  {
    name: 'a parameter is logged above a comment that no docstring follows',
    code: commentAboveDocstring,
    line: 19,
    selectedVar: 'name',
    logLine: 20,
    log: '        print("🚀 ~ Cache ~ drop ~ name:", name)',
  },
];

export default topOfBodyCases;
