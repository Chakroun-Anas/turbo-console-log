import { insertedLog, selectionIn, type InsertedFileCase } from './types';

function rewritten(
  name: string,
  marked: string,
  expected: string,
  fileExtension = '.js',
): InsertedFileCase {
  return { name, fileExtension, ...selectionIn(marked), expected };
}

/** What a `return` gives a value to is logged once it has it. */
export const writtenInReturnCases: InsertedFileCase[] = [
  rewritten(
    'a property counted in a return is logged after it',
    `class Shell {
  nextRead() {
    return ++«this.reads»;
  }
}`,
    `class Shell {
  nextRead() {
    ++this.reads;
    console.log("🚀 ~ Shell ~ nextRead ~ this.reads:", this.reads)
    return this.reads;
  }
}`,
  ),
  rewritten(
    'a value a return keeps for later is logged once it is there',
    `function storeOf(key) {
  // One for each key
  return («stores[key]» ??= createStore(key)); // kept
}`,
    `function storeOf(key) {
  // One for each key
  stores[key] ??= createStore(key);
  console.log("🚀 ~ storeOf ~ stores[key]:", stores[key])
  return stores[key]; // kept
}`,
  ),
  rewritten(
    'a property a return assigns over several lines is logged after it',
    `class Route {
  get handler() {
    if (this.known) return this.known;
    return (this.«known» = createHandler({
      model() {
        return null;
      },
    }));
  }
}`,
    `class Route {
  get handler() {
    if (this.known) return this.known;
    this.known = createHandler({
      model() {
        return null;
      },
    });
    console.log("🚀 ~ Route ~ handler ~ this.known:", this.known)
    return this.known;
  }
}`,
  ),
  rewritten(
    'a value assigned in the middle of a return is logged once it is there',
    `function load(id) {
  return cache[id] || («cache[id]» = read(id));
}`,
    `function load(id) {
  const result = cache[id] || (cache[id] = read(id));
  console.log("🚀 ~ load ~ cache[id]:", cache[id])
  return result;
}`,
  ),
  rewritten(
    'a variable read after a return changes it is logged after the change',
    `function match(tokens) {
  const result = [];
  return join(result, (tokens = tokens.slice(1)), size(«tokens»));
}`,
    `function match(tokens) {
  const result = [];
  const returned = join(result, (tokens = tokens.slice(1)), size(tokens));
  console.log("🚀 ~ match ~ tokens:", tokens)
  return returned;
}`,
  ),
  rewritten(
    'a variable counted in the value of a short arrow is logged after it',
    `const api = {
  fetch: async () => ++«calls» === 1 ? first() : second(),
};`,
    `const api = {
  fetch: async () => {
    const result = ++calls === 1 ? first() : second();
    console.log("🚀 ~ fetch ~ calls:", calls)
    return result;
  },
};`,
  ),
  rewritten(
    'a return that counts gets braces when its if has none',
    `function next(done) {
  if (!done) return ++«count»;
  return 0;
}`,
    `function next(done) {
  if (!done) {
    ++count;
    console.log("🚀 ~ next ~ count:", count)
    return count;
  }
  return 0;
}`,
  ),
  rewritten(
    'a function on one line is opened when its return counts',
    `const next = function () { return ++«count»; };`,
    `const next = function () {
  ++count;
  console.log("🚀 ~ next ~ count:", count)
  return count;
};`,
  ),
  rewritten(
    'an error kept by a throw is logged once it is there',
    `function fail(message) {
  throw («lastError» = new Error(message));
}`,
    `function fail(message) {
  lastError = new Error(message);
  console.log("🚀 ~ fail ~ lastError:", lastError)
  throw lastError;
}`,
  ),
  insertedLog(
    'a variable a return reads and then counts is logged with the value it reads',
    '.js',
    `function nextId() {
>>  console.log("🚀 ~ nextId ~ index:", index)
  return ids[«index»++];
}`,
  ),
  insertedLog(
    'a variable changed by another branch of an if keeps its log before it',
    '.js',
    `function read(token) {
>>  console.log("🚀 ~ read ~ scope.kind:", scope.kind)
  if (token === '}') scope = scope.parent;
  else if (token === «scope.kind») close();
}`,
  ),
  insertedLog(
    'a variable given a value by the test of a do while is logged in its body',
    '.js',
    `function isMarked(node) {
  do {
>>    console.log("🚀 ~ isMarked ~ node:", node)
    if (node.marked) return true;
  } while ((«node» = node.parentNode) && node.nodeType === 1);
  return false;
}`,
  ),
  {
    name: 'a variable written before the comma of a return',
    fileExtension: '.js',
    ...selectionIn(`function init() {
  return fn && («res» = fn()), res;
}`),
    expected: `function init() {
  const result = (fn && (res = fn()), res);
  console.log("🚀 ~ init ~ res:", res)
  return result;
}`,
  },
  {
    name: 'an item written before the comma of a short arrow',
    fileExtension: '.ts',
    ...selectionIn(
      `const index = names.reduce((all, name) => ((«all[name]» = null), all), {});`,
    ),
    expected: `const index = names.reduce((all, name) => {
  const result = ((all[name] = null), all);
  console.log("🚀 ~ all[name]:", all[name])
  return result;
}, {});`,
  },
];
