import annotatedVariableCases from './annotatedVariable';
import headerCases from './header';
import oneLineBlockCases from './oneLineBlock';
import propertyNameCases from './propertyName';
import raiseCases from './raise';
import topOfBodyCases from './topOfBody';
import type { PythonInsertionCase } from './types';

const cases: PythonInsertionCase[] = [
  ...propertyNameCases,
  ...raiseCases,
  ...annotatedVariableCases,
  ...topOfBodyCases,
  ...oneLineBlockCases,
  ...headerCases,
];

export default cases;
