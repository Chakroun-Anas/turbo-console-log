import elseifCases from './elseif';
import labelCases from './label';
import multiLineStatementCases from './multiLineStatement';
import oneLineBlockCases from './oneLineBlock';
import openedFunctionCases from './openedFunction';
import parameterCases from './parameter';
import printCases from './print';
import propertyNameCases from './propertyName';
import type { PhpInsertionCase } from './types';

const cases: PhpInsertionCase[] = [
  ...labelCases,
  ...propertyNameCases,
  ...multiLineStatementCases,
  ...elseifCases,
  ...parameterCases,
  ...openedFunctionCases,
  ...oneLineBlockCases,
  ...printCases,
];

export default cases;
