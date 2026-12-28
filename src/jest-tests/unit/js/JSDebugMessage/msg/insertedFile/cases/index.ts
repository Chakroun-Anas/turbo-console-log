import { brokenByLogCases } from './brokenByLog';
import { guardedPropertyCases } from './guardedProperty';
import { logLabelCases } from './logLabel';
import { rightMomentCases } from './rightMoment';
import { rightReaderCases } from './rightReader';
import { unchangedCodeCases } from './unchangedCode';
import { acceptedSyntaxCases } from './acceptedSyntax';
import { refusedSyntaxCases } from './refusedSyntax';
import { propertyNamedAsResultCases } from './propertyNamedAsResult';
import { propertyNamedAsParameterCases } from './propertyNamedAsParameter';
import { parameterNamedAsFunctionCases } from './parameterNamedAsFunction';
import { enclosingNameCases, labelTextCases } from './enclosingName';
import { flowFileCases } from './flowFile';
import { loopVariableCases } from './loopVariable';
import { besideShortArrowCases } from './besideShortArrow';
import { betweenIfAndElseCases } from './betweenIfAndElse';
import { classFieldCases } from './classField';
import { objectKeyCases } from './objectKey';
import { insideShortArrowCases } from './insideShortArrow';
import { propertyInShortArrowCases } from './propertyInShortArrow';
import { sameNameInCallbackCases } from './sameNameInCallback';
import { sharedLineCases } from './sharedLine';
import type { InsertedFileCase } from './types';
import { valueOnThisCases } from './valueOnThis';
import { writtenInReturnCases } from './writtenInReturn';

const cases: InsertedFileCase[] = [
  ...propertyInShortArrowCases,
  ...insideShortArrowCases,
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
  ...refusedSyntaxCases,
  ...brokenByLogCases,
  ...rightMomentCases,
  ...guardedPropertyCases,
  ...unchangedCodeCases,
  ...logLabelCases,
  ...enclosingNameCases,
  ...labelTextCases,
  ...writtenInReturnCases,
  ...rightReaderCases,
  ...sharedLineCases,
];

export default cases;
