import type { PythonInsertionCase } from './types';

/** The label prints the selected text, character by character. */
const labelTextCases: PythonInsertionCase[] = [
  {
    name: 'the label shows the escapes of the selected text',
    code: `text = "\\n".join(lines)\nsave(text)`,
    line: 1,
    selectedVar: `"\\n".join(lines)`,
    logLine: 2,
    log: `print('🚀 ~ "\\\\n".join(lines):', "\\n".join(lines))`,
  },
  {
    name: 'a selection with both quotes does not end the label',
    code: `answer = post("/items/", content='{"key": 1}')\ncheck(answer)`,
    line: 1,
    selectedVar: `post("/items/", content='{"key": 1}')`,
    logLine: 2,
    log: `print("🚀 ~ post(\\"/items/\\", content='{\\"key\\": 1}'):", post("/items/", content='{"key": 1}'))`,
  },
  {
    name: 'a selection with both quotes does not end the label between single quotes',
    code: `ok = value.endswith('"') or value == "'"\ncheck(ok)`,
    line: 1,
    selectedVar: `value.endswith('"') or value == "'"`,
    settings: { quote: "'" },
    logLine: 2,
    log: `print('🚀 ~ value.endswith(\\'"\\') or value == "\\'":', value.endswith('"') or value == "'")`,
  },
  {
    name: 'the label leaves out a class and a function that are only on the same line',
    code: `class Empty: pass; size = 1\ncount = len(rows); check(count)`,
    line: 2,
    selectedVar: 'count',
    selectionColumn: 0,
    logLine: 3,
    log: 'print("🚀 ~ count:", count)',
  },
  {
    name: 'a selection over several lines has its label on one',
    code: `total = sum(\n    prices,\n    tax,\n)\nsave(total)`,
    line: 1,
    selectedVar: `sum(\n    prices,\n    tax,\n)`,
    logLine: 5,
    log: `print("🚀 ~ sum( prices, tax, ):", sum(\n    prices,\n    tax,\n))`,
  },
];

export default labelTextCases;
