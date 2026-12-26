import { selectionIn, type InsertedFileCase } from './types';

/** A property can have the name of the variable that receives the result. */
export const propertyNamedAsResultCases: InsertedFileCase[] = [
  {
    name: 'a property in a callback is logged in it, not after the result of the same name',
    ...selectionIn(`const messages = results.filter((item) => {
  return item.«messages».length > 0;
});`),
    expected: `const messages = results.filter((item) => {
  console.log("🚀 ~ item.messages:", item.messages)
  return item.messages.length > 0;
});`,
  },
  {
    name: 'a property in a condition of a callback is logged before the condition',
    ...selectionIn(`const items = orders.flatMap((order) => {
  if (order.«items».length === 0) return [];
  return order.items;
});`),
    expected: `const items = orders.flatMap((order) => {
  console.log("🚀 ~ order.items:", order.items)
  if (order.items.length === 0) return [];
  return order.items;
});`,
  },
  {
    name: 'a key in a callback has its value logged in the callback',
    ...selectionIn(`const user = await create((draft) => {
  return { «user»: draft.user };
});`),
    expected: `const user = await create((draft) => {
  console.log("🚀 ~ draft.user:", draft.user)
  return { user: draft.user };
});`,
  },
  {
    name: 'a key returned by a short arrow has its value logged in the arrow',
    ...selectionIn(`const a = useStore((state) => ({
  «a»: state.a,
}));`),
    expected: `const a = useStore((state) => {
  console.log("🚀 ~ state.a:", state.a)
  return {
    a: state.a,
  };
});`,
  },
  {
    name: 'a property in the callback of a reassignment is logged in the callback',
    ...selectionIn(`let rows = [];
rows = pages.flatMap((page) => {
  return page.«rows».slice(1);
});`),
    expected: `let rows = [];
rows = pages.flatMap((page) => {
  console.log("🚀 ~ page.rows:", page.rows)
  return page.rows.slice(1);
});`,
  },
  {
    name: 'a property that receives the same value is logged after both assignments',
    ...selectionIn(`let path;
path = analyzer.«path» = new Path({
  origin,
});
start(path);`),
    expected: `let path;
path = analyzer.path = new Path({
  origin,
});
console.log("🚀 ~ analyzer.path:", analyzer.path)
start(path);`,
  },
];
