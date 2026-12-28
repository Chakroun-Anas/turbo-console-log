import { withLog, type InsertedFileCase } from './types';

const visibleUsers = `export function useVisibleUsers(users: User[], search: string) {
  const visible = useMemo(() => {
    const visible = users.filter((user) => user.active);
    if (!search) return visible;
    track(visible);
    return visible.filter((user) => user.name.includes(search));
  }, [users, search]);

  let total = 0;
  total = users.reduce((total, user) => {
    notify(total);
    return total + user.age;
  }, 0);

  return visible;
}`;

const loops = `function first(node: Item, keys: string[]) {
  if (
    keys.every((key) => {
      let value = node.values[key];
      if (!Array.isArray(value)) value = [value];
      return value.length > 0;
    })
  ) {
    return node;
  }
  for (let item = node; item; item = item.next) {
    if (item.done) return item;
  }
  return undefined;
}`;

/** A callback can use the name of its result: the log is about the one selected. */
export const sameNameInCallbackCases: InsertedFileCase[] = [
  {
    name: 'a variable of a callback in a condition is logged in the callback',
    code: visibleUsers,
    line: 4,
    selectedVar: 'visible',
    selectionColumn: 24,
    expected: withLog(
      visibleUsers,
      4,
      '    console.log("🚀 ~ useVisibleUsers ~ visible:", visible)',
    ),
  },
  {
    name: 'a variable of a callback given to a function is logged in the callback',
    code: visibleUsers,
    line: 5,
    selectedVar: 'visible',
    selectionColumn: 10,
    expected: withLog(
      visibleUsers,
      6,
      '    console.log("🚀 ~ useVisibleUsers ~ visible:", visible)',
    ),
  },
  {
    name: 'a variable of a callback in its return is logged before the return',
    code: visibleUsers,
    line: 6,
    selectedVar: 'visible',
    selectionColumn: 11,
    expected: withLog(
      visibleUsers,
      6,
      '    console.log("🚀 ~ useVisibleUsers ~ visible:", visible)',
    ),
  },
  {
    name: 'the result of the callback is logged after it',
    code: visibleUsers,
    line: 2,
    selectedVar: 'visible',
    selectionColumn: 8,
    expected: withLog(
      visibleUsers,
      8,
      '  console.log("🚀 ~ useVisibleUsers ~ visible:", visible)',
    ),
  },
  {
    name: 'a parameter of a callback read in it is logged there, not after the assignment',
    code: visibleUsers,
    line: 11,
    selectedVar: 'total',
    selectionColumn: 11,
    expected: withLog(
      visibleUsers,
      12,
      '    console.log("🚀 ~ useVisibleUsers ~ total:", total)',
    ),
  },
  {
    name: 'the step of a loop is logged in the loop',
    code: loops,
    line: 11,
    selectedVar: 'item',
    selectionColumn: 37,
    expected: withLog(loops, 12, '    console.log("🚀 ~ first ~ item:", item)'),
  },
  {
    name: 'the old value of a variable is logged before its assignment, in the callback of a condition too',
    code: loops,
    line: 5,
    selectedVar: 'value',
    selectionColumn: 42,
    expected: withLog(
      loops,
      5,
      '      console.log("🚀 ~ first ~ value:", value)',
    ),
  },
];
