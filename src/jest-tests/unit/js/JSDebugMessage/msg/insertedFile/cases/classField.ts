import {
  insertedLog,
  selectionIn,
  withLog,
  type InsertedFileCase,
} from './types';

const service = `import { HttpClient, inject } from './http';

const API_URL = '/api';

@Injectable()
export class UserService {
  private readonly http = inject(HttpClient);
  readonly users = this.http.get(\`\${API_URL}/users\`);

  first() {
    return this.users[0];
  }
}`;

const player = `const SPEED = 2;

class Player extends Unit {
  static count = 0;
  private static best = SPEED;
  #lives = 3;
  position = { x: 0, y: SPEED };
  label = computed(() => this.position.x);

  constructor(name: string) {
    super(name);
    this.name = name;
  }
}
start();`;

const constructors = `class Empty {
  name = 'a';
  constructor() {}
}
class Short {
  size = 1;
  constructor(private max: number) { this.size = max; }
}
class Child extends Short {
  speed = 4;
}
class Fields {
  a = 1;
  b = this.a + LATER;
}
const LATER = 2;`;

const values = `class Account {
  private static rate = 2;
  static total = this.rate * 3;
  owner: User;
  balance: number; // euros
  constructor(owner: User) {
    this.owner = owner;
    notify(this);
  }
}
start();`;

const tabs = `class Tabs {
\tsize = 1;
}`;

const layouts = `class Comment {
  size = 1 // in pixels
}
class OneLine { size = 1; get() { return this.size; } }`;

/** There is no place for a log between the fields of a class. */
export const classFieldCases: InsertedFileCase[] = [
  {
    name: 'a field without a constructor is logged in a new one',
    code: service,
    line: 7,
    selectedVar: 'http',
    selectionColumn: 19,
    expected: service.replace(
      '/users`);\n',
      `/users\`);

  constructor() {
    console.log("🚀 ~ UserService ~ this.http:", this.http)
  }
`,
    ),
  },
  {
    name: 'a field read by another one is logged in the constructor',
    code: service,
    line: 8,
    selectedVar: 'http',
    selectionColumn: 24,
    expected: service.replace(
      '/users`);\n',
      `/users\`);

  constructor() {
    console.log("🚀 ~ UserService ~ this.http:", this.http)
  }
`,
    ),
  },
  {
    name: 'a variable from outside of the class is logged before it, above its decorator',
    code: service,
    line: 8,
    selectedVar: 'API_URL',
    selectionColumn: 36,
    expected: withLog(
      service,
      5,
      'console.log("🚀 ~ UserService ~ API_URL:", API_URL)',
    ),
  },
  {
    name: 'a field of a class with a parent is logged after the call to the parent',
    code: player,
    line: 7,
    selectedVar: 'position',
    expected: withLog(
      player,
      12,
      '    console.log("🚀 ~ Player ~ this.position:", this.position)',
    ),
  },
  {
    name: 'a private field is logged with its #',
    code: player,
    line: 6,
    selectedVar: '#lives',
    expected: withLog(
      player,
      12,
      '    console.log("🚀 ~ Player ~ this.#lives:", this.#lives)',
    ),
  },
  {
    name: 'a private field selected without its # is logged with it',
    code: player,
    line: 6,
    selectedVar: 'lives',
    selectionColumn: 3,
    expected: withLog(
      player,
      12,
      '    console.log("🚀 ~ Player ~ this.#lives:", this.#lives)',
    ),
  },
  {
    name: 'a key of a field is logged with the field',
    code: player,
    line: 7,
    selectedVar: 'x',
    expected: withLog(
      player,
      12,
      '    console.log("🚀 ~ Player ~ this.position.x:", this.position.x)',
    ),
  },
  {
    name: 'a static field is logged after the class',
    code: player,
    line: 4,
    selectedVar: 'count',
    expected: withLog(
      player,
      15,
      'console.log("🚀 ~ Player ~ Player.count:", Player.count)',
    ),
  },
  {
    name: 'a field read in a short arrow function is logged in it',
    code: player,
    line: 8,
    selectedVar: 'position',
    selectionColumn: 30,
    expected: player.replace(
      '=> this.position.x);',
      `=> {
    console.log("🚀 ~ Player ~ this.position:", this.position)
    return this.position.x;
  });`,
    ),
  },
  {
    name: 'an empty constructor is opened',
    code: constructors,
    line: 2,
    selectedVar: 'name',
    expected: constructors.replace(
      'constructor() {}',
      `constructor() {
    console.log("🚀 ~ Empty ~ this.name:", this.name)
  }`,
    ),
  },
  {
    name: 'a constructor on one line is opened',
    code: constructors,
    line: 6,
    selectedVar: 'size',
    expected: constructors.replace(
      '{ this.size = max; }',
      `{
    console.log("🚀 ~ Short ~ this.size:", this.size)
    this.size = max;
  }`,
    ),
  },
  {
    name: 'nothing is logged for a class with a parent and no constructor, and Turbo says why',
    code: constructors,
    line: 10,
    selectedVar: 'speed',
    expected: constructors,
    saysWhy: true,
  },
  {
    name: 'a variable declared after the class is logged in the constructor',
    code: constructors,
    line: 14,
    selectedVar: 'LATER',
    expected: constructors.replace(
      'this.a + LATER;\n',
      `this.a + LATER;

  constructor() {
    console.log("🚀 ~ Fields ~ LATER:", LATER)
  }
`,
    ),
  },
  {
    name: 'a field that gets its value in the constructor is logged after it',
    code: values,
    line: 4,
    selectedVar: 'owner',
    expected: withLog(
      values,
      8,
      '    console.log("🚀 ~ Account ~ this.owner:", this.owner)',
    ),
  },
  {
    name: 'nothing is logged for a field that never gets a value in the class, and Turbo says why',
    code: values,
    line: 5,
    selectedVar: 'balance',
    expected: values,
    saysWhy: true,
  },
  {
    name: 'nothing is logged for the type of a field, and Turbo says why',
    code: values,
    line: 4,
    selectedVar: 'User',
    expected: values,
    saysWhy: true,
  },
  {
    name: 'a private static field is read out of the class with brackets, as TypeScript asks',
    code: values,
    line: 3,
    selectedVar: 'rate',
    expected: withLog(
      values,
      11,
      `console.log("🚀 ~ Account ~ Account['rate']:", Account['rate'])`,
    ),
  },
  {
    name: 'a constructor created in a file with tabs is indented with tabs',
    code: tabs,
    line: 2,
    selectedVar: 'size',
    expected: tabs.replace(
      '\tsize = 1;\n',
      `\tsize = 1;

\tconstructor() {
\t\tconsole.log("🚀 ~ Tabs ~ this.size:", this.size)
\t}
`,
    ),
  },
  {
    name: 'a comment stays on the line of its field',
    code: layouts,
    line: 2,
    selectedVar: 'size',
    expected: layouts.replace(
      '// in pixels\n',
      `// in pixels

  constructor() {
    console.log("🚀 ~ Comment ~ this.size:", this.size)
  }
`,
    ),
  },
  {
    name: 'a class on one line is opened after its fields',
    code: layouts,
    line: 4,
    selectedVar: 'size',
    selectionColumn: 16,
    expected: layouts.replace(
      'size = 1; get()',
      `size = 1;

  constructor() {
    console.log("🚀 ~ OneLine ~ this.size:", this.size)
  }
  get()`,
    ),
  },
  insertedLog(
    'a text with the word this is logged as it is written',
    '.ts',
    `class Setup {
  static readonly MESSAGE = new Text(«localize('trust', "Trust this folder")»);
}
>>console.log(\`🚀 ~ Setup ~ localize('trust', "Trust this folder"):\`, localize('trust', "Trust this folder"))
run();`,
  ),
  insertedLog(
    'a static field that reads its own class is logged after it',
    '.ts',
    `class Colors {
  private static loose = /a+/;
  static strict = new RegExp(\`^\${«Colors.loose.source»}$\`, 'i');
}
>>console.log("🚀 ~ Colors ~ Colors['loose'].source:", Colors['loose'].source)
run();`,
  ),
  insertedLog(
    'a key of a class field whose call holds a function is logged as this call',
    '.ts',
    `class Combobox {
  pattern = new Pattern({ «popup»: computed(() => this.read()) });
  constructor() {
>>    console.log("🚀 ~ Combobox ~ computed(() => this.read()):", computed(() => this.read()))
    this.open();
  }
}`,
  ),
  {
    name: 'a static field that reads the parent class says why it is not logged',
    fileExtension: '.js',
    ...selectionIn(`class Page extends Base {
  static title = read(«super.title»);
}`),
    expected: `class Page extends Base {
  static title = read(super.title);
}`,
    saysWhy: true,
  },
];
