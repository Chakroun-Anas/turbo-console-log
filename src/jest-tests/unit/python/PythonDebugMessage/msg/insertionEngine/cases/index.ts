import annotatedVariableCases from './annotatedVariable';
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
];

export default cases;
