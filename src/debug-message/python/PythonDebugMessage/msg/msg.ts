import { window, Position } from 'vscode';
import type { TextEditorEdit, TextDocument } from 'vscode';
import type { ExtensionProperties } from '@/entities';
import { parseCode } from './python-parser-utils/parseCode';
import { logMessage } from './logMessage/logMessage';
import { line as logMessageLine } from './logMessageLine/logMessageLine';
import { logMsgIndent } from './logMsgIndent/logMsgIndent';
import { fullExpression } from './fullExpression';
import { constructDebuggingMsgContent } from './constructDebuggingMsgContent/constructDebuggingMsgContent';
import { constructDebuggingMsg } from './constructDebuggingMsg/constructDebuggingMsg';
import { insertDebugMessage } from '@/debug-message/js/JSDebugMessage/msg/insertDebugMessage/insertDebugMessage';
import { openBlock, openedLogLine, placeInOneLineBlock } from './oneLineBlock';
import { expressionThatBinds } from './shortLived';
import {
  isLoggingModuleImported,
  loggingImportInsertLine,
} from './loggingImport/loggingImport';

export function msg(
  textEditor: TextEditorEdit,
  document: TextDocument,
  selection: string,
  lineOfSelectedVar: number,
  tabSize: number,
  extensionProperties: ExtensionProperties,
  logFunction: string,
  selectionColumn?: number,
): void {
  let program;
  try {
    program = parseCode(document);
  } catch (error) {
    window.showErrorMessage(
      `Turbo AST: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );
    return;
  }

  const selectedVar = fullExpression(
    program,
    document.getText(),
    lineOfSelectedVar,
    selection,
    selectionColumn,
  );
  const placeOfSelection = {
    text: selection,
    expression: selectedVar,
    line: lineOfSelectedVar,
    column: selectionColumn,
  };
  const expression = expressionThatBinds(
    program,
    document.getText(),
    placeOfSelection,
  );
  if (expression) {
    window.showInformationMessage(
      `Turbo: no log was inserted, ${selectedVar} only has a value inside the ${expression}.`,
    );
    return;
  }

  const logMsg = logMessage(program, document, lineOfSelectedVar, selectedVar);
  const place = placeInOneLineBlock(
    program,
    document.getText(),
    placeOfSelection,
  );
  const toOpen = place && 'toOpen' in place ? place.toOpen : null;
  const lineOfLogMsg =
    place && 'line' in place
      ? place.line
      : toOpen
        ? openedLogLine(program, document.getText(), toOpen)
        : logMessageLine(
            program,
            document,
            selectedVar,
            lineOfSelectedVar,
            logMsg,
          );
  const spacesBeforeMsg = logMsgIndent(
    program,
    document,
    lineOfSelectedVar,
    lineOfLogMsg,
  );
  const debuggingMsgContent = constructDebuggingMsgContent(
    program,
    document,
    selectedVar,
    lineOfSelectedVar,
    lineOfLogMsg,
    {
      ...extensionProperties,
      // The block that gets opened has no empty line around its log
      insertEmptyLineBeforeLogMessage:
        !toOpen && extensionProperties.insertEmptyLineBeforeLogMessage,
    },
    logFunction,
  );
  const debuggingMsg = constructDebuggingMsg(
    extensionProperties,
    debuggingMsgContent,
    spacesBeforeMsg,
    logFunction,
  );

  if (toOpen) {
    openBlock(textEditor, document, program, toOpen, debuggingMsg, tabSize);
  } else {
    insertDebugMessage(
      document,
      textEditor,
      lineOfLogMsg,
      debuggingMsg,
      extensionProperties.insertEmptyLineBeforeLogMessage,
      extensionProperties.insertEmptyLineAfterLogMessage,
    );
  }

  // `logging.*` functions need the module imported (`print` is a builtin). Add
  // `import logging` idempotently, in this same edit so VS Code resolves both
  // insert offsets against the original document.
  if (
    logFunction.startsWith('logging.') &&
    !isLoggingModuleImported(program, document)
  ) {
    const importLine = loggingImportInsertLine(program, document);
    const atEnd = importLine >= document.lineCount;
    textEditor.insert(
      new Position(atEnd ? document.lineCount : importLine, 0),
      `${atEnd ? '\n' : ''}import logging\n`,
    );
  }
}
