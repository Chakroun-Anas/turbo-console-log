import elseifCases from './elseif';
import labelCases from './label';
import modernSyntaxCases from './modernSyntax';
import multiLineStatementCases from './multiLineStatement';
import oneLineBlockCases from './oneLineBlock';
import openedFunctionCases from './openedFunction';
import pageCases from './page';
import parameterCases from './parameter';
import printCases from './print';
import propertyNameCases from './propertyName';
import withoutBracesCases from './withoutBraces';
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
  ...modernSyntaxCases,
  ...pageCases,
  ...withoutBracesCases,
];

export default cases;
