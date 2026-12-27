import { insertedLog, type InsertedFileCase } from './types';

/** Valid files that the parser used to refuse as a whole. */
export const acceptedSyntaxCases: InsertedFileCase[] = [
  insertedLog(
    'a .tsx file with a generic arrow function that extends a type',
    '.tsx',
    `export const Select = <T extends { id: string }>({ options, value }: Props<T>) => {
  const «selected» = options.find((option) => option.id === value);
>>  console.log("🚀 ~ Select ~ selected:", selected)
  return <span>{selected?.id}</span>;
};`,
  ),
  insertedLog(
    'a .tsx file with a function type at the end of a JSX attribute',
    '.tsx',
    `export function Menu({ open }: Props) {
  const «target» = open();
>>  console.log("🚀 ~ Menu ~ target:", target)
  return <Popup target={target as () => Element} />;
}`,
  ),
  insertedLog(
    'a .tsx file with the function type of a parameter in a JSX attribute',
    '.tsx',
    `export function Menu({ open }: Props) {
  const «target» = open();
>>  console.log("🚀 ~ Menu ~ target:", target)
  return <Popup onClose={(done: () => void) => done()}>{target}</Popup>;
}`,
  ),
  insertedLog(
    'a .tsx file with an interface that starts with a generic call signature',
    '.tsx',
    `interface Open {
  <Props, Result>(component: Props): Result;
  <Props extends object>(component: Props): void;
}
const «open» = createOpen();
>>console.log("🚀 ~ open:", open)
open(<Dialog />);`,
  ),
  insertedLog(
    'a file with a component named like a type it imports',
    '.tsx',
    `import type { Contact } from './types';
export default function Contact() {
  const «id» = useId();
>>  console.log("🚀 ~ Contact ~ id:", id)
  return <p>{id}</p>;
}`,
  ),
  insertedLog(
    'a file with a constant named like a type it imports among values',
    '.ts',
    `import { type Chapter, load } from './chapters';
const Chapter = { first: 1 };
const «chapter» = load(Chapter.first);
>>console.log("🚀 ~ chapter:", chapter)
export type { Chapter };`,
  ),
  insertedLog(
    'a file with a class named like the default type it imports',
    '.ts',
    `import type Order from './order';
import type * as Shop from './shop';
class Order {}
const Shop = open();
const «order» = new Order();
>>console.log("🚀 ~ order:", order)
send(order);`,
  ),
  insertedLog(
    'a file with a decorator after a type without semicolon',
    '.ts',
    `type Order = {
  price: number
}

@Injectable()
export class OrdersService {
  total(orders: Order[]) {
    const «total» = sum(orders)
>>    console.log("🚀 ~ OrdersService ~ total ~ total:", total)
    return total
  }
}`,
  ),
  insertedLog(
    'a file with a decorator after a member without semicolon',
    '.ts',
    `class Card {
  title: string
  @Input() size: number
  @Input() color

  show() {
    const «size» = this.size
>>    console.log("🚀 ~ Card ~ show ~ size:", size)
    return size
  }
}`,
  ),
  insertedLog(
    'a CommonJS file with a variable named like a reserved word',
    '.js',
    `const package = require('../package.json');

const «banner» = package.name;
>>console.log("🚀 ~ banner:", banner)
start(banner);`,
  ),
  insertedLog(
    'a CommonJS file with a return outside of a function',
    '.js',
    `const «options» = readOptions();
>>console.log("🚀 ~ options:", options)
if (!options) {
  return;
}
start(options);`,
  ),
  insertedLog(
    'an Astro file that redirects from its frontmatter',
    '.astro',
    `---
import { getUser } from '../lib/auth';

const «user» = await getUser(Astro.request);
>>console.log("🚀 ~ user:", user)

if (!user) {
  return Astro.redirect('/login');
}
---

<h1>Hello {user.name}</h1>`,
  ),
  insertedLog(
    'an object with async methods named like words of TypeScript',
    '.ts',
    `const «timeout» = 100;
>>console.log("🚀 ~ timeout:", timeout)
const route = {
  async assert(request: Request) {},
  async *type() {},
  async declare() {},
  get module() { return 1; },
  async: true,
};`,
  ),
];
