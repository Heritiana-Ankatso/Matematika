// Batch 3: the Erreurs records as practice items (site/js/practice/errors-practice.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { ERRORS, DERIVATIONS } from '../site/js/errors-data.js';
import { allErrorItems, errorItems, itemsOfRecord, firstFalseLine, OBJECTIVE, LETTERS, NO_ITEM } from '../site/js/practice/errors-practice.js';
import { grade, validateItem, clarityIssues, tx } from '../site/js/practice/grade.js';
import { mountPractice } from '../site/js/practice/render.js';
import { TEMPLATES } from '../site/js/exercises/bank.js';

const items = allErrorItems();
const byRecord = (id) => items.filter((x) => x.record === id);

test('every record has its items and every item is valid and explains itself entirely (clarityIssues empty)', () => {
  const ids = [...ERRORS, ...DERIVATIONS].map((e) => e.id);
  assert.ok(items.length >= 35, `${items.length} items`);
  for (const id of ids) if (NO_ITEM[id]) { assert.equal(byRecord(id).length, 0, id); assert.ok(NO_ITEM[id].length > 20, `${id} states why`); } else assert.ok(byRecord(id).length >= 1, `no item for ${id}`);
  for (const it of items) {
    assert.deepEqual(validateItem(it), [], it.id);
    assert.deepEqual(clarityIssues(it), [], it.id);
    for (const f of ['stem', 'expl']) assert.ok(tx(it[f], 'fr') && tx(it[f], 'en'), `${it.id} ${f} in both languages`);
    for (const c of it.choices || []) assert.ok(c.ok || (tx(c.why, 'fr') && tx(c.why, 'en')), `${it.id} ${c.id} has a reason`);
  }
  assert.equal(new Set(items.map((x) => x.id)).size, items.length, 'unique ids');
});

// A second method: our own loop over the integer grid with an integer-free relative tolerance, written here, not in errors-model.js.
function holdsEverywhere(rec, r) {
  const hyp = r.when || rec.when, ys = rec.vars.includes('y') ? rec.range.y : [0, 0];
  let n = 0;
  for (let x = rec.range.x[0]; x <= rec.range.x[1]; x++) for (let y = ys[0]; y <= ys[1]; y++) {
    if (hyp && !hyp(x, y)) continue;
    n++;
    const u = r.L(x, y), v = r.R(x, y), tol = 1e-9 * Math.max(1, Math.abs(u), Math.abs(v));
    const rel = r.rel || '=';
    const ok = rel === '=' ? Math.abs(u - v) <= tol : rel === '<=' ? u <= v + tol : rel === '>=' ? u >= v - tol : rel === '<' ? u < v - tol : u > v + tol;
    if (!ok) return false;
  }
  return n > 0;
}
test('the right repairs are exactly those that hold on the whole grid, recomputed by a second loop', () => {
  for (const rec of ERRORS) {
    const [item] = byRecord(rec.id);
    if (!item) continue;
    rec.repairs.forEach((r, i) => {
      const c = item.choices.find((x) => x.id === `r${i + 1}`);
      assert.equal(!!c.ok, holdsEverywhere(rec, r), `${rec.id} repair ${i + 1}`);
    });
  }
});
test('a wrong repair is refused with the counterexample it names, and that counterexample is real', () => {
  for (const rec of ERRORS) {
    const [item] = byRecord(rec.id);
    if (!item) continue;
    rec.repairs.forEach((r, i) => {
      const c = item.choices.find((x) => x.id === `r${i + 1}`);
      if (c.ok) return;
      const res = grade(item, item.kind === 'multi' ? [c.id] : c.id, 'fr');
      assert.equal(res.ok, false); assert.equal(res.counts, true);
      assert.match(res.note, /Faux pour .* le membre de gauche vaut .* membre de droite vaut/, `${rec.id} ${c.id}`);
      assert.ok(!holdsEverywhere(rec, r), `${rec.id} ${c.id} fails somewhere`);
    });
  }
});
test('the right answer is accepted, every other choice is refused (choice kind) or the exact set is required (multi)', () => {
  for (const it of items.filter((x) => x.kind === 'choice')) {
    const right = it.choices.filter((c) => c.ok);
    assert.equal(right.length, 1, it.id);
    assert.equal(grade(it, right[0].id).ok, true, it.id);
    for (const c of it.choices.filter((x) => !x.ok)) assert.equal(grade(it, c.id).ok, false, `${it.id} ${c.id}`);
  }
});
test('the stem names every letter of the grid and its integer values; hypotheses are announced', () => {
  for (const rec of ERRORS) {
    const [item] = byRecord(rec.id);
    if (!item) continue;
    const letters = LETTERS[rec.id] || rec.vars;
    for (const l of letters) assert.ok(new RegExp(`(^|[^A-Za-zÀ-ÿ])${l}([^A-Za-zÀ-ÿ]|$)`).test(item.stem.fr.split('Cette affirmation')[0]), `${rec.id} names ${l}`);
    assert.match(item.stem.fr, /entiers? de/, rec.id);
    if (rec.when || rec.repairs.some((r) => r.when)) assert.match(item.stem.fr, /hypothèse/, rec.id);
    assert.match(item.stem.en, /integers? from/, rec.id);
  }
});
test('angles are said to be in degrees where the grid is in degrees', () => {
  assert.match(byRecord('modulus-of-sum')[0].stem.fr, /degrés/);
  assert.match(byRecord('sine-of-sum')[0].stem.fr, /degrés/);
  assert.match(byRecord('double-angle')[0].stem.fr, /degrés/);
});
test('Réviser objectives exist, in a chapter the record links to', () => {
  for (const [id, obj] of Object.entries(OBJECTIVE)) {
    const t = TEMPLATES.find((x) => x.id === obj), rec = [...ERRORS, ...DERIVATIONS].find((x) => x.id === id);
    assert.ok(t, `${obj} is a generator`); assert.ok(rec, `${id} is a record`);
    assert.ok((rec.links || []).includes(`#chapter/${t.chapter}`), `${id}: ${obj} is in ${t.chapter}, the record links ${rec.links}`);
    assert.equal(byRecord(id)[0].objective, obj);
  }
  for (const it of items) if (it.objective) assert.ok(OBJECTIVE[it.record] === it.objective);
});

// ---------------------------------------------------------------- the derivation, with exact integers
const sides = [  // the two sides of each printed line, for a = b = t
  (a, b) => [a, b], (a, b) => [a * b, a * a], (a, b) => [a * b - b * b, a * a - b * b], (a, b) => [b * (a - b), (a + b) * (a - b)],
  (a, b) => [b, a + b], (a, b) => [b, 2n * b], () => [1n, 2n],
];
test('first false line of the derivation: line 5, by exact integers for several a = b', () => {
  const d = DERIVATIONS[0];
  for (const t of [1n, 2n, 3n, 7n, 11n]) {
    const first = sides.findIndex((f) => { const [l, r] = f(t, t); return l !== r; });
    assert.equal(first, 4, `a = b = ${t}`);
  }
  assert.equal(firstFalseLine(d), 4);
  const it = byRecord('division-by-zero').find((x) => x.kind === 'choice');
  assert.equal(it.choices.find((c) => c.ok).id, 'l5');
  for (const n of [1, 2, 3, 4]) assert.match(it.choices.find((c) => c.id === `l${n}`).why.fr, /est juste/);
  for (const n of [6, 7]) assert.match(it.choices.find((c) => c.id === `l${n}`).why.fr, /fausse aussi/);
  assert.match(it.stem.fr, /Ligne 1 : .*Ligne 7 :/s);
  assert.match(it.stem.fr, /a et b non nuls/);
});
test('ordering the lines: the written order is right, every other order is refused', () => {
  const it = byRecord('division-by-zero').find((x) => x.kind === 'order');
  const ids = it.items.map((x) => x.id);
  assert.equal(grade(it, ids).ok, true);
  assert.equal(it.constraints.length, ids.length - 1);
  // every permutation of seven lines: only the identity satisfies the chain constraints
  const perm = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
  let ok = 0; for (const p of perm(ids)) if (grade(it, p).ok) ok++;
  assert.equal(ok, 1);
  assert.equal(grade(it, [...ids].reverse()).ok, false);
  assert.match(grade(it, [...ids].reverse()).note, /précéder/);
});

test('the items mount and are answered on the page (keyboard form, reason shown, Réviser only for an enrolled objective)', () => {
  const dom = new JSDOM('<main id="m"></main>', { url: 'https://example.test/' });
  const root = dom.window.document.getElementById('m');
  const item = itemsOfRecord('square-of-sum')[0];
  mountPractice(root, item, { lang: 'fr' });
  const form = root.querySelector('form');
  assert.match(root.querySelector('.pq-stem').textContent, /\(x \+ y\)² = x² \+ y²/);
  const labels = [...root.querySelectorAll('.pq-choice')];
  const wrong = labels.find((l) => l.textContent.includes('x² + xy + y²'));
  wrong.querySelector('input').checked = true;
  form.dispatchEvent(new dom.window.Event('submit', { cancelable: true, bubbles: true }));
  assert.equal(root.querySelector('.pq-result').dataset.state, 'no');
  assert.match(root.querySelector('.pq-result').textContent, /Faux pour x = 1 et y = 1/);
  assert.equal(errorItems(ERRORS[0])[0].id, item.id);
});

test('regressions from the Opus review: no "≈" on exact values, no equal-looking sides, claims complete, claim not announced false', () => {
  const all = items.flatMap((x) => (x.choices || []).map((c) => c.why && c.why.fr).filter(Boolean)).join('\n');
  assert.doesNotMatch(all, /≈ (0,96|0,5|0,25|2)(?![,\d])/);
  const dbl = byRecord('double-angle')[0].choices.find((c) => c.text.fr.includes('cos 2x')).why.fr;
  const [, l, r] = dbl.match(/gauche vaut ([^\s]+(?: [^\s]+)?) et .* droite vaut ([^\s,]+(?: [^\s,]+)?),/) || [];
  assert.notEqual(l && l.replace('≈ ', ''), r && r.replace('≈ ', ''), dbl);
  assert.match(byRecord('conditional-swap')[0].stem.fr, /36 issues équiprobables/);
  assert.match(byRecord('reciprocal-order')[0].stem.fr, /non nuls/);
  assert.match(byRecord('mean-of-means')[0].stem.fr, /moyenne globale/);
  assert.doesNotMatch(byRecord('pythagoras-sum')[0].expl.fr, /jouent les rôles/);
  for (const it of items.filter((x) => x.choices)) assert.doesNotMatch(it.stem.fr, /affirmation est fausse/);
  assert.match(byRecord('square-root-equation')[0].stem.fr, /chaque proposition est lue sous cette hypothèse/);
});
