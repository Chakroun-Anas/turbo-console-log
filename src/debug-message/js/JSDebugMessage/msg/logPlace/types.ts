import { TextDocument } from 'vscode';
import type { AcornNode } from '../acorn-utils';

/** Where the log goes. Lines are zero-based. */
export type LogPlace =
  | { kind: 'line'; line: number; indent: string }
  | {
      kind: 'rewrite';
      line: number;
      indent: string;
      start: number;
      end: number;
      /** The code that replaces `[start, end]`, given the indented log. */
      textWith: (log: string) => string;
    };

/** What a log prints, and what the code around the selection says of it. */
export type LoggedSelection = {
  ast: AcornNode;
  document: TextDocument;
  code: string;
  start: number;
  end: number;
  /** The nodes around the selection, outermost first, itself included. */
  nodes: AcornNode[];
  /** The variables the logged expression reads. */
  names: string[];
  readsThis: boolean;
};
