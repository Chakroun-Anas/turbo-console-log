import { window } from 'vscode';
import type { Position, Range, TextEditorEdit } from 'vscode';
import { msg } from '@/debug-message/python/PythonDebugMessage/msg/msg';
import { makeTextDocument } from '@/jest-tests/mocks/helpers';
import { extensionPropertiesMock } from '@/jest-tests/mocks/extensionPropertiesMock';
import type { PythonInsertionCase } from './cases/types';
import cases from './cases';

function fileAfterInsertion(testCase: PythonInsertionCase): string {
  const lines = testCase.code.split('\n');
  const document = makeTextDocument([...lines], 'test.py', 'python');
  const textEditor = {
    insert: (position: Position, inserted: string) => {
      lines.splice(position.line, 0, inserted.replace(/^\n|\n$/g, ''));
    },
    replace: ({ start, end }: Range, replacement: string) => {
      const text = document.getText();
      const replaced =
        text.slice(0, document.offsetAt(start)) +
        replacement +
        text.slice(document.offsetAt(end));
      lines.splice(0, lines.length, ...replaced.split('\n'));
    },
  };
  msg(
    textEditor as unknown as TextEditorEdit,
    document,
    testCase.selectedVar,
    testCase.line - 1,
    4,
    { ...extensionPropertiesMock, ...testCase.settings },
    'print',
    testCase.selectionColumn,
  );
  return lines.join('\n');
}

function expectedFile(testCase: PythonInsertionCase): string {
  if ('expected' in testCase) return testCase.expected;
  const lines = testCase.code.split('\n');
  lines.splice(testCase.logLine - 1, 0, testCase.log);
  return lines.join('\n');
}

describe('Python insertion: the file the user gets', () => {
  it.each(cases.map((testCase) => [testCase.name, testCase] as const))(
    '%s',
    (_name, testCase) => {
      expect(fileAfterInsertion(testCase)).toBe(expectedFile(testCase));
    },
  );

  // A wrapped log has a line above its label
  const withOneLog = cases.filter(({ settings }) => !settings?.wrapLogMessage);
  it.each(withOneLog.map((testCase) => [testCase.name, testCase] as const))(
    'the label has the line of the log: %s',
    (_name, testCase) => {
      const settings = { ...testCase.settings, includeLineNum: true };
      const labels = fileAfterInsertion({ ...testCase, settings })
        .split('\n')
        .map((text, index) => ({ text, line: index + 1 }))
        .filter(({ text }) => /🚀 ~ .*?:\d+ ~/.test(text));
      expect(labels).toHaveLength(1);
      expect(labels[0].text).toContain(`:${labels[0].line} ~`);
    },
  );

  it.each([
    ['user', `names = [user['name'] for user in users]`, 'comprehension'],
    ['user', `print(user.name for user in users)`, 'comprehension'],
    ['name', `names = [user.name for user in users]`, 'comprehension'],
    ['value', `m = {k: v for k, (v, value) in rows.items()}`, 'comprehension'],
    ['rates[user.id]', `r = [rates[user.id] for user in us]`, 'comprehension'],
    ['name', `rows = sorted(rows, key=lambda name: name.lower())`, 'lambda'],
    ['x', `total = lambda x, y=1: x * y`, 'lambda'],
    ['b', `r = [use(b) for a in rows if (b := a.b)]`, 'comprehension'],
    ['use(b)', `r = [use(b) for a in rows if (b := a.b)]`, 'comprehension'],
    ['b', `r = sorted(rows, key=lambda a: (b := a.b) and b.c)`, 'lambda'],
    ['b', `r = a and (b := a.b)`, 'condition'],
    ['b', `if a or (b := find()):\n    run()`, 'condition'],
    ['b.c', `def f(a): return (a or (b := g())) and b.c`, 'condition'],
  ])('says why %s is not logged in %s', (selectedVar, code, expression) => {
    const showMessage = jest.mocked(window.showInformationMessage).mockClear();
    const file = `${code}\nprint('done')`;
    const testCase = { name: '', code: file, line: 1, selectedVar };
    expect(fileAfterInsertion({ ...testCase, expected: file })).toBe(file);
    expect(showMessage).toHaveBeenCalledWith(
      expect.stringContaining(`only has a value inside the ${expression}`),
    );
  });
});
