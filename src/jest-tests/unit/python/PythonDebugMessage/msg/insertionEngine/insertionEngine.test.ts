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
});
