import type { PythonInsertionCase } from './types';

const groupByTeam = `def group_by_team(users):
    teams: dict[str, list] = {}
    names: list[str] = [
        user["name"]
        for user in users
    ]
    return teams


class Cache:
    size: int = 0

    def __init__(self, loader):
        self.items: dict[str, int] = {}
        self.loader: Loader | None = loader
        self.ready: bool
`;

/** The colon of a type is not the one that opens a block. */
const annotatedVariableCases: PythonInsertionCase[] = [
  {
    name: 'a variable with a type is logged after its assignment',
    code: groupByTeam,
    line: 2,
    selectedVar: 'teams',
    logLine: 3,
    log: '    print("🚀 ~ group_by_team ~ teams:", teams)',
  },
  {
    name: 'a variable with a type and a value over several lines is logged after it',
    code: groupByTeam,
    line: 3,
    selectedVar: 'names',
    logLine: 7,
    log: '    print("🚀 ~ group_by_team ~ names:", names)',
  },
  {
    name: 'a property with a type is logged after its assignment',
    code: groupByTeam,
    line: 14,
    selectedVar: 'items',
    logLine: 15,
    log: '        print("🚀 ~ Cache ~ __init__ ~ self.items:", self.items)',
  },
  {
    name: 'the value given to a property with a type is logged after the assignment',
    code: groupByTeam,
    line: 15,
    selectedVar: 'loader',
    selectionColumn: 37,
    logLine: 16,
    log: '        print("🚀 ~ Cache ~ __init__ ~ loader:", loader)',
  },
];

export default annotatedVariableCases;
