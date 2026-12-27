import { TextDocument } from 'vscode';
import { BlockType } from '@/entities';
import type { AcornNode } from '../msg/acorn-utils';
import { findEnclosingBlocks } from './findEnclosingBlocks';

/**
 * Finds the enclosing block (class or function) name for a given line.
 * @param ast The pre-parsed AST (to avoid re-parsing)
 * @param document The text document
 * @param selectionLine The line number to find the enclosing block for
 * @param blockType The type of block to find ('class' or 'function')
 * @param selectionOffset Where the selection starts, when it is known
 * @returns The name of the enclosing block, or empty string if not found
 */
export function enclosingBlockName(
  ast: AcornNode,
  document: TextDocument,
  selectionLine: number,
  blockType: BlockType,
  selectionOffset?: number,
): string {
  const { className, functionName } = findEnclosingBlocks(
    ast,
    document,
    selectionLine,
    selectionOffset,
  );
  return blockType === 'class' ? className : functionName;
}
