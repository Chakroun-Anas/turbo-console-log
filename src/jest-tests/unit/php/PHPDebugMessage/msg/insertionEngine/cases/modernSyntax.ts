import type { PhpInsertionCase } from './types';
import { insertedLog } from './withLog';

/** PHP 8.3 to 8.5 files that the parser used to refuse as a whole. */
const modernSyntaxCases: PhpInsertionCase[] = [
  insertedLog(
    'a file with a property that has hooks',
    `<?php
class Price
{
    public function __construct(private int $cents) {}

    public string $label {
        get => number_format($this->cents / 100, 2);
        set(string $value) { $this->cents = (int) $value; }
    }

    abstract public int $rounded { get; }
}

«$price» = new Price(1250);
>>var_dump("🚀 ~ \\$price:", $price);
echo $price->label;`,
  ),
  insertedLog(
    'a value read in a hook with a body is logged in it',
    `<?php
class User
{
    public string $name = '' {
        get {
            return $this->name;
        }
        set(string $value) {
            «$clean» = trim($value);
>>            var_dump("🚀 ~ User ~ name::set ~ \\$clean:", $clean);
            $this->name = $clean;
        }
    }
}`,
  ),
  {
    name: 'a value read in a short get hook is logged in it, once opened',
    code: `<?php
class Price
{
    public string $label {
        get => format($this->cents);
    }
}`,
    line: 5,
    selectedVar: '$this->cents',
    expected: `<?php
class Price
{
    public string $label {
        get {
            var_dump("🚀 ~ Price ~ label::get ~ \\$this->cents:", $this->cents);
            return format($this->cents);
        }
    }
}`,
  },
  {
    name: 'a value read in a short set hook is logged in it, once opened',
    code: `<?php
class User
{
    public string $name {
        set(string $value) => trim($value);
    }
}`,
    line: 5,
    selectedVar: '$value',
    selectionColumn: 35,
    expected: `<?php
class User
{
    public string $name {
        set(string $value) {
            var_dump("🚀 ~ User ~ name::set ~ \\$value:", $value);
            $this->name = trim($value);
        }
    }
}`,
  },
  insertedLog(
    'a file with a method called on a new object',
    `<?php
«$today» = new DateTime('2026-01-31')->format('d/m/Y');
>>var_dump("🚀 ~ \\$today:", $today);
echo $today;`,
  ),
  insertedLog(
    'a file with properties that only the class can write',
    `<?php
final class Cart
{
    public private(set) int $total = 0;
    private(set) readonly string $id;

    public function __construct(public protected(set) array $items)
    {
        «$count» = count($items);
>>        var_dump("🚀 ~ Cart ~ __construct ~ \\$count:", $count);
        $this->total = $count;
    }
}`,
  ),
  insertedLog(
    'a file with a type that is a union of intersections',
    `<?php
class Lists
{
    private (Countable&Traversable)|null $last;
}

function size((Countable&Traversable)|null $list, Countable|(Iterator&ArrayAccess) $other): int
{
    «$size» = count($list);
>>    var_dump("🚀 ~ size ~ \\$size:", $size);
    return $size;
}`,
  ),
  insertedLog(
    'a file with an interface that has properties',
    `<?php
interface Named
{
    const string PREFIX = 'n';
    /** The name to show. */
    public string $name { get; set; }
    public function rename(string $name): void;
}
«$prefix» = Named::PREFIX;
>>var_dump("🚀 ~ \\$prefix:", $prefix);
echo $prefix;`,
  ),
  insertedLog(
    'a file with a pipe, a clone with new values and a constant read by its name',
    `<?php
$name = 'LIMIT';
$slug = $title |> trim(...) |> strtolower(...);
$copy = clone($order, ['slug' => $slug]);
«$limit» = Order::{$name};
>>var_dump("🚀 ~ \\$limit:", $limit);
$point = new readonly class(1) { public function __construct(public int $x) {} };`,
  ),
];

export default modernSyntaxCases;
