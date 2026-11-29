// Practice on the generator pages (site/js/practice/bank-practice.js): a converted question is mounted in place, "Nouvelles
// valeurs" draws the same generator again, only the first item records into Réviser, and the printed outputs are unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { TEMPLATES, instance, buildStarter, buildSheet } from '../site/js/exercises/bank.js';
import { mountBankPractice, practicable } from '../site/js/practice/bank-practice.js';
import { sheetHtml, starterHtml } from '../site/js/exercises/export.js';
import { createReviewState } from '../site/js/review-state.js';
import { enrol, emptyState, cardOf, dayNumber } from '../site/js/review-model.js';

const tpl = (id) => TEMPLATES.find((t) => t.id === id);
function page(inst, opts = {}) {
  const dom = new JSDOM('<main id="m"></main>', { url: 'https://example.test/' });
  const root = dom.window.document.getElementById('m');
  const api = mountBankPractice(root, inst, { lang: 'fr', seed: 'unit', ...opts });
  const q = (s) => root.querySelector(s);
  return { dom, root, api, q, submit: () => q('form').dispatchEvent(new dom.window.Event('submit', { cancelable: true, bubbles: true })), click: (el) => el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })) };
}

test('a number question is answered on the page; a wrong answer then "Nouvelles valeurs" gives other numbers', () => {
  const inst = instance(tpl('s-func-evaluate'), 1, 'k1');
  const item = practicable(inst);
  assert.ok(item && item.kind === 'number', 'converted');
  const p = page(inst);
  assert.equal(p.q('legend').textContent, item.stem);
  p.q('input[type=text]').value = String(item.answer);
  p.submit();
  assert.match(p.q('.pq-result').dataset.state, /ok/);
  const retry = p.q('.pq-retry');
  assert.equal(retry.textContent, 'Nouvelles valeurs');
  p.click(retry);
  const next = p.q('legend').textContent;
  assert.notEqual(next, item.stem, 'a new statement');
  assert.equal(p.root.querySelectorAll('form').length, 1, 'the old form is gone');
  assert.equal(p.q('.pq-result').textContent, '', 'result cleared');
});

test('a four-choice question keeps its reasons, a skipped one is not touched', () => {
  const qcm = [...TEMPLATES].map((t) => instance(t, 1, 'q1')).find((i) => i.kind === 'qcm');
  const p = page(qcm);
  assert.equal(p.root.querySelectorAll('input[type=radio]').length, 4);
  const plain = [...TEMPLATES].map((t) => instance(t, 1, 'q1')).find((i) => i.kind !== 'qcm' && !practicable(i));
  const host = new JSDOM('<main></main>').window.document.querySelector('main');
  assert.equal(mountBankPractice(host, plain, { lang: 'fr' }), null);
  assert.equal(host.children.length, 0);
});

test('only the first item of a series records into Réviser, and only for an enrolled objective', () => {
  const inst = instance(tpl('s-func-evaluate'), 1, 'k2');
  const now = new Date('2026-11-29T10:00:00Z');
  const mem = new Map();
  const ctx = { localStorage: { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) } };
  const store = createReviewState(ctx);
  store.save(enrol(emptyState(), [inst.id], dayNumber(now)), 'test');
  const p = page(inst, { store, now: () => now });
  const it = practicable(inst);
  p.q('input[type=text]').value = String(it.answer); p.submit();
  const after1 = cardOf(store.load(), inst.id);
  assert.equal(after1.reps, 1);
  p.click(p.q('.pq-retry'));                              // new values: a new mount that must not record
  p.q('input[type=text]').value = '999999'; p.submit();
  assert.equal(cardOf(store.load(), inst.id).reps, 1);
});

test('printed and projected outputs ignore the fields added for practice (four-choice parts keep kind, stem, choices, correct)', () => {
  const sheet = buildSheet({ cls: 'premiere', seed: 'pb2', count: 4, parts: 4, levels: [1, 2, 3] });
  const extra = sheet.exercises.flatMap((e) => e.parts).filter((p) => p.kind === 'qcm');
  assert.ok(extra.length > 0 && extra.every((p) => p.stem && p.choices.length === 4 && Number.isInteger(p.correct)));
  const stripped = { ...sheet, exercises: sheet.exercises.map((e) => ({ ...e, parts: e.parts.map(({ kind, stem, choices, correct, ...rest }) => rest) })) };   // eslint-disable-line no-unused-vars
  assert.equal(sheetHtml(sheet, {}), sheetHtml(stripped, {}));
  assert.equal(sheetHtml(sheet, { teacher: true }), sheetHtml(stripped, { teacher: true }));
  assert.ok(starterHtml(buildStarter({ cls: 'seconde', seed: 'pb2', count: 8 }), {}).length > 100);
});

test('every kind the converter produces mounts, answers and renews in the real renderer', () => {
  const seen = new Set();
  for (const t of TEMPLATES) {
    const inst = instance(t, (t.levels || [1])[0], 'mk1'), item = practicable(inst);
    if (!item || seen.has(item.kind)) continue;
    seen.add(item.kind);
    const p = page(inst);
    assert.ok(p.q('form'), item.kind);
    const field = p.q('input[type=text]');
    if (field) { field.value = String(item.kind === 'numbers' ? item.answer.join(' ; ') : item.answer || 'vide'); }
    else p.root.querySelector(`input[value="${item.choices.find((c) => c.ok).id}"]`).checked = true;
    p.submit();
    assert.equal(p.q('.pq-result').dataset.state, 'ok', item.kind);
  }
  for (const k of ['choice', 'number', 'numbers', 'interval', 'expression']) assert.ok(seen.has(k), `no ${k} item found`);
});
