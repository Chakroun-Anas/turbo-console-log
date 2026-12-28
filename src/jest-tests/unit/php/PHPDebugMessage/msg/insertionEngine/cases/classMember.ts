import type { PhpInsertionCase } from './types';
import { insertedLog, selectionIn } from './withLog';

function message(name: string, marked: string): PhpInsertionCase {
  const selection = selectionIn(marked);
  return { name, ...selection, expected: selection.code, saysWhy: true };
}

/** A log cannot go between the members of a class: only in its methods. */
const classMemberCases: PhpInsertionCase[] = [
  insertedLog(
    'a value in a constant of a class is logged after the class',
    `<?php
class Reader
{
    private const TYPES = [
        'integer' => «Kind::Int->value»,
        'double' => Kind::Float->value,
    ];

    public function read(): void
    {
    }
}
>>var_dump("🚀 ~ Reader ~ Kind::Int->value:", Kind::Int->value);
done();`,
  ),
  insertedLog(
    'a value in an attribute of a method is logged after the class',
    `<?php
class Reader
{
    #[Route(path: «Path::HOME»)]
    public function read(): void
    {
    }
}
>>var_dump("🚀 ~ Reader ~ Path::HOME:", Path::HOME);
done();`,
  ),
  insertedLog(
    'a value in an attribute of a class is logged after the class',
    `<?php
#[Route(path: «Path::HOME»)]
class Reader
{
}
>>var_dump("🚀 ~ Path::HOME:", Path::HOME);
done();`,
  ),
  insertedLog(
    'a value in a case of an enum is logged after the enum',
    `<?php
enum Suit: string
{
    case Hearts = «Letters::H»;
}
>>var_dump("🚀 ~ Suit ~ Letters::H:", Letters::H);
done();`,
  ),
  insertedLog(
    'the default value of a parameter is still logged in the function',
    `<?php
class Reader
{
    public function __construct(
        private int $size = «Sizes::BIG»,
    ) {
>>        var_dump("🚀 ~ Reader ~ __construct ~ Sizes::BIG:", Sizes::BIG);
        $this->read();
    }
}`,
  ),
  message(
    'a property of a class has no value where it is declared',
    `<?php
class Cart
{
    private array «$items» = [];

    public function count(): int
    {
        return count($this->items);
    }
}`,
  ),
  message(
    'a constant of a class has no value where it is declared',
    `<?php
class Cart
{
    public const string «CURRENCY» = 'EUR';
}`,
  ),
  message(
    'a value that only the class can read is not logged after it',
    `<?php
class Cart
{
    private const ARROWS = ['right' => 1];
    private const KEYS = [
        57418 => «self::ARROWS['right']»,
    ];
}`,
  ),
  message(
    'a trait used by a class has no value',
    `<?php
class Cart
{
    use «Loggable»;
}`,
  ),
  message(
    'a parameter of an abstract method has no value',
    `<?php
abstract class Cart
{
    abstract public function add(int «$quantity»): void;
}`,
  ),
  message(
    'a parameter of an interface has no value',
    `<?php
interface Cart
{
    public function add(int «$quantity»): void;
}`,
  ),
];

export default classMemberCases;
