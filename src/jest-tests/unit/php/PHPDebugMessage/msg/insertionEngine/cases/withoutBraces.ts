import type { PhpInsertionCase } from './types';
import { insertedLog } from './withLog';

function openedBody(
  name: string,
  file: string,
  expected: string,
): PhpInsertionCase {
  return { ...insertedLog(name, file), expected };
}

/** What only has its value in the body of a loop written without braces. */
const withoutBracesCases: PhpInsertionCase[] = [
  openedBody(
    'a loop without braces gets some for the log of its variable',
    `<?php
foreach ($keys as «$key») reset($key);
done();`,
    `<?php
foreach ($keys as $key) {
    var_dump("🚀 ~ \\$key:", $key);
    reset($key);
}
done();`,
  ),
  openedBody(
    'a loop without braces over two lines gets some for the log of its variable',
    `<?php
function run(array $keys)
{
    foreach ($keys as «$key»)
        reset($key);
}`,
    `<?php
function run(array $keys)
{
    foreach ($keys as $key) {
        var_dump("🚀 ~ run ~ \\$key:", $key);
        reset($key);
    }
}`,
  ),
  openedBody(
    'a loop without braces gets some for the log of what its body reads',
    `<?php
foreach ($items as $item) $total += «$item->price»;`,
    `<?php
foreach ($items as $item) {
    $total += $item->price;
    var_dump("🚀 ~ \\$item->price:", $item->price);
}`,
  ),
  openedBody(
    'an if without braces gets some for the log of what its condition assigns',
    `<?php
if ($row = $query->fetch()) return «$row»;
else return null;`,
    `<?php
if ($row = $query->fetch()) {
    var_dump("🚀 ~ \\$row:", $row);
    return $row;
}
else return null;`,
  ),
  openedBody(
    'a comment between a loop and its body stays above the body',
    `<?php
foreach ($keys as «$key») // each one
    reset($key);`,
    `<?php
foreach ($keys as $key) { // each one
    var_dump("🚀 ~ \\$key:", $key);
    reset($key);
}`,
  ),
  openedBody(
    'slashes in the text of a header are not a comment',
    `<?php
foreach (read('https://a.b/*') as «$row») use_row($row);`,
    `<?php
foreach (read('https://a.b/*') as $row) {
    var_dump("🚀 ~ \\$row:", $row);
    use_row($row);
}`,
  ),
  insertedLog(
    'a value that the condition only reads is logged above an if without braces',
    `<?php
>>var_dump("🚀 ~ \\$ready:", $ready);
if («$ready») run();`,
  ),
];

export default withoutBracesCases;
