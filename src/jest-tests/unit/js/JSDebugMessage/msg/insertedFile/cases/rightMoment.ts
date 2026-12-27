import { insertedLog, selectionIn, type InsertedFileCase } from './types';

/** Selections whose log used to miss the moment when, or the place where, they have their value. */
export const rightMomentCases: InsertedFileCase[] = [
  insertedLog(
    'a variable given a value by destructuring is logged after it',
    '.js',
    `let user, settings;

async function loadDashboard() {
  [«user», settings] = await Promise.all([
    api.getUser(),
    api.getSettings(),
  ]);
>>  console.log("🚀 ~ loadDashboard ~ user:", user)
  renderDashboard(user, settings);
}`,
  ),
  insertedLog(
    'an error is logged in the catch, even with a comment after its brace',
    '.js',
    `export async function saveDraft(draft) {
  try {
    await api.saveDraft(draft);
  } catch («err») { /* offline: keep it for the next sync */
>>    console.log("🚀 ~ saveDraft ~ err:", err)
    offlineQueue.push(draft);
  }
}`,
  ),
  insertedLog(
    'an error is logged in the catch, under a comment of several lines',
    '.js',
    `try {
  save();
} catch («err») { /* offline:
  keep it for the next sync */
>>  console.log("🚀 ~ err:", err)
  queue.push(draft);
}`,
  ),
  {
    name: 'the variable a short arrow assigns is logged once it has its value',
    fileExtension: '.js',
    ...selectionIn(`function readBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => «body» += chunk);
    req.on('end', () => resolve(body));
  });
}`),
    expected: `function readBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      console.log("🚀 ~ readBody ~ body:", body)
      return body;
    });
    req.on('end', () => resolve(body));
  });
}`,
  },
  {
    name: 'the property a short arrow assigns is logged once it has its value',
    fileExtension: '.js',
    ...selectionIn(`const start = (app) => (app.«port» = 80);`),
    expected: `const start = (app) => {
  app.port = 80;
  console.log("🚀 ~ start ~ app.port:", app.port)
  return app.port;
};`,
  },
  insertedLog(
    'the default value of a parameter is logged in the function',
    '.ts',
    `import { api } from './api';

const pageSize = 20;

export async function listOrders(limit = «pageSize») {
>>  console.log("🚀 ~ listOrders ~ pageSize:", pageSize)
  return api.get('/orders', { limit });
}`,
  ),
  insertedLog(
    'the default value of a parameter is logged in the function of a Vue file',
    '.vue',
    `<template>
  <p>{{ format(12) }}</p>
</template>

<script setup>
import { useCurrency } from './currency'

const currency = useCurrency()

function format(amount, unit = «currency») {
>>  console.log("🚀 ~ format ~ currency:", currency)
  return amount + unit
}
</script>`,
  ),
  insertedLog(
    'a value Svelte computes again is logged each time',
    '.svelte',
    `<script>
  export let items = [];
  $: «total» = items.reduce((sum, item) => sum + item.price, 0);
>>  $: console.log("🚀 ~ total:", total)
</script>

<p>{total}</p>`,
  ),
  insertedLog(
    'a value in a block Svelte runs again is logged in the block',
    '.svelte',
    `<script>
  export let items = [];
  $: {
    const «total» = count(items);
>>    console.log("🚀 ~ total:", total)
    save(total);
  }
</script>`,
  ),
  insertedLog(
    'a value read in the callback of a condition is logged in the callback',
    '.ts',
    `export function checkout(cart: Cart) {
  if (
    cart.items.some((item) => {
>>      console.log("🚀 ~ checkout ~ item.price:", item.price)
      return «item.price» > 100;
    })
  ) {
    applyInsurance(cart);
  }
}`,
  ),
  insertedLog(
    'a variable the head of a while assigns is logged in the loop',
    '.ts',
    `export function findTags(text: string) {
  const re = /#(\\w+)/g;
  const tags = [];
  let match;
  while ((«match» = re.exec(text)) !== null) {
>>    console.log("🚀 ~ findTags ~ match:", match)
    tags.push(match[1]);
  }
  return tags;
}`,
  ),
  insertedLog(
    'a key that is not a name is read with brackets',
    '.ts',
    `export const badges = {
  'in-progress': { «label»: getLabel(), color: theme.blue },
};
>>console.log("🚀 ~ badges['in-progress'].label:", badges['in-progress'].label)
show(badges);`,
  ),
  insertedLog(
    'a key that is a number is read with brackets',
    '.ts',
    `const pages = {
  404: { «title»: 'Not found' },
};
>>console.log("🚀 ~ pages[404].title:", pages[404].title)
show(pages);`,
  ),
  insertedLog(
    'a variable destructured over several lines with a default value is logged after it',
    '.tsx',
    `export function useWindow(id: string, windows: Windows) {
  const {
    «title» = '',
    resizable = false,
  } = windows[id] || {};
>>  console.log("🚀 ~ useWindow ~ title:", title)
  return { title, resizable };
}`,
  ),
  insertedLog(
    'a variable destructured over several lines from a value with a type is logged after it',
    '.ts',
    `const {
  id,
  «title»,
} = props as Props;
>>console.log("🚀 ~ title:", title)
render(title);`,
  ),
  insertedLog(
    'a variable destructured over several lines from a list is logged after it',
    '.ts',
    `const [
  first,
  «second»,
] = [...args];
>>console.log("🚀 ~ second:", second)
render(second);`,
  ),
  {
    name: 'a loop without braces gets some for the log of its variable',
    ...selectionIn(`export function cartTotal(items: { price: number }[]) {
  let total = 0;
  for (const «item» of items) total += item.price;
  return total;
}`),
    expected: `export function cartTotal(items: { price: number }[]) {
  let total = 0;
  for (const item of items) {
    console.log("🚀 ~ cartTotal ~ item:", item)
    total += item.price;
  }
  return total;
}`,
  },
  {
    name: 'a loop without braces over two lines gets some for the log of its variable',
    fileExtension: '.js',
    ...selectionIn(`for (let «i» = 0; i < rows.length; i++) // all of them
  sum += rows[i];
done();`),
    expected: `for (let i = 0; i < rows.length; i++) { // all of them
  console.log("🚀 ~ i:", i)
  sum += rows[i];
}
done();`,
  },
  {
    name: 'a loop without braces gets some for the log of what its body reads',
    fileExtension: '.js',
    ...selectionIn(`for (const item of items) total += item.«price»;`),
    expected: `for (const item of items) {
  total += item.price;
  console.log("🚀 ~ item.price:", item.price)
}`,
  },
  insertedLog(
    'a variable read in the list of declarations that gives its value is logged after the list',
    '.js',
    `function initials(user) {
  const parts = user.name.split(' '),
    count = «parts».length;
>>  console.log("🚀 ~ initials ~ parts:", parts)
  return count > 1 ? parts[0][0] + parts[1][0] : parts[0][0];
}`,
  ),
  insertedLog(
    'a variable a condition assigns is logged in the if',
    '.ts',
    `export function parseVersion(text: string) {
  let match: RegExpExecArray | null = null;
  if ((«match» = /(\\d+)\\.(\\d+)/.exec(text))) {
>>    console.log("🚀 ~ parseVersion ~ match:", match)
    return { major: match[1], minor: match[2] };
  }
  return null;
}`,
  ),
  insertedLog(
    'a property read in the head of a for is logged in the loop',
    '.ts',
    `export function values(head: Node | null) {
  const result: string[] = [];
  for (let node = head; node !== null; node = node.«next») {
>>    console.log("🚀 ~ values ~ node.next:", node.next)
    result.push(node.value);
  }
  return result;
}`,
  ),
  insertedLog(
    'the condition of a do while is logged at the end of the loop',
    '.ts',
    `export function digits(value: number) {
  const result: number[] = [];
  let rest = value;
  do {
    result.unshift(rest % 10);
    rest = Math.floor(rest / 10);
>>    console.log("🚀 ~ digits ~ rest:", rest)
  } while («rest» > 0);
  return result;
}`,
  ),
  insertedLog(
    'the condition of a do while its body always leaves is logged before it leaves',
    '.js',
    `function once(props) {
  do {
    run();
>>    console.log("🚀 ~ once ~ props.again:", props.again)
    break;
  } while («props.again»);
}`,
  ),
  {
    name: 'a catch written on one line is opened',
    ...selectionIn(`export function parseJson(text: string) {
  try { return JSON.parse(text); } catch («error») { return String(error); }
}`),
    expected: `export function parseJson(text: string) {
  try { return JSON.parse(text); } catch (error) {
    console.log("🚀 ~ parseJson ~ error:", error)
    return String(error);
  }
}`,
  },
  insertedLog(
    'a variable read by a statement that starts with a semicolon is logged before it',
    '.ts',
    `if (ok) {
  const run = build()
>>  console.log("🚀 ~ run:", run)
  ;(api as any).run =
    «run»
}`,
  ),
  insertedLog(
    'a variable declared before the for in that changes it is logged in the loop',
    '.ts',
    `let key;
for («key» in props) {
>>  console.log("🚀 ~ key:", key)
  use(props[key]);
}`,
  ),
  insertedLog(
    'a variable declared before the for of that changes it is logged in the loop',
    '.ts',
    `let row;
for («row» of rows) {
>>  console.log("🚀 ~ row:", row)
  use(row);
}`,
  ),
  insertedLog(
    'a variable counted earlier on the line of a block is logged after it',
    '.ts',
    `function parse(text: string) {
  let depth = 0;
  for (const char of text) {
    if (char === '}') { depth--; if («depth» === 0) { stop(); } }
>>    console.log("🚀 ~ parse ~ depth:", depth)
  }
}`,
  ),
  {
    name: 'a variable counted earlier on a line that leaves is logged in between',
    fileExtension: '.ts',
    ...selectionIn(`function parse(text: string) {
  let depth = 0;
  for (const char of text) {
    if (char === '}') { depth--; if («depth» === 0) { return stop(); } }
  }
}`),
    expected: `function parse(text: string) {
  let depth = 0;
  for (const char of text) {
    if (char === '}') {
      depth--;
      console.log("🚀 ~ parse ~ depth:", depth)
      if (depth === 0) { return stop(); }
    }
  }
}`,
  },
  {
    name: 'a variable the head of a loop changes is logged in the loop',
    fileExtension: '.js',
    ...selectionIn(`function left(el) {
  var total = el.offset;
  while ((el = el.parent) != null) { total += «el».offset; }
  return total;
}`),
    expected: `function left(el) {
  var total = el.offset;
  while ((el = el.parent) != null) {
    total += el.offset;
    console.log("🚀 ~ left ~ el:", el)
  }
  return total;
}`,
  },
  insertedLog(
    'a variable of a reactive statement declared under it',
    '.svelte',
    `<script>
  $: fullWidth = «isLarge»;
>>  $: console.log("🚀 ~ isLarge:", isLarge)
  let isLarge = false;
</script>`,
  ),
  insertedLog(
    'a call in a reactive statement over several lines',
    '.svelte',
    `<script>
>>  $: console.log("🚀 ~ isImage(path):", isImage(path))
  $: preview = «isImage(path)»
    ? 'large'
    : 'small';
  const isImage = (path) => path.endsWith('.png');
</script>`,
  ),
];
