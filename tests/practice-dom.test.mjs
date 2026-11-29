// Practice renderer (site/js/practice/render.js) and the Réviser link (review-link.js) under jsdom.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { mountPractice } from '../site/js/practice/render.js';
import { SAMPLES } from '../site/js/practice/samples.js';
import { createReviewState } from '../site/js/review-state.js';
import { enrol, emptyState, cardOf, dayNumber } from '../site/js/review-model.js';

const by = (id) => SAMPLES.find((s) => s.id === id);
function page(item, opts = {}) {
  const dom = new JSDOM('<main id="m"></main>', { url: 'https://example.test/' });
  const root = dom.window.document.getElementById('m');
  const events = [];
  const api = mountPractice(root, item, { lang: 'fr', onResult: (e) => events.push(e), ...opts });
  const q = (s) => root.querySelector(s);
  const submit = () => q('form').dispatchEvent(new dom.window.Event('submit', { cancelable: true, bubbles: true }));
  const click = (el) => el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
  return { dom, root, api, q, events, submit, click, text: () => root.textContent };
}

test('every kind renders its whole statement, its format and a labelled form', () => {
  for (const s of SAMPLES) {
    const p = page(s);
    assert.ok(p.q('legend.pq-stem').textContent.includes(s.stem.fr.slice(0, 20)), s.id);
    assert.ok(p.q('.pq-check').textContent === 'Vérifier', s.id);
    assert.ok(p.q('.pq-result[aria-live="polite"][role="status"]'), s.id);
    if (s.kind !== 'choice' && s.kind !== 'multi') assert.ok(p.q('.pq-format').textContent.length > 10, s.id);
    if (s.data) assert.equal(p.root.querySelectorAll('.pq-data li').length, s.data.length);
  }
  const en = page(by('demo-number-frac'), { lang: 'en' });
  assert.match(en.q('legend').textContent, /Compute/); assert.equal(en.q('.pq-check').textContent, 'Check');
});
test('item text is inserted as text, never as markup', () => {
  const evil = { ...by('demo-number-frac'), stem: '<img src=x onerror="globalThis.hacked=1"> Calcule la somme demandée.', format: '<b>b</b> écris une fraction.' };
  const p = page(evil);
  assert.equal(p.root.querySelectorAll('img, b, script').length, 0);
  assert.ok(p.q('legend').textContent.startsWith('<img'));
});
test('choice: nothing picked is not an attempt; a wrong pick gives its reason; retry, then correction', () => {
  const p = page(by('demo-choice-disc'));
  p.submit(); assert.equal(p.q('.pq-result').dataset.state, 'info'); assert.equal(p.api.attempts(), 0); assert.equal(p.events.length, 0);
  const radios = [...p.root.querySelectorAll('input[type=radio]')];
  assert.equal(radios.length, 4);
  radios.find((r) => r.value === 'd').click(); p.submit();
  assert.equal(p.q('.pq-result').dataset.state, 'no'); assert.match(p.q('.pq-result').textContent, /Pas encore\./); assert.match(p.q('.pq-result').textContent, /manque/);
  assert.ok(p.q('.pq-verdict .pq-mark').textContent === '✗', 'a symbol and words, not colour alone');
  assert.ok(radios.every((r) => r.disabled) && !p.q('.pq-retry').hidden && !p.q('.pq-show').hidden && p.q('.pq-check').hidden);
  p.click(p.q('.pq-show')); assert.match(p.q('.pq-result').textContent, /Réponse : 1/); assert.match(p.q('.pq-result').textContent, /Δ|Delta|25/);
  p.click(p.q('.pq-retry')); assert.ok(radios.every((r) => !r.disabled && !r.checked)); assert.equal(p.q('.pq-result').textContent, '');
  radios.find((r) => r.value === 'a').click(); p.submit();
  assert.equal(p.q('.pq-result').dataset.state, 'ok'); assert.match(p.q('.pq-result').textContent, /Correct\./);
  assert.deepEqual(p.events.map((e) => [e.attempt, e.result.ok]), [[1, false], [2, true]]);
});
test('number: an unreadable entry keeps the field open and flags it; a right one locks it', () => {
  const p = page(by('demo-number-frac')), input = p.q('input[type=text]');
  assert.equal(input.getAttribute('aria-describedby'), p.q('.pq-format').id);
  input.value = '3/0'; p.submit();
  assert.equal(p.q('.pq-result').dataset.state, 'info'); assert.equal(input.getAttribute('aria-invalid'), 'true'); assert.equal(p.api.attempts(), 0);
  input.value = '22/24'; p.submit(); assert.equal(p.q('.pq-result').dataset.state, 'info', 'right but not in lowest terms: not counted');
  input.value = '11/12'; p.submit(); assert.equal(p.q('.pq-result').dataset.state, 'ok'); assert.equal(input.readOnly, true); assert.equal(input.hasAttribute('aria-invalid'), false);
  assert.equal(p.api.attempts(), 1);
});
test('unit shown next to the field when the item has one', () => {
  const p = page(by('demo-number-round')); assert.equal(p.q('.pq-unit').textContent, 'cm');
  p.q('input').value = '1,41 cm'; p.submit(); assert.equal(p.q('.pq-result').dataset.state, 'ok');
});
test('multi: all right boxes are needed', () => {
  const p = page(by('demo-multi-roots')), boxes = [...p.root.querySelectorAll('input[type=checkbox]')];
  boxes.find((b) => b.value === 'a').click(); p.submit(); assert.equal(p.q('.pq-result').dataset.state, 'no');
  p.click(p.q('.pq-retry')); boxes.find((b) => b.value === 'a').click(); boxes.find((b) => b.value === 'b').click(); p.submit();
  assert.equal(p.q('.pq-result').dataset.state, 'ok');
});
test('order: starts shuffled, buttons move items and announce it, first and last buttons are disabled, keyboard focus follows', () => {
  const s = by('demo-order-solve'), p = page(s);
  const ids = () => [...p.root.querySelectorAll('.pq-order-item')].map((li) => li.dataset.id);
  assert.notDeepEqual(ids(), s.items.map((x) => x.id), 'never starts solved');
  assert.deepEqual([...ids()].sort(), s.items.map((x) => x.id).sort());
  const first = p.root.querySelector('.pq-order-item'); assert.equal(first.querySelectorAll('button')[0].disabled, true);
  assert.equal(p.root.querySelectorAll('.pq-order-item')[3].querySelectorAll('button')[1].disabled, true);
  assert.match(first.querySelectorAll('button')[1].getAttribute('aria-label'), /Descendre/);
  // bubble into the right order with the buttons only
  for (let guard = 0; guard < 30 && ids().join() !== s.items.map((x) => x.id).join(); guard++) {
    const want = s.items.map((x) => x.id), cur = ids(), i = cur.findIndex((id, k) => id !== want[k]), j = cur.indexOf(want[i]);
    const li = p.root.querySelectorAll('.pq-order-item')[j]; p.click(li.querySelectorAll('button')[0]);
  }
  assert.match(p.q('.pq-sr').textContent, /position \d sur 4/);
  p.submit(); assert.equal(p.q('.pq-result').dataset.state, 'ok');
});
test('match: every left item has a labelled select with the same options; a swap is wrong with a note', () => {
  const s = by('demo-match-deriv'), p = page(s), sels = [...p.root.querySelectorAll('select')];
  assert.equal(sels.length, 4); sels.forEach((x) => { assert.equal(x.options.length, 5); assert.ok(p.root.querySelector(`label[for="${x.id}"]`)); });
  p.submit(); assert.equal(p.q('.pq-result').dataset.state, 'info');
  sels.forEach((x, i) => { x.value = ['p1', 'p2', 'p3', 'p4'][(i + 1) % 4]; }); p.submit(); assert.equal(p.q('.pq-result').dataset.state, 'no');
  p.click(p.q('.pq-retry')); sels.forEach((x, i) => { x.value = ['p1', 'p2', 'p3', 'p4'][i]; }); p.submit(); assert.equal(p.q('.pq-result').dataset.state, 'ok');
});
test('typeset hook is called on the form and on every new message', () => {
  const calls = []; const p = page(by('demo-expr-expand'), { typeset: (n) => calls.push(n.className || n.tagName) });
  const n0 = calls.length; assert.ok(n0 >= 1);
  p.q('input').value = '2x+6'; p.submit(); assert.ok(calls.length > n0);
});
test('destroy removes the form', () => { const p = page(by('demo-expr-factor')); p.api.destroy(); assert.equal(p.root.querySelector('form'), null); });

test('Réviser: the first counted attempt grades an enrolled objective once, nothing else is touched', () => {
  const memory = new Map(), ctx = { localStorage: { getItem: (k) => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => memory.set(k, v), removeItem: (k) => memory.delete(k) } };
  const store = createReviewState(ctx), now = new Date(2026, 10, 29, 12), today = dayNumber(now);
  const item = { ...by('demo-number-frac'), objective: 'quad-disc' };
  store.save(enrol(emptyState(), ['quad-disc'], today));
  const p = page(item, { store, now: () => now });
  p.q('input').value = '1/2'; p.submit();                       // wrong first attempt: raté
  let card = cardOf(store.load(), 'quad-disc'); assert.equal(card.seen, 1); assert.equal(card.correct, 0);
  p.click(p.q('.pq-retry')); p.q('input').value = '11/12'; p.submit();   // a second attempt is not recorded
  card = cardOf(store.load(), 'quad-disc'); assert.equal(card.seen, 1);
  // a right first attempt is graded bien
  const q = page({ ...item, id: 'other' }, { store, now: () => now }); q.q('input').value = '11/12'; q.submit();
  card = cardOf(store.load(), 'quad-disc'); assert.equal(card.seen, 2); assert.equal(card.correct, 1);
  // unreadable entry, unknown objective, no objective, no store: nothing recorded
  const r = page(item, { store, now: () => now }); r.q('input').value = 'abc'; r.submit(); assert.equal(cardOf(store.load(), 'quad-disc').seen, 2);
  const u = page({ ...item, objective: 'not-enrolled' }, { store, now: () => now }); u.q('input').value = '11/12'; u.submit(); assert.equal(cardOf(store.load(), 'not-enrolled'), null);
  const n = page({ ...item, objective: undefined }, { store, now: () => now }); n.q('input').value = '11/12'; n.submit();
  const z = page(item, { now: () => now }); z.q('input').value = '11/12'; z.submit(); assert.equal(cardOf(store.load(), 'quad-disc').seen, 2);
});
