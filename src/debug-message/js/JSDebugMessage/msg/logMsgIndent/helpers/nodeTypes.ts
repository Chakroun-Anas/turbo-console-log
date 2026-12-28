import { STATEMENT_TYPES } from '../../acorn-utils/guards';

export const CLASS_MEMBER_TYPES = new Set([
  'PropertyDefinition',
  'MethodDefinition',
]);

export const STATEMENT_LIKE_TYPES = new Set([
  ...STATEMENT_TYPES,
  ...CLASS_MEMBER_TYPES,
  'FunctionDeclaration',
  'ClassDeclaration',
  'TryStatement',
]);

export const BLOCK_TYPES = new Set([
  'BlockStatement',
  'StaticBlock',
  'TSModuleBlock',
]);
