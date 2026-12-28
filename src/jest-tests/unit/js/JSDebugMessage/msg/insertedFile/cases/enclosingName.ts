import { insertedLog, selectionIn, type InsertedFileCase } from './types';

/** The function and the class the label names: the innermost ones around the selection. */
export const enclosingNameCases: InsertedFileCase[] = [
  insertedLog(
    'the label names the key that holds an arrow function',
    '.ts',
    `function createForm(save: Save) {
  return {
    onSubmit: async (values: Values) => {
      const «user» = await save(values);
>>      console.log("🚀 ~ onSubmit ~ user:", user)
      return user;
    },
  };
}`,
  ),
  insertedLog(
    'the label names the key that holds a function',
    '.js',
    `const routes = {
  users: function (req, res) {
    const «page» = req.query.page;
>>    console.log("🚀 ~ users ~ page:", page)
    res.json(find(page));
  },
};`,
  ),
  insertedLog(
    'the label names the key that holds a function in parentheses with a type',
    '.ts',
    `const handlers = {
  click: ((event) => {
    const «target» = event.target;
>>    console.log("🚀 ~ click ~ target:", target)
    focus(target);
  }) as Handler,
};`,
  ),
  insertedLog(
    'the label names a key written between quotes',
    '.js',
    `const actions = {
  'cart/add': (state, item) => {
    const «items» = [...state.items, item];
>>    console.log("🚀 ~ cart/add ~ items:", items)
    return { ...state, items };
  },
};`,
  ),
  insertedLog(
    'the own name of a function comes before the one of its key',
    '.js',
    `const plugin = {
  setup: function install(app) {
    const «version» = app.version;
>>    console.log("🚀 ~ install ~ version:", version)
    check(version);
  },
};`,
  ),
  insertedLog(
    'the label names the field of a class that holds an arrow function',
    '.ts',
    `class Cart {
  private readonly add = (item: Item): void => {
    const «price» = item.price * item.count;
>>    console.log("🚀 ~ Cart ~ add ~ price:", price)
    this.total += price;
  };
}`,
  ),
  insertedLog(
    'the label names the private field of a class that holds a function',
    '.js',
    `class Cart {
  #add = function (item) {
    const «price» = item.price;
>>    console.log("🚀 ~ Cart ~ #add ~ price:", price)
    return price;
  };
}`,
  ),
  insertedLog(
    'the label names the variable that holds a class',
    '.js',
    `const Cart = class {
  add(item) {
    const «price» = item.price;
>>    console.log("🚀 ~ Cart ~ add ~ price:", price)
    this.total += price;
  }
};`,
  ),
  insertedLog(
    'the label names a class given a type',
    '.ts',
    `export const FormControl: FormControlCtor = class FormControl<T = any> {
  setValue(value: T) {
    const «previous» = this.value;
>>    console.log("🚀 ~ FormControl ~ setValue ~ previous:", previous)
    this.notify(previous, value);
  }
} as any;`,
  ),
  insertedLog(
    'the label leaves out a function that is only on the same line',
    '.js',
    `function send(controller) {
  fetch(url, { signal: «controller», onError() {} });
>>  console.log("🚀 ~ send ~ controller:", controller)
}`,
  ),
  insertedLog(
    'the label leaves out the function the selected variable holds',
    '.js',
    `const «double» = (value) => value * 2;
>>console.log("🚀 ~ double:", double)
run(double);`,
  ),
  insertedLog(
    'a method named by the value of a variable has no name to give',
    '.ts',
    `function createModule(methodKey: string) {
  class HostModule {
    static [methodKey](options: Options) {
      const «providers» = options.providers;
>>      console.log("🚀 ~ HostModule ~ createModule ~ providers:", providers)
      return providers;
    }
  }
  return HostModule;
}`,
  ),
  insertedLog(
    'the label names the function when the class is left out',
    '.js',
    `const api = {
  load: async (id) => {
    const «user» = await get(id);
>>    console.log("🚀 ~ load ~ user:", user)
    return user;
  },
};`,
  ),
  {
    ...insertedLog(
      'the label names the class when the function is left out',
      '.js',
      `const Cart = class {
  add = (item) => {
    const «price» = item.price;
>>    console.log("🚀 ~ Cart ~ price:", price)
    return price;
  };
};`,
    ),
    settings: { insertEnclosingFunction: false },
  },
  {
    ...insertedLog(
      'the label names the key when the class is left out',
      '.js',
      `class Shop {
  api = {
    load: async (id) => {
      const «user» = await get(id);
>>      console.log("🚀 ~ load ~ user:", user)
      return user;
    },
  };
}`,
    ),
    settings: { insertEnclosingClass: false },
  },
  {
    name: 'the label names the key of a short arrow that had to be opened',
    fileExtension: '.js',
    ...selectionIn(`const api = {
  load: («id») => get(id),
};`),
    expected: `const api = {
  load: (id) => {
    console.log("🚀 ~ load ~ id:", id)
    return get(id);
  },
};`,
  },
];

/** The text in the label is the one that is selected, character by character. */
export const labelTextCases: InsertedFileCase[] = [
  insertedLog(
    'the label shows the escapes of the selected text',
    '.js',
    `const list = «lines.join('\\n')»;
>>console.log("🚀 ~ lines.join('\\\\n'):", lines.join('\\n'))
save(list);`,
  ),
  insertedLog(
    'the label shows the escapes of the selected template',
    '.js',
    'const title = «`${user.name}\\t${user.age}`»;\n' +
      '>>console.log("🚀 ~ `${user.name}\\\\t${user.age}`:", `${user.name}\\t${user.age}`)\n' +
      'print(title);',
  ),
  insertedLog(
    'the label shows the backslashes of a regular expression',
    '.js',
    `const isDate = «/^\\d+-\\d+$/.test(text)»;
>>console.log("🚀 ~ /^\\\\d+-\\\\d+$/.test(text):", /^\\d+-\\d+$/.test(text))
check(isDate);`,
  ),
  {
    ...insertedLog(
      'a new line typed in the prefix setting stays one',
      '.js',
      `const list = «lines.join('\\n')»;
>>console.log("\\n🚀 ~ lines.join('\\\\n'):", lines.join('\\n'))
save(list);`,
    ),
    settings: { logMessagePrefix: '\\n🚀' },
  },
];
