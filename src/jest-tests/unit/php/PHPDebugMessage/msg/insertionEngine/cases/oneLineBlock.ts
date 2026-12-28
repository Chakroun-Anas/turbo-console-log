import type { PhpInsertionCase } from './types';
import { withLog } from './withLog';

const sortByPrice = `<?php
function sortByPrice(array $products): array
{
    usort($products, function ($a, $b) { return $a['price'] <=> $b['price']; });

    return $products;
}`;

const user = `<?php
class User
{
    public function rename(string $name): void { $this->name = trim($name); $this->save(); }
}`;

const shipping = `<?php
function shipping(string $country): int
{
    if ($country === 'FR') { $fee = 5; }
    elseif ($country === 'MA') { $fee = 8; }
    else { $fee = 15; }

    return $fee;
}`;

const readFile = `<?php
function readSettings(string $path): array
{
    try { $text = file_get_contents($path); }
    catch (Exception $error) { report($error); return []; }

    return parse($text);
}`;

const loops = `<?php
foreach ($rows as $row) { echo $row; }
if ($ready) { $count = 1; }
echo $count;`;

const script = `<?php
if ($total > 100) { $fee = 0; }
else { $fee = 15; }
echo $fee;`;

const parser = `<?php
switch ($tag) {
    case 'name' :
        if ($depth > 1) {
            $name = $data;
        }
        echo $name;
        break;
}`;

const early = `<?php
function label(int $count): string
{
    if ($count > 99) { $label = '99+'; return $label; }
    else { $label = "$count"; }

    return $label;
}`;

/** A block written on one line has no line for a log: it is opened when the log has to be in it. */
const oneLineBlockCases: PhpInsertionCase[] = [
  {
    name: 'the parameter of a one-line closure is logged inside it',
    code: sortByPrice,
    line: 4,
    selectedVar: '$b',
    selectionColumn: 34,
    expected: `<?php
function sortByPrice(array $products): array
{
    usort($products, function ($a, $b) {
        var_dump("🚀 ~ sortByPrice ~ \\$b:", $b);
        return $a['price'] <=> $b['price'];
    });

    return $products;
}`,
  },
  {
    name: 'a value read in a one-line closure is logged inside it',
    code: sortByPrice,
    line: 4,
    selectedVar: "$a['price']",
    expected: `<?php
function sortByPrice(array $products): array
{
    usort($products, function ($a, $b) {
        var_dump("🚀 ~ sortByPrice ~ \\$a['price']:", $a['price']);
        return $a['price'] <=> $b['price'];
    });

    return $products;
}`,
  },
  {
    name: 'the parameter of a one-line method is logged at the top of its body',
    code: user,
    line: 4,
    selectedVar: '$name',
    expected: `<?php
class User
{
    public function rename(string $name): void {
        var_dump("🚀 ~ User ~ rename ~ \\$name:", $name);
        $this->name = trim($name);
        $this->save();
    }
}`,
  },
  {
    name: 'what a statement of a one-line method writes is logged right after it',
    code: user,
    line: 4,
    selectedVar: '$this->name',
    expected: `<?php
class User
{
    public function rename(string $name): void {
        $this->name = trim($name);
        var_dump("🚀 ~ User ~ rename ~ \\$this->name:", $this->name);
        $this->save();
    }
}`,
  },
  {
    name: 'the exception of a one-line catch is logged inside it',
    code: readFile,
    line: 5,
    selectedVar: '$error',
    expected: `<?php
function readSettings(string $path): array
{
    try { $text = file_get_contents($path); }
    catch (Exception $error) {
        var_dump("🚀 ~ readSettings ~ \\$error:", $error);
        report($error);
        return [];
    }

    return parse($text);
}`,
  },
  {
    name: 'a variable written in a one-line try is logged after its catch',
    code: readFile,
    line: 4,
    selectedVar: '$text',
    expected: withLog(
      readFile,
      6,
      '    var_dump("🚀 ~ readSettings ~ \\$text:", $text);',
    ),
  },
  {
    name: 'the variable of a one-line loop is logged inside it',
    code: loops,
    line: 2,
    selectedVar: '$row',
    expected: `<?php
foreach ($rows as $row) {
    var_dump("🚀 ~ \\$row:", $row);
    echo $row;
}
if ($ready) { $count = 1; }
echo $count;`,
  },
  {
    name: 'a variable written in a one-line if is logged after its else',
    code: shipping,
    line: 4,
    selectedVar: '$fee',
    expected: withLog(
      shipping,
      7,
      '    var_dump("🚀 ~ shipping ~ \\$fee:", $fee);',
    ),
  },
  {
    name: 'a variable written in a one-line elseif is logged after its else',
    code: shipping,
    line: 5,
    selectedVar: '$fee',
    expected: withLog(
      shipping,
      7,
      '    var_dump("🚀 ~ shipping ~ \\$fee:", $fee);',
    ),
  },
  {
    name: 'a variable written in a one-line if without else is logged after it',
    code: loops,
    line: 3,
    selectedVar: '$count',
    expected: withLog(loops, 4, 'var_dump("🚀 ~ \\$count:", $count);'),
  },
  {
    name: 'a variable written in a one-line if outside of a function is logged after its else',
    code: script,
    line: 2,
    selectedVar: '$fee',
    expected: withLog(script, 4, 'var_dump("🚀 ~ \\$fee:", $fee);'),
  },
  {
    name: 'the variable a one-line loop writes in its header is logged inside it',
    code: `<?php
while ($row = next($rows)) { echo $row; }`,
    line: 2,
    selectedVar: '$row',
    expected: `<?php
while ($row = next($rows)) {
    var_dump("🚀 ~ \\$row:", $row);
    echo $row;
}`,
  },
  {
    name: 'a loop on one line without braces is left as it is written',
    code: `<?php
foreach ($rows as $row): echo $row; endforeach;
done();`,
    line: 2,
    selectedVar: '$row',
    expected: withLog(
      `<?php
foreach ($rows as $row): echo $row; endforeach;
done();`,
      3,
      'var_dump("🚀 ~ \\$row:", $row);',
    ),
  },
  {
    name: 'a condition that starts a case is logged in the case',
    code: parser,
    line: 4,
    selectedVar: '$depth',
    expected: withLog(parser, 4, '        var_dump("🚀 ~ \\$depth:", $depth);'),
  },
  {
    name: 'a one-line if that returns is opened to log what it writes',
    code: early,
    line: 4,
    selectedVar: '$label',
    expected: `<?php
function label(int $count): string
{
    if ($count > 99) {
        $label = '99+';
        var_dump("🚀 ~ label ~ \\$label:", $label);
        return $label;
    }
    else { $label = "$count"; }

    return $label;
}`,
  },
];

export default oneLineBlockCases;
