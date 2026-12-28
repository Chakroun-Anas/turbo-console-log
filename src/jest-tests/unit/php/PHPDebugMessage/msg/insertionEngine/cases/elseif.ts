import type { PhpInsertionCase } from './types';
import { withLog } from './withLog';

const price = `<?php
function price(int $amount, string $country): float
{
    $zone = zone($country);
    if ($amount > 100) {
        $rate = 0.9;
    } elseif ($zone === 'EU') {
        $rate = 0.95;
    } else if (
        $zone === 'UK' &&
        $amount > 50
    ) {
        $rate = 0.97;
    } else {
        $rate = 1;
    }
    if ($rate < 1): note($rate); elseif ($zone): note($zone); endif;
    if ($rate === 1) {
        $rate = 2;
    } elseif ($zone === null)
        $rate = 3;
    return $amount * $rate;
}`;

/**
 * Between the branches there is no place for a log: the condition of an
 * `elseif` is logged at the top of its own branch.
 */
const elseifCases: PhpInsertionCase[] = [
  {
    name: 'the condition of an elseif is logged at the top of its branch',
    code: price,
    line: 7,
    selectedVar: '$zone',
    expected: withLog(
      price,
      8,
      '        var_dump("🚀 ~ price ~ \\$zone:", $zone);',
    ),
  },
  {
    name: 'the condition of an else if over several lines is logged at the top of its branch',
    code: price,
    line: 10,
    selectedVar: '$zone',
    expected: withLog(
      price,
      13,
      '        var_dump("🚀 ~ price ~ \\$zone:", $zone);',
    ),
  },
  {
    name: 'the condition of the first if stays logged before it',
    code: price,
    line: 5,
    selectedVar: '$amount',
    expected: withLog(
      price,
      5,
      '    var_dump("🚀 ~ price ~ \\$amount:", $amount);',
    ),
  },
  {
    name: 'the condition of an elseif on one line is logged before the whole if',
    code: price,
    line: 17,
    selectedVar: '$zone',
    expected: withLog(
      price,
      17,
      '    var_dump("🚀 ~ price ~ \\$zone:", $zone);',
    ),
  },
  {
    name: 'the condition of an elseif without braces is logged before the whole if',
    code: price,
    line: 20,
    selectedVar: '$zone',
    expected: withLog(
      price,
      18,
      '    var_dump("🚀 ~ price ~ \\$zone:", $zone);',
    ),
  },
];

export default elseifCases;
