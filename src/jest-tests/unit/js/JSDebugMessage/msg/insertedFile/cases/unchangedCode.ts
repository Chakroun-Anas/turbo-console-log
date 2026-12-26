import { insertedLog, selectionIn, type InsertedFileCase } from './types';

/** The log changes neither what the code does nor what tools read in it. */
export const unchangedCodeCases: InsertedFileCase[] = [
  insertedLog(
    'a directive stays the first statement of its function',
    '.tsx',
    `export default function Page() {
  async function createTodo(«formData»: FormData) {
    'use server';
>>    console.log("🚀 ~ createTodo ~ formData:", formData)
    const title = formData.get('title');
    await save(title);
  }
}`,
  ),
  insertedLog(
    'a log does not join the statement under it that starts with a bracket',
    '.js',
    `function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const «j» = Math.floor(Math.random() * (i + 1));
>>    console.log("🚀 ~ shuffle ~ j:", j);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}`,
  ),
  insertedLog(
    'a comment that tells tools to ignore a line stays on its line',
    '.ts',
    `export async function fetchProfile(config: Config) {
  const res = await request(config.endpoint);
>>  console.log("🚀 ~ fetchProfile ~ res.body.profile:", res.body.profile)
  // @ts-ignore legacy payload shape
  return «res.body.profile»;
}`,
  ),
  insertedLog(
    'a comment that tells ESLint to ignore a line stays on its line',
    '.ts',
    `function run(input: any) {
>>  console.log("🚀 ~ run ~ input:", input)
  /* eslint-disable-next-line no-eval */
  return eval(«input»);
}`,
  ),
  insertedLog(
    'a comment about the code stays above the log',
    '.ts',
    `function run(input: string) {
  // The caller checks it
>>  console.log("🚀 ~ run ~ input:", input)
  return parse(«input»);
}`,
  ),
  {
    name: 'a directive stays first in a function written on one line',
    fileExtension: '.js',
    ...selectionIn(
      `const save = («data») => { 'use server'; db.save(data); };`,
    ),
    expected: `const save = (data) => {
  'use server';
  console.log("🚀 ~ save ~ data:", data)
  db.save(data);
};`,
  },
  {
    name: 'a returned value that starts with parentheses keeps them',
    fileExtension: '.js',
    ...selectionIn(`const all = async («list») => (await list).concat(more);`),
    expected: `const all = async (list) => {
  console.log("🚀 ~ all ~ list:", list)
  return (await list).concat(more);
};`,
  },
];
