/**
 * Constructs the final debugging message with optional wrapping.
 */

import { ExtensionProperties } from '@/entities';
import { getLogFunction } from '../helpers/getLogFunction';

const WRAPPER_OFFSET = 16;

/**
 * Constructs the final debugging message with optional wrapping.
 * @param extensionProperties Configuration properties for the extension
 * @param debuggingMsgContent The content of the debugging message
 * @param spacesBeforeMsg Indentation spaces before the message
 * @returns The complete debugging message string
 */
export function constructDebuggingMsg(
  extensionProperties: ExtensionProperties,
  debuggingMsgContent: string,
  spacesBeforeMsg: string,
  logFunction: string,
): string {
  const message = `${spacesBeforeMsg}${debuggingMsgContent}`;
  if (!extensionProperties.wrapLogMessage) {
    return message;
  }

  const { logMessagePrefix, quote, addSemicolonInTheEnd } = extensionProperties;
  const dashes = '-'.repeat(
    Math.max(debuggingMsgContent.length - WRAPPER_OFFSET, 4),
  );
  const label = `${quote}${logMessagePrefix} ${dashes}${logMessagePrefix}${quote}`;
  const wrapper = `${spacesBeforeMsg}${getLogFunction(logFunction)}(${label})${addSemicolonInTheEnd ? ';' : ''}`;
  return [wrapper, message, wrapper].join('\n');
}
