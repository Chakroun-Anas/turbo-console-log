import { resolveLogFunctionForFile } from '@/helpers/resolveLogFunctionForFile';
import { Message, ExtensionProperties, BracketType } from '@/entities';
import { logMsgIndent } from '@/debug-message/js/JSDebugMessage/msg/logMsgIndent/logMsgIndent';
import { closingContextLine } from '@/utilities';
import {
  openTurboTextDocument,
  type TurboTextDocument,
} from '@/debug-message/js/JSDebugMessage/detectAll/TurboTextDocument';

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getKnownLogFunctions(customLogFunction: string): string[] {
  return [
    'print',
    'logging.debug',
    'logging.info',
    'logging.warning',
    'logging.error',
    customLogFunction,
  ].filter(Boolean);
}

function hasLogs(sourceCode: string, customLogFunction: string): boolean {
  const logFunctionPattern = getKnownLogFunctions(customLogFunction)
    .map((fn) => escapeRegex(fn))
    .join('|');
  const logPattern = new RegExp(
    `(?:#\\s*)?(${logFunctionPattern})\\s*\\(`,
    'g',
  );

  return logPattern.test(sourceCode);
}

export async function detectAll(
  fs: typeof import('fs'),
  vscode: typeof import('vscode'),
  filePath: string,
  logFunction: ExtensionProperties['logFunction'],
  logMessagePrefix: ExtensionProperties['logMessagePrefix'],
  delimiterInsideMessage: ExtensionProperties['delimiterInsideMessage'],
): Promise<Message[]> {
  try {
    const customLogFunction = resolveLogFunctionForFile(logFunction, filePath);
    const sourceCode = fs.readFileSync(filePath, 'utf8');

    if (!hasLogs(sourceCode, customLogFunction)) {
      return [];
    }

    const turboDocument = openTurboTextDocument(sourceCode);
    const messages = detectLogMessages(
      vscode,
      turboDocument,
      getKnownLogFunctions(customLogFunction),
      logMessagePrefix,
      delimiterInsideMessage,
    );

    messages.sort((a, b) => a.lines[0].start.line - b.lines[0].start.line);

    return messages;
  } catch (error) {
    console.error(
      `Failed to detect Python logs in file "${filePath}":`,
      error instanceof Error ? error.message : error,
    );
    return [];
  }
}

function detectLogMessages(
  vscode: typeof import('vscode'),
  document: TurboTextDocument,
  knownLogFunctions: string[],
  logMessagePrefix: string,
  delimiterInsideMessage: string,
): Message[] {
  const messages: Message[] = [];
  const documentNbrOfLines = document.lineCount;
  // Not a variable of that name, such as `log = logging.getLogger(__name__)`.
  const logFunctionPattern = `(${knownLogFunctions.map(escapeRegex).join('|')})(?=\\s*\\()`;
  const activeLogPattern = new RegExp(`^\\s*${logFunctionPattern}`);
  const commentedLogPattern = new RegExp(`^\\s*#\\s*${logFunctionPattern}`);
  const prefixRegex = new RegExp(escapeRegex(logMessagePrefix));
  const delimiterRegex = new RegExp(escapeRegex(delimiterInsideMessage));

  for (let index = 0; index < documentNbrOfLines; index++) {
    const line = document.lineAt(index);
    const lineText = line.text.trim();
    const isCommented = commentedLogPattern.test(lineText);
    const isActive = !isCommented && activeLogPattern.test(lineText);

    if (!isCommented && !isActive) {
      continue;
    }

    const logFunctionMatch = lineText.match(
      isCommented ? commentedLogPattern : activeLogPattern,
    );
    const logFunction = logFunctionMatch ? logFunctionMatch[1] : undefined;
    const closedParenthesisLine = closingContextLine(
      document,
      index,
      BracketType.PARENTHESIS,
    );

    if (
      closedParenthesisLine === -1 ||
      closedParenthesisLine < index ||
      closedParenthesisLine >= documentNbrOfLines
    ) {
      continue;
    }

    if (closedParenthesisLine === index) {
      const range = line.rangeIncludingLineBreak;
      messages.push({
        spaces: logMsgIndent(document, index, closedParenthesisLine),
        lines: [
          new vscode.Range(
            range.start.line,
            range.start.character,
            range.end.line,
            range.end.character,
          ),
        ],
        ...(isCommented && { isCommented: true }),
        ...(logFunction && { logFunction }),
        isTurboConsoleLog:
          prefixRegex.test(lineText) && delimiterRegex.test(lineText),
      });
      continue;
    }

    const logMessage: Message = {
      spaces: logMsgIndent(document, index, closedParenthesisLine),
      lines: [],
      ...(isCommented && { isCommented: true }),
      ...(logFunction && { logFunction }),
    };

    let fullMessage = '';
    for (let cursor = index; cursor <= closedParenthesisLine; cursor++) {
      fullMessage += document.lineAt(cursor).text;
      const range = document.lineAt(cursor).rangeIncludingLineBreak;
      logMessage.lines.push(
        new vscode.Range(
          range.start.line,
          range.start.character,
          range.end.line,
          range.end.character,
        ),
      );
    }

    logMessage.isTurboConsoleLog =
      prefixRegex.test(fullMessage) && delimiterRegex.test(fullMessage);
    messages.push(logMessage);
  }

  return messages;
}
