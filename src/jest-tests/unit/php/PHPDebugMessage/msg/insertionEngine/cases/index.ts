import elseifCases from './elseif';
import labelCases from './label';
import multiLineStatementCases from './multiLineStatement';
import openedFunctionCases from './openedFunction';
import parameterCases from './parameter';
import propertyNameCases from './propertyName';
import type { PhpInsertionCase } from './types';

const cases: PhpInsertionCase[] = [
  ...labelCases,
  ...propertyNameCases,
  ...multiLineStatementCases,
  ...elseifCases,
  ...parameterCases,
  ...openedFunctionCases,
];

export default cases;
