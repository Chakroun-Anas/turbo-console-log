import type { TextEditorEdit, TextDocument } from 'vscode';
import { ExtensionProperties } from '@/entities';
import { selectionStart } from '@/debug-message/js/JSDebugMessage/msg/acorn-utils/selectionStart';
import { isInHtml, parseCode } from './php-parser-utils';
import { logMessage } from './logMessage';
import { type PHPLogMessage } from './logMessage/phpLogMessageTypes';
import { line as logMessageLine } from './logMessageLine';
import { logMsgIndent } from './logMsgIndent';
import { constructDebuggingMsg } from './constructDebuggingMsg';
import { constructDebuggingMsgContent } from './constructDebuggingMsgContent';
import { insertDebugMessage } from './insertDebugMessage';
import { lineAroundStatement } from './lineAroundStatement';
import { findSelection, fullExpression, whyNoValue } from './selection';
import {
  needTransformation,
  performTransformation,
  transformedLogLine,
  applyTransformedCode,
} from './transformer';

/**
 * Main function to generate and insert PHP debugging messages into the document.
 * This function orchestrates the entire process of creating a debug log message
 * based on the selected variable and extension configuration for PHP files.
 *
 * @param textEditor The text editor instance for making edits
 * @param document The text document being edited
 * @param selection The selected text to debug (e.g., $user, $data['key'])
 * @param lineOfSelectedVar The line number where the variable is located
 * @param tabSize The tab size setting for proper indentation
 * @param extensionProperties Configuration properties for the extension
 * @param logFunction The PHP logging function to use (error_log, var_dump, print_r)
 * @param vscodeModule Optional injected vscode module (for Pro bundle context)
 * @param phpParser Optional injected php-parser module (for Pro bundle context)
 * @param selectionColumn Where the selection starts on its line
 */
export function msg(
  textEditor: TextEditorEdit,
  document: TextDocument,
  selection: string,
  lineOfSelectedVar: number,
  tabSize: number,
  extensionProperties: ExtensionProperties,
  logFunction: string,
  vscodeModule?: typeof import('vscode'),
  phpParser?: unknown,
  selectionColumn?: number,
): void {
  // Parse the code once and reuse the AST throughout the process
  const code = document.getText();

  let ast;

  try {
    ast = parseCode(code, phpParser);
  } catch (error) {
    console.error('[TCL PHP Debug] parseCode failed:', error);
    console.error(
      '[TCL PHP Debug] Error stack:',
      error instanceof Error ? error.stack : 'No stack',
    );
    // Show error notification to the user if vscode is available
    if (vscodeModule) {
      vscodeModule.window.showErrorMessage(
        `Turbo AST: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
    return;
  }

  const selectedVar = fullExpression(
    ast,
    code,
    lineOfSelectedVar,
    selection,
    selectionColumn,
  );

  // 2. Detect the log message context
  const logMsg: PHPLogMessage = logMessage(
    ast,
    document,
    lineOfSelectedVar,
    selectedVar,
  );

  // 3. Calculate the line where log should be inserted
  const lineForType = logMessageLine(
    ast,
    document,
    selectedVar,
    lineOfSelectedVar,
    logMsg,
  );
  const placed = findSelection(
    ast,
    code,
    lineOfSelectedVar,
    selectedVar,
    selectionColumn,
  );
  const reason = placed && whyNoValue(placed, selectedVar);
  if (reason) {
    vscodeModule?.window.showInformationMessage(
      `Turbo: no log was inserted, ${reason}`,
    );
    return;
  }
  // Arrow functions, empty functions, code written on one line...
  const isTransformed = needTransformation(
    ast,
    document,
    lineOfSelectedVar,
    selectedVar,
    selectionColumn,
  );
  const lineAroundSelection = placed
    ? lineAroundStatement(placed, lineForType, code)
    : lineForType;
  const lineOfLogMsg = isTransformed
    ? transformedLogLine(
        ast,
        document,
        lineOfSelectedVar,
        selectedVar,
        selectionColumn,
      )
    : lineAroundSelection;

  // 4. Calculate indentation
  const spacesBeforeMsg = logMsgIndent(
    document,
    lineOfSelectedVar,
    lineOfLogMsg,
    { ast, tabSize },
  );

  // 5. Construct the debugging message content (passing AST for context extraction)
  const debuggingMsgContent = constructDebuggingMsgContent(
    ast,
    document,
    selectedVar,
    lineOfSelectedVar,
    lineOfLogMsg,
    {
      ...extensionProperties,
      // The code that gets opened has no empty line around its log
      insertEmptyLineBeforeLogMessage:
        !isTransformed && extensionProperties.insertEmptyLineBeforeLogMessage,
    },
    logFunction,
    selectionStart(document, lineOfSelectedVar, selection, selectionColumn),
  );

  // 6. Construct the final debugging message with wrapping if enabled
  const debuggingMsg = constructDebuggingMsg(
    extensionProperties,
    debuggingMsgContent,
    spacesBeforeMsg,
    logFunction,
  );

  if (isTransformed) {
    const transformedCode = performTransformation(
      ast,
      document,
      lineOfSelectedVar,
      selectedVar,
      debuggingMsg,
      { tabSize, selectionColumn },
    );
    if (vscodeModule) {
      applyTransformedCode(vscodeModule, document, transformedCode);
    }
    return;
  }

  // 7. Insert the debug message into the document
  const linesAbove = code.split('\n').slice(0, lineOfLogMsg);
  const lineStart = linesAbove.join('\n').length;
  insertDebugMessage(
    document,
    textEditor,
    lineOfLogMsg,
    isInHtml(code, lineOfLogMsg === 0 ? 0 : lineStart + 1)
      ? `${spacesBeforeMsg}<?php ${debuggingMsg.trim()} ?>`
      : debuggingMsg,
    extensionProperties.insertEmptyLineBeforeLogMessage,
    extensionProperties.insertEmptyLineAfterLogMessage,
    vscodeModule!,
  );
}
