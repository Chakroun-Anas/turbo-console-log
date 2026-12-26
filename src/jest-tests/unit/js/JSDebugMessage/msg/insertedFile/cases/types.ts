/**
 * A log inserted by the JS `msg` function, from the selection to the file the
 * user gets.
 */
export interface InsertedFileCase {
  name: string;
  code: string;
  /** `.ts` when left out. */
  fileExtension?: string;
  /** 1-based line of the selection, as shown in the editor. */
  line: number;
  selectedVar: string;
  /** 0-based column of the selection, for a name written twice on the line. */
  selectionColumn?: number;
  /** The whole file after the insertion. */
  expected: string;
  /** Nothing can be logged, and a message tells the user why. */
  saysWhy?: boolean;
}

/** The file with `log`, indentation included, as its 1-based line `logLine`. */
export function withLog(code: string, logLine: number, log: string): string {
  const lines = code.split('\n');
  lines.splice(logLine - 1, 0, log);
  return lines.join('\n');
}
