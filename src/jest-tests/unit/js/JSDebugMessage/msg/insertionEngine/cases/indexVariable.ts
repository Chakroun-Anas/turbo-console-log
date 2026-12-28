import { InsertionEngineCase } from './types';

// `key` in `groups[key]` is a variable, not a property of `groups`.
const groupById = [
  'export function groupById(orders: Order[], key: string) {',
  '  const id = nextId();',
  '  const groups = {};',
  '  groups[id] = {',
  '    total: 1,',
  '  };',
  '  cycles.current[id] = 1;',
  '  return groups[key];',
  '}',
];

const badge = [
  'export function Badge({ order }: Props) {',
  '  const status = order.status;',
  '  return (',
  '    <span>',
  '      {labels[status]}',
  '    </span>',
  '  );',
  '}',
];

export const indexVariableCases: InsertionEngineCase[] = [
  {
    name: 'index variable: in a return, printed before it',
    fileExtension: '.ts',
    lines: groupById,
    selectionLine: 7,
    variableName: 'key',
    expectedLine: 7,
  },
  {
    name: 'index variable: of a multi-line assignment, printed outside the object',
    fileExtension: '.ts',
    lines: groupById,
    selectionLine: 3,
    variableName: 'id',
    expectedLine: 3,
  },
  {
    name: 'index variable: in JSX, printed before the return',
    fileExtension: '.tsx',
    lines: badge,
    selectionLine: 4,
    variableName: 'status',
    expectedLine: 2,
  },
  {
    name: 'index variable: at the end of a chain, printed alone',
    fileExtension: '.ts',
    lines: groupById,
    selectionLine: 6,
    variableName: 'id',
    expectedLine: 7,
  },
];
