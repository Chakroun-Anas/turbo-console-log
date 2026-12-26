import type { PhpInsertionCase } from './types';
import { insertedLog } from './withLog';

/** Pages where PHP and HTML follow each other: only PHP code runs. */
const pageCases: PhpInsertionCase[] = [
  insertedLog(
    'a log between two lines of HTML has its own PHP tags',
    `<ul>
  <?php foreach ($products as $product): ?>
    <li><?= htmlspecialchars(«$product») ?></li>
>>    <?php var_dump("🚀 ~ \\$product:", $product); ?>
  <?php endforeach; ?>
</ul>`,
  ),
  insertedLog(
    'the variable of a loop is logged in the HTML of the loop',
    `<ul>
  <?php foreach ($products as «$product»): ?>
>>    <?php var_dump("🚀 ~ \\$product:", $product); ?>
    <li><?= htmlspecialchars($product) ?></li>
  <?php endforeach; ?>
</ul>`,
  ),
  insertedLog(
    'the condition of a page is logged above it',
    `<main>
>>  <?php var_dump("🚀 ~ \\$user:", $user); ?>
  <?php if («$user»): ?>
    <p>Hello</p>
  <?php endif; ?>
</main>`,
  ),
  insertedLog(
    'a log in the PHP code of a page has no tags',
    `<?php
«$title» = 'It\\'s ?> here'; // not the end
>>var_dump("🚀 ~ \\$title:", $title);
/* ?> */
?>
<h1><?= $title ?></h1>`,
  ),
  insertedLog(
    'a log after a text of several lines that holds a tag has no tags',
    `<?php
$html = <<<HTML
  <p>?></p>
HTML;
«$name» = 'x';
>>var_dump("🚀 ~ \\$name:", $name);
?>
<p>end</p>`,
  ),
  insertedLog(
    'a log under a comment that the closing tag ends has its own tags',
    `<?php $total = 1; // sum ?>
<p><?= «$total» ?></p>
>><?php var_dump("🚀 ~ \\$total:", $total); ?>
<footer></footer>`,
  ),
  {
    ...insertedLog(
      'a wrapped log in a page has one pair of tags',
      `<p><?= «$total» ?></p>
>><?php error_log("🚀 -----------------------------------🚀");
>>error_log("🚀 ~ \\$total:" . print_r($total, true));
>>error_log("🚀 -----------------------------------🚀"); ?>
<footer></footer>`,
    ),
    settings: { wrapLogMessage: true },
    logFunction: 'error_log',
  },
];

export default pageCases;
