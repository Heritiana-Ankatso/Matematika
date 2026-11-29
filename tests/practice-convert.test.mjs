// Bank to practice converter (site/js/practice/convert.js): every converted item is valid and passes the clarity rubric over
// many seeds; the right answer is accepted and the typical wrong ones are not; the printed answer is re-read another way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES, instance } from '../site/js/exercises/bank.js';
import { convertInstance, SKIP_REASONS, texToPlain } from '../site/js/practice/convert.js';
import { grade, validateItem, clarityIssues, evaluate } from '../site/js/practice/grade.js';

const SEEDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const levelsOf = (t) => t.levels || [1, 2, 3];
function* instances(seeds = SEEDS) {
  for (const t of TEMPLATES) for (const l of levelsOf(t)) for (const seed of seeds) yield { t, inst: instance(t, l, `${seed}-${l}`) };
}
const right = (item) => {
  switch (item.kind) {
    case 'choice': return item.choices.find((c) => c.ok).id;
    case 'multi': return item.choices.filter((c) => c.ok).map((c) => c.id);
    case 'numbers': return item.answer.length ? item.answer.join(' ; ') : 'aucune';
    case 'interval': return item.answer || 'vide';
    default: return item.answer;
  }
};

test('every converted item is valid and its text explains it entirely (rubric over every generator, level and 8 seeds)', () => {
  const stats = { converted: 0, skipped: {}, kinds: {} };
  for (const { t, inst } of instances()) {
    const r = convertInstance(inst);
    if (r.skip) { assert.ok(SKIP_REASONS.includes(r.skip), `${t.id}: ${r.skip}`); stats.skipped[r.skip] = (stats.skipped[r.skip] || 0) + 1; continue; }
    const it = r.item;
    assert.deepEqual(validateItem(it), [], `${t.id} ${inst.q.slice(0, 60)}`);
    assert.deepEqual(clarityIssues(it), [], `${t.id} ${inst.q.slice(0, 60)}`);
    stats.converted++; stats.kinds[it.kind] = (stats.kinds[it.kind] || 0) + 1;
  }
  assert.ok(stats.converted > 2500, `only ${stats.converted} converted`);
  for (const k of ['choice', 'number', 'numbers', 'expression']) assert.ok(stats.kinds[k] > 0, k);
});

test('the right answer is accepted by the grader, and a changed one is not (all kinds)', () => {
  let n = 0;
  for (const { t, inst } of instances(['a', 'b', 'c'])) {
    const r = convertInstance(inst);
    if (!r.item) continue;
    const it = r.item;
    const res = grade(it, right(it));
    assert.ok(res.ok && res.counts, `${t.id}: ${JSON.stringify(res)} ${it.stem.slice(0, 80)}`);
    if (it.kind === 'choice') for (const c of it.choices.filter((x) => !x.ok)) assert.equal(grade(it, c.id).ok, false, `${t.id} ${c.id}`);
    if (it.kind === 'number') {
      for (const g of [`${it.answer}${it.answer.includes('/') ? '0' : '5'}`, it.answer.startsWith('-') ? it.answer.slice(1) : `-${it.answer}`, `${it.answer}1`]) {
        if (g === it.answer || (it.answer === '0' && g.replace(/^-/, '') === '0')) continue;
        const w = grade(it, g);
        if (w.counts && w.ok) assert.ok(false, `${t.id}: ${g} accepted for ${it.answer}`);
      }
    }
    n++;
  }
  assert.ok(n > 1000);
});

test('number items: the answer equals the last value printed in the correction, read by a second method', () => {
  let checked = 0;
  for (const { t, inst } of instances(['a', 'b'])) {
    const r = convertInstance(inst);
    if (!r.item || r.item.kind !== 'number') continue;
    const segs = [...inst.a.matchAll(/\\\((.*?)\\\)/gs)].map((m) => m[1]);
    const last = segs[0].split(/=|\\approx/).pop().replace(/\\ ?\\?text\{[^}]*\}(\^\{?\d\}?)?|\\,?\\%|\.$/g, '').trim();
    const plain = texToPlain(last);
    const printed = evaluate(plain);
    const [n, d] = String(r.item.answer).replace(',', '.').split('/');
    const got = d ? Number(n) / Number(d) : Number(n);
    assert.ok(Math.abs(printed - got) < 1e-9, `${t.id}: ${last} vs ${r.item.answer}`);
    checked++;
  }
  assert.ok(checked > 100);
});

test('the four-choice, true/false and find-the-line shapes keep their reasons and their order of lines', () => {
  const qcm = [...instances(['a'])].map((x) => x.inst).find((i) => i.kind === 'qcm');
  const r = convertInstance(qcm).item;
  assert.equal(r.kind, 'choice'); assert.equal(r.choices.length, 4);
  assert.equal(r.choices.filter((c) => c.ok).length, 1);
  assert.ok(r.choices.filter((c) => !c.ok).every((c) => c.why), 'each wrong choice keeps the error it comes from');
  const tfs = [...instances(['a'])].map((x) => x.inst).filter((i) => /^Vrai ou faux/.test(i.q));
  assert.ok(tfs.length > 20);
  for (const i of tfs) { const it = convertInstance(i).item; assert.equal(it.choices.find((c) => c.ok).text, i.a.startsWith('Vrai') ? 'Vrai' : 'Faux'); }
  const spots = [...instances(['a'])].map((x) => x.inst).filter((i) => /Voici sa rédaction/.test(i.q));
  assert.ok(spots.length > 20);
  for (const i of spots) { const it = convertInstance(i).item; const k = Number(/\(L(\d+)\)/.exec(i.a)[1]); assert.equal(it.choices.find((c) => c.ok).id, `l${k}`); assert.ok(it.stem.includes(`(L${k})`)); }
});

test('rounding and units are told in the text, never guessed', () => {
  let rounded = 0, unit = 0;
  for (const { inst } of instances(['a', 'b', 'c'])) {
    const it = convertInstance(inst).item;
    if (!it || it.kind !== 'number') continue;
    if (/arrondi/.test(it.format.fr)) { rounded++; assert.match(inst.q, /arrondi|près|décimale|approchée|millième|centième|dixième/i); assert.match(it.answer, /^-?\d+(,\d+)?$/); }
    if (it.unit) { unit++; assert.ok(it.format.fr.includes(it.unit) && it.format.en.includes(it.unit)); }
  }
  assert.ok(rounded > 5 && unit >= 3, `${rounded} ${unit}`);
});

test('the same instance always gives the same item (ids and texts), and another seed another statement', () => {
  const t = TEMPLATES.find((x) => x.id === 's-factor');
  const a = convertInstance(instance(t, 1, 'z')).item, b = convertInstance(instance(t, 1, 'z')).item, c = convertInstance(instance(t, 1, 'y')).item;
  assert.deepEqual(a, b); assert.notEqual(a.stem, c.stem);
});

test('Factoriser answers are fully factored (the generators were fixed where they were not)', () => {
  const t = TEMPLATES.find((x) => x.id === 's-factor');
  for (const l of [1, 2, 3]) for (let k = 0; k < 300; k++) {
    const r = convertInstance(instance(t, l, `ff-${k}`));
    assert.ok(r.item, `level ${l} seed ${k}: ${r.skip}`);
    assert.deepEqual(validateItem(r.item), [], r.item.answer);
  }
});
