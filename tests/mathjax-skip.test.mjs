import test from 'node:test';
import assert from 'node:assert/strict';
import { hasFormula, typeset } from '../site/js/mathjax.js';

const block = (text) => ({ textContent: text, querySelector: () => null });

test('MathJax is only fetched for a block that holds a formula', async () => {
  for (const text of ['\\(x^2\\)', 'soit \\[\\sum n\\]', '$$a$$', '\\begin{aligned}a\\end{aligned}']) assert.ok(hasFormula(block(text)), text);
  assert.ok(!hasFormula(block('Choisis ta classe : 12 chapitres (T11 S), 5 $')));
  await typeset(block('no formula'));          // returns without touching window or document
});
