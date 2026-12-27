import { selectionIn, type InsertedFileCase } from './types';

/** `marked` has the selection in `«»`, `expected` is the file the user gets. */
function rewritten(
  name: string,
  fileExtension: string,
  marked: string,
  expected: string,
): InsertedFileCase {
  return { name, fileExtension, ...selectionIn(marked), expected };
}

/** Several statements share a line: the line is cut where the log goes. */
export const sharedLineCases: InsertedFileCase[] = [
  rewritten(
    'a property written in a case on one line',
    '.ts',
    `function change(kind: string) {
  switch (kind) {
    case 'branch': service.«state» = kind; break;
    case 'none': service.state = undefined; break;
  }
}`,
    `function change(kind: string) {
  switch (kind) {
    case 'branch': service.state = kind;
      console.log("🚀 ~ change ~ service.state:", service.state)
      break;
    case 'none': service.state = undefined; break;
  }
}`,
  ),
  rewritten(
    'a variable written in a case on one line',
    '.js',
    `function move(key, step) {
  let hue = 0;
  switch (key) {
    case 'ArrowUp': «hue» = Math.max(0, hue - step); break;
    case 'Home': hue = 0; break;
  }
  return hue;
}`,
    `function move(key, step) {
  let hue = 0;
  switch (key) {
    case 'ArrowUp': hue = Math.max(0, hue - step);
      console.log("🚀 ~ move ~ hue:", hue)
      break;
    case 'Home': hue = 0; break;
  }
  return hue;
}`,
  ),
  rewritten(
    'a constant that only exists in the cases of its line',
    '.ts',
    `function count(kind: string) {
  switch (kind) { case 'a': const «size» = read(); case 'b': run(); }
}`,
    `function count(kind: string) {
  switch (kind) { case 'a': const size = read();
    console.log("🚀 ~ count ~ size:", size)
  case 'b': run(); }
}`,
  ),
  rewritten(
    'a variable declared on the line of the code that returns it',
    '.js',
    `const nodes = {
  only: function (m) {
    var p = xpath.pseudos; return «p».first(m) + p.last(m);
  },
};`,
    `const nodes = {
  only: function (m) {
    var p = xpath.pseudos;
    console.log("🚀 ~ only ~ p:", p)
    return p.first(m) + p.last(m);
  },
};`,
  ),
  rewritten(
    'a constant of a namespace on one line',
    '.ts',
    `namespace Sizes { export const «small» = 1; }
run();`,
    `namespace Sizes { export const small = 1;
  console.log("🚀 ~ small:", small)
}
run();`,
  ),
  rewritten(
    'a variable the statement in front of it on the line changes',
    '.js',
    `function parse(text) {
  var parts;
  parts = text.split('?'); if ( «parts» ) { return parts; }
  return text;
}`,
    `function parse(text) {
  var parts;
  parts = text.split('?');
  console.log("🚀 ~ parse ~ parts:", parts)
  if ( parts ) { return parts; }
  return text;
}`,
  ),
  rewritten(
    'a parameter counted in the function of its line is logged once it is',
    '.js',
    `const reader = {
  next: function (data, o) { while (data[o] != 0) «o»++; return o; },
};`,
    `const reader = {
  next: function (data, o) { while (data[o] != 0) {
    o++;
    console.log("🚀 ~ next ~ o:", o)
  } return o; },
};`,
  ),
  rewritten(
    'an item read by the parameters of two functions of the line',
    '.js',
    `run(function (list) { function read(key) { return «list[key]»; } read(1); });`,
    `run(function (list) { function read(key) {
  console.log("🚀 ~ read ~ list[key]:", list[key])
  return list[key];
} read(1); });`,
  ),
];
