import * as fs from 'fs';
import * as vscode from 'vscode';
import { detectAll as scanFile, phpDebugMessage } from '@/debug-message/php';
import { extensionPropertiesMock } from '@/jest-tests/mocks';
import {
  createMockTextEditorEdit,
  makeTextDocument,
} from '@/jest-tests/mocks/helpers';

jest.mock('fs', () => ({ readFileSync: jest.fn() }));

describe('PHP log markers after insertion', () => {
  it.each([
    ['`', "Dev's 🚀", '~'],
    ["'", "Dev's 🚀", "a'b"],
    ['"', '$debug 🚀', 'a"b'],
    ['"', "Dev's 🚀", 'a\\b'],
  ])(
    'recognizes %s quotes with prefix %s and delimiter %s',
    async (quote, prefix, delimiter) => {
      const file = 'example.php';
      const document = makeTextDocument(['<?php', '$x = 1;', ''], file, 'php');
      const edit = createMockTextEditorEdit();
      const props = {
        ...extensionPropertiesMock,
        quote,
        logMessagePrefix: prefix,
        delimiterInsideMessage: delimiter,
        logFunction: { php: 'myLogger' },
      };

      phpDebugMessage.msg(edit, document, '$x', 1, 2, props, 'myLogger');
      const inserted = jest.mocked(edit.insert).mock.calls[0][1].trim();
      const source = [
        inserted,
        '// ' + inserted,
        inserted.replace('myLogger(', 'myLogger(\n  '),
        `myLogger("${prefix} only");`,
      ].join('\n');
      jest.mocked(fs.readFileSync).mockReturnValue(source);

      const args = [file, props.logFunction, prefix, delimiter] as const;
      const editorLogs = await phpDebugMessage.detectAll(fs, vscode, ...args);
      const workspaceLogs = await scanFile(...args);
      const expected = [
        { isTurboConsoleLog: true },
        { isTurboConsoleLog: true, isCommented: true },
        { isTurboConsoleLog: true },
        { isTurboConsoleLog: false },
      ];
      expect([editorLogs, workspaceLogs]).toMatchObject([expected, expected]);
    },
  );
});
