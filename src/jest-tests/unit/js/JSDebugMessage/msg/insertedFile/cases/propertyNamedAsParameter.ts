import { selectionIn, type InsertedFileCase } from './types';

/** A property or a variable can have the name of a parameter of the same line. */
export const propertyNamedAsParameterCases: InsertedFileCase[] = [
  {
    name: 'the property compared with the parameter is the one logged',
    ...selectionIn(`retain(blocks, (id) => id !== block.«id»);
done();`),
    expected: `retain(blocks, (id) => {
  console.log("🚀 ~ block.id:", block.id)
  return id !== block.id;
});
done();`,
  },
  {
    name: 'the parameter compared with the property is the one logged',
    ...selectionIn(`retain(blocks, («id») => id !== block.id);`),
    expected: `retain(blocks, (id) => {
  console.log("🚀 ~ id:", id)
  return id !== block.id;
});`,
  },
  {
    name: 'the property a callback goes over is logged before the condition',
    ...selectionIn(`if (dep.«path».every((path) => !path.optional)) {
  run();
}`),
    expected: `console.log("🚀 ~ dep.path:", dep.path)
if (dep.path.every((path) => !path.optional)) {
  run();
}`,
  },
  {
    name: 'the property whose method takes the callback is logged before the call',
    ...selectionIn(`compiler.hooks.«compilation».tap(NAME, (compilation) => {
  compilation.run();
});`),
    expected: `console.log("🚀 ~ compiler.hooks.compilation:", compiler.hooks.compilation)
compiler.hooks.compilation.tap(NAME, (compilation) => {
  compilation.run();
});`,
  },
  {
    name: 'the variable a callback goes over is not its parameter',
    ...selectionIn(
      `const first = «text».split('\\n').filter((text) => text.trim())[0];
done();`,
    ),
    expected: `const first = text.split('\\n').filter((text) => text.trim())[0];
console.log("🚀 ~ text:", text)
done();`,
  },
  {
    name: 'a key named as the parameter has its own value logged',
    ...selectionIn(`const rows = list.map((id) => ({ «id»: ids[id].value }));`),
    expected: `const rows = list.map((id) => {
  console.log("🚀 ~ ids[id].value:", ids[id].value)
  return { id: ids[id].value };
});`,
  },
];
