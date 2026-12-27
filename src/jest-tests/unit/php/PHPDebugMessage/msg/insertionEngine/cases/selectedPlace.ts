import type { PhpInsertionCase } from './types';
import { insertedLog } from './withLog';

/** The log follows the selected place, not the first one with the same text. */
const selectedPlaceCases: PhpInsertionCase[] = [
  insertedLog(
    'the parameter of a closure is logged in it when its line starts with the same name',
    `<?php
function run($query, string $term): void
{
    $query->where(function («$query») use ($term) {
>>        var_dump("🚀 ~ run ~ \\$query:", $query);
        $query->where('name', 'like', $term);
    });
}`,
  ),
  insertedLog(
    'a variable is logged before the closure that has a parameter with its name',
    `<?php
function run($query, string $term): void
{
>>    var_dump("🚀 ~ run ~ \\$query:", $query);
    «$query»->where(function ($query) use ($term) {
        $query->where('name', 'like', $term);
    });
}`,
  ),
  insertedLog(
    'the exception of a catch is logged in it when another catch has the same one',
    `<?php
return static function ($stream) {
    foreach ($stream as [$offset, $length]) {
        try {
            $data = decode($offset, $length);
        } catch (InvalidStreamException «$e») {
>>            var_dump("🚀 ~ \\$e:", $e);
            if (3 !== $e->getCode()) {
                throw $e;
            }
        }
        yield $data;
    }
};`,
  ),
  insertedLog(
    'a selection that ends with its semicolon is logged without it',
    `<?php
function first(array $map): void
{
    «$map['first'];»
>>    var_dump("🚀 ~ first ~ \\$map['first']:", $map['first']);
}`,
  ),
];

export default selectedPlaceCases;
