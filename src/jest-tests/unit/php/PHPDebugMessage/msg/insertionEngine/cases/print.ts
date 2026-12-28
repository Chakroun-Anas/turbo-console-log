import type { PhpInsertionCase } from './types';
import { withLog } from './withLog';

const total = `<?php
function total(array $prices): float
{
    $total = array_sum($prices);

    return $total;
}

print total([10, 5]);
print "Total: {$total}";
`;

/** A `print` anywhere in the file is code like any other. */
const printCases: PhpInsertionCase[] = [
  {
    name: 'a variable is logged in a file that uses print',
    code: total,
    line: 4,
    selectedVar: '$total',
    expected: withLog(
      total,
      5,
      '    var_dump("🚀 ~ total ~ \\$total:", $total);',
    ),
  },
  {
    name: 'a variable printed in a string is logged after the print',
    code: total,
    line: 10,
    selectedVar: '$total',
    expected: withLog(total, 11, 'var_dump("🚀 ~ \\$total:", $total);'),
  },
];

export default printCases;
