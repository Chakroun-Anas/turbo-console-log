import { selectionIn, type InsertedFileCase } from './types';

/** A loop variable has a value in the loop only: its log is the first line of it. */
export const loopVariableCases: InsertedFileCase[] = [
  {
    name: 'a loop variable with the name of the property it loops over is logged in the loop',
    ...selectionIn(`for (const «path» of dep.path) {
  walk(path);
}`),
    expected: `for (const path of dep.path) {
  console.log("🚀 ~ path:", path)
  walk(path);
}`,
  },
  {
    name: 'a destructured loop variable with the name of the property it loops over is logged in the loop',
    ...selectionIn(`for (const [name, «results»] of output.results) {
  walk(results);
}`),
    expected: `for (const [name, results] of output.results) {
  console.log("🚀 ~ results:", results)
  walk(results);
}`,
  },
  {
    name: 'the key of a for in with the name of a property is logged in the loop',
    ...selectionIn(`for (const «key» in store.key) {
  walk(key);
}`),
    expected: `for (const key in store.key) {
  console.log("🚀 ~ key:", key)
  walk(key);
}`,
  },
  {
    name: 'a loop variable with the name of a property given to a function is logged in the loop',
    ...selectionIn(`for (const «item» of load(order.item)) {
  walk(item);
}`),
    expected: `for (const item of load(order.item)) {
  console.log("🚀 ~ item:", item)
  walk(item);
}`,
  },
  {
    name: 'a loop variable destructured over several lines is logged in the loop',
    ...selectionIn(`for (const {
  id,
  «label»,
} of rows) {
  walk(label);
}`),
    expected: `for (const {
  id,
  label,
} of rows) {
  console.log("🚀 ~ label:", label)
  walk(label);
}`,
  },
  {
    name: 'a loop variable before a list written over several lines is logged in the loop',
    ...selectionIn(`for (const «size» of [
  small.size,
  large.size,
]) {
  walk(size);
}`),
    expected: `for (const size of [
  small.size,
  large.size,
]) {
  console.log("🚀 ~ size:", size)
  walk(size);
}`,
  },
  {
    name: 'the property a loop goes over is logged before the loop',
    ...selectionIn(`for (const path of dep.«path») {
  walk(path);
}`),
    expected: `console.log("🚀 ~ dep.path:", dep.path)
for (const path of dep.path) {
  walk(path);
}`,
  },
];
