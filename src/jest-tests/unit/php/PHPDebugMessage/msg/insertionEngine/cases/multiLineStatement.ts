import type { PhpInsertionCase } from './types';
import { insertedLog, withLog } from './withLog';

const store = `<?php
class OrderController
{
    public function store(object $request, object $user, string $role): array
    {
        $order = Order::create([
            'title' => $request->title,
            'user_id' => $user->id,
        ]);

        $level = match ($role) {
            'admin' => 3,
            default => $order->level,
        };

        switch ($level) {
            case 3:
                $order->approve();
        }

        return $order->toArray();
    }
}`;

const find = `<?php
function find(array $orders, int $id, string $table): object
{
    $code = $id + 100;
    $sql = <<<SQL
        SELECT * FROM orders
        WHERE code = $code
        SQL;
    if (!isset($orders[$id])) {
        $message = "No order $id";
        throw new NotFound($message);
    }
    $rows = array_map(
        function ($order) use ($code) {
            $total = $order->total;
            $order->log($total);
            return $order->label;
        },
        $orders,
    );
    [
        $first,
        $second,
    ] = $rows;
    $sql .= sprintf(
        ' LIMIT %d',
        $first->limit,
    );
    exit($sql);
}`;

/** A log cannot go inside a statement, nor after one that leaves. */
const multiLineStatementCases: PhpInsertionCase[] = [
  {
    name: 'a value in a multi-line array is logged before the statement',
    code: store,
    line: 8,
    selectedVar: '$user->id',
    expected: withLog(
      store,
      6,
      '        var_dump("🚀 ~ OrderController ~ store ~ \\$user->id:", $user->id);',
    ),
  },
  {
    name: 'a value in a match arm is logged before the statement',
    code: store,
    line: 13,
    selectedVar: '$order->level',
    expected: withLog(
      store,
      11,
      '        var_dump("🚀 ~ OrderController ~ store ~ \\$order->level:", $order->level);',
    ),
  },
  {
    name: 'the subject of a switch is logged before the switch',
    code: store,
    line: 16,
    selectedVar: '$level',
    expected: withLog(
      store,
      16,
      '        var_dump("🚀 ~ OrderController ~ store ~ \\$level:", $level);',
    ),
  },
  {
    name: 'a value in a heredoc is logged before the statement',
    code: find,
    line: 7,
    selectedVar: '$code',
    expected: withLog(find, 5, '    var_dump("🚀 ~ find ~ \\$code:", $code);'),
  },
  {
    name: 'a value in a throw is logged before it',
    code: find,
    line: 11,
    selectedVar: '$message',
    expected: withLog(
      find,
      11,
      '        var_dump("🚀 ~ find ~ \\$message:", $message);',
    ),
  },
  {
    name: 'a value in an exit is logged before it',
    code: find,
    line: 29,
    selectedVar: '$sql',
    expected: withLog(find, 29, '    var_dump("🚀 ~ find ~ \\$sql:", $sql);'),
  },
  {
    name: 'a value inside a closure of a multi-line call stays in the closure',
    code: find,
    line: 16,
    selectedVar: '$total',
    expected: withLog(
      find,
      17,
      '            var_dump("🚀 ~ find ~ \\$total:", $total);',
    ),
  },
  {
    name: 'a name given by a multi-line destructuring is logged after it',
    code: find,
    line: 22,
    selectedVar: '$first',
    expected: withLog(
      find,
      25,
      '    var_dump("🚀 ~ find ~ \\$first:", $first);',
    ),
  },
  {
    name: 'a variable extended by a multi-line statement is logged after it',
    code: find,
    line: 25,
    selectedVar: '$sql',
    expected: withLog(find, 29, '    var_dump("🚀 ~ find ~ \\$sql:", $sql);'),
  },
  {
    name: 'the value in a throw without braces is logged before the if',
    code: `<?php
foreach ($rows as $row) {
    if ($row === null)
        throw new Missing($row);
}`,
    line: 4,
    selectedVar: '$row',
    expected: `<?php
foreach ($rows as $row) {
    var_dump("🚀 ~ \\$row:", $row);
    if ($row === null)
        throw new Missing($row);
}`,
  },
];

multiLineStatementCases.push(
  insertedLog(
    'a value checked by instanceof in a condition over several lines',
    `<?php
>>var_dump("🚀 ~ \\$node:", $node);
if (
    «$node» instanceof Call
    && 't' === $node->name
) {
    show($node);
}`,
  ),
  insertedLog(
    'a value checked by instanceof before a ternary over several lines',
    `<?php
>>var_dump("🚀 ~ \\$until:", $until);
$time = «$until» instanceof DateTimeInterface
    ? $until->getTimestamp()
    : $until;`,
  ),
  insertedLog(
    'a value checked by instanceof in an elseif over several lines',
    `<?php
if ($isEmpty) {
    skip();
} elseif (
    «$node» instanceof Call
    && 't' === $node->name
) {
>>    var_dump("🚀 ~ \\$node:", $node);
    show($node);
}`,
  ),
  {
    name: 'a parameter checked by instanceof in an arrow function is logged in it',
    code: `<?php
$titles = array_map(fn ($event) => [
    'title' => $event instanceof Party
        ? 'party'
        : 'other',
], $events);`,
    line: 3,
    selectedVar: '$event',
    expected: `<?php
$titles = array_map(function ($event) {
    var_dump("🚀 ~ \\$event:", $event);
    return [
    'title' => $event instanceof Party
        ? 'party'
        : 'other',
];
}, $events);`,
  },
);

const loop = `<?php
foreach (
    $cart->items
    as $item
) {
    ship($item);
}
foreach ($cart->items as $item):
    ship($item);
endforeach;`;

multiLineStatementCases.push(
  {
    name: 'the source of a loop over several lines is logged before the loop',
    code: loop,
    line: 3,
    selectedVar: '$cart->items',
    expected: withLog(
      loop,
      2,
      'var_dump("🚀 ~ \\$cart->items:", $cart->items);',
    ),
  },
  {
    name: 'the item of a loop is logged at the top of its body',
    code: loop,
    line: 8,
    selectedVar: '$item',
    expected: withLog(loop, 9, '    var_dump("🚀 ~ \\$item:", $item);'),
  },
);

export default multiLineStatementCases;
