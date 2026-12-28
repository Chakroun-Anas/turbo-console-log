import { InsertionEngineCase } from './types';

/**
 * `declare global` and `declare module` hold names of their own: a file may
 * declare the same name again, and TypeScript accepts it.
 */
const prismaClient = [
  "import { PrismaClient } from '@prisma/client';",
  '',
  'declare global {',
  '  var prisma: PrismaClient | undefined;',
  '}',
  '',
  'const prisma = globalThis.prisma ?? new PrismaClient();',
  '',
  "if (process.env.NODE_ENV !== 'production') {",
  '  globalThis.prisma = prisma;',
  '}',
  '',
  'export default prisma;',
];

const mongooseConnection = [
  "import mongoose from 'mongoose';",
  '',
  'declare global {',
  '  var mongoose: { conn: unknown; promise: unknown };',
  '}',
  '',
  'let cached = global.mongoose;',
  '',
  'export async function connect(uri: string) {',
  '  cached.conn = await mongoose.connect(uri);',
  '  return cached.conn;',
  '}',
];

const ambientModule = [
  "declare module 'legacy-config' {",
  '  var settings: Record<string, string>;',
  '  export { settings };',
  '}',
  '',
  "const settings = loadSettings('app');",
  'start(settings);',
];

export const declareGlobalCases: InsertionEngineCase[] = [
  {
    name: 'declare global: const with the name of the global (Prisma)',
    fileExtension: '.ts',
    lines: prismaClient,
    selectionLine: 6,
    variableName: 'prisma',
    expectedLine: 7,
  },
  {
    name: 'declare global: same file in .tsx',
    fileExtension: '.tsx',
    lines: prismaClient,
    selectionLine: 6,
    variableName: 'prisma',
    expectedLine: 7,
  },
  {
    name: 'declare global: import with the name of the global (Mongoose)',
    fileExtension: '.ts',
    lines: mongooseConnection,
    selectionLine: 6,
    variableName: 'cached',
    expectedLine: 7,
  },
  {
    name: 'declare global: parameter elsewhere in the same file',
    fileExtension: '.ts',
    lines: mongooseConnection,
    selectionLine: 8,
    variableName: 'uri',
    expectedLine: 9,
  },
  {
    name: 'declare module: const with the name of the ambient variable',
    fileExtension: '.ts',
    lines: ambientModule,
    selectionLine: 5,
    variableName: 'settings',
    expectedLine: 6,
  },
];
