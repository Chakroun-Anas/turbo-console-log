import type { ExtensionProperties } from '@/entities';

/**
 * A log inserted by the PHP `msg` function, from the selection to the file the
 * user gets.
 */
export interface PhpInsertionCase {
  name: string;
  code: string;
  /** 1-based line of the selection, as shown in the editor. */
  line: number;
  selectedVar: string;
  /** 0-based column of the selection, for a name written twice on the line. */
  selectionColumn?: number;
  /** The whole file after the insertion. */
  expected: string;
  /** Whether a message says why there is no log, in a file left as it is. */
  saysWhy?: boolean;
  settings?: Partial<ExtensionProperties>;
  logFunction?: string;
}
