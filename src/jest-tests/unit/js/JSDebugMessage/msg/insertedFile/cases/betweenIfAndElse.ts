import { withLog, type InsertedFileCase } from './types';

const badge = `export function badge(count: number) {
  let label = '';
  if (count > 99) label = '99+';
  else label = String(count);

  if (count > 9) { label = '9+'; }
  else if (count > 5) { label = '5+'; }
  else { label = 'few'; }

  if (count)
    label = 'some';
  else
    label = 'none';

  try { label = load(count); }
  catch (error) { label = 'error'; }

  if (count) label = 'one';
  return label;
}`;

const logLabel = '  console.log("🚀 ~ badge ~ label:", label)';

/** Between an `if` and its `else` there is no room for a log. */
export const betweenIfAndElseCases: InsertedFileCase[] = [
  {
    name: 'a variable written in an if without braces is logged after its else',
    code: badge,
    line: 3,
    selectedVar: 'label',
    expected: withLog(badge, 5, logLabel),
  },
  {
    name: 'a variable written in an else without braces is logged after it',
    code: badge,
    line: 4,
    selectedVar: 'label',
    expected: withLog(badge, 5, logLabel),
  },
  {
    name: 'a variable written in an if with one-line braces is logged after the last else',
    code: badge,
    line: 6,
    selectedVar: 'label',
    expected: withLog(badge, 9, logLabel),
  },
  {
    name: 'a variable written in an else if with one-line braces is logged after the last else',
    code: badge,
    line: 7,
    selectedVar: 'label',
    expected: withLog(badge, 9, logLabel),
  },
  {
    name: 'a variable written under an if without braces is logged after its else',
    code: badge,
    line: 11,
    selectedVar: 'label',
    expected: withLog(badge, 14, logLabel),
  },
  {
    name: 'a variable written in a one-line try is logged after its catch',
    code: badge,
    line: 15,
    selectedVar: 'label',
    expected: withLog(badge, 17, logLabel),
  },
  {
    name: 'a variable written in an if without else is logged after it',
    code: badge,
    line: 18,
    selectedVar: 'label',
    expected: withLog(badge, 19, logLabel),
  },
];
