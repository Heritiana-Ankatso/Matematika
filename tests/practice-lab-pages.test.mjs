// Batch 4 on the page (jsdom): the construct control, every lab and gallery item mounted and answered, the section
// "S'entraîner" filled for an experiment and for an exhibit (and removed when there is nothing).
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { mountPractice } from '../site/js/practice/render.js';
import { fillPracticeSlot } from '../site/js/practice/page-practice.js';
import { labItems, itemsOfExperiment } from '../site/js/practice/lab-practice.js';
import { CONSTRUCTIONS } from '../site/js/practice/construct.js';

const fresh = () => { const dom = new JSDOM('<main id="m"></main>', { url: 'https://example.test/' }); return { dom, root: dom.window.document.getElementById('m') }; };
const submit = (dom, root) => root.querySelector('form').dispatchEvent(new dom.window.Event('submit', { cancelable: true, bubbles: true }));
const noType = () => {};

test('a construction renders one labelled field per asked point and is graded on submit', () => {
  const item = labItems().find((i) => i.id === 'lab-construct-vectors-parallelogram');
  const { dom, root } = fresh();
  mountPractice(root, item, { lang: 'fr', typeset: noType });
  const inputs = [...root.querySelectorAll('.pq-construct input')];
  assert.equal(inputs.length, item.ask.length);
  inputs.forEach((i) => assert.ok(root.querySelector(`label[for="${i.id}"]`), 'labelled'));
  inputs[0].value = 'pas un point'; submit(dom, root);
  assert.equal(root.querySelector('.pq-result').dataset.state, 'info', 'unreadable is not an attempt');
  const sol = CONSTRUCTIONS[item.construct].solve(Object.fromEntries(Object.entries(item.given).map(([k, v]) => [k, v.map(Number)])), item.params);
  const p = sol[item.ask[0]]; inputs[0].value = `${p[0]} ; ${p[1]}`.replace(/\./g, ','); submit(dom, root);
  assert.equal(root.querySelector('.pq-result').dataset.state, 'ok');
});

test('every lab and gallery item mounts in both languages with its whole statement', () => {
  for (const lang of ['fr', 'en']) for (const item of labItems()) {
    const { root } = fresh();
    mountPractice(root, item, { lang, typeset: noType });
    assert.ok(root.querySelector('legend.pq-stem').textContent.length > 20, item.id);
    assert.ok(root.querySelector('.pq-check'), item.id);
  }
});

test('the section is filled for an experiment, with every item of it, and removed when empty', async () => {
  const { dom, root } = fresh();
  const slot = dom.window.document.createElement('div'); root.appendChild(slot);
  const n = await fillPracticeSlot(slot, { key: { lab: 'ferris-wheel' }, lang: 'fr', typeset: noType, store: { update() {} } });
  assert.equal(n, itemsOfExperiment('ferris-wheel').length);
  assert.equal(root.querySelectorAll('.lab-practice-item form').length, n);
  assert.ok(root.querySelector('.lab-practice h2').textContent.includes('S’entraîner'));
  const empty = dom.window.document.createElement('div'); root.appendChild(empty);
  assert.equal(await fillPracticeSlot(empty, { key: { lab: 'no-such-experiment' }, typeset: noType, store: {} }), 0);
  assert.equal(empty.isConnected, false);
});

test('an exhibit that mounts an experiment shows that experiment\'s items', async () => {
  const { dom, root } = fresh();
  const slot = dom.window.document.createElement('div'); root.appendChild(slot);
  assert.ok(await fillPracticeSlot(slot, { key: { gallery: 'secretary-gallery' }, lang: 'en', typeset: noType, store: {} }) >= 1);
});
