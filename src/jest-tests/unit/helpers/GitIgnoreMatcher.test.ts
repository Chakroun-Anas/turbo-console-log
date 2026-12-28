import * as vscode from 'vscode';
import { GitIgnoreMatcher } from '@/helpers/initialWorkspaceLogsCount/GitIgnoreMatcher';

// Windows: fast-glob gives paths with `/`, VS Code gives folders with `\\`.
jest.mock('path', () => jest.requireActual('path').win32);
jest.mock('fast-glob', () => ({
  __esModule: true,
  default: jest.fn(async () => [
    'c:/work/shop/.gitignore',
    'c:/work/shop/packages/api/.gitignore',
  ]),
}));
jest.mock('fs', () => ({
  readFileSync: (file: string) =>
    file.includes('api') ? '*.local.ts\n' : '*.gen.ts\n',
}));

describe('GitIgnoreMatcher on Windows', () => {
  const workspace = vscode.workspace as unknown as {
    workspaceFolders?: unknown;
  };

  beforeEach(() => {
    workspace.workspaceFolders = [
      { uri: { fsPath: 'c:\\work\\shop' }, name: 'shop', index: 0 },
    ];
  });

  afterEach(() => {
    delete workspace.workspaceFolders;
  });

  it.each([
    ['c:/work/shop/cart.gen.ts', true],
    ['c:\\work\\shop\\cart.gen.ts', true],
    ['c:/work/shop/packages/api/client.local.ts', true],
    ['c:/work/shop/cart.local.ts', false],
    ['c:/work/shop/cart.ts', false],
  ])('for %s, answers %s', async (file, isIgnored) => {
    const matcher = new GitIgnoreMatcher();
    await matcher.init();

    expect(matcher.ignores(file)).toBe(isIgnored);
  });
});
