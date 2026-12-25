import propertyNameCases from './propertyName';
import raiseCases from './raise';
import type { PythonInsertionCase } from './types';

const cases: PythonInsertionCase[] = [...propertyNameCases, ...raiseCases];

export default cases;
