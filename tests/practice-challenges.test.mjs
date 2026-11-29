// Batch 3: the numeric answer of every Défi goes through the shared `number` grader (site/js/practice/challenge-practice.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHALLENGES, VARIANTS, defaults, randomParams } from '../site/js/challenges/registry.js';
import { challengeItem, checkChallenge, exactAnswer } from '../site/js/practice/challenge-practice.js';
import { validateItem, clarityIssues, grade } from '../site/js/practice/grade.js';
import { isAnswer } from '../site/js/math.js';

let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const checked = CHALLENGES.map((c) => c.card.id).filter((id) => VARIANTS[id] && !VARIANTS[id].open);
const cases = [];
for (const id of checked) {
  const qs = [defaults(id)]; for (let i = 0; i < 40; i++) qs.push(randomParams(id, rnd));
  for (const q of qs) cases.push({ id, q, v: VARIANTS[id] });
}
const itemOf = ({ id, q, v }) => challengeItem({ id, prompt: v.prompt(q), answer: v.answer(q), solution: v.solution(q) });

test('there are checked challenges and each statement is complete (clarityIssues empty, valid item)', () => {
  assert.ok(checked.length >= 29, `${checked.length} challenges with a checked answer`);
  for (const c of cases) { const it = itemOf(c); assert.deepEqual(validateItem(it), [], c.id); assert.deepEqual(clarityIssues(it), [], c.id); }
});
test('the shared grader and the earlier check agree on what is accepted (integers and fractions, comma or point, spaces)', () => {
  for (const c of cases) {
    const a = c.v.answer(c.q), it = itemOf(c);
    for (const raw of [String(a), String(a).replace('.', ','), ` ${a} `, `+${a}`, String(a + 1), String(a - 1), String(2 * a + 3), '0', '', 'abc', `${a}.5`, `${a}/0`]) {
      const old = isAnswer(raw, a), now = checkChallenge(it, raw, 'fr').ok;
      if (raw === '' || raw === 'abc' || raw.endsWith('/0')) assert.equal(now, false, `${c.id} ${raw}`);
      else if (!(a === 0 && raw === '+0')) assert.equal(now, old, `${c.id} ${JSON.stringify(raw)} answer ${a}`);
    }
    assert.equal(checkChallenge(it, `${a}.`, 'fr').ok, true, 'a trailing separator is read as before');
  }
});
test('the answer is exact: no float rounding, no near miss accepted', () => {
  const it = challengeItem({ id: 'x', prompt: ['La somme vaut combien ? Réponds par un entier.', 'What is the sum? Answer with a whole number.'], answer: 9007199254740991, solution: ['Calcul.', 'Computation.'] });
  assert.equal(checkChallenge(it, '9007199254740991').ok, true);
  assert.equal(checkChallenge(it, '9007199254740990').ok, false);
  assert.equal(checkChallenge(it, '9 007 199 254 740 991').ok, true);
  const half = challengeItem({ id: 'h', prompt: ['Quelle est la valeur de la fraction demandée ici ?', 'What is the requested value?'], answer: 2.5, solution: ['Parce que.', 'Because.'] });
  assert.equal(half.answer, '5/2');
  for (const ok of ['2,5', '2.5', '5/2', '10/4', '2,50', '2,5000004']) assert.equal(checkChallenge(half, ok).ok, true, ok);
  for (const no of ['2,4999', '2,51', '5/3', '2,499']) assert.equal(checkChallenge(half, no).ok, false, no);
  assert.equal(exactAnswer(-0.75), '-3/4'); assert.equal(exactAnswer(1 / 3), '1/3'); assert.throws(() => exactAnswer(Math.PI)); assert.throws(() => exactAnswer(NaN));
});
test('an unreadable entry is not an attempt and says how to write the answer; a wrong number is a plain miss', () => {
  const it = itemOf(cases[0]);
  const r = checkChallenge(it, 'beaucoup', 'fr'); assert.equal(r.counts, false); assert.ok(r.error);
  const w = checkChallenge(it, '123456', 'fr'); assert.equal(w.counts, true); assert.equal(w.ok, false);
});
test('the neutral Impossible button (answer 0) still means exactly 0', () => {
  for (const id of checked.filter((x) => VARIANTS[x].impossible)) {
    for (const c of cases.filter((k) => k.id === id)) assert.equal(checkChallenge(itemOf(c), '0').ok, c.v.answer(c.q) === 0, id);
  }
});
test('every existing computed answer is still the one the page uses (independent: the item answer re-read by the grader)', () => {
  for (const c of cases) { const it = itemOf(c), a = c.v.answer(c.q); assert.equal(grade(it, String(a).replace('.', ',')).ok, true, `${c.id} ${a}`); }
});

test('fly with custom values: a non-terminating answer is accepted as the fraction or as 6 decimals, as before', () => {
  const v = VARIANTS.fly, q = { ...defaults('fly'), trip: '1,300,1,3000' };
  const a = v.answer(q), it = challengeItem({ id: 'fly', prompt: v.prompt(q), answer: a, solution: v.solution(q) });
  assert.equal(it.answer, '3000/301');
  for (const raw of ['3000/301', '9,966777', '9.966777408637874']) { assert.equal(checkChallenge(it, raw).ok, true, raw); assert.equal(isAnswer(raw, a), true); }
  for (const raw of ['9,967', '9,9', '10']) assert.equal(checkChallenge(it, raw).ok, false, raw);
  assert.deepEqual(clarityIssues(it), []);
  assert.equal(exactAnswer(44.99999999999), '45');
});
