import type { PhpInsertionCase } from './types';
import { insertedLog } from './withLog';

const greet = `<?php
function greet(object $user): string
{
    $city = $user->address->city;

    return "Hello $user->name from $city";
}`;

/** A double-click on a property selects its name only, without its object. */
const propertyNameCases: PhpInsertionCase[] = [
  {
    name: 'a property in a chain is logged with the object it belongs to',
    code: greet,
    line: 4,
    selectedVar: 'address',
    expected: `<?php
function greet(object $user): string
{
    $city = $user->address->city;
    var_dump("🚀 ~ greet ~ \\$user->address:", $user->address);

    return "Hello $user->name from $city";
}`,
  },
  {
    name: 'the last property of a chain is logged with the whole chain',
    code: greet,
    line: 4,
    selectedVar: 'city',
    expected: `<?php
function greet(object $user): string
{
    $city = $user->address->city;
    var_dump("🚀 ~ greet ~ \\$user->address->city:", $user->address->city);

    return "Hello $user->name from $city";
}`,
  },
  {
    name: 'a property inside a string is logged with its object, before the return',
    code: greet,
    line: 6,
    selectedVar: 'name',
    expected: `<?php
function greet(object $user): string
{
    $city = $user->address->city;

    var_dump("🚀 ~ greet ~ \\$user->name:", $user->name);
    return "Hello $user->name from $city";
}`,
  },
  {
    name: 'a property that is given a value is logged after the assignment',
    code: `<?php
class Cart
{
    public function reset(int $total): void
    {
        $this->total = $total;
    }
}`,
    line: 6,
    selectedVar: 'total',
    expected: `<?php
class Cart
{
    public function reset(int $total): void
    {
        $this->total = $total;
        var_dump("🚀 ~ Cart ~ reset ~ \\$this->total:", $this->total);
    }
}`,
  },
  {
    name: 'a property read with ?-> keeps its object',
    code: `<?php
$city = $user?->address?->city;
echo $city;`,
    line: 2,
    selectedVar: 'address',
    expected: `<?php
$city = $user?->address?->city;
var_dump("🚀 ~ \\$user?->address:", $user?->address);
echo $city;`,
  },
  {
    name: 'a static property keeps its class',
    code: `<?php
$next = Counter::$count + 1;
echo $next;`,
    line: 2,
    selectedVar: '$count',
    expected: `<?php
$next = Counter::$count + 1;
var_dump("🚀 ~ Counter::\\$count:", Counter::$count);
echo $next;`,
  },
  {
    name: 'a variable selected without its $ next to a property of its name',
    code: `<?php
$message = $log->error . $error;
echo $message;`,
    line: 2,
    selectedVar: 'error',
    selectionColumn: 26,
    expected: `<?php
$message = $log->error . $error;
var_dump("🚀 ~ \\$error:", $error);
echo $message;`,
  },
  {
    name: 'a property selected after another property of its name',
    code: `<?php
$changed = $old->name !== $user->name;
echo $changed;`,
    line: 2,
    selectedVar: 'name',
    selectionColumn: 33,
    expected: `<?php
$changed = $old->name !== $user->name;
var_dump("🚀 ~ \\$user->name:", $user->name);
echo $changed;`,
  },
  insertedLog(
    'a property of a value checked by instanceof is logged with its owner',
    `<?php
function read($response)
{
>>    var_dump("🚀 ~ read ~ \\$response->base:", $response->base);
    return $response->«base» instanceof Stream
        ? $response->stream()
        : $response->text();
}`,
  ),
  insertedLog(
    'a property read at a calculated index is logged with its owner',
    `<?php
>>var_dump("🚀 ~ \\$types[\\$index-1]->name:", $types[$index-1]->name);
$links = [
    'previous' => $index === 0 ? null : $types[$index - 1]->«name»,
];`,
  ),
  insertedLog(
    'a property after a name in quotes is logged with its owner',
    `<?php
$group->set($config->{'group-provider'}[0]->«value» ?: null);
>>var_dump("🚀 ~ \\$config->{'group-provider'}[0]->value:", $config->{'group-provider'}[0]->value);
done();`,
  ),
];

export default propertyNameCases;
