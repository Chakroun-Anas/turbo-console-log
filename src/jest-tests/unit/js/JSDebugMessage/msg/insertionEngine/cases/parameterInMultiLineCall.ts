import { InsertionEngineCase } from './types';

// A parameter read inside a statement over several lines is printed before the
// statement, as any other variable: inside, the log breaks the file.
const saveOrder = [
  'export function saveOrder(url: string, id: string, params: Params) {',
  "  logger.info('saving', {",
  '    orderId: id,',
  '  });',
  '  Object.keys(params).forEach((key) => {',
  '    track(key);',
  '  });',
  '  fetch(url, {',
  "    method: 'POST',",
  '  });',
  '  track(id);',
  '  const {',
  '    [id]: closed,',
  '  } = params;',
  '}',
];

export const parameterInMultiLineCallCases: InsertionEngineCase[] = [
  {
    name: 'parameter in a multi-line call: value of an object argument',
    fileExtension: '.ts',
    lines: saveOrder,
    selectionLine: 2,
    variableName: 'id',
    expectedLine: 1,
  },
  {
    name: 'parameter in a multi-line call: read before the callback starts',
    fileExtension: '.ts',
    lines: saveOrder,
    selectionLine: 4,
    variableName: 'params',
    expectedLine: 4,
  },
  {
    name: 'parameter in a multi-line call: first argument',
    fileExtension: '.ts',
    lines: saveOrder,
    selectionLine: 7,
    variableName: 'url',
    expectedLine: 7,
  },
  {
    name: 'parameter in a one-line call: printed after it, as before',
    fileExtension: '.ts',
    lines: saveOrder,
    selectionLine: 10,
    variableName: 'id',
    expectedLine: 11,
  },
  {
    name: 'parameter used as the key of a multi-line destructuring',
    fileExtension: '.ts',
    lines: saveOrder,
    selectionLine: 12,
    variableName: 'id',
    expectedLine: 11,
  },
];
