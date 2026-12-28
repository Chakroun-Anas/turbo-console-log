import * as vscode from 'vscode';
import { resolveLogFunctionForFile } from '@/helpers/resolveLogFunctionForFile';
import { ExtensionProperties } from '@/entities';
import {
  type InsertCommandLogType,
  resolveDebugRuntime,
  resolveLogFunctionForRuntime,
} from '@/helpers/resolveDebugRuntime';

export async function insertForSelections(
  editor: vscode.TextEditor,
  extensionProperties: ExtensionProperties,
  requestedLogType: InsertCommandLogType,
  tabSize: number,
): Promise<boolean> {
  const runtime = resolveDebugRuntime(editor.document);

  const logFunction = resolveLogFunctionForRuntime(
    runtime.language,
    requestedLogType,
    resolveLogFunctionForFile(
      extensionProperties.logFunction,
      editor.document.uri.fsPath,
    ),
  );

  for (let index = 0; index < editor.selections.length; index++) {
    const selection = editor.selections[index];
    let wordUnderCursor = '';
    const rangeUnderCursor = editor.document.getWordRangeAtPosition(
      selection.active,
    );
    if (rangeUnderCursor) {
      wordUnderCursor = editor.document.getText(rangeUnderCursor);
    }

    const selectedVar = editor.document.getText(selection) || wordUnderCursor;
    if (selectedVar.trim().length === 0) {
      continue;
    }

    const { start } = editor.document.getText(selection)
      ? selection
      : (rangeUnderCursor ?? selection);
    const line = selection.active.line;

    await editor.edit((editBuilder) => {
      runtime.debugMessage.msg(
        editBuilder,
        editor.document,
        selectedVar,
        line,
        tabSize,
        extensionProperties,
        logFunction,
        start.line === line ? start.character : undefined,
      );
    });
  }

  return true;
}
