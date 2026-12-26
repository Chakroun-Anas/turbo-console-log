import { TextEditorEdit, TextDocument, window } from 'vscode';
import path from 'path';
import {
  ExtensionProperties,
  LogMessage,
  LogContextMetadata,
} from '@/entities';
import { logMessage } from './logMessage';
import { logMsgIndent } from './logMsgIndent';
import { line as logMessageLine } from './logMessageLine';
import {
  applyTransformedCode,
  needTransformation,
  performTransformation,
} from './transformer';
import { omit } from './helpers/omit';
import { constructDebuggingMsg } from './constructDebuggingMsg';
import { constructDebuggingMsgContent } from './constructDebuggingMsgContent';
import { insertDebugMessage } from './insertDebugMessage';
import { classFieldLog, type ClassFieldLog } from './classField';
import { parseCode, type AcornNode } from './acorn-utils';

/**
 * Main function to generate and insert debugging messages into the document.
 * This function orchestrates the entire process of creating a debug log message
 * based on the selected variable and extension configuration.
 *
 * @param textEditor The text editor instance for making edits
 * @param document The text document being edited
 * @param selectedVar The selected variable name to debug
 * @param lineOfSelectedVar The line number where the variable is located
 * @param tabSize The tab size setting for proper indentation
 * @param extensionProperties Configuration properties for the extension
 * @param selectionColumn Where the selection starts on its line
 */
export function msg(
  textEditor: TextEditorEdit,
  document: TextDocument,
  selectedVar: string,
  lineOfSelectedVar: number,
  tabSize: number,
  extensionProperties: ExtensionProperties,
  logFunction: string,
  selectionColumn?: number,
): void {
  // Parse the code once and reuse the AST throughout the process
  const code = document.getText();

  // Get file extension from document URI
  const filePath = document.uri.fsPath;
  const fileExtension = path.extname(filePath);

  let ast;

  try {
    ast = parseCode(code, fileExtension, lineOfSelectedVar);
  } catch (error) {
    // Show error notification to the user
    window.showErrorMessage(
      `Turbo AST: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );
    return;
  }

  const fieldLog = classFieldLog(
    ast,
    document,
    lineOfSelectedVar,
    selectedVar,
    tabSize,
    selectionColumn,
  );
  if (fieldLog) {
    insertClassFieldLog(
      fieldLog,
      ast,
      textEditor,
      document,
      lineOfSelectedVar,
      extensionProperties,
      logFunction,
    );
    return;
  }

  const logMsg: LogMessage = logMessage(
    ast,
    document,
    lineOfSelectedVar,
    selectedVar,
    selectionColumn,
  );

  const lineOfLogMsg: number = logMessageLine(
    ast,
    document,
    lineOfSelectedVar,
    selectedVar,
    logMsg,
    selectionColumn,
  );
  const spacesBeforeMsg: string = logMsgIndent(
    document,
    (logMsg.metadata as LogContextMetadata)?.deepObjectLine
      ? (logMsg.metadata as LogContextMetadata)?.deepObjectLine
      : lineOfSelectedVar,
    lineOfLogMsg,
    { ast, tabSize },
  );
  const debuggingMsgContent: string = constructDebuggingMsgContent(
    ast,
    document,
    (logMsg.metadata as LogContextMetadata)?.deepObjectPath
      ? (logMsg.metadata as LogContextMetadata)?.deepObjectPath
      : selectedVar,
    lineOfSelectedVar,
    lineOfLogMsg,
    omit(extensionProperties, [
      'wrapLogMessage',
      'insertEmptyLineAfterLogMessage',
    ]),
    logFunction,
  );
  const debuggingMsg: string = constructDebuggingMsg(
    extensionProperties,
    debuggingMsgContent,
    spacesBeforeMsg,
    logFunction,
  );

  // Handle code transformation if needed
  if (
    needTransformation(
      ast,
      document,
      lineOfSelectedVar,
      selectedVar,
      selectionColumn,
    )
  ) {
    const transformedCode = performTransformation(
      ast,
      document,
      lineOfSelectedVar,
      selectedVar,
      debuggingMsg,
      {
        addSemicolonInTheEnd: extensionProperties.addSemicolonInTheEnd,
        tabSize: tabSize,
      },
      selectionColumn,
    );
    applyTransformedCode(document, transformedCode);
    return;
  }

  // Insert the debugging message into the document
  insertDebugMessage(
    document,
    textEditor,
    lineOfLogMsg,
    debuggingMsg,
    extensionProperties.insertEmptyLineBeforeLogMessage,
    extensionProperties.insertEmptyLineAfterLogMessage,
  );
}

/** Inserts the log of a class field, or says why there is none. */
function insertClassFieldLog(
  fieldLog: ClassFieldLog,
  ast: AcornNode,
  textEditor: TextEditorEdit,
  document: TextDocument,
  lineOfSelectedVar: number,
  extensionProperties: ExtensionProperties,
  logFunction: string,
): void {
  if ('reason' in fieldLog) {
    window.showInformationMessage(
      `Turbo: no log was inserted, ${fieldLog.reason}`,
    );
    return;
  }

  const { expression, place } = fieldLog;
  const debuggingMsg = constructDebuggingMsg(
    extensionProperties,
    constructDebuggingMsgContent(
      ast,
      document,
      expression,
      lineOfSelectedVar,
      place.line,
      omit(extensionProperties, [
        'wrapLogMessage',
        'insertEmptyLineAfterLogMessage',
      ]),
      logFunction,
    ),
    place.indent,
    logFunction,
  );
  if (place.kind === 'rewrite') {
    const code = document.getText();
    applyTransformedCode(
      document,
      code.slice(0, place.start) +
        place.textWith(debuggingMsg) +
        code.slice(place.end),
    );
    return;
  }
  insertDebugMessage(
    document,
    textEditor,
    place.line,
    debuggingMsg,
    extensionProperties.insertEmptyLineBeforeLogMessage,
    extensionProperties.insertEmptyLineAfterLogMessage,
  );
}
