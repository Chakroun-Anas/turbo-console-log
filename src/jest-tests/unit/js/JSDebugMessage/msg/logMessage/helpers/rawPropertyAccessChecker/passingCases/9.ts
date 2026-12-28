export default {
  name: 'key whose value is a call (no root variable)',
  fileExtension: '.ts',
  lines: ['track({', '  id: nextId(),', '});'],
  selectionLine: 1,
  selectedText: 'id',
  // The bare key `id` is not a binding: logging it would throw a ReferenceError.
  deepObjectPath: 'nextId()',
};
