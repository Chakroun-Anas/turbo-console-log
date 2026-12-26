import type { ExtensionProperties } from '@/entities';

interface PythonSelection {
  name: string;
  code: string;
  /** 1-based line of the selection, as shown in the editor. */
  line: number;
  selectedVar: string;
  /** 0-based column of the selection, for a name written twice on the line. */
  selectionColumn?: number;
  settings?: Partial<ExtensionProperties>;
}

interface AddedLine {
  /** 1-based line of the log in the file after the insertion. */
  logLine: number;
  /** The log, with its indentation. */
  log: string;
}

interface RewrittenFile {
  /** The whole file, when more than the line of the log is added. */
  expected: string;
}

/**
 * A log inserted by the Python `msg` function, from the selection to the file
 * the user gets.
 */
export type PythonInsertionCase = PythonSelection & (AddedLine | RewrittenFile);
