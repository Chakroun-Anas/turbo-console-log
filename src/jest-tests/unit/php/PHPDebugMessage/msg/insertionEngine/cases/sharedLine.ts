import type { PhpInsertionCase } from './types';
import { insertedLog, selectionIn } from './withLog';

function rewritten(
  name: string,
  marked: string,
  expected: string,
): PhpInsertionCase {
  return { name, ...selectionIn(marked), expected };
}

/** Several statements, or a `case` and its statement, share a line. */
const sharedLineCases: PhpInsertionCase[] = [
  insertedLog(
    'a value read by a case on one line is logged before the switch',
    `<?php
function compare($a, $b, $operator): bool
{
>>    var_dump("🚀 ~ compare ~ \\$a:", $a);
    switch ($operator) {
        case '==': return «$a» == $b;
        case '!=': return $a != $b;
    }
}`,
  ),
  insertedLog(
    'a value read by a second case on one line is logged before the switch',
    `<?php
function compare($a, $b, $operator): bool
{
>>    var_dump("🚀 ~ compare ~ \\$b:", $b);
    switch ($operator) {
        case '==': return $a == $b;
        case '!=': return $a != «$b»;
    }
}`,
  ),
  insertedLog(
    'a value read in the test of the first case is logged before the switch',
    `<?php
function size(int $bytes): int
{
>>    var_dump("🚀 ~ size ~ \\$bytes:", $bytes);
    switch (true) {
        case (0x7F & «$bytes») === $bytes:
            return 1;
        default:
            return 2;
    }
}`,
  ),
  insertedLog(
    'a value read in the test of a later case is logged before the switch',
    `<?php
class Store
{
    public function merge(): string
    {
>>        var_dump("🚀 ~ Store ~ merge ~ \\$this->driver:", $this->driver);
        switch (true) {
            case 'mysql' === $this->driver:
                return 'ON DUPLICATE KEY';
            case 'sqlsrv' === «$this->driver» && $this->isRecent():
                return 'MERGE INTO';
        }
    }
}`,
  ),
  insertedLog(
    'a value read under a case is still logged in the case',
    `<?php
switch ($kind) {
    case 'a':
>>        var_dump("🚀 ~ \\$first:", $first);
        return «$first»;
}`,
  ),
  rewritten(
    'a variable written in a case on one line is logged in the case',
    `<?php
switch ($matrix) {
    case '1:0': «$rotation» = 0; break;
    case '0:1': $rotation = 90; break;
}
use_it($rotation);`,
    `<?php
switch ($matrix) {
    case '1:0': $rotation = 0;
        var_dump("🚀 ~ \\$rotation:", $rotation);
        break;
    case '0:1': $rotation = 90; break;
}
use_it($rotation);`,
  ),
  rewritten(
    'a variable written on the line of the code that returns it',
    `<?php
function read(string $path): string
{
    «$text» = file_get_contents($path); return trim($text);
}`,
    `<?php
function read(string $path): string
{
    $text = file_get_contents($path);
    var_dump("🚀 ~ read ~ \\$text:", $text);
    return trim($text);
}`,
  ),
  rewritten(
    'a variable read by a return on the line that writes it',
    `<?php
function read(string $path): string
{
    $text = file_get_contents($path); return trim(«$text»);
}`,
    `<?php
function read(string $path): string
{
    $text = file_get_contents($path);
    var_dump("🚀 ~ read ~ \\$text:", $text);
    return trim($text);
}`,
  ),
  rewritten(
    'a variable read before the code that leaves on its line',
    `<?php
foreach ($rows as $row) {
    $name = read($row); echo «$name»; continue;
}`,
    `<?php
foreach ($rows as $row) {
    $name = read($row);
    var_dump("🚀 ~ \\$name:", $name);
    echo $name; continue;
}`,
  ),
  insertedLog(
    'a value read by a block on one line that leaves is logged before it',
    `<?php
foreach ($rows as $row) {
>>    var_dump("🚀 ~ \\$label:", $label);
    if ($row === null) { echo «$label»; continue; }
    show($row);
}`,
  ),
  insertedLog(
    'a variable written on the line of code that does not leave',
    `<?php
«$name» = read(); show($name);
>>var_dump("🚀 ~ \\$name:", $name);
done();`,
  ),
  rewritten(
    'a variable written twice on its line is logged after the selected one',
    `<?php
«$total» = 1; $total = $total * 2;
done();`,
    `<?php
$total = 1;
var_dump("🚀 ~ \\$total:", $total);
$total = $total * 2;
done();`,
  ),
  rewritten(
    'a statement over several lines starts on the line of the write',
    `<?php
«$total» = 1; show([
    'total' => $total,
]);
done();`,
    `<?php
$total = 1;
var_dump("🚀 ~ \\$total:", $total);
show([
    'total' => $total,
]);
done();`,
  ),
];

export default sharedLineCases;
