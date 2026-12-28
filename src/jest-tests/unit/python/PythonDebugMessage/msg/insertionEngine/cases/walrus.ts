import type { PythonInsertionCase } from './types';

const media = `def play(url, tuner):
    if tuner:
        start(tuner)
    elif url and (
        (parsed := parse(url)).is_absolute() and parsed.host
    ):
        stream(parsed)
    else:
        stop()
`;

const channel = `def channel(entry):
    if (
        isinstance(key := entry.get("key"), str)
        and key
    ):
        return key
    return None
`;

const guard = `def first(rows):
    if rows is None or (row := rows.first()) is None or not row.ready:
        return None
    return row
`;

const matcher = `def matcher(lines):
    if not (match := find(lines)):
        return None
    elif match.lastindex and lines:
        return match[1]
    return match
`;

const optional = `def load(path):
    text = path and (content := read(path))
    return text
`;

const measure = `def measure(rows):
    while rows and (row := rows.pop()):
        save(row)
    if (size := len(rows)): save(size.value)
`;

const summary = `def summary(coordinator):
    return {
        "data": str(data) if (data := coordinator.data) else None,
    }
`;

/** A name that `:=` creates in the middle of a statement has no value before it. */
const walrusCases: PythonInsertionCase[] = [
  {
    name: 'a name created by an elif over several lines is logged in its block',
    code: media,
    line: 5,
    selectedVar: 'parsed',
    selectionColumn: 49,
    logLine: 7,
    log: '        print("🚀 ~ play ~ parsed:", parsed)',
  },
  {
    name: 'a property of a name created by an elif is logged in its block',
    code: media,
    line: 5,
    selectedVar: 'host',
    logLine: 7,
    log: '        print("🚀 ~ play ~ parsed.host:", parsed.host)',
  },
  {
    name: 'what an elif reads before it creates a name is logged before the if',
    code: media,
    line: 4,
    selectedVar: 'url',
    logLine: 2,
    log: '    print("🚀 ~ play ~ url:", url)',
  },
  {
    name: 'a name created by an if over several lines is logged in its block',
    code: channel,
    line: 4,
    selectedVar: 'key',
    logLine: 6,
    log: '        print("🚀 ~ channel ~ key:", key)',
  },
  {
    name: 'a call that creates a name is logged in the block',
    code: channel,
    line: 3,
    selectedVar: 'isinstance(key := entry.get("key"), str)',
    logLine: 6,
    log: `        print('🚀 ~ channel ~ isinstance(key := entry.get("key"), str):', isinstance(key := entry.get("key"), str))`,
  },
  {
    name: 'a name that the block may not have is logged after an if that leaves',
    code: guard,
    line: 2,
    selectedVar: 'row',
    logLine: 4,
    log: '    print("🚀 ~ first ~ row:", row)',
  },
  {
    name: 'a name created by the condition before is logged in the block that reads it',
    code: matcher,
    line: 4,
    selectedVar: 'lastindex',
    logLine: 5,
    log: '        print("🚀 ~ matcher ~ match.lastindex:", match.lastindex)',
  },
  {
    name: 'a name created by a while is logged in its block',
    code: measure,
    line: 2,
    selectedVar: 'row',
    logLine: 3,
    log: '        print("🚀 ~ measure ~ row:", row)',
  },
  {
    name: 'a value that reads a name created by a one-line if is logged in it',
    code: measure,
    line: 4,
    selectedVar: 'value',
    expected: measure.replace(
      ' save(size.value)',
      `
        save(size.value)
        print("🚀 ~ measure ~ size.value:", size.value)`,
    ),
  },
  {
    name: 'a call that reads a name created by a return is logged after the value',
    code: summary,
    line: 3,
    selectedVar: 'str(data)',
    expected: `def summary(coordinator):
    result = {
        "data": str(data) if (data := coordinator.data) else None,
    }
    print("🚀 ~ summary ~ str(data):", str(data))
    return result
`,
  },
  {
    name: 'a value read next to a name that may not be created is still logged',
    code: optional,
    line: 2,
    selectedVar: 'path',
    logLine: 3,
    log: '    print("🚀 ~ load ~ path:", path)',
  },
  {
    name: 'a name created next to `is not` always has a value',
    code: 'assert (entry := find(1)) is not None\n',
    line: 1,
    selectedVar: 'entry',
    logLine: 2,
    log: 'print("🚀 ~ entry:", entry)',
  },
  {
    name: 'a name created next to `not in` always has a value',
    code: 'known = (entry := find(1)) not in entries\n',
    line: 1,
    selectedVar: 'entry',
    logLine: 2,
    log: 'print("🚀 ~ entry:", entry)',
  },
];

export default walrusCases;
