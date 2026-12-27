import type { PhpInsertionCase } from './types';

/** The file with `log` added above the 1-based `line`. */
export function withLog(code: string, line: number, log: string): string {
  const lines = code.split('\n');
  lines.splice(line - 1, 0, log);
  return lines.join('\n');
}

/** The file without the `«»` around the selection, and where the selection is. */
export function selectionIn(
  marked: string,
): Pick<PhpInsertionCase, 'code' | 'line' | 'selectedVar' | 'selectionColumn'> {
  const before = marked.slice(0, marked.indexOf('«'));
  return {
    code: marked.replace(/[«»]/g, ''),
    line: before.split('\n').length,
    selectedVar: marked.slice(before.length + 1, marked.indexOf('»')),
    selectionColumn: before.length - (before.lastIndexOf('\n') + 1),
  };
}

/**
 * A case where one line is added to the file. `file` is the file the user
 * gets, with the selection in `«»` and `>>` in front of the line of the log.
 */
export function insertedLog(name: string, file: string): PhpInsertionCase {
  const lines = file.split('\n');
  const isLog = (line: string): boolean => line.startsWith('>>');
  return {
    name,
    ...selectionIn(lines.filter((line) => !isLog(line)).join('\n')),
    expected: lines
      .map((line) => (isLog(line) ? line.slice(2) : line))
      .join('\n')
      .replace(/[«»]/g, ''),
  };
}
