import { insertedLog, selectionIn, type InsertedFileCase } from './types';

/** Selections whose log used to go where no statement can be written. */
export const brokenByLogCases: InsertedFileCase[] = [
  insertedLog(
    'a value of an object given to a function is logged before the call',
    '.js',
    `app.get('/api/orders', async (req, res) => {
  const rows = await Order.find({ userId: req.user.id });
>>  console.log("🚀 ~ rows.map(toDto):", rows.map(toDto))
  res.json({
    items: «rows.map(toDto)»,
    total: rows.length,
  });
});`,
  ),
  {
    name: 'a comment between the arrow and its value stays a comment',
    fileExtension: '.js',
    ...selectionIn(`const toCents = («amount») =>
  // Stripe expects integer cents
  Math.round(amount * 100);`),
    expected: `const toCents = (amount) => {
  console.log("🚀 ~ toCents ~ amount:", amount)
  // Stripe expects integer cents
  return Math.round(amount * 100);
};`,
  },
  {
    name: 'a comment between the arrow and a multi-line value stays a comment',
    fileExtension: '.js',
    ...selectionIn(`const load = («id») => /* cached */ fetchUser(id, {
  retry: 2,
});`),
    expected: `const load = (id) => {
  console.log("🚀 ~ load ~ id:", id)
  /* cached */
  return fetchUser(id, {
    retry: 2,
  });
};`,
  },
  insertedLog(
    'the variable of a loop whose head has several lines is logged in the loop',
    '.ts',
    `export function loadEnv(target: Record<string, string>) {
  for (const [«key», value] of Object.entries(
    process.env as Record<string, string>,
  )) {
>>    console.log("🚀 ~ loadEnv ~ key:", key)
    if (key.startsWith('APP_')) target[key.slice(4)] = value;
  }
  return target;
}`,
  ),
  {
    name: 'a getter written on one line is opened',
    ...selectionIn(`export class AuthService {
  private user: User | null = null;
  get isLoggedIn() { return !!«this.user»; }
  get displayName() { return this.user?.name ?? 'Guest'; }
}`),
    expected: `export class AuthService {
  private user: User | null = null;
  get isLoggedIn() {
    console.log("🚀 ~ AuthService ~ isLoggedIn ~ this.user:", this.user)
    return !!this.user;
  }
  get displayName() { return this.user?.name ?? 'Guest'; }
}`,
  },
  {
    name: 'a function written on one line is opened after the statement that gives the value',
    fileExtension: '.js',
    ...selectionIn(
      `items.forEach(function (item) { const «price» = item.price; add(price); });`,
    ),
    expected: `items.forEach(function (item) {
  const price = item.price;
  console.log("🚀 ~ price:", price)
  add(price);
});`,
  },
  insertedLog(
    'a parameter of an overload is logged in the function that runs',
    '.ts',
    `@Injectable({ providedIn: 'root' })
export class StorageService {
  get<T>(«key»: string): T | null;
  get<T>(key: string, fallback: T): T;
  get<T>(key: string, fallback?: T): T | null {
>>    console.log("🚀 ~ StorageService ~ get ~ key:", key)
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback ?? null;
  }
}`,
  ),
  insertedLog(
    'a parameter of a function overload is logged in the function that runs',
    '.ts',
    `export function parse(«input»: string): number;
export function parse(input: Buffer): number;
export function parse(input: string | Buffer): number {
>>  console.log("🚀 ~ parse ~ input:", input)
  return Number(input.toString());
}`,
  ),
  {
    name: 'a parameter of an abstract method has no value to log',
    ...selectionIn(`abstract class Shape {
  abstract scale(«factor»: number): Shape;
}`),
    expected: `abstract class Shape {
  abstract scale(factor: number): Shape;
}`,
    saysWhy: true,
  },
  insertedLog(
    'a text built in a decorator is logged before the object that holds it',
    '.ts',
    `@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const host = config.get('DB_HOST');
        const database = config.get('DB_NAME');
>>        console.log("🚀 ~ AppModule ~ useFactory ~ \`postgres://\${host}/\${database}\`:", \`postgres://\${host}/\${database}\`)
        return {
          type: 'postgres',
          url: «\`postgres://\${host}/\${database}\`»,
          synchronize: false,
        };
      },
    }),
  ],
})
export class AppModule {}`,
  ),
  insertedLog(
    'a text with every kind of quote but one is a label',
    '.jsx',
    `export function Tab({ label, isActive, onSelect }) {
>>  console.log('🚀 ~ Tab ~ \`tab \${isActive ? "tab--active" : ""}\`:', \`tab \${isActive ? "tab--active" : ""}\`)
  return (
    <button
      className={«\`tab \${isActive ? "tab--active" : ""}\`»}
      onClick={onSelect}
    >
      {label}
    </button>
  );
}`,
  ),
  insertedLog(
    'a text with every kind of quote is a label',
    '.js',
    `function greet(name) {
>>  console.log(\`🚀 ~ greet ~ \\\`it's "\\\${name}"\\\`:\`, \`it's "\${name}"\`)
  return show(«\`it's "\${name}"\`»);
}`,
  ),
  insertedLog(
    'the key of a text with quotes is logged with a label',
    '.js',
    `function run(id) {
>>  console.log('🚀 ~ run ~ \`["post",\${id}]\`:', \`["post",\${id}]\`)
  return send({ «hash»: \`["post",\${id}]\` });
}`,
  ),
  insertedLog(
    'a key that gets the result of a call is logged after the object',
    '.ts',
    `export const config = {
  «port»: Number(process.env.PORT),
  secret: readSecret('jwt'),
};
>>console.log("🚀 ~ config.port:", config.port)`.concat('\nstart(config);'),
  ),
  insertedLog(
    'a list built from itself is logged before it changes',
    '.js',
    `module.exports = (config) => {
>>  console.log("🚀 ~ config.resolve.extensions:", config.resolve.extensions)
  config.resolve.extensions = [
    '.ts',
    ...«config.resolve.extensions»,
  ];
  return config;
};`,
  ),
  insertedLog(
    'a variable in a list of declarations is logged after the list',
    '.js',
    `function readRow(table, index) {
  var row = table.rows[index],
    «data» = {},
    cells = row.cells;
>>  console.log("🚀 ~ readRow ~ data:", data)
  for (var i = 0; i < cells.length; i++) data[table.columns[i]] = cells[i];
  return data;
}`,
  ),
  insertedLog(
    'a destructured parameter of an async generic function is logged in it',
    '.ts',
    `export const productsAPI = {
  search: async <T>({
    name,
    «size» = 10,
  }: Options): Promise<Result<T>> => {
>>    console.log("🚀 ~ search ~ size:", size)
    return load(name, size);
  },
};`,
  ),
  insertedLog(
    'a value read in an enum is logged before it',
    '.ts',
    `>>console.log("🚀 ~ Base.List:", Base.List)
export enum Mode {
  List = Base.«List»,
  Table = Base.Table,
}`,
  ),
  insertedLog(
    'a member of an enum is logged after it',
    '.ts',
    `export enum Mode {
  «List» = 'list',
  Table = 'table',
}
>>console.log("🚀 ~ Mode.List:", Mode.List)
start(Mode.List);`,
  ),
  insertedLog(
    'a loop whose empty body is under its head',
    '.js',
    `function skip(bytes, flags) {
  var at = 10;
>>  console.log("🚀 ~ skip ~ flags:", flags)
  for (var left = («flags» >> 3 & 1); left > 0; left -= !bytes[at++])
    ;
  return at;
}`,
  ),
];
