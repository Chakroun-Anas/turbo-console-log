export default {
  name: 'same name declared twice in the file, next to a declare global',
  sourceCode: [
    'declare global {',
    '  var prisma: unknown;',
    '}',
    'const prisma = 1;',
    'const prisma = 2;',
  ],
  fileExtension: '.ts',
  expectedError: "Identifier 'prisma' has already been declared",
};
