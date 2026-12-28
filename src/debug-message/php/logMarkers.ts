import { escapeSingleQuotedString } from './PHPDebugMessage/msg/constructDebuggingMsgContent/helpers/selectQuote';

// Detection reads PHP source, where single-quoted labels contain escaped markers.
export function createLogMarkerMatcher(
  prefix: string,
  delimiter: string,
): (source: string) => boolean {
  const escapedPrefix = escapeSingleQuotedString(prefix);
  const escapedDelimiter = escapeSingleQuotedString(delimiter);
  const hasEscapes = escapedPrefix !== prefix || escapedDelimiter !== delimiter;

  return (source) =>
    (source.includes(prefix) && source.includes(delimiter)) ||
    (hasEscapes &&
      source.includes(escapedPrefix) &&
      source.includes(escapedDelimiter));
}
