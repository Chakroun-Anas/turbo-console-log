import annotatedVariableCases from './annotatedVariable';
import headerCases from './header';
import labelTextCases from './labelText';
import newerSyntaxCases from './newerSyntax';
import walrusCases from './walrus';
import statementGroupCases from './statementGroup';
import definitionCases from './definition';
import oneLineBlockCases from './oneLineBlock';
import propertyNameCases from './propertyName';
import raiseCases from './raise';
import returnedWalrusCases from './returnedWalrus';
import topOfBodyCases from './topOfBody';
import type { PythonInsertionCase } from './types';

const cases: PythonInsertionCase[] = [
  ...propertyNameCases,
  ...raiseCases,
  ...annotatedVariableCases,
  ...topOfBodyCases,
  ...newerSyntaxCases,
  ...walrusCases,
  ...statementGroupCases,
  ...definitionCases,
  ...oneLineBlockCases,
  ...headerCases,
  ...labelTextCases,
  ...returnedWalrusCases,
];

export default cases;
