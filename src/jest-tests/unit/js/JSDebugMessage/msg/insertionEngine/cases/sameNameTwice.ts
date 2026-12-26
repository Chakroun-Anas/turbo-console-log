import { InsertionEngineCase } from './types';

/**
 * A property and a variable of the same name on one line: the log prints the
 * one that is selected.
 */
const lines = [
  'class Articles {',
  '  constructor(articles: Article[], error: Error) {',
  '    this.articles = articles;',
  '    console.error(error);',
  '    const changed = saved.error !== error;',
  '  }',
  '}',
];

const at = (
  selectionLine: number,
  variableName: string,
  occurrence: 'first' | 'last',
  expectedLoggedExpression: string,
): InsertionEngineCase => ({
  name: `same name twice: ${occurrence} \`${variableName}\` of \`${lines[selectionLine].trim()}\``,
  fileExtension: '.ts',
  lines,
  selectionLine,
  variableName,
  selectionColumn:
    occurrence === 'first'
      ? lines[selectionLine].indexOf(variableName)
      : lines[selectionLine].lastIndexOf(variableName),
  expectedLoggedExpression,
  expectedLine: selectionLine + 1,
});

// `state` only exists inside its arrow function, which is opened for the log
const selector = [
  'export function Counter({ limit }: Props) {',
  '  const counter = useSelector((state) => state.counter);',
  '  const total = useStore(({ cart }) => cart.total);',
  '  const max = useMemo(() => limit.max, [limit]);',
  '  const isServer = api.caller((caller) => !!caller && caller.isServer);',
  '  return counter + total + max;',
  '}',
];

const inSelector = (
  selectionLine: number,
  variableName: string,
  expectedLoggedExpression: string,
  expectsTransformation: boolean,
): InsertionEngineCase => ({
  name: `same name twice: last \`${variableName}\` of \`${selector[selectionLine].trim()}\``,
  fileExtension: '.tsx',
  lines: selector,
  selectionLine,
  variableName,
  selectionColumn: selector[selectionLine].lastIndexOf(variableName),
  expectedLoggedExpression,
  expectsTransformation,
  expectedLine: selectionLine + 1,
});

export const sameNameTwiceCases: InsertionEngineCase[] = [
  at(2, 'articles', 'first', 'this.articles'),
  at(2, 'articles', 'last', 'articles'),
  at(3, 'error', 'last', 'error'),
  at(4, 'error', 'first', 'saved.error'),
  at(4, 'error', 'last', 'error'),
  inSelector(1, 'counter', 'state.counter', true),
  inSelector(2, 'total', 'cart.total', true),
  inSelector(3, 'max', 'limit.max', false),
  inSelector(4, 'isServer', 'caller.isServer', true),
  {
    name: 'property of an arrow parameter: printed whole when the arrow is opened',
    fileExtension: '.ts',
    lines: [
      'function findPlugin(plugins: Plugin[], name: string) {',
      '  return plugins.find((plugin) => plugin.name === name);',
      '}',
    ],
    selectionLine: 1,
    variableName: 'name',
    selectionColumn: 41,
    expectedLoggedExpression: 'plugin.name',
    expectedLine: 1,
    expectsTransformation: true,
  },
];
