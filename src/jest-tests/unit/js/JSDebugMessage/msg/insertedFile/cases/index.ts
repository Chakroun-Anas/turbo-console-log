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
];

export default cases;
