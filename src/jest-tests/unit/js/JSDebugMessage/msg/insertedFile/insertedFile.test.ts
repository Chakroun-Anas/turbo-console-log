import { window, type Position, type Range, type TextEditorEdit } from 'vscode';
import { msg } from '@/debug-message/js/JSDebugMessage/msg/msg';
import { parseCode } from '@/debug-message/js/JSDebugMessage/msg/acorn-utils';
import { makeTextDocument } from '@/jest-tests/mocks/helpers';
import { extensionPropertiesMock } from '@/jest-tests/mocks/extensionPropertiesMock';
import { insertedLog, type InsertedFileCase } from './cases/types';
import cases from './cases';

const editorOf = window as unknown as { activeTextEditor: unknown };

/** The file once the log is in it, whether it was inserted or replaced code. */
function fileAfterInsertion(
  testCase: InsertedFileCase,
  logFunction = 'log',
): string {
  const extension = testCase.fileExtension ?? '.ts';
  const document = makeTextDocument(
    testCase.code.split('\n'),
    `test${extension}`,
  );
  let text = document.getText();
  const textEditor = {
    insert: (position: Position, inserted: string) => {
      const lines = text.split('\n');
      lines.splice(position.line, 0, inserted.replace(/\n$/, ''));
      text = lines.join('\n');
    },
    replace: (range: Range, replacement: string) => {
      text =
        text.slice(0, document.offsetAt(range.start)) +
        replacement +
        text.slice(document.offsetAt(range.end));
    },
  };
  editorOf.activeTextEditor = {
    document,
    edit: (change: (builder: unknown) => void) => {
      change(textEditor);
      return Promise.resolve(true);
    },
  };
  msg(
    textEditor as unknown as TextEditorEdit,
    document,
    testCase.selectedVar,
    testCase.line - 1,
    2,
    { ...extensionPropertiesMock, ...testCase.settings },
    logFunction,
    testCase.selectionColumn,
  );
  return text;
}

describe('JS insertion: the file the user gets', () => {
  beforeEach(() => jest.clearAllMocks());
  afterEach(() => {
    editorOf.activeTextEditor = undefined;
  });

  it('keeps a single reactive label when a Svelte logger already includes one', () => {
    const example = insertedLog(
      'reactive log',
      '.svelte',
      `<script>
  let count = 1;
  $: «total» = count * 2;
>>  $: console.log("🚀 ~ total:", total)
</script>`,
    );
    expect(fileAfterInsertion(example, '$: console.log')).toBe(
      example.expected,
    );
  });

  it.each(cases.map((testCase) => [testCase.name, testCase] as const))(
    '%s',
    (_name, testCase) => {
      const result = fileAfterInsertion(testCase);
      expect(result).toBe(testCase.expected);
      expect(() =>
        parseCode(result, testCase.fileExtension ?? '.ts', testCase.line - 1),
      ).not.toThrow();
      expect(window.showInformationMessage).toHaveBeenCalledTimes(
        testCase.saysWhy ? 1 : 0,
      );
    },
  );
});
