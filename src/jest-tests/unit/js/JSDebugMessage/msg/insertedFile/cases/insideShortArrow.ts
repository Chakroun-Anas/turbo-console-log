import { insertedLog, selectionIn, type InsertedFileCase } from './types';

/** What a short arrow function reads is logged in it: each time it runs. */
export const insideShortArrowCases: InsertedFileCase[] = [
  {
    name: 'a property read by a computed value is logged in it',
    fileExtension: '.ts',
    ...selectionIn(
      `const help = computed(() => availability.«value» === 'off' ? a : b);`,
    ),
    expected: `const help = computed(() => {
  console.log("🚀 ~ availability.value:", availability.value)
  return availability.value === 'off' ? a : b;
});`,
  },
  {
    name: 'a property path read by a callback is logged in it',
    fileExtension: '.ts',
    ...selectionIn(`class Keys {
  constructor() {
    this.register(this.onChange, (e) => e.contains(«this.profile.resource»));
  }
}`),
    expected: `class Keys {
  constructor() {
    this.register(this.onChange, (e) => {
      console.log("🚀 ~ Keys ~ constructor ~ this.profile.resource:", this.profile.resource)
      return e.contains(this.profile.resource);
    });
  }
}`,
  },
  {
    name: 'a text built by a callback is logged in it',
    fileExtension: '.ts',
    ...selectionIn('expect(() => upload(name, «`asset${type}`»)).toThrow();'),
    expected: `expect(() => {
  console.log("🚀 ~ \`asset\${type}\`:", \`asset\${type}\`)
  return upload(name, \`asset\${type}\`);
}).toThrow();`,
  },
  {
    name: 'a call in a callback inside another one is logged in the inner one',
    fileExtension: '.ts',
    ...selectionIn(
      `new Promise((resolve) => server.close(() => «resolve()»));`,
    ),
    expected: `new Promise((resolve) => server.close(() => {
  console.log("🚀 ~ resolve():", resolve())
  return resolve();
}));`,
  },
  {
    name: 'a parameter read by a callback inside another one is logged in the inner one',
    fileExtension: '.ts',
    ...selectionIn(
      `servers.map((target) => new Promise((done) => «target».close(done)));`,
    ),
    expected: `servers.map((target) => new Promise((done) => {
  console.log("🚀 ~ target:", target)
  return target.close(done);
}));`,
  },
  {
    name: 'a property on a line of its own in a short arrow is logged in it',
    fileExtension: '.ts',
    ...selectionIn(`const changed = filter(
  onChange,
  (e) =>
    e.affects(Setting.«Default») || e.affects(Setting.Global),
);`),
    expected: `const changed = filter(
  onChange,
  (e) => {
    console.log("🚀 ~ Setting.Default:", Setting.Default)
    return e.affects(Setting.Default) || e.affects(Setting.Global);
  },
);`,
  },
  insertedLog(
    'a property in a list beside a short arrow is logged outside of it',
    '.ts',
    `function useId() {
>>  console.log("🚀 ~ useId ~ store.id:", store.id)
  return useMemo(() => store.id, [store.«id»]);
}`,
  ),
  insertedLog(
    'a property in a block inside a short arrow keeps its line',
    '.ts',
    `const run = () => items.forEach((item) => {
  open(config.«path», item);
>>  console.log("🚀 ~ run ~ config.path:", config.path)
});`,
  ),
];
