export default {
  name: 'same name declared twice inside a declare global',
  sourceCode: [
    'declare global {',
    '  const prisma: unknown;',
    '  var prisma: unknown;',
    '}',
  ],
  fileExtension: '.ts',
  expectedError: "Identifier 'prisma' has already been declared",
};
