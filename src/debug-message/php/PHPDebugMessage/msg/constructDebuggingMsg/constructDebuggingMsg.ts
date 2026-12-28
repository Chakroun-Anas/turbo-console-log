/**
 * Constructs the complete debugging message with optional wrapping.
 */

import type { ExtensionProperties } from '@/entities';
import {
  quoteText,
  selectQuote,
} from '../constructDebuggingMsgContent/helpers';
import { getLogFunction } from '../helpers/getLogFunction';

const WRAPPER_OFFSET = 16;

/**
 * Build the final debug message with proper indentation and optional wrapping.
 *
 * @param extensionProperties Extension configuration
 * @param debuggingMsgContent The content of the debugging message
 * @param spacesBeforeMsg Indentation string
 * @param logFunction The PHP logging function
 * @returns The complete formatted debug message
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

  const { logMessagePrefix, quote } = extensionProperties;
  const dashes = '-'.repeat(
    Math.max(debuggingMsgContent.length - WRAPPER_OFFSET, 4),
  );
  const label = quoteText(
    `${logMessagePrefix} ${dashes}${logMessagePrefix}`,
    selectQuote(quote, logMessagePrefix),
  );
  // PHP statements always end with a semicolon, including wrapper lines.
  const wrapper = `${spacesBeforeMsg}${getLogFunction(logFunction)}(${label});`;
  return [wrapper, message, wrapper].join('\n');
}
