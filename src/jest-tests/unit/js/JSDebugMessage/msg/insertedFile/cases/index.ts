import { brokenByLogCases } from './brokenByLog';
import { guardedPropertyCases } from './guardedProperty';
import { logLabelCases } from './logLabel';
import { rightMomentCases } from './rightMoment';
import { unchangedCodeCases } from './unchangedCode';
import { acceptedSyntaxCases } from './acceptedSyntax';
import { propertyNamedAsResultCases } from './propertyNamedAsResult';
import { propertyNamedAsParameterCases } from './propertyNamedAsParameter';
import { parameterNamedAsFunctionCases } from './parameterNamedAsFunction';
import { flowFileCases } from './flowFile';
import { loopVariableCases } from './loopVariable';
import { besideShortArrowCases } from './besideShortArrow';
import { betweenIfAndElseCases } from './betweenIfAndElse';
import { classFieldCases } from './classField';
import { objectKeyCases } from './objectKey';
import { propertyInShortArrowCases } from './propertyInShortArrow';
import { sameNameInCallbackCases } from './sameNameInCallback';
import type { InsertedFileCase } from './types';
import { valueOnThisCases } from './valueOnThis';

const cases: InsertedFileCase[] = [
  ...propertyInShortArrowCases,
  ...objectKeyCases,
  ...betweenIfAndElseCases,
  ...sameNameInCallbackCases,
  ...valueOnThisCases,
  ...classFieldCases,
  ...flowFileCases,
  ...propertyNamedAsResultCases,
  ...propertyNamedAsParameterCases,
  ...parameterNamedAsFunctionCases,
  ...loopVariableCases,
  ...besideShortArrowCases,
  ...acceptedSyntaxCases,
  ...brokenByLogCases,
  ...rightMomentCases,
  ...guardedPropertyCases,
  ...unchangedCodeCases,
  ...logLabelCases,
];

export default cases;
