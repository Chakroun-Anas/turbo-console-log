import * as vscode from 'vscode';
import * as fs from 'fs';
import { commentAllLogMessagesCommand } from '@/commands/commentAllLogMessages';
import { deleteAllLogMessagesCommand } from '@/commands/deleteAllLogMessages';
import { uncommentAllLogMessagesCommand } from '@/commands/uncommentAllLogMessages';
import { detectAll as detectAllInPhpFile } from '@/debug-message/php/detectAll';
import type { Command, ExtensionProperties } from '@/entities';
import { makeExtensionContext } from '@/jest-tests/mocks/helpers';
import { makeTextDocument } from '@/jest-tests/mocks/helpers/makeTextDocument';
import { makeTextEditor } from '@/jest-tests/mocks/helpers/makeTextEditor';

jest.mock('fs', () => ({
  ...jest.requireActual('fs'),
  readFileSync: jest.fn(),
}));

const extensionProperties = {
  logFunction: 'log',
  logMessagePrefix: '🚀',
  delimiterInsideMessage: '~',
} as ExtensionProperties;

/** Runs a command on a file, and returns the file the user gets. */
async function run(
  command: Command,
  file: { name: string; languageId: string; code: string },
): Promise<string> {
  const lines = file.code.split('\n');
  (fs.readFileSync as jest.Mock).mockReturnValue(file.code);
  const editor = makeTextEditor({
    document: makeTextDocument(lines, file.name, file.languageId),
  });
  const result: string[] = lines.map((line) => `${line}\n`);
  editor.edit = jest.fn().mockImplementation((edit) => {
    const inserted = new Map<number, string>();
    edit({
      delete: ({ start }: vscode.Range) => (result[start.line] = ''),
      insert: ({ line }: vscode.Position, text: string) =>
        inserted.set(line, text),
    });
    inserted.forEach((text, line) => (result[line] = text + result[line]));
    return Promise.resolve(true);
  });
  vscode.window.activeTextEditor = editor;
  await command.handler({
    context: makeExtensionContext(),
    extensionProperties,
  });
  return result.join('').replace(/\n$/, '');
}

const files = [
  {
    title: 'a log between the HTML of a PHP page',
    name: 'page.php',
    languageId: 'php',
    code: `<ul>
  <?php var_dump("🚀 ~ $user:", $user); ?>
  <li><?= $user ?></li>
</ul>`,
    commented: `<ul>
  <?php // var_dump("🚀 ~ $user:", $user); ?>
  <li><?= $user ?></li>
</ul>`,
    deleted: `<ul>
  <li><?= $user ?></li>
</ul>`,
  },
  {
    title: 'a log over several lines between the HTML of a PHP page',
    name: 'page.php',
    languageId: 'php',
    code: `<ul>
  <?php var_dump(
  "🚀 ~ $user:",
  $user
  ); ?>
</ul>`,
    commented: `<ul>
  <?php // var_dump(
  // "🚀 ~ $user:",
  // $user
  // ); ?>
</ul>`,
    deleted: `<ul>
</ul>`,
  },
  {
    title: 'a reactive log of a Svelte component',
    name: 'App.svelte',
    languageId: 'svelte',
    code: `<script>
  $: total = price * count;
  $: console.log("🚀 ~ total:", total);
</script>`,
    commented: `<script>
  $: total = price * count;
  // $: console.log("🚀 ~ total:", total);
</script>`,
    deleted: `<script>
  $: total = price * count;
</script>`,
  },
];

describe('log commands on logs inserted in markup', () => {
  it.each(files)('comments $title', async ({ commented, ...file }) => {
    expect(await run(commentAllLogMessagesCommand(), file)).toBe(commented);
  });

  it.each(files)('uncomments $title', async ({ commented, ...file }) => {
    expect(
      await run(uncommentAllLogMessagesCommand(), { ...file, code: commented }),
    ).toBe(file.code);
  });

  it.each(files)('deletes $title', async ({ deleted, ...file }) => {
    expect(await run(deleteAllLogMessagesCommand(), file)).toBe(deleted);
  });

  it('keeps the tag that opens the PHP code of a file', async () => {
    const code = `<?php var_dump("🚀 ~ $user:", $user);
$name = $user->name;
echo $name;`;
    const file = { name: 'index.php', languageId: 'php', code };
    expect(await run(deleteAllLogMessagesCommand(), file)).toBe(code);
  });

  it('counts the logs of a PHP page in the workspace', async () => {
    (fs.readFileSync as jest.Mock).mockReturnValue(files[0].code);
    const logs = await detectAllInPhpFile('page.php', 'log', '🚀', '~');
    expect(logs).toMatchObject([
      { isTurboConsoleLog: true, logFunction: 'var_dump' },
    ]);
  });
});
