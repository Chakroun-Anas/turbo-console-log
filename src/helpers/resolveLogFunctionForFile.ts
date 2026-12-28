import { extname } from 'path';
import type { ExtensionProperties } from '@/entities';

export function resolveLogFunctionForFile(
  setting: ExtensionProperties['logFunction'],
  filePath: string,
): string {
  if (typeof setting === 'string') {
    return setting || 'log';
  }

  const extension = extname(filePath).toLowerCase();
  if (!extension || extension === '.') {
    return 'log';
  }

  const value = setting?.[extension] ?? setting?.[extension.slice(1)];
  return typeof value === 'string' ? value.trim() || 'log' : 'log';
}
