import type { PhpInsertionCase } from './types';

/** The file with `log` added above the 1-based `line`. */
export function withLog(code: string, line: number, log: string): string {
  const lines = code.split('\n');
  lines.splice(line - 1, 0, log);
  return lines.join('\n');
}

/**
 * A case where one line is added to the file. `file` is the file the user
 * gets, with the selection in `«»` and `>>` in front of the line of the log.
 */
export function insertedLog(name: string, file: string): PhpInsertionCase {
  const lines = file.split('\n');
  const isLog = (line: string): boolean => line.startsWith('>>');
  const marked = lines.filter((line) => !isLog(line)).join('\n');
  const before = marked.slice(0, marked.indexOf('«'));
  return {
    name,
    code: marked.replace(/[«»]/g, ''),
    line: before.split('\n').length,
    selectedVar: marked.slice(before.length + 1, marked.indexOf('»')),
    selectionColumn: before.length - (before.lastIndexOf('\n') + 1),
    expected: lines
      .map((line) => (isLog(line) ? line.slice(2) : line))
      .join('\n')
      .replace(/[«»]/g, ''),
  };
}
