import { selectionIn, type InsertedFileCase } from './types';

/** A parameter can have the name of its function: its log is in the function. */
export const parameterNamedAsFunctionCases: InsertedFileCase[] = [
  {
    name: 'a parameter named as the property that receives the function',
    fileExtension: '.js',
    ...selectionIn(`console.error = («error») => {
  throw error;
};`),
    expected: `console.error = (error) => {
  console.log("🚀 ~ error:", error)
  throw error;
};`,
  },
  {
    name: 'a parameter named as the variable that receives the function',
    fileExtension: '.js',
    ...selectionIn(`const format = («format») => {
  return format.trim();
};`),
    expected: `const format = (format) => {
  console.log("🚀 ~ format ~ format:", format)
  return format.trim();
};`,
  },
  {
    name: 'a destructured parameter named as the variable that receives the function',
    fileExtension: '.js',
    ...selectionIn(`const user = ({ «user» }) => {
  return user.id;
};`),
    expected: `const user = ({ user }) => {
  console.log("🚀 ~ user ~ user:", user)
  return user.id;
};`,
  },
  {
    name: 'a parameter named as an exported function',
    fileExtension: '.js',
    ...selectionIn(`exports.user = («user») => {
  return user.id;
};`),
    expected: `exports.user = (user) => {
  console.log("🚀 ~ user:", user)
  return user.id;
};`,
  },
  {
    name: 'a parameter named as a method given to this',
    fileExtension: '.js',
    ...selectionIn(`this.onError = function («onError») {
  onError();
};`),
    expected: `this.onError = function (onError) {
  console.log("🚀 ~ onError:", onError)
  onError();
};`,
  },
  {
    name: 'the variable that receives the function is logged after it',
    fileExtension: '.js',
    ...selectionIn(`const «format» = (format) => {
  return format.trim();
};
done();`),
    expected: `const format = (format) => {
  return format.trim();
};
console.log("🚀 ~ format ~ format:", format)
done();`,
  },
];
