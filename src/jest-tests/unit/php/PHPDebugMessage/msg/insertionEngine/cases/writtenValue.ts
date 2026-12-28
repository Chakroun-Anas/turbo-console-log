import type { PhpInsertionCase } from './types';
import { insertedLog } from './withLog';

/** What a condition or a `return` gives a value to is logged once it has it. */
const writtenValueCases: PhpInsertionCase[] = [
  insertedLog(
    'a variable written in a comparison of an if is logged in its body',
    `<?php
function render(array $a): array
{
    if ('' !== («$binary» = $_SERVER['BINARY'] ?? '') && isset($a['message'])) {
>>        var_dump("🚀 ~ render ~ \\$binary:", $binary);
        $a['message'] = $binary . $a['message'];
    }

    return $a;
}`,
  ),
  insertedLog(
    'a variable written in the parentheses of an if is logged in its body',
    `<?php
function find(string $path): ?string
{
    if ((«$dir» = dirname($path))) {
>>        var_dump("🚀 ~ find ~ \\$dir:", $dir);
        return $dir;
    }

    return null;
}`,
  ),
  {
    name: 'a property a return assigns is logged after it',
    code: `<?php
class Name
{
    public function reset(): string
    {
        return $this->taylor = trim(' '); // empty
    }
}`,
    line: 6,
    selectedVar: '$this->taylor',
    expected: `<?php
class Name
{
    public function reset(): string
    {
        $this->taylor = trim(' ');
        var_dump("🚀 ~ Name ~ reset ~ \\$this->taylor:", $this->taylor);
        return $this->taylor; // empty
    }
}`,
  },
  {
    name: 'a value a return keeps for later is logged once it is there',
    code: `<?php
function storeOf(string $key): Store
{
    return ($stores[$key] ??= new Store(
        $key,
    ));
}`,
    line: 4,
    selectedVar: '$stores[$key]',
    expected: `<?php
function storeOf(string $key): Store
{
    $stores[$key] ??= new Store(
        $key,
    );
    var_dump("🚀 ~ storeOf ~ \\$stores[\\$key]:", $stores[$key]);
    return $stores[$key];
}`,
  },
  {
    name: 'a variable assigned in the middle of a return is logged once it is there',
    code: `<?php
function load(int $id): Item
{
    return find($id) ?? ($item = create($id));
}`,
    line: 4,
    selectedVar: '$item',
    expected: `<?php
function load(int $id): Item
{
    $result = find($id) ?? ($item = create($id));
    var_dump("🚀 ~ load ~ \\$item:", $item);
    return $result;
}`,
  },
  {
    name: 'a return that assigns gets braces when its if has none',
    code: `<?php
function known(bool $ready): string
{
    if (!$ready) return $name = read();

    return '';
}`,
    line: 4,
    selectedVar: '$name',
    expected: `<?php
function known(bool $ready): string
{
    if (!$ready) {
        $name = read();
        var_dump("🚀 ~ known ~ \\$name:", $name);
        return $name;
    }

    return '';
}`,
  },
  insertedLog(
    'a property a return reads and then counts is logged with the value it reads',
    `<?php
class Transport
{
    public function send(): bool
    {
>>        var_dump("🚀 ~ Transport ~ send ~ \\$this->failures:", $this->failures);
        return 0 < «$this->failures»--;
    }
}`,
  ),
  insertedLog(
    'a variable written in an if without braces is logged after it',
    `<?php
if (!$ip) «$ip» = $host;
>>var_dump("🚀 ~ \\$ip:", $ip);
done();`,
  ),
  insertedLog(
    'a property written in an elseif without braces is logged after the else',
    `<?php
class Client
{
    public function __construct()
    {
        if (PHP_OS === 'WIN') $this->os = 1;
        elseif (PHP_OS === 'MAC') «$this->os» = 2;
        else $this->os = 3;
>>        var_dump("🚀 ~ Client ~ __construct ~ \\$this->os:", $this->os);
    }
}`,
  ),
  insertedLog(
    'a value written in a one-line if and read by its condition is logged after it',
    `<?php
if ($year[3] < 70) { «$year[3]» += 2000; } else { $year[3] += 1900; } // 4 digits
>>var_dump("🚀 ~ \\$year[3]:", $year[3]);
done();`,
  ),
  insertedLog(
    'a counter that a match over several lines changes is logged after it',
    `<?php
match ($char) {
    '{' => $deepest = max($deepest, ++$depth),
    '}' => --«$depth»,
    default => null,
};
>>var_dump("🚀 ~ \\$depth:", $depth);
done();`,
  ),
];

export default writtenValueCases;
