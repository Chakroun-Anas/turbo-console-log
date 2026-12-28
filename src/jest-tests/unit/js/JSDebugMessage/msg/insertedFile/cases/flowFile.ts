import { selectionIn, type InsertedFileCase } from './types';

/** JavaScript files with Flow types, and JSX for some. */
export const flowFileCases: InsertedFileCase[] = [
  {
    name: 'a Flow file with a type that can be null (?Type)',
    fileExtension: '.js',
    ...selectionIn(`function first(items: ?Array<Item>, size?: ?number): ?Item {
  const «item» = items?.[0];
  return item;
}`),
    expected: `function first(items: ?Array<Item>, size?: ?number): ?Item {
  const item = items?.[0];
  console.log("🚀 ~ first ~ item:", item)
  return item;
}`,
  },
  {
    name: 'a Flow file with an opaque type',
    fileExtension: '.js',
    ...selectionIn(`export opaque type Id = string;
opaque type Key: string = string;
const «id» = next();
run(id);`),
    expected: `export opaque type Id = string;
opaque type Key: string = string;
const id = next();
console.log("🚀 ~ id:", id)
run(id);`,
  },
  {
    name: 'a Flow file with the import of a type of a module',
    fileExtension: '.js',
    ...selectionIn(`import typeof Renderer from './renderer';
import typeof * as Flags from './flags';
import {typeof run as Run, type Id, start} from './run';
const «id» = start();
stop(id);`),
    expected: `import typeof Renderer from './renderer';
import typeof * as Flags from './flags';
import {typeof run as Run, type Id, start} from './run';
const id = start();
console.log("🚀 ~ id:", id)
stop(id);`,
  },
  {
    name: 'a Flow file with an object type with a spread, an exact one and one with read-only keys',
    fileExtension: '.js',
    ...selectionIn(`type Props = {...Shared, +id: string, -set?: string, [key: string]: mixed, ...};
type Exact = {| id: string |};
function read(props: {+id: string, ...}) {
  const «id» = props.id;
  return id;
}`),
    expected: `type Props = {...Shared, +id: string, -set?: string, [key: string]: mixed, ...};
type Exact = {| id: string |};
function read(props: {+id: string, ...}) {
  const id = props.id;
  console.log("🚀 ~ read ~ id:", id)
  return id;
}`,
  },
  {
    name: 'a Flow file with a function type without the names of its parameters',
    fileExtension: '.js',
    ...selectionIn(`type Listener = (Event, ?string) => void;
type Mapper = string => number;
const add = (listener: Event => void): (() => void) => {
  const «size» = listeners.push(listener);
  return () => remove(size);
};`),
    expected: `type Listener = (Event, ?string) => void;
type Mapper = string => number;
const add = (listener: Event => void): (() => void) => {
  const size = listeners.push(listener);
  console.log("🚀 ~ add ~ size:", size)
  return () => remove(size);
};`,
  },
  {
    name: 'a Flow file with a limit on a type parameter',
    fileExtension: '.js',
    ...selectionIn(`class Store<+T: Object = {}> extends Base<T> {
  +items: Array<T>;
  static +shared: ?Store<any> = null;
  find<K: $Keys<T>>(key: K): ?T {
    const «item» = this.items.find(has(key));
    return item;
  }
}`),
    expected: `class Store<+T: Object = {}> extends Base<T> {
  +items: Array<T>;
  static +shared: ?Store<any> = null;
  find<K: $Keys<T>>(key: K): ?T {
    const item = this.items.find(has(key));
    console.log("🚀 ~ Store ~ find ~ item:", item)
    return item;
  }
}`,
  },
  {
    name: 'a Flow file with a cast',
    fileExtension: '.js',
    ...selectionIn(`const «size» = ((value: any): number);
use(size as ?number);`),
    expected: `const size = ((value: any): number);
console.log("🚀 ~ size:", size)
use(size as ?number);`,
  },
  {
    name: 'a Flow file with declarations of types only',
    fileExtension: '.js',
    ...selectionIn(`declare var __DEV__: boolean;
declare function warn(string, ...args: Array<mixed>): void;
declare class Emitter {
  +size: number;
  @@iterator(): Iterator<string>;
}
declare export function start(void): void;
declare module.exports: {start: () => void};
const «emitter» = new Emitter();
emitter.emit();`),
    expected: `declare var __DEV__: boolean;
declare function warn(string, ...args: Array<mixed>): void;
declare class Emitter {
  +size: number;
  @@iterator(): Iterator<string>;
}
declare export function start(void): void;
declare module.exports: {start: () => void};
const emitter = new Emitter();
console.log("🚀 ~ emitter:", emitter)
emitter.emit();`,
  },
  {
    name: 'a Flow file with a component',
    fileExtension: '.js',
    ...selectionIn(`export default component Card(title: string, size as «width»: ?number = 1, ...rest: Props) renders Box {
  return <Box title={title} width={width} {...rest} />;
}`),
    expected: `export default component Card(title: string, size as width: ?number = 1, ...rest: Props) renders Box {
  console.log("🚀 ~ Card ~ width:", width)
  return <Box title={title} width={width} {...rest} />;
}`,
  },
  {
    name: 'a Flow file with a hook',
    fileExtension: '.js',
    ...selectionIn(`hook useSize(ref: RefObject): ?number {
  const «size» = measure(ref);
  return size;
}`),
    expected: `hook useSize(ref: RefObject): ?number {
  const size = measure(ref);
  console.log("🚀 ~ useSize ~ size:", size)
  return size;
}`,
  },
  {
    name: 'a Flow file with a method called in a cast',
    fileExtension: '.js',
    ...selectionIn(`const first = ((store.«items».at(0): any): Item);
use(first);`),
    expected: `const first = ((store.items.at(0): any): Item);
console.log("🚀 ~ store.items:", store.items)
use(first);`,
  },
  {
    name: 'a Flow file whose log would be in a type goes above it, as in TypeScript',
    fileExtension: '.js',
    ...selectionIn(`type Size = {
  +width: number,
  «height»: ?number,
};
start();`),
    expected: `  console.log("🚀 ~ height:", height)
type Size = {
  +width: number,
  height: ?number,
};
start();`,
  },
  {
    name: 'a Flow file with declarations without semicolons',
    fileExtension: '.js',
    ...selectionIn(`declare export * from './shared'
declare export {start} from './start'
declare type Id = ?string
const «id» = read()
use(id)`),
    expected: `declare export * from './shared'
declare export {start} from './start'
declare type Id = ?string
const id = read()
console.log("🚀 ~ id:", id)
use(id)`,
  },
];
