import type { PythonInsertionCase } from './types';

const picture = `def picture(state):
    return (
        f"/pictures/{uuid}"
        if (uuid := state.get("uuid"))
        else None
    )  # small
`;

const loggedPicture = `def picture(state):
    result = (
        f"/pictures/{uuid}"
        if (uuid := state.get("uuid"))
        else None
    )
    print("🚀 ~ picture ~ uuid:", uuid)
    return result  # small
`;

/** A name that a returned value creates has no value before the `return`. */
const returnedWalrusCases: PythonInsertionCase[] = [
  {
    name: 'a name read in the return that creates it is logged after the value',
    code: picture,
    line: 3,
    selectedVar: 'uuid',
    expected: loggedPicture,
  },
  {
    name: 'a name created in a return is logged after the value',
    code: picture,
    line: 4,
    selectedVar: 'uuid',
    expected: loggedPicture,
  },
  {
    name: 'the name for a returned value is not one the function already has',
    code: `def total(result):
    return (count := len(result)) + 1
`,
    line: 2,
    selectedVar: 'count',
    expected: `def total(result):
    returned = (count := len(result)) + 1
    print("🚀 ~ total ~ count:", count)
    return returned
`,
  },
  {
    name: 'a one-line function is opened when its return creates the name',
    code: `def total(rows): return (count := len(rows)) + 1
`,
    line: 1,
    selectedVar: 'count',
    expected: `def total(rows):
    result = (count := len(rows)) + 1
    print("🚀 ~ total ~ count:", count)
    return result
`,
  },
  {
    name: 'a name created before the return is logged before it',
    code: `def total(rows):
    count = len(rows)
    return count + 1
`,
    line: 3,
    selectedVar: 'count',
    logLine: 3,
    log: '    print("🚀 ~ total ~ count:", count)',
  },
];

export default returnedWalrusCases;
