import { insertedLog, selectionIn, type InsertedFileCase } from './types';

/** Selections whose log used to be where the code around them does not run. */
export const rightReaderCases: InsertedFileCase[] = [
  insertedLog(
    'a log in front of JSX does not become a part of it',
    '.jsx',
    `<Input />;
>>console.log("🚀 ~ Backdrop:", Backdrop);
<Modal
  slots={{ backdrop: «Backdrop» }}
/>;`,
  ),
  insertedLog(
    'a comment for the linter stays with the decorator of a class',
    '.ts',
    `>>console.log("🚀 ~ MenuComponent ~ ACTIONS:", ACTIONS)
// eslint-disable-next-line prefer-on-push
@Component({ selector: 'app-menu' })
export class MenuComponent {
  protected readonly actions = «ACTIONS»;
}`,
  ),
  {
    name: 'a call in an arrow inside another one is logged with its parameter',
    fileExtension: '.js',
    ...selectionIn(
      `const rows = inputs.map((input) => TOPICS.map((topic) => «input.includes(topic)» ? 1 : -1));`,
    ),
    expected: `const rows = inputs.map((input) => TOPICS.map((topic) => {
  console.log("🚀 ~ input.includes(topic):", input.includes(topic))
  return input.includes(topic) ? 1 : -1;
}));`,
  },
  {
    name: 'a property assigned in a function on one line is logged after it',
    fileExtension: '.js',
    ...selectionIn(`function hide() {
  children.forEach((el) => { «el.style.display» = "none" });
  children[0].focus();
}`),
    expected: `function hide() {
  children.forEach((el) => {
    el.style.display = "none"
    console.log("🚀 ~ hide ~ el.style.display:", el.style.display)
  });
  children[0].focus();
}`,
  },
  insertedLog(
    'a default value read out of another parameter is logged in the function',
    '.js',
    `const build = ({
  entity,
  fields = entity.«flattenedFields»,
  req,
}) => {
>>  console.log("🚀 ~ build ~ entity.flattenedFields:", entity.flattenedFields)
  return run(fields, req);
};`,
  ),
  insertedLog(
    'a property read by the decorator of a parameter is logged before the class',
    '.ts',
    `function register(helpers: Type[]) {
  for (let index = 0; index < 20; index++) {
>>    console.log("🚀 ~ Sibling ~ constructor ~ helpers.length:", helpers.length)
    @Injectable()
    class Sibling {
      constructor(
        @Inject(ConsumerService) public readonly consumer: ConsumerService,
        @Inject(tokenOf(index % helpers.«length»))
        public readonly helper: unknown,
      ) {}
    }
    siblings.push(Sibling);
  }
}`,
  ),
  {
    name: 'a variable counted by a class field says why it is not logged',
    fileExtension: '.js',
    ...selectionIn(`class Status extends Component {
  state = { id: «counter»++ };
}`),
    expected: `class Status extends Component {
  state = { id: counter++ };
}`,
    saysWhy: true,
  },
  insertedLog(
    'a variable counted by a class field is logged when an object is created',
    '.js',
    `class Status extends Component {
  state = { id: «counter»++ };

  constructor(props) {
    super(props);
>>    console.log("🚀 ~ Status ~ counter:", counter)
  }
}`,
  ),
  insertedLog(
    'a file with a list of children spread in JSX gets its log',
    '.tsx',
    `export function Traits({ traits }: Props) {
  return (
    <>
      {...traits.map((trait) => {
        const «name» = trait.name;
>>        console.log("🚀 ~ Traits ~ name:", name)
        return <Text key={name} />;
      })}
    </>
  );
}`,
  ),
  {
    name: 'a call in a short arrow stays in it when a function around has its parameter',
    fileExtension: '.ts',
    ...selectionIn(`function latest(owner: Owner, sources: Source[]) {
  const result = fromEvent(owner, (cb) => {
    store.add(run({ name: () => «nameOf(result, owner)» + '.latest' }, () => {
      cb();
    }));
    return store;
  });
  return result;
}`),
    expected: `function latest(owner: Owner, sources: Source[]) {
  const result = fromEvent(owner, (cb) => {
    store.add(run({ name: () => {
      console.log("🚀 ~ name ~ nameOf(result, owner):", nameOf(result, owner))
      return nameOf(result, owner) + '.latest';
    } }, () => {
      cb();
    }));
    return store;
  });
  return result;
}`,
  },
  {
    name: 'a call returned by a function on one line is logged beside its return',
    fileExtension: '.js',
    ...selectionIn(
      `read((resource) => { opened.push(resource); return «open(resource)»; });`,
    ),
    expected: `read((resource) => {
  opened.push(resource);
  console.log("🚀 ~ open(resource):", open(resource))
  return open(resource);
});`,
  },
  {
    name: 'a call in a short arrow is logged there when its variable comes from a line above',
    fileExtension: '.js',
    ...selectionIn(`const search = (text) =>
  options.filter(
    (option) => option.label.includes(«text.trim()»),
  );`),
    expected: `const search = (text) =>
  options.filter(
    (option) => {
      console.log("🚀 ~ search ~ text.trim():", text.trim())
      return option.label.includes(text.trim());
    },
  );`,
  },
  {
    name: 'a type in the header of a class says why it is not logged',
    fileExtension: '.ts',
    ...selectionIn(`export class Turn implements vscode.«Turn» {
  constructor(readonly prompt: string) {}
}`),
    expected: `export class Turn implements vscode.Turn {
  constructor(readonly prompt: string) {}
}`,
    saysWhy: true,
  },
  insertedLog(
    'a default value read in a short arrow that has its name as a key',
    '.ts',
    `>>console.log("🚀 ~ user ~ initial.user:", initial.user)
configureStore({
  reducer: {
    user: (state = initial.«user» || {}, _action: any) => state,
  },
});`,
  ),
  insertedLog(
    'a name computed by the parameter of a short arrow is logged with its object',
    '.ts',
    `const onReset = () => setWidths(({ [column.«key»]: _reset, ...rest }) => rest);
>>console.log("🚀 ~ onReset ~ column.key:", column.key)
run();`,
  ),
  {
    name: 'a key whose value reads the variable of its loop is logged in it',
    fileExtension: '.js',
    ...selectionIn(`function copy(values) {
  for (var key in values)
    define(this, key, {
      «value»: values[key],
    });
}`),
    expected: `function copy(values) {
  for (var key in values) {
    console.log("🚀 ~ copy ~ values[key]:", values[key])
    define(this, key, {
      value: values[key],
    });
  }
}`,
  },
  {
    name: 'a key of an object kept under a parameter is logged in its function',
    fileExtension: '.ts',
    ...selectionIn(`const run = async (name: string) => { const all = await open(); steps[name] = { all, «calls»: read() }; };
run('a');`),
    expected: `const run = async (name: string) => {
  const all = await open();
  steps[name] = { all, calls: read() };
  console.log("🚀 ~ run ~ steps[name].calls:", steps[name].calls)
};
run('a');`,
  },
  {
    name: 'a default value read in an arrow whose parameter holds it',
    fileExtension: '.ts',
    ...selectionIn(`export const create = (initial: State) =>
  configureStore({
    user: (state = initial.«user» || {}) => state,
  });`),
    expected: `export const create = (initial: State) =>
  configureStore({
    user: (state = initial.user || {}) => {
      console.log("🚀 ~ user ~ initial.user:", initial.user)
      return state;
    },
  });`,
  },
  {
    name: 'a variable declared under the function that returns it is logged in it',
    fileExtension: '.js',
    ...selectionIn(`define(exports, {
  "default": function() { return «clipboard»; }
});
var clipboard = create();`),
    expected: `define(exports, {
  "default": function() {
    console.log("🚀 ~ default ~ clipboard:", clipboard)
    return clipboard;
  }
});
var clipboard = create();`,
  },
  {
    name: 'a method of the parent class is logged in the method that calls it',
    fileExtension: '.ts',
    ...selectionIn(`class Compact extends Layout {
  side(): Side { return this.own ?? «super.side()»; }
}`),
    expected: `class Compact extends Layout {
  side(): Side {
    console.log("🚀 ~ Compact ~ side ~ super.side():", super.side())
    return this.own ?? super.side();
  }
}`,
  },
  insertedLog(
    'a token named as the parameter it decorates is logged before the class',
    '.ts',
    `const token = new Token();
>>console.log("🚀 ~ Page ~ constructor ~ token:", token)
class Page {
  constructor(@Inject(«token») readonly token: string) {
    this.open();
  }
}`,
  ),
];
