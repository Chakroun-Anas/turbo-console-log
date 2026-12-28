import { insertedLog, type InsertedFileCase } from './types';

const START = `
const «size» = 1;
>>console.log("🚀 ~ size:", size)
`;

/** A file is refused as a whole: the log of any line shows that it is read. */
function file(name: string, extension: string, code: string): InsertedFileCase {
  return insertedLog(name, extension, `${START.trim()}\n${code}`);
}

/** More valid files that the parser used to refuse as a whole. */
export const refusedSyntaxCases: InsertedFileCase[] = [
  file(
    'a decorator with a comma after its last argument',
    '.ts',
    `@Entity(
  { name: 'user' },
)
class User {
  @Column(
    'text',
  )
  name: string;
}`,
  ),
  file(
    'a decorator with type arguments',
    '.ts',
    `class Order {
  @ForeignKey<User>('User', 'uuid')
  userId: string;
}`,
  ),
  file(
    'an async arrow function whose parameter is named like a word of TypeScript',
    '.ts',
    `const read = async type => { await load(type); };
each(['a'], async module => load(module));`,
  ),
  file(
    'an async arrow function named like a word of TypeScript in a .js file',
    '.js',
    `const all = kinds.map(async type => load(type));`,
  ),
  file(
    'a generic async arrow function after an await',
    '.ts',
    `async function run(source: Source) {
  await source.open();
  const hold = async <T>(read: () => Promise<T>): Promise<T> => {
    return await read();
  };
  return hold(() => source.read());
}`,
  ),
  file(
    'a namespace with the name of a function',
    '.ts',
    `export function merge() {}
export namespace merge {
  export const deep = 1;
}`,
  ),
  file(
    'a namespace of types with the name of a constant',
    '.tsx',
    `const Table = () => <table />;
namespace Table {
  export interface Props {}
}`,
  ),
  file(
    'a class with the name of the namespace above it',
    '.ts',
    `namespace Command {
  export const ID = 'command';
}
class Command {
  id = Command.ID;
}`,
  ),
  file(
    'a constant with the name of a namespace that the file imports',
    '.tsx',
    `import { Reset } from './contracts';
const Reset = () => <form />;
export { Reset };`,
  ),
  file(
    'an enum in a list of exports',
    '.ts',
    `enum Span {
  Start = 'start',
}
export { Span, Span as First };`,
  ),
  file(
    'the label of a tuple named like a type or a keyword',
    '.ts',
    `type Pair = [symbol: string, any: boolean];
type Arguments = [this: unknown, ...rest: unknown[]];`,
  ),
  file(
    'a constant type parameter of a class',
    '.ts',
    `class Task<const T extends readonly unknown[], in out R = unknown> {
  args?: T;
}`,
  ),
  file(
    'a function expression named like a word of TypeScript',
    '.js',
    `exports = function module() {};
test('unique', function unique(list) {});`,
  ),
  file(
    'an exported function named like a word of TypeScript',
    '.ts',
    `export default function assert(test: unknown): asserts test {}`,
  ),
  file(
    'an abstract class without a name as the default export',
    '.ts',
    `export default abstract class extends Base {
  abstract run(): void;
}`,
  ),
  file(
    'an accessor field that is static or replaces another one',
    '.ts',
    `class Box extends Base {
  static accessor count = 0;
  override accessor size = 1;
}`,
  ),
  file(
    'JSX right after `yield`',
    '.jsx',
    `const table = {
  async *rows() {
    yield <Row key="1" />;
  },
};`,
  ),
  file(
    'JSX on the line under an interface',
    '.tsx',
    `interface Props {
  name?: string;
}

<Header name="a" size={2} />;`,
  ),
  file(
    'a function type with a `const` type parameter',
    '.ts',
    `type Keep = <const T>(value: T) => T;
type Build = new <const T extends string>(value: T) => Box<T>;
type Pick = { list: <A, const T extends readonly A[]>(all: T) => T };`,
  ),
  file(
    'an interface whose methods have a `const` type parameter',
    '.ts',
    `interface Factory {
  <const T>(value: T): T;
  new <const T>(value: T): Box<T>;
  create<const T extends string>(name: T): Box<T>;
  readonly find?: <const T>(value: T) => T;
}`,
  ),
  file(
    'a function that returns a function with a `const` type parameter',
    '.ts',
    `export function createFactory(): <const T>(value: T) => T {
  return (value) => value;
}`,
  ),
  file(
    'an abstract method with a `const` type parameter',
    '.ts',
    `abstract class Store {
  abstract read<const T extends string>(key: T): T;
}`,
  ),
  file(
    'a component whose prop is a function with a `const` type parameter',
    '.tsx',
    `interface Props {
  pick: <const T extends string>(name: T) => T;
}
export const Menu = ({ pick }: Props) => <p>{pick('a')}</p>;`,
  ),
];
