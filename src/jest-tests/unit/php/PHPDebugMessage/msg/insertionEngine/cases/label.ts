import type { PhpInsertionCase } from './types';

const theme = `<?php
$options = ['theme' => 'dark'];
$theme = $options['theme'];
echo $theme;`;

/** PHP replaces `$user` inside double quotes: the label must stay text. */
const labelCases: PhpInsertionCase[] = [
  {
    name: 'the label keeps the name of the variable as text',
    code: `<?php
$user = new User('Ada');
echo $user->name;`,
    line: 2,
    selectedVar: '$user',
    expected: `<?php
$user = new User('Ada');
var_dump("🚀 ~ \\$user:", $user);
echo $user->name;`,
  },
  {
    name: 'the label keeps an array key in quotes as text',
    code: theme,
    line: 3,
    selectedVar: "$options['theme']",
    expected: `<?php
$options = ['theme' => 'dark'];
$theme = $options['theme'];
var_dump("🚀 ~ \\$options['theme']:", $options['theme']);
echo $theme;`,
  },
  {
    name: 'the label stays text when the single quote setting has to change',
    code: theme,
    line: 3,
    selectedVar: "$options['theme']",
    settings: { quote: "'" },
    expected: `<?php
$options = ['theme' => 'dark'];
$theme = $options['theme'];
var_dump("🚀 ~ \\$options['theme']:", $options['theme']);
echo $theme;`,
  },
  {
    name: 'the backtick setting never makes a label PHP runs as a command',
    code: theme,
    line: 2,
    selectedVar: '$options',
    settings: { quote: '`', wrapLogMessage: true },
    expected: `<?php
$options = ['theme' => 'dark'];
var_dump("🚀 ----------------------🚀");
var_dump("🚀 ~ \\$options:", $options);
var_dump("🚀 ----------------------🚀");
$theme = $options['theme'];
echo $theme;`,
  },
];

export default labelCases;
