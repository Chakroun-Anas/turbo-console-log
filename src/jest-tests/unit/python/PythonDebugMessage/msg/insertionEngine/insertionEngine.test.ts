import type { Position, TextEditorEdit } from 'vscode';
import { msg } from '@/debug-message/python/PythonDebugMessage/msg/msg';
import { makeTextDocument } from '@/jest-tests/mocks/helpers';
import { extensionPropertiesMock } from '@/jest-tests/mocks/extensionPropertiesMock';
import type { PythonInsertionCase } from './cases/types';
import cases from './cases';

function fileAfterInsertion(testCase: PythonInsertionCase): string {
  const lines = testCase.code.split('\n');
  const textEditor = {
    insert: (position: Position, inserted: string) => {
      lines.splice(position.line, 0, inserted.replace(/^\n|\n$/g, ''));
    },
  };
  msg(
    textEditor as unknown as TextEditorEdit,
    makeTextDocument([...lines], 'test.py', 'python'),
    testCase.selectedVar,
    testCase.line - 1,
    4,
    { ...extensionPropertiesMock, ...testCase.settings },
    'print',
    testCase.selectionColumn,
  );
  return lines.join('\n');
}

describe('Python insertion: the file the user gets', () => {
  it.each(cases.map((testCase) => [testCase.name, testCase] as const))(
    '%s',
    (_name, testCase) => {
      const expected = testCase.code.split('\n');
      expected.splice(testCase.logLine - 1, 0, testCase.log);
      expect(fileAfterInsertion(testCase)).toBe(expected.join('\n'));
    },
  );
});
