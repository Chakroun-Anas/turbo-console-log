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
  transformationPlace,
} from './transformer';
import { omit } from './helpers/omit';
import { constructDebuggingMsg } from './constructDebuggingMsg';
import { constructDebuggingMsgContent } from './constructDebuggingMsgContent';
import { insertDebugMessage } from './insertDebugMessage';
import { classFieldLog } from './classField';
import {
  guardedExpression,
  isInType,
  isOnlyType,
  isRightLine,
  joinsNextCode,
  lineAboveToolComment,
  loggedSelection,
  offsetOfLine,
  reactivePrefix,
  rightPlace,
  type LogPlace,
} from './logPlace';
import { parseCode, selectionStart } from './acorn-utils';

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

  const selectionOffset = selectionStart(
    document,
    lineOfSelectedVar,
    selectedVar,
    selectionColumn,
  );
  const needsSemicolon = (place: LogPlace): boolean =>
    extensionProperties.addSemicolonInTheEnd ||
    joinsNextCode(codeAfter(place, code));
  /** The log of `expression` for this place, with its indent. */
  const logAt = (expression: string, place: LogPlace): string => {
    const settings: ExtensionProperties = {
      ...extensionProperties,
      addSemicolonInTheEnd: needsSemicolon(place),
      // A rewritten block gets no empty line
      insertEmptyLineBeforeLogMessage:
        place.kind === 'line' &&
        extensionProperties.insertEmptyLineBeforeLogMessage,
    };
    return constructDebuggingMsg(
      settings,
      constructDebuggingMsgContent(
        ast,
        document,
        expression,
        lineOfSelectedVar,
        place.line,
        omit(settings, ['wrapLogMessage', 'insertEmptyLineAfterLogMessage']),
        logFunction,
        selectionOffset,
      ),
      place.indent,
      logFunction,
    );
  };
  const insertAt = (expression: string, place: LogPlace): void => {
    const debuggingMsg = logAt(expression, place);
    if (place.kind === 'rewrite') {
      applyTransformedCode(
        document,
        code.slice(0, place.start) +
          place.textWith(debuggingMsg) +
          code.slice(place.end),
      );
      return;
    }
    // Insert the debugging message into the document
    insertDebugMessage(
      document,
      textEditor,
      place.line,
      debuggingMsg,
      extensionProperties.insertEmptyLineBeforeLogMessage,
      extensionProperties.insertEmptyLineAfterLogMessage,
    );
  };
  const sayWhyNoLog = (reason: string): void => {
    window.showInformationMessage(`Turbo: no log was inserted, ${reason}`);
  };

  const fieldLog = classFieldLog(
    ast,
    document,
    lineOfSelectedVar,
    selectedVar,
    tabSize,
    selectionColumn,
  );
  if (fieldLog) {
    if ('reason' in fieldLog) {
      sayWhyNoLog(fieldLog.reason);
      return;
    }
    const { place } = fieldLog;
    if (place.kind === 'line') {
      place.line = lineAboveToolComment(code, place.line);
    }
    insertAt(fieldLog.expression, place);
    return;
  }

  const logMsg: LogMessage = logMessage(
    ast,
    document,
    lineOfSelectedVar,
    selectedVar,
    selectionColumn,
  );
  const { deepObjectLine, deepObjectPath } = (logMsg.metadata ??
    {}) as Partial<LogContextMetadata>;
  const expression = deepObjectPath || selectedVar;
  const selection = loggedSelection(
    ast,
    document,
    lineOfSelectedVar,
    selectedVar,
    expression,
    selectionColumn,
  );
  if (selection && isOnlyType(selection)) {
    sayWhyNoLog(`${selectedVar} is a type, it has no value to log.`);
    return;
  }
  const guardedAt = (place: LogPlace): string =>
    selection
      ? guardedExpression(selection, expression, rangeOf(place, code))
      : expression;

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
    const place = transformationPlace(
      ast,
      document,
      lineOfSelectedVar,
      selectedVar,
      tabSize,
      selectionColumn,
    ) ?? { kind: 'line', line: lineOfSelectedVar, indent: '' };
    const transformedCode = performTransformation(
      ast,
      document,
      lineOfSelectedVar,
      selectedVar,
      logAt(guardedAt(place), place),
      {
        addSemicolonInTheEnd: needsSemicolon(place),
        tabSize: tabSize,
      },
      selectionColumn,
    );
    applyTransformedCode(document, transformedCode);
    return;
  }

  const lineOfLogMsg: number = logMessageLine(
    ast,
    document,
    lineOfSelectedVar,
    selectedVar,
    logMsg,
    selectionColumn,
  );
  const usualPlace: LogPlace = {
    kind: 'line',
    line: lineOfLogMsg,
    indent: logMsgIndent(
      document,
      deepObjectLine || lineOfSelectedVar,
      lineOfLogMsg,
      { ast, tabSize },
    ),
  };
  const isRight = !selection || isRightLine(selection, lineOfLogMsg);
  const otherPlace = isRight ? undefined : rightPlace(selection, tabSize);
  if (!isRight && !otherPlace && isInType(selection)) {
    sayWhyNoLog(`${selectedVar} has no value when the code runs.`);
    return;
  }

  const place = otherPlace ?? usualPlace;
  if (place.kind === 'line') {
    place.line = lineAboveToolComment(code, place.line);
    if (
      selection &&
      fileExtension === '.svelte' &&
      !logFunction.trimStart().startsWith('$:')
    ) {
      place.indent += reactivePrefix(selection, rangeOf(place, code));
    }
  }
  insertAt(guardedAt(place), place);
}

/** Where the log is, in the code before the insertion. */
function rangeOf(
  place: LogPlace,
  code: string,
): { start: number; end: number; kind: LogPlace['kind'] } {
  if (place.kind === 'rewrite') return place;
  const start = offsetOfLine(code, place.line);
  return { start, end: start, kind: 'line' };
}

/** What is under the log once it is inserted. */
function codeAfter(place: LogPlace, code: string): string {
  if (place.kind === 'line') return code.slice(offsetOfLine(code, place.line));
  const log = '\0';
  return place.textWith(log).split(log)[1] + code.slice(place.end);
}
