import * as vscode from 'vscode';
import type { TextDocument } from 'vscode';
import { msg } from '@/debug-message/php/PHPDebugMessage/msg/msg';
import { parseCode } from '@/debug-message/php/PHPDebugMessage/msg/php-parser-utils';
import { makeTextDocument, getPhpParser } from '@/jest-tests/mocks/helpers';
import { extensionPropertiesMock } from '@/jest-tests/mocks/extensionPropertiesMock';
import type { PhpInsertionCase } from './cases/types';
import cases from './cases';

/** The file once the log is in it, whether it was inserted or replaced code. */
function fileAfterInsertion(testCase: PhpInsertionCase): string {
  const document = makeTextDocument(
    testCase.code.split('\n'),
    'test.php',
    'php',
  );
  let text = document.getText();
  const textEditor = {
    insert: (position: vscode.Position, inserted: string) => {
      const lines = text.split('\n');
      lines.splice(position.line, 0, inserted.replace(/\n$/, ''));
      text = lines.join('\n');
    },
  };
  const activeTextEditor = {
    document,
    edit: (change: (builder: unknown) => void) => {
      change({
        replace: (range: vscode.Range, replacement: string) => {
          text =
            text.slice(0, document.offsetAt(range.start)) +
            replacement +
            text.slice(document.offsetAt(range.end));
        },
      });
      return Promise.resolve(true);
    },
  };
  msg(
    textEditor as unknown as vscode.TextEditorEdit,
    document as TextDocument,
    testCase.selectedVar,
    testCase.line - 1,
    4,
    { ...extensionPropertiesMock, ...testCase.settings },
    testCase.logFunction ?? 'var_dump',
    {
      ...vscode,
      window: { ...vscode.window, activeTextEditor },
    } as unknown as typeof vscode,
    getPhpParser(),
    testCase.selectionColumn,
  );
  return text;
}

describe('PHP insertion: the file the user gets', () => {
  it.each(cases.map((testCase) => [testCase.name, testCase] as const))(
    '%s',
    (_name, testCase) => {
      const showMessage = jest
        .mocked(vscode.window.showInformationMessage)
        .mockClear();
      const result = fileAfterInsertion(testCase);
      expect(showMessage).toHaveBeenCalledTimes(testCase.saysWhy ? 1 : 0);
      expect(result).toBe(testCase.expected);
      expect(() => parseCode(result, getPhpParser())).not.toThrow();
    },
  );

  // A wrapped log has a line above its label
  const withOneLog = cases.filter(
    ({ settings, saysWhy }) => !settings?.wrapLogMessage && !saysWhy,
  );
  it.each(withOneLog.map((testCase) => [testCase.name, testCase] as const))(
    'the label has the line of the log: %s',
    (_name, testCase) => {
      const settings = { ...testCase.settings, includeLineNum: true };
      const lines = fileAfterInsertion({ ...testCase, settings }).split('\n');
      const before = testCase.code.split('\n');
      const labels = lines
        .map((text, index) => ({ text, line: index + 1 }))
        .filter(({ text }) => /🚀 ~ .*?:\d+ ~/.test(text))
        .filter(({ text }) => !before.includes(text));
      expect(labels).toHaveLength(1);
      expect(labels[0].text).toContain(`:${labels[0].line} ~`);
    },
  );
});
