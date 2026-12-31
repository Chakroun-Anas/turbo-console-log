import { TextDocument, TextEditorEdit } from 'vscode';
import { ExtensionProperties, Message } from '@/entities';

export interface DebugMessage {
  msg(
    textEditor: TextEditorEdit,
    document: TextDocument,
    selectedVar: string,
    lineOfSelectedVar: number,
    tabSize: number,
    extensionProperties: ExtensionProperties,
    logFunction: string,
    /** Where the selection starts on its line, when it starts on it. */
    selectionColumn?: number,
  ): void;
  detectAll(
    fs: typeof import('fs'),
    vscode: typeof import('vscode'),
    filePath: string,
    logFunction: ExtensionProperties['logFunction'],
    logMessagePrefix: ExtensionProperties['logMessagePrefix'],
    delimiterInsideMessage: ExtensionProperties['delimiterInsideMessage'],
    sourceCodeOverride?: string,
  ): Promise<Message[]>;
}
