import classMemberCases from './classMember';
import elseifCases from './elseif';
import enclosingNameCases from './enclosingName';
import labelCases from './label';
import modernSyntaxCases from './modernSyntax';
import multiLineStatementCases from './multiLineStatement';
import oneLineBlockCases from './oneLineBlock';
import openedFunctionCases from './openedFunction';
import pageCases from './page';
import parameterCases from './parameter';
import printCases from './print';
import propertyNameCases from './propertyName';
import sharedLineCases from './sharedLine';
import withoutBracesCases from './withoutBraces';
import selectedPlaceCases from './selectedPlace';
import writtenValueCases from './writtenValue';
import type { PhpInsertionCase } from './types';

const cases: PhpInsertionCase[] = [
  ...labelCases,
  ...enclosingNameCases,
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
  ...selectedPlaceCases,
  ...writtenValueCases,
  ...classMemberCases,
  ...sharedLineCases,
];

export default cases;
