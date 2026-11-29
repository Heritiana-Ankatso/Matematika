// Adversarial review of practice batch 2 (site/js/practice/convert.js and the `interval`, `reduced` and `full` parts of
// site/js/practice/grade.js): real converted bank items are answered with natural right spellings (accepted) and near
// misses (refused); every false accept, false reject or misread question found in the review has its regression test here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES, instance } from '../site/js/exercises/bank.js';
import { convertInstance } from '../site/js/practice/convert.js';
import { grade, validateItem } from '../site/js/practice/grade.js';

const ok = (item, g) => { const r = grade(item, g); return r.ok && r.counts; };
const refused = (item, g) => !grade(item, g).ok;
const notAttempt = (item, g) => { const r = grade(item, g); return !r.ok && !r.counts; };
const T = (id) => TEMPLATES.find((t) => t.id === id);
/** The converted items of one generator over many seeds (all levels unless given). */
function items(id, { levels, seeds = 80 } = {}) {
  const t = T(id), out = [];
  for (const l of levels || t.levels || [1, 2, 3]) for (let s = 0; s < seeds; s++) {
    const inst = instance(t, l, `adv-${s}-${l}`), r = convertInstance(inst);
    out.push({ inst, ...r });
  }
  return out;
}
const fake = (q, a, id = 'adv-fake') => convertInstance({ id, q, a });
const E = (answer, extra = {}) => ({ id: 'e', kind: 'expression', stem: 'Une question assez longue ici.', format: 'f', expl: 'e', answer, ...extra });
const EXPAND = { form: 'expanded', reduced: true }, FACTOR = { form: 'factored', full: true };

// ------------------------------------------------------------------ regressions: the converter
test('regression: a question that asks for an equation is never graded as the number after its last "=" (4x+3y+18=0 read as 0)', () => {
  for (const id of ['s-line-cartesian', 'p-circle', 't-plane-eq', 's-line-reduced', 'p-tangent', 's-parallel-through']) {
    for (const r of items(id, { seeds: 30 })) assert.ok(!(r.item && r.item.kind === 'number'), `${id}: ${r.inst.q.slice(0, 70)} graded as ${r.item && r.item.answer}`);
  }
});
test('regression: "sous la forme e^k" and "Déterminer la fonction affine" are not graded as the printed value', () => {
  for (const r of items('p-exp-simplify', { seeds: 40 })) if (/sous la forme/.test(r.inst.q)) assert.ok(r.skip, r.inst.q);
  for (const r of items('s-affine-sign', { levels: [3], seeds: 40 })) if (/Déterminer la fonction/.test(r.inst.q)) assert.ok(r.skip, r.inst.q);
  assert.ok(fake('Écrire \\(\\mathrm{e}^{8}\\times\\mathrm{e}^{-8}\\) sous la forme \\(\\mathrm{e}^{k}\\).', '\\(\\mathrm{e}^{8}\\times\\mathrm{e}^{-8}=\\mathrm{e}^{0}=1\\)').skip);
});
test('regression: a count ("Combien") with a negative printed answer is skipped, never taught', () => {
  const r = fake('Une association compte \\(90\\) adhérents en 2026 et perd \\(18\\) adhérents chaque année. Combien en comptera-t-elle en \\(2036\\) ?', '\\(90-18\\times 10=-90\\)', 's-step-model');
  assert.ok(r.skip, JSON.stringify(r.item));
  const good = fake('Une association compte \\(900\\) adhérents en 2026 et perd \\(18\\) adhérents chaque année. Combien en comptera-t-elle en \\(2036\\) ?', '\\(900-18\\times 10=720\\)', 's-step-model');
  assert.equal(good.item.answer, '720');
});
test('regression: inequalities become interval items (none were converted: the ";" of the interval read as two answers)', () => {
  let n = 0;
  for (const id of ['s-inequation', 's-sign-product', 'p-exp-equation']) for (const r of items(id, { seeds: 30 })) {
    if (!r.item || r.item.kind !== 'interval') continue;
    n++;
    assert.deepEqual(validateItem(r.item), [], r.item.answer);
    assert.ok(ok(r.item, r.item.answer), r.item.answer);
  }
  assert.ok(n > 30, `${n} interval items`);
  const it = fake('Résoudre dans \\(\\mathbb{R}\\) : \\(-5x+4<x+5\\).', '\\(S=]-\\dfrac{1}{6}\\,;\\,+\\infty[\\)').item;
  assert.equal(it.kind, 'interval');
  for (const g of [']-1/6;+inf[', ']−1/6 ; +∞[', ']-2/12;+∞[', ']-1/6;∞[', ']-1/6 ; +\\infty[']) assert.ok(ok(it, g), g);
  for (const g of ['[-1/6;+inf[', ']-inf;-1/6[', ']-0,17;+inf[', ']1/6;+inf[', ']-inf;+inf[']) assert.ok(refused(it, g), g);
  for (const g of ['x>-1/6', '(-1/6;+inf)', ']-1/6,+inf[', '[-1/6;+inf]']) assert.ok(notAttempt(it, g), g);
});
test('regression: solution sets written \\left\\{ ... \\dfrac ... \\right\\} become numbers items with every solution', () => {
  const it = fake('Résoudre dans \\(\\mathbb{R}\\) : \\((-2x-6)(-2x+7)=0\\).', '\\(S=\\left\\{-3\\,;\\,\\dfrac{7}{2}\\right\\}\\)').item;
  assert.deepEqual(it.answer, ['-3', '7/2']);
  for (const g of ['-3 ; 7/2', '7/2;-3', '3,5 ; -3', '-3 et 3.5']) assert.ok(ok(it, g), g);
  for (const g of ['-3', '7/2', '3 ; -7/2', '-3 ; 7/2 ; 0']) assert.ok(refused(it, g), g);
});
test('regression: a printed solution set that does not solve the statement is skipped (wrong value, missing root, wrong interval)', () => {
  assert.ok(fake('Résoudre dans \\(\\mathbb{R}\\) : \\(2x+1=5\\).', '\\(S=\\{3\\}\\)').skip);
  assert.ok(fake('Résoudre dans \\(\\mathbb{R}\\) : \\((x-1)(x+2)=0\\).', '\\(S=\\{1\\}\\)').skip, 'missing root -2');
  assert.ok(fake('Résoudre dans \\(\\mathbb{R}\\) : \\(x^{2}=-4\\).', '\\(S=\\{2\\}\\)').skip);
  assert.ok(fake('Résoudre dans \\(\\mathbb{R}\\) : \\(x^{2}=4\\).', '\\(S=\\varnothing\\)').skip, 'empty set printed for an equation with roots');
  assert.ok(fake('Résoudre dans \\(\\mathbb{R}\\) : \\(-5x+4<x+5\\).', '\\(S=]-\\infty\\,;\\,-\\dfrac{1}{6}[\\)').skip, 'interval on the wrong side');
  assert.ok(fake('Résoudre dans \\(\\mathbb{R}\\) : \\(x+1\\leqslant 3\\).', '\\(S=]-\\infty\\,;\\,2[\\)').skip, 'endpoint excluded for a large inequality');
  // and the right ones are kept
  assert.deepEqual(fake('Résoudre dans \\(\\mathbb{R}\\) : \\(2x+1=5\\).', '\\(S=\\{2\\}\\)').item.answer, ['2']);
  assert.equal(fake('Résoudre dans \\(\\mathbb{R}\\) : \\(x+1\\leqslant 3\\).', '\\(S=]-\\infty\\,;\\,2]\\)').item.answer, ']-inf;2]');
});
test('regression: a set solved on another domain than R is skipped (the bank printed S={-1} for -1/x = 1 on ]0 ; +inf[)', () => {
  assert.ok(fake('Résoudre dans \\(\\left]0\\,;\\,+\\infty\\right[\\) : \\(\\dfrac{-1}{x}=1\\).', '\\(S=\\{-1\\}\\)').skip);
  for (const r of items('m-inverse', { levels: [2, 3], seeds: 40 })) assert.ok(!(r.item && /Résoudre/.test(r.inst.q)), r.inst.q);
});
test('regression: a printed derivative or expansion that does not match the statement is skipped', () => {
  assert.ok(fake('Calculer la dérivée de \\(f(x)=x^{3}\\).', '\\(f\'(x)=3x\\)').skip);
  assert.equal(fake('Calculer la dérivée de \\(f(x)=x^{3}\\).', '\\(f\'(x)=3x^{2}\\)').item.answer, '3x^(2)');
  assert.ok(fake('Développer et réduire : \\(2(x+3)\\).', '\\(2x+3\\)').skip);
  assert.ok(fake('Factoriser : \\(10x-12\\).', '\\(2(5x-12)\\)').skip);
  // the ln items keep converting although sample points come close to the edge of the domain
  for (const r of items('t-ln-deriv', { levels: [1], seeds: 60 })) assert.ok(r.item, `${r.inst.q}: ${r.skip}`);
});

// ------------------------------------------------------------------ regressions: the graders
test('regression: reduced refuses a quotient left uncomputed (6x/2, 14/4, x/(-1)) and x^0, x^1', () => {
  const ex = E('-6x-4', EXPAND);
  for (const g of ['-12x/2-4', '6x/(-1)-4', '-6x-8/2', '-6x-4x^0', '-6x^1-4', '-6x/(2-1)-4', '(-12x)/2-4']) assert.ok(notAttempt(ex, g), g);
  for (const g of ['-6x-4', '-4-6x', '(-6)x-4', 'x*(-6)-4', '-6.0x-4', '−6x−4']) assert.ok(ok(ex, g), g);
  const v = E('-((1)/(2))x^(2)+3x+((7)/(2))', EXPAND);
  for (const g of ['-x^2/2+6x/2+7/2', '-2x^2/4+3x+7/2', '-x^2/2+3x+14/4', '-x*x/2+3x+3.5']) assert.ok(notAttempt(v, g), g);
  for (const g of ['-1/2*x^2+3x+7/2', '-0.5x^2+3x+3.5', '-x^2/2+3x+7/2', '(-1/2)x^2+3x+7/2', '7/2+3x-x^2/2']) assert.ok(ok(v, g), g);
  for (const g of ['-1/2*x^2+3x+3', '1/2*x^2+3x+7/2', '-x^2/2-3x+7/2']) assert.ok(refused(v, g) && grade(v, g).counts, g);
});
test('regression: full refuses a factor that still splits over the reals (4(16x^2-9), 9(x^2+2x+1), (2x-16)^2/4)', () => {
  const d = E('4(4x-3)(4x+3)', FACTOR);
  for (const g of ['4(16x^2-9)', '2(32x^2-18)', '(8x-6)(8x+6)', '2(4x-3)*2(4x+3)', '(16x-12)(4x+3)']) assert.ok(notAttempt(d, g), g);
  for (const g of ['4(4x-3)(4x+3)', '4(4x+3)(4x-3)', '-4(3-4x)(4x+3)', '4*(4x-3)*(4x+3)', '64(x-3/4)(x+3/4)']) assert.ok(ok(d, g), g);
  const s = E('9(x+1)^(2)', FACTOR);
  for (const g of ['9(x^2+2x+1)', '(3x+3)^2', '(9x+9)(x+1)', '3(x+1)*3(x+1)']) assert.ok(notAttempt(s, g), g);
  for (const g of ['9(x+1)^2', '9(x+1)(x+1)', '(x+1)^2*9', '9(1+x)^2']) assert.ok(ok(s, g), g);
  const q = E('(x-8)^(2)', FACTOR);
  assert.ok(notAttempt(q, '(2x-16)^2/4') && ok(q, '(8-x)^2') && refused(q, '(x-8)(8-x)'));
  // an irreducible quadratic factor is fully factored
  const irr = E('x(x^2+1)', FACTOR);
  assert.deepEqual(validateItem(irr), []);
  for (const g of ['x(x^2+1)', '(x^2+1)x', '(1+x^2)*x']) assert.ok(ok(irr, g), g);
});
test('regression: 2^3x asks for parentheses with a message about "^", and e^(x)e^2 (exponent in parentheses) is a product', () => {
  const it = E('e^(x+2)');
  assert.ok(ok(it, 'e^(x)e^2') && ok(it, 'e^x*e^2') && ok(it, 'exp(x+2)'));
  const r = grade(E('8x'), '2^3x');
  assert.equal(r.counts, false); assert.match(r.error, /\^/); assert.doesNotMatch(r.error, /« \/ »/);
  assert.match(grade(E('8x'), '2^3x', 'en').error, /exponent/);
  assert.ok(ok(E('8x'), '2^(3)x') && ok(E('8x'), '(2^3)x'));
});
test('regression: a sign followed by a space ("- 3/2") is read as a number', () => {
  const it = { id: 'n', kind: 'number', stem: 'Une question assez longue.', format: 'f', expl: 'e', answer: '-3/2', reduced: true };
  for (const g of ['- 3/2', '-  1,5', '- 1.5']) assert.ok(ok(it, g), g);
  assert.ok(refused(it, '+ 3/2'));
});
test('regression: R and the usual set writings are read (interval ℝ, numbers S = {..}, x = .. ou x = ..)', () => {
  const all = { id: 'i', kind: 'interval', stem: 'Une question assez longue.', format: 'f', expl: 'e', answer: ']-inf;+inf[' };
  for (const g of ['R', 'ℝ', '\\mathbb{R}', ']-∞ ; +∞[']) assert.ok(ok(all, g), g);
  assert.ok(refused({ ...all, answer: ']0;+inf[' }, 'R'));
  const it = { id: 'm', kind: 'numbers', stem: 'Une question assez longue.', format: 'f', expl: 'e', answer: ['2', '-3'] };
  for (const g of ['S={2;-3}', 'S = { -3 ; 2 }', '{2;-3}', 'x=2 ou x=-3', 'x = -3 ; x = 2', '2 ou -3']) assert.ok(ok(it, g), g);
  for (const g of ['S={2}', 'x=2', 'x=2 ou x=3', '{2;-3;5}']) assert.ok(refused(it, g), g);
});

// ------------------------------------------------------------------ adversarial: families that were already right
test('number items from the bank: equivalent writings accepted, sign, reciprocal and rounding slips refused', () => {
  const fr = items('p-proba-cond', { levels: [2], seeds: 120 }).map((r) => r.item).filter((i) => i && /^\d+\/\d+$/.test(i.answer) && !/^1\//.test(i.answer));
  assert.ok(fr.length > 10, 'fractions P_A(B)');
  for (const p of fr) {
    const [n, d] = p.answer.split('/').map(Number);
    for (const g of [`${n}/${d}`, ` ${n} / ${d} `]) assert.ok(ok(p, g), g);
    assert.ok(notAttempt(p, `${2 * n}/${2 * d}`), 'not reduced');
    for (const g of [`${d}/${n}`, `-${n}/${d}`, `${n + 1}/${d}`, (n / d).toFixed(2).replace('.', ',')]) if (Number(g.replace(',', '.')) !== n / d) assert.ok(refused(p, g), `${g} for ${p.answer}`);
    assert.match(grade(p, `${d}/${n}`).note, /inverse/); assert.match(grade(p, `-${n}/${d}`).note, /signe/);
  }
  const round = items('s-mean-update', { levels: [1], seeds: 40 }).map((r) => r.item).find((i) => i && /arrondi/.test(i.format.fr));
  const [w, f] = round.answer.split(',');
  for (const g of [round.answer, round.answer.replace(',', '.'), `${round.answer}0`]) assert.ok(ok(round, g), g);
  const last = Number(f.slice(-1));
  for (const g of [`${w},${f.slice(0, -1)}${(last + 1) % 10}`, `${w},${f.slice(0, 1)}`, w]) if (g !== round.answer && Number(g.replace(',', '.')) !== Number(round.answer.replace(',', '.'))) assert.ok(refused(round, g), g);
  const euro = items('s-percent', { levels: [1], seeds: 20 }).map((r) => r.item).find((i) => i && i.unit === '€');
  for (const g of [euro.answer, `${euro.answer} €`, `${euro.answer}€`, `${euro.answer},00`]) assert.ok(ok(euro, g), g);
  for (const g of [`${euro.answer} %`, `${euro.answer} cm`]) assert.ok(notAttempt(euro, g), g);
  const big = { id: 'n', kind: 'number', stem: 'Une question assez longue.', format: 'f', expl: 'e', answer: '16950' };
  for (const g of ['16950', '16 950', '16 950', '16950,0']) assert.ok(ok(big, g), g);
  for (const g of ['16,950', '1695', '169500']) assert.ok(refused(big, g), g);
  assert.ok(notAttempt(big, '16.950,0') && notAttempt(big, '1 69 50'));
});
test('number items: 0,1 + 0,2 style arithmetic is exact, never a float slip', () => {
  const it = { id: 'n', kind: 'number', stem: 'Une question assez longue.', format: 'f', expl: 'e', answer: '0,3' };
  for (const g of ['0,3', '0.30', '3/10', ',3', '.3']) assert.ok(ok(it, g), g);
  assert.ok(refused(it, '0,30000000000000004') && refused(it, '0,29999999999999999'));
  assert.ok(notAttempt(it, '0,1+0,2') && notAttempt(it, '30 %'));
});
test('interval grader: unions, adjacent pieces, infinity, unicode, brackets', () => {
  const I = (answer) => ({ id: 'i', kind: 'interval', stem: 'Une question assez longue.', format: 'f', expl: 'e', answer });
  const u = I(']-inf;1[U]6/5;+inf[');
  for (const g of [']-inf;1[U]6/5;+inf[', ']6/5;+inf[ ∪ ]-inf;1[', ']-∞ ; 1[ ∪ ]1,2 ; +∞[', ']-inf;1[ u ]6/5;+inf[', ']-inf;0[U[0;1[U]6/5;+inf[', ']−∞;1[∪]6/5;+∞[']) assert.ok(ok(u, g), g);
  for (const g of [']-inf;1]U]6/5;+inf[', ']-inf;1[U[6/5;+inf[', ']-inf;+inf[', ']-inf;1[', '[1;6/5]']) assert.ok(refused(u, g), g);
  assert.match(grade(u, ']-inf;1]U]6/5;+inf[').note, /crochets/);
  for (const g of [']-inf;1[]6/5;+inf[', ']-inf;1[U', '[-inf;1[U]6/5;+inf[', ']6/5;-inf[', ']-inf;1[ et ]6/5;+inf[']) assert.ok(notAttempt(u, g), g);
  const glued = I(']-inf;5]');
  assert.ok(ok(glued, ']-inf;3]U]3;5]') && ok(glued, ']-inf;3[U[3;5]') && refused(glued, ']-inf;3[U]3;5]'));
  const hole = I(']-inf;0[U]0;+inf[');
  assert.ok(ok(hole, ']0;+inf[U]-inf;0[') && refused(hole, 'R') && refused(hole, ']-inf;+inf['));
  const none = I('vide');
  for (const g of ['vide', '∅', 'aucune']) assert.ok(ok(none, g), g);
  assert.ok(refused(none, '[0;0]'));
});
test('numbers items from the bank: order, duplicates, empty set', () => {
  const two = items('s-zero-product', { levels: [1], seeds: 60 }).map((r) => r.item).find((i) => i && i.kind === 'numbers' && i.answer.length === 2);
  const [a, b] = two.answer;
  for (const g of [`${a} ; ${b}`, `${b};${a}`, `${a} et ${b}`]) assert.ok(ok(two, g), g);
  for (const g of [a, `${a};${a}`, `${a};${b};0`, `${a};-(${b})`]) assert.ok(!ok(two, g), g);
  const empty = items('s-ref-equation', { levels: [1], seeds: 80 }).map((r) => r.item).find((i) => i && i.kind === 'numbers' && i.answer.length === 0);
  for (const g of ['aucune', 'Aucune solution', '∅', 'S=∅', '{}', 'none']) assert.ok(ok(empty, g), g);
  for (const g of ['0', '1 ; -1']) assert.ok(refused(empty, g), g);
});
test('expression items from the bank: Développer accepts any reduced order, refuses factored or unreduced forms and near misses', () => {
  for (const r of items('s-expand', { levels: [1], seeds: 20 })) {
    const it = r.item; if (!it) continue;
    const m = /^(-?\d*)x([+-]\d+)$/.exec(it.answer); if (!m) continue;
    const c = m[1] === '-' ? -1 : m[1] === '' ? 1 : Number(m[1]), k = Number(m[2]);
    assert.ok(ok(it, `${k}${c < 0 ? '-' : '+'}${Math.abs(c)}x`), it.answer);
    assert.ok(notAttempt(it, `${c}x${k < 0 ? '-' : '+'}${Math.abs(k) - 1}${k < 0 ? '-' : '+'}1`), 'constant split');
    assert.ok(refused(it, `${c}x${k < 0 ? '+' : '-'}${Math.abs(k)}`), 'sign of the constant');
    assert.ok(refused(it, `${-c}x${m[2]}`), 'sign of x');
  }
});
test('expression items from the bank: derivatives accept any equivalent form and refuse f itself and sign slips', () => {
  const ln = items('t-ln-deriv', { levels: [1], seeds: 10 }).map((r) => r.item).find((i) => i && i.answer === '((-3)/(-3x+6))');
  if (ln) { for (const g of ['-3/(-3x+6)', '3/(3x-6)', '1/(x-2)', '-1/(2-x)']) assert.ok(ok(ln, g), g); for (const g of ['ln(-3x+6)', '1/(2-x)', '-3/(-3x+6)^2', '1/x-2']) assert.ok(refused(ln, g), g); }
  const ex = { id: 'd', kind: 'expression', stem: 'Calculer la dérivée de f.', format: 'f', expl: 'e', answer: '2sin(-2x-3)' };
  for (const g of ['2sin(-2x-3)', '-2sin(2x+3)', 'sin(-2x-3)*2', '2*sin(-2x-3)']) assert.ok(ok(ex, g), g);
  for (const g of ['-2sin(-2x-3)', '2sin(2x+3)', 'cos(-2x-3)', '-2cos(-2x-3)']) assert.ok(refused(ex, g), g);
  const e = items('p-exp-deriv', { levels: [1], seeds: 10 }).map((r) => r.item).find((i) => i && /^e\^\(x[+-]\d+\)$/.test(i.answer));
  const k = /x([+-]\d+)/.exec(e.answer)[1];
  for (const g of [e.answer, `e^x*e^(${k})`, `exp(x${k})`]) assert.ok(ok(e, g), g);
  for (const g of [`e^x${k}`, 'e^x', `(x${k})e^(x${k})`]) assert.ok(refused(e, g), g);
});
test('choice items from the bank: only the right id is accepted, unknown ids and empty picks are not attempts', () => {
  let n = 0;
  for (const id of ['p-quad-qcm', 's-true-false', 's4-real-error']) for (const r of items(id, { seeds: 10 })) {
    const it = r.item; if (!it || it.kind !== 'choice') continue;
    const good = it.choices.find((c) => c.ok);
    assert.ok(ok(it, good.id));
    for (const c of it.choices.filter((x) => !x.ok)) assert.ok(refused(it, c.id) && grade(it, c.id).counts, c.id);
    assert.ok(notAttempt(it, '') && notAttempt(it, 'zz') && notAttempt(it, undefined));
    n++;
  }
  assert.ok(n > 20);
});
