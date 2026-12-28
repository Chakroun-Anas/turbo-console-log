import { quoteText } from './PHPDebugMessage/msg/constructDebuggingMsgContent/helpers/quoteText';

// Detection reads PHP source. Match the configured markers and their spelling
// inside either kind of PHP string, regardless of the current quote setting.
export function createLogMarkerMatcher(
  prefix: string,
  delimiter: string,
): (source: string) => boolean {
  const markers = [[prefix, delimiter]];
  for (const quote of ["'", '"']) {
    const escapedPrefix = quoteText(prefix, quote).slice(1, -1);
    const escapedDelimiter = quoteText(delimiter, quote).slice(1, -1);
    if (escapedPrefix !== prefix || escapedDelimiter !== delimiter) {
      markers.push([escapedPrefix, escapedDelimiter]);
    }
  }

  return (source) =>
    markers.some(
      ([start, separator]) =>
        source.includes(start) && source.includes(separator),
    );
}
