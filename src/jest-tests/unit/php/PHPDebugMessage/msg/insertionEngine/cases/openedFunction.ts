import type { PhpInsertionCase } from './types';

const report = `<?php
class ReportService
{
    public function __construct(private object $repository) {}

    public function active(array $users, int $min): array
    {
        $active = array_filter($users, fn ($user) => $user->score > $min);

        return array_map(fn (object $user): string => $user->name . $min, $active);
    }
}`;

/** `fn` and `{}` have no line for a log: they are opened to hold it. */
const openedFunctionCases: PhpInsertionCase[] = [
  {
    name: 'the parameter of an arrow function is logged inside it',
    code: report,
    line: 8,
    selectedVar: '$user',
    expected: `<?php
class ReportService
{
    public function __construct(private object $repository) {}

    public function active(array $users, int $min): array
    {
        $active = array_filter($users, function ($user) use ($min) {
            var_dump("🚀 ~ ReportService ~ active ~ \\$user:", $user);
            return $user->score > $min;
        });

        return array_map(fn (object $user): string => $user->name . $min, $active);
    }
}`,
  },
  {
    name: 'an arrow function with a return type is opened with its use before the type',
    code: report,
    line: 10,
    selectedVar: '$user->name',
    expected: `<?php
class ReportService
{
    public function __construct(private object $repository) {}

    public function active(array $users, int $min): array
    {
        $active = array_filter($users, fn ($user) => $user->score > $min);

        return array_map(function (object $user) use ($min): string {
            var_dump("🚀 ~ ReportService ~ active ~ \\$user->name:", $user->name);
            return $user->name . $min;
        }, $active);
    }
}`,
  },
  {
    name: 'what the arrow function gives is logged after the statement',
    code: report,
    line: 8,
    selectedVar: '$active',
    expected: `<?php
class ReportService
{
    public function __construct(private object $repository) {}

    public function active(array $users, int $min): array
    {
        $active = array_filter($users, fn ($user) => $user->score > $min);
        var_dump("🚀 ~ ReportService ~ active ~ \\$active:", $active);

        return array_map(fn (object $user): string => $user->name . $min, $active);
    }
}`,
  },
  {
    name: 'the parameter of a constructor with an empty body is logged inside it',
    code: report,
    line: 4,
    selectedVar: '$repository',
    expected: `<?php
class ReportService
{
    public function __construct(private object $repository) {
        var_dump("🚀 ~ ReportService ~ __construct ~ \\$repository:", $repository);
    }

    public function active(array $users, int $min): array
    {
        $active = array_filter($users, fn ($user) => $user->score > $min);

        return array_map(fn (object $user): string => $user->name . $min, $active);
    }
}`,
  },
  {
    name: 'the inner of two arrow functions is opened, and captures the outer parameter',
    code: `<?php
$grid = array_map(fn ($row) => array_map(fn ($cell) => $cell * $row, $cells), $rows);`,
    line: 2,
    selectedVar: '$cell',
    expected: `<?php
$grid = array_map(fn ($row) => array_map(function ($cell) use ($row) {
    var_dump("🚀 ~ \\$cell:", $cell);
    return $cell * $row;
}, $cells), $rows);`,
  },
  {
    name: 'the outer of two arrow functions captures only what comes from outside',
    code: `<?php
$grid = array_map(fn ($row) => array_map(fn ($cell) => $cell * $row + Grid::$gap, $cells), $rows);`,
    line: 2,
    selectedVar: '$row',
    expected: `<?php
$grid = array_map(function ($row) use ($cells) {
    var_dump("🚀 ~ \\$row:", $row);
    return array_map(fn ($cell) => $cell * $row + Grid::$gap, $cells);
}, $rows);`,
  },
  {
    name: 'an arrow function with ?-> and a wrapped log is opened whole',
    code: `<?php
$cities = array_map(fn ($user) => $user?->city, $users);`,
    line: 2,
    selectedVar: '$user',
    settings: { wrapLogMessage: true },
    expected: `<?php
$cities = array_map(function ($user) {
    var_dump("🚀 ----------------🚀");
    var_dump("🚀 ~ \\$user:", $user);
    var_dump("🚀 ----------------🚀");
    return $user?->city;
}, $users);`,
  },
  {
    name: 'the note in an empty body is kept',
    code: `<?php
function onSkip($event) { /* nothing yet */ }`,
    line: 2,
    selectedVar: '$event',
    expected: `<?php
function onSkip($event) {
    var_dump("🚀 ~ onSkip ~ \\$event:", $event);
    /* nothing yet */
}`,
  },
];

export default openedFunctionCases;
