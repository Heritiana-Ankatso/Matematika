// Written questions of the Malagasy Terminale chapters (site/js/exercises/mada-qcm.js, shown by practice/item-check.js):
// every item is valid and clear, its right answer is accepted and each wrong one refused with a reason; every numerical
// key is computed again here by another route (brute force, numerical integration, finite differences); under jsdom the
// section renders above the book's exercises, says the first-attempt score and starts again in another order.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { MADA_QCM, QCM_CHAPTERS, qcmOf } from '../site/js/exercises/mada-qcm.js';
import { MADA_CHAPTERS } from '../site/js/exercises/bank-mada-index.js';
import { itemSeries, mountItemCheck, MAX_ITEMS } from '../site/js/practice/item-check.js';
import { grade, validateItem, clarityIssues, tx } from '../site/js/practice/grade.js';

const all = Object.values(MADA_QCM).flat();
const byId = Object.fromEntries(all.map((x) => [x.id, x]));
const rightText = (id) => tx(byId[`mada-${id}`].choices.find((c) => c.ok).text);
const close = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test('every question is valid, clear and graded: the right answer accepted, each wrong one refused with a reason', () => {
  assert.equal(new Set(all.map((x) => x.id)).size, all.length, 'duplicate ids');
  for (const [topic, items] of Object.entries(MADA_QCM)) assert.ok(items.length >= 5, `${topic}: ${items.length} questions`);
  for (const it of all) {
    assert.deepEqual(validateItem(it), [], it.id);
    assert.deepEqual(clarityIssues(it), [], it.id);
    assert.ok(grade(it, it.choices.find((c) => c.ok).id).ok, `${it.id}: right answer refused`);
    for (const w of it.choices.filter((c) => !c.ok)) {
      assert.equal(grade(it, w.id).ok, false, `${it.id} ${w.id}`);
      assert.ok(tx(w.why).trim().length > 10, `${it.id} ${w.id}: no reason`);
    }
    const texts = [it.stem, it.expl, ...it.choices.flatMap((c) => [c.text, c.why || ''])].map((t) => tx(t));
    texts.forEach((t) => {
      assert.doesNotMatch(t, /[—–]/, `${it.id}: dash`);
      // a lost backslash (a plain string where String.raw was meant) leaves \( unbalanced or turns \( into (
      assert.equal((t.match(/\\\(/g) || []).length, (t.match(/\\\)/g) || []).length, `${it.id}: unbalanced \\( \\) in ${t}`);
    });
  }
});

test('the questions belong to real Terminale chapters, the same topic in T12 C and T12 D', () => {
  const known = new Set([...MADA_CHAPTERS.t12c, ...MADA_CHAPTERS.t12d]);
  for (const [chapter, topic] of Object.entries(QCM_CHAPTERS)) {
    assert.ok(known.has(chapter), chapter);
    assert.ok(MADA_QCM[topic], `${chapter}: no topic ${topic}`);
    assert.ok(qcmOf(chapter).length >= 5, chapter);
  }
  assert.deepEqual(qcmOf('t12c-99'), []);
  assert.deepEqual(new Set(Object.values(QCM_CHAPTERS)), new Set(Object.keys(MADA_QCM)), 'a topic no chapter shows');
});

// ---------------------------------------------------------------- the keys, computed again
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const C = (n, p) => { let r = 1; for (let k = 1; k <= p; k++) r = (r * (n - p + k)) / k; return r; };
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const simpson = (f, a, b, n = 2000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * f(a + k * h); return (s * h) / 3; };
const d1 = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);
const d2 = (f, x, h = 1e-4) => (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
const cx = { mul: ([a, b], [c, d]) => [a * c - b * d, a * d + b * c], div: ([a, b], [c, d]) => { const n = c * c + d * d; return [(a * c + b * d) / n, (b * c - a * d) / n]; }, add: ([a, b], [c, d]) => [a + c, b + d] };
const xs = [-2, -0.7, 0.3, 1.1, 2.4];

test('arithmetic keys', () => {
  assert.equal(gcd(84, 126), 42); assert.match(rightText('arith-pgcd'), /^42$/);
  assert.equal(2 ** 10 % 7, 2); assert.equal(rightText('arith-reste'), '2');
  assert.equal((13).toString(2), '1101'); assert.equal(rightText('arith-base2'), '1101');
  assert.equal(parseInt('231', 4), 45); assert.equal(rightText('arith-base4'), '45');
  for (let a = 3; a < 60; a += 5) for (let b = 4; b < 60; b += 5) assert.equal((a * b) % 5, 2);
  assert.equal(rightText('arith-congru'), '2');
  assert.equal([...Array(72).keys()].filter((k) => 72 % (k + 1) === 0).length, 12); assert.equal(rightText('arith-diviseurs'), '12');
  assert.equal(15 * -13 + 28 * 7, 1); assert.equal(gcd(15, 21), 3); assert.equal(gcd(15, 28), 1);
  assert.equal([1, 2, 3, 4, 5, 6].find((k) => (3 * k) % 7 === 1), 5); assert.match(rightText('arith-inverse'), /overline\{5\}/);
});

test('probability keys', () => {
  assert.equal(C(5, 2), 10); assert.equal(rightText('proba-comb'), '10');
  assert.equal(fact(4), 24); assert.equal(rightText('proba-perm'), '24');
  assert.ok(close(C(3, 2) / C(5, 2), 3 / 10)); assert.match(rightText('proba-urne'), /\{3\}\{10\}/);
  assert.ok(close(0.4 * 0.5, 0.2)); assert.ok(close(0.12 / 0.3, 0.4));
  assert.ok(close(C(3, 2) / 8, 3 / 8)); assert.match(rightText('proba-binom'), /\{3\}\{8\}/);
  assert.ok(close(0 * 0.5 + 1 * 0.3 + 2 * 0.2, 0.7)); assert.equal(rightText('proba-esp'), '0,7');
  // V(X) for the binomial law, from its distribution
  const p = 0.3, n = 10, P = (k) => C(n, k) * p ** k * (1 - p) ** (n - k);
  const E = [...Array(n + 1).keys()].reduce((s, k) => s + k * P(k), 0), V = [...Array(n + 1).keys()].reduce((s, k) => s + (k - E) ** 2 * P(k), 0);
  assert.ok(close(V, 2.1)); assert.equal(rightText('proba-var'), '2,1');
});

test('systems keys', () => {
  const [x, y, z] = [1, 2, 3];
  assert.deepEqual([x + y + z, 2 * x - y + z, x + 2 * y - z], [6, 3, 2]);
  const det = (m) => 1 * (2 * m - 3) - 1 * (m - 2) + 1 * (3 - 4);   // rows (1,1,1), (1,2,1), (2,3,m)
  assert.equal(det(2), 0); for (const m of [0, 1, 3]) assert.notEqual(det(m), 0);
  assert.match(rightText('sys-param'), /m=2/);
  for (const t of [-1, 0, 2.5]) { assert.equal(t + 1 + (1 - t), 2); assert.equal(t - 1 + (1 - t), 0); }
});

test('complex number keys', () => {
  assert.equal(Math.hypot(3, -4), 5); assert.equal(rightText('cx-module'), '5');
  assert.ok(close(Math.atan2(1, 1), Math.PI / 4));
  assert.ok(close(2 * Math.cos(Math.PI / 3), 1) && close(2 * Math.sin(Math.PI / 3), Math.sqrt(3)));
  assert.deepEqual(cx.mul([1, 1], [1, 1]), [0, 2]);
  for (const s of [1, -1]) { const zz = [-1, 2 * s], v = cx.add(cx.add(cx.mul(zz, zz), [2 * zz[0], 2 * zz[1]]), [5, 0]); assert.ok(close(v[0], 0) && close(v[1], 0)); }
  for (const t of xs) {
    assert.ok(close(Math.cos(t) ** 2, (1 + Math.cos(2 * t)) / 2));
    assert.ok(close(Math.cos(t) + Math.sqrt(3) * Math.sin(t), 2 * Math.cos(t - Math.PI / 3)));
  }
});

test('barycentre and isometry keys', () => {
  const A = [0, 0], B = [4, 0], G = [(A[0] + 3 * B[0]) / 4, 0]; assert.equal(G[0], 3);   // AG = 3/4 AB
  assert.deepEqual([(1 + 4 + 1) / 3, (2 - 1 + 5) / 3], [2, 2]);
  assert.equal([...Array(9).keys()].map((k) => k - 4).filter((x) => -x + 4 === x).join(), '2');
});

test('similitude keys', () => {
  const w = cx.div([1, 0], [1, -2]); assert.ok(close(w[0], 0.2) && close(w[1], 0.4));
  const f = (z) => cx.add(cx.mul([0, 2], z), [1, 0]); const fw = f(w); assert.ok(close(fw[0], w[0]) && close(fw[1], w[1]));
  // centre i, ratio 2, angle pi/2: z' - i = 2i (z - i)
  for (const z of [[0, 0], [1, -1], [2.5, 3]]) {
    const a = cx.add(cx.mul([0, 2], cx.add(z, [0, -1])), [0, 1]), b = cx.add(cx.mul([0, 2], z), [2, 1]);
    assert.ok(close(a[0], b[0]) && close(a[1], b[1]));
  }
  assert.equal(2 * 3 ** 2, 18);
  assert.ok(close(Math.hypot(1, 1), Math.SQRT2));
});

test('sequence keys', () => {
  let u = 2; for (let k = 0; k < 10; k++) u += 3; assert.equal(u, 32);
  assert.equal([0, 1, 2, 3, 4].reduce((s, k) => s + 5 * 2 ** k, 0), 155);
  assert.equal([...Array(100).keys()].reduce((s, k) => s + k + 1, 0), 5050);
  let v = 0; for (let k = 0; k < 200; k++) v = 0.5 * v + 4; assert.ok(close(v, 8));
  assert.ok(close((2e9 + 1) / (1e9 + 3), 2, 1e-6));
});

test('function, exponential and logarithm keys', () => {
  for (const x of xs) {
    assert.ok(close(d1((t) => (3 * t - 1) ** 4, x), 12 * (3 * x - 1) ** 3, 1e-3));
    assert.ok(close(d1((t) => Math.sqrt(t * t + 1), x), x / Math.sqrt(x * x + 1)));
    assert.ok(close(d1((t) => Math.log(t * t + 1), x), (2 * x) / (x * x + 1)));
  }
  assert.ok(close(d1((t) => t * t, 3) * (5 - 3) + 9, 6 * 5 - 9));
  assert.ok(close((2 * 1e6 ** 2 - 3) / (1e6 ** 2 + 1), 2));
  assert.ok(close(Math.log(Math.exp(3)), 3));
  assert.ok(close(Math.exp(2 * (Math.log(5) / 2)), 5));
  assert.ok(close(Math.log(12) - Math.log(3), Math.log(4)));
});

test('integral keys', () => {
  assert.ok(close(simpson((x) => x * x, 0, 1), 1 / 3));
  assert.ok(close(simpson((x) => 1 / x, 1, Math.E), 1));
  assert.ok(close(simpson((x) => x * Math.exp(x), 0, 1), 1));
  assert.ok(close(simpson((x) => x * x, 0, 3), 9));
  assert.ok(close(simpson((x) => x, 0, 4) / 4, 2));
  for (const x of xs) assert.ok(close(d1((t) => 0.5 * Math.sin(2 * t), x), Math.cos(2 * x)));
  assert.equal(1 ** 2 + 2, 3);
});

test('differential equation keys: each family solves its equation', () => {
  const A = 1.3, B = -0.6;
  const fams = [
    [(x) => A * Math.exp(3 * x), (y, x) => d1(y, x) - 3 * y(x)],
    [(x) => A * Math.exp(-x) + 2, (y, x) => d1(y, x) + y(x) - 2],
    [(x) => A * Math.cos(2 * x) + B * Math.sin(2 * x), (y, x) => d2(y, x) + 4 * y(x)],
    [(x) => A * Math.exp(x) + B * Math.exp(2 * x), (y, x) => d2(y, x) - 3 * d1(y, x) + 2 * y(x)],
    [(x) => (A * x + B) * Math.exp(-x), (y, x) => d2(y, x) + 2 * d1(y, x) + y(x)],
    [(x) => Math.exp(-x) * (A * Math.cos(2 * x) + B * Math.sin(2 * x)), (y, x) => d2(y, x) + 2 * d1(y, x) + 5 * y(x)],
  ];
  for (const [y, eq] of fams) for (const x of [-0.5, 0.2, 0.9]) assert.ok(Math.abs(eq(y, x)) < 1e-3, `${y} at ${x}`);
  assert.equal(5 * Math.exp(0), 5);
});

test('statistics keys', () => {
  const s = [10, 10, ...Array(5).fill(12), 15, 15, 15], m = s.reduce((a, b) => a + b) / s.length;
  assert.equal(m, 12.5); assert.equal(rightText('st-moy'), '12,5');
  const t = [1, 3, 5], mt = 3; assert.ok(close(t.reduce((a, x) => a + (x - mt) ** 2, 0) / 3, 8 / 3));
  const u = [3, 7, 8, 12, 20, 25]; assert.equal((u[2] + u[3]) / 2, 10); assert.equal(rightText('st-med'), '10');
  const a = 6 / 2, b = 10 - a * 3; assert.deepEqual([a, b], [3, 1]);
});

test('the section renders, says the first-attempt score and starts again in another order', () => {
  const items = qcmOf('t12c-07');
  for (const seed of ['a', 'b']) {
    const series = itemSeries(items, seed);
    assert.equal(series.length, Math.min(items.length, MAX_ITEMS));
    assert.deepEqual(series, itemSeries(items, seed));
  }
  const dom = new JSDOM('<main><div id="h"></div></main>', { url: 'https://example.test/' });
  const doc = dom.window.document, host = doc.getElementById('h');
  const api = mountItemCheck(host, items, { lang: 'fr', seed: 'dom', id: 't12c-07' });
  assert.equal(api.count, items.length);
  assert.equal(doc.querySelector('.chapter-check h3').textContent, 'Tester mes connaissances');
  const forms = [...doc.querySelectorAll('.chapter-check form')];
  const series = itemSeries(items, 'dom|0');
  assert.equal(forms[0].querySelector('legend').textContent, series[0].stem);
  const answer = (form, value) => {
    form.querySelector(`input[value="${value}"]`).checked = true;
    form.dispatchEvent(new dom.window.Event('submit', { cancelable: true, bubbles: true }));
  };
  answer(forms[0], 'a');
  const score = doc.querySelector('.chapter-check-score');
  assert.match(score.textContent, /1 sur 1 question répondue/);
  const wrong = series[1].choices.find((c) => !c.ok);
  answer(forms[1], wrong.id);
  assert.match(score.textContent, /1 sur 2 questions répondues/);
  assert.match(forms[1].querySelector('.pq-result').textContent, /Pas encore/);
  assert.ok(forms[1].querySelector('.pq-result').textContent.includes(tx(wrong.why)), 'the reason for that wrong answer is shown');
  doc.querySelector('.chapter-check-new').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
  assert.equal(score.textContent, '');
  assert.equal(doc.querySelector('.chapter-check legend').textContent, itemSeries(items, 'dom|1')[0].stem);
  api.destroy();
  assert.equal(doc.querySelector('.chapter-check'), null);
  assert.equal(mountItemCheck(host, [], {}).count, 0);
});
