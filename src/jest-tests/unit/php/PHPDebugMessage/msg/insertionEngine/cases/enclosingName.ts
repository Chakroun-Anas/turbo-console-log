import type { PhpInsertionCase } from './types';
import { insertedLog } from './withLog';

/** The class and the function the label names: the innermost ones around the selection. */
const enclosingNameCases: PhpInsertionCase[] = [
  insertedLog(
    'the label names a trait',
    `<?php
trait Authorizable
{
    public function can($abilities)
    {
        «$user» = $this->user();
>>        var_dump("🚀 ~ Authorizable ~ can ~ \\$user:", $user);
        return $user->can($abilities);
    }
}`,
  ),
  insertedLog(
    'the label names an enum',
    `<?php
enum Status: string
{
    case Active = 'active';

    public static function read(string $text): self
    {
        «$name» = trim($text);
>>        var_dump("🚀 ~ Status ~ read ~ \\$name:", $name);
        return self::from($name);
    }
}`,
  ),
  {
    ...insertedLog(
      'the label names a trait when the function is left out',
      `<?php
trait Authorizable
{
    public function can($abilities)
    {
        «$user» = $this->user();
>>        var_dump("🚀 ~ Authorizable ~ \\$user:", $user);
        return $user->can($abilities);
    }
}`,
    ),
    settings: { insertEnclosingFunction: false },
  },
  insertedLog(
    'the label leaves out a function that is only on the same line',
    `<?php
function id($value) { return $value; } «$first» = id(1);
>>var_dump("🚀 ~ \\$first:", $first);
echo $first;`,
  ),
  insertedLog(
    'the label shows the backslashes of a class name',
    `<?php
$count = «\\Shop\\new_\\Cart::$count»;
>>var_dump("🚀 ~ \\Shop\\\\new_\\Cart::\\$count:", \\Shop\\new_\\Cart::$count);
echo $count;`,
  ),
  insertedLog(
    'the label shows the escapes of the selected text',
    `<?php
$lines = «implode("\\\\", $parts)»;
>>var_dump('🚀 ~ implode("\\\\\\\\", $parts):', implode("\\\\", $parts));
echo $lines;`,
  ),
  insertedLog(
    'a call is logged as it is written, without a dollar in front of it',
    `<?php
$total = «array_sum($prices)»;
>>var_dump("🚀 ~ array_sum(\\$prices):", array_sum($prices));
echo $total;`,
  ),
  insertedLog(
    'an object that is created is logged as it is written',
    `<?php
$cart = «new Cart($prices)»;
>>var_dump("🚀 ~ new Cart(\\$prices):", new Cart($prices));
echo $cart;`,
  ),
];

export default enclosingNameCases;
