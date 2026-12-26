import type { LoggedSelection } from './types';

/**
 * What a log of the selection needs in front of it to run each time Svelte
 * computes the value again: `$: ` out of the `$:` statement of the selection.
 */
export function reactivePrefix(
  { nodes }: LoggedSelection,
  place: { start: number },
): string {
  const statement = nodes[1];
  const { label } = (statement ?? {}) as { label?: { name: string } };
  if (statement?.type !== 'LabeledStatement' || label?.name !== '$') return '';
  return statement.start < place.start && place.start < statement.end
    ? ''
    : '$: ';
}
