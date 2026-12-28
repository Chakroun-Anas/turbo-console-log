import type { LoggedSelection } from './types';

/** Whether the selection is in a `$:` statement of Svelte. */
export function isReactive({ nodes }: LoggedSelection): boolean {
  const { type, label } = (nodes[1] ?? {}) as {
    type?: string;
    label?: { name: string };
  };
  return type === 'LabeledStatement' && label?.name === '$';
}

/**
 * What a log of the selection needs in front of it to run each time Svelte
 * computes the value again: `$: ` out of the `$:` statement of the selection.
 */
export function reactivePrefix(
  selection: LoggedSelection,
  place: { start: number },
): string {
  if (!isReactive(selection)) return '';
  const [, statement] = selection.nodes;
  return statement.start < place.start && place.start < statement.end
    ? ''
    : '$: ';
}
