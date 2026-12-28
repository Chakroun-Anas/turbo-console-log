import { Position, TextDocument } from 'vscode';

const NAME_CHARACTER = /[\w$]/;

/** Whether `text` at `index` is not a part of a longer name: `id` in `video`. */
function isWholeName(line: string, index: number, text: string): boolean {
  const before = line[index - 1] ?? '';
  const after = line[index + text.length] ?? '';
  return (
    !(NAME_CHARACTER.test(text[0]) && NAME_CHARACTER.test(before)) &&
    !(NAME_CHARACTER.test(text[text.length - 1]) && NAME_CHARACTER.test(after))
  );
}

/**
 * The offset of the selected `text` on the zero-based `line`: at `column` when
 * it is known, else the first place where it is written as a whole name.
 * Undefined when the line does not hold it.
 */
export function selectionStart(
  document: TextDocument,
  line: number,
  text: string,
  column?: number,
): number | undefined {
  const lineText = document.lineAt(line).text;
  const first = lineText.indexOf(text);
  if (!text || first === -1) return undefined;
  const offsetOf = (index: number): number =>
    document.offsetAt(new Position(line, index));

  if (column !== undefined && lineText.startsWith(text, column)) {
    return offsetOf(column);
  }
  for (
    let index = first;
    index !== -1;
    index = lineText.indexOf(text, index + 1)
  ) {
    if (isWholeName(lineText, index, text)) return offsetOf(index);
  }
  return offsetOf(first);
}
