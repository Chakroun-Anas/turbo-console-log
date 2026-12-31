import { TextDocument, TextEditorEdit } from 'vscode';
import { ExtensionProperties, Message } from '@/entities';
import { DebugMessage } from '@/debug-message/DebugMessage';
import { detectAll } from './detectAll';
import { msg } from './PythonDebugMessage/msg';

export const pythonDebugMessage: DebugMessage = {
  msg(
    textEditor: TextEditorEdit,
    document: TextDocument,
    selectedVar: string,
    lineOfSelectedVar: number,
    tabSize: number,
    extensionProperties: ExtensionProperties,
    logFunction: string,
    selectionColumn?: number,
  ): void {
    msg(
      textEditor,
      document,
      selectedVar,
      lineOfSelectedVar,
      tabSize,
      extensionProperties,
      logFunction,
      selectionColumn,
    );
  },
  async detectAll(
    fs: typeof import('fs'),
    vscode: typeof import('vscode'),
    filePath: string,
    logFunction: ExtensionProperties['logFunction'],
    logMessagePrefix: ExtensionProperties['logMessagePrefix'],
    delimiterInsideMessage: ExtensionProperties['delimiterInsideMessage'],
    sourceCodeOverride?: string,
  ): Promise<Message[]> {
    return detectAll(
      fs,
      vscode,
      filePath,
      logFunction,
      logMessagePrefix,
      delimiterInsideMessage,
      sourceCodeOverride,
    );
  },
};
