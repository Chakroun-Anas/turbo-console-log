import { insertedLog, selectionIn, type InsertedFileCase } from './types';

/** What the label says of the place of the log. */
export const logLabelCases: InsertedFileCase[] = [
  insertedLog(
    'the label names a private method',
    '.ts',
    `class ApiClient {
  #baseUrl = '/api';
  async #request(path: string, init?: RequestInit) {
    const «url» = new URL(path, this.#baseUrl);
>>    console.log("🚀 ~ ApiClient ~ #request ~ url:", url)
    const res = await fetch(url, init);
    return res.json();
  }
}`,
  ),
  insertedLog(
    'the label names the method of an object',
    '.js',
    `export function createUserController(userService) {
  return {
    async getUser(req, res) {
      const «user» = await userService.findById(req.params.id);
>>      console.log("🚀 ~ getUser ~ user:", user)
      res.json(user);
    },
  };
}`,
  ),
  {
    ...insertedLog(
      'the label has the line of the log',
      '.js',
      `const «user» = load();
>>console.log("🚀 ~ :2 ~ user:", user)
save(user);`,
    ),
    settings: { includeLineNum: true },
  },
  {
    name: 'the label has the line of the log in a function that had to be opened',
    fileExtension: '.js',
    ...selectionIn(`export class Store {
  setUser(«user») { this.user = user; }
}`),
    settings: { includeLineNum: true },
    expected: `export class Store {
  setUser(user) {
    console.log("🚀 ~ :3 ~ Store ~ setUser ~ user:", user)
    this.user = user;
  }
}`,
  },
  {
    name: 'the label has the line of the log in an arrow function that had to be opened',
    fileExtension: '.js',
    ...selectionIn(`const ids = users.map((«user») => user.id);`),
    settings: { includeLineNum: true },
    expected: `const ids = users.map((user) => {
  console.log("🚀 ~ :2 ~ user:", user)
  return user.id;
});`,
  },
  {
    name: 'the label has the line of the log under a head of several lines',
    fileExtension: '.js',
    ...selectionIn(`const add = (
  «first»,
  second,
) => first + second;`),
    settings: { includeLineNum: true },
    expected: `const add = (
  first,
  second,
) => {
  console.log("🚀 ~ :5 ~ add ~ first:", first)
  return first + second;
};`,
  },
];
