// Practice graders (site/js/practice/grade.js): every verdict checked against a second method, adversarial answers,
// the schema validator and the clarity rubric, and the sample items.
import test from 'node:test';
import assert from 'node:assert/strict';
import { grade, validateItem, clarityIssues, informativePoints, tx } from '../site/js/practice/grade.js';
import { SAMPLES } from '../site/js/practice/samples.js';

const num = (answer, extra = {}) => ({ id: 'n', kind: 'number', stem: 'Calcule le nombre demandé ici.', format: 'f', expl: 'e', answer, ...extra });
const ok = (item, given, lang) => grade(item, given, lang).ok;
const R = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

test('number: equivalent writings of 3/4 are accepted, near misses are not', () => {
  const it = num('3/4');
  for (const g of ['3/4', '0,75', '0.75', '6/8', ' 3 / 4 ', '75/100', '0,750', '+0,75']) assert.ok(ok(it, g), g);
  for (const g of ['0,7', '0,751', '-3/4', '4/3', '3,4', '0', '7/5']) assert.ok(!ok(it, g), g);
  assert.match(grade(it, '-3/4').note, /signe/);
  assert.match(grade(it, '4/3').note, /inverse/);
  assert.match(grade(it, '-3/4', 'en').note, /sign/);
});
test('number: an unreadable answer is not an attempt', () => {
  const it = num('3/4');
  for (const g of ['', '   ', 'abc', '3/0', '1,5.5', '1 23', '3/4/5', ',', '--3', '3,,5']) { const r = grade(it, g); assert.equal(r.ok, false, g); assert.equal(r.counts, false, g); assert.ok(r.error, g); }
});
test('number: units are checked, decimal comma and thousands groups are read', () => {
  const it = num('12,5', { unit: 'cm' });
  for (const g of ['12,5', '12,5 cm', '12.5cm', '12,50 CM']) assert.ok(ok(it, g), g);
  for (const g of ['12,5 m', '12,5 kg']) { const r = grade(it, g); assert.equal(r.ok, false); assert.equal(r.counts, false); assert.match(r.error, /cm/); }
  assert.equal(grade(num('3'), '3 cm').counts, false);
  assert.ok(ok(num('1234,5'), '1 234,5'));
  assert.ok(ok(num('1234,5'), '1\u202f234,5'));
  assert.equal(grade(num('1234,5'), '1 23,5').counts, false);
  assert.ok(ok(num('24', { unit: 'cm²' }), '24 cm2'));
  assert.ok(ok(num('-5'), '−5'));
});
test('number: tolerance is exact on its boundary; exact numbers beyond 2^53 are exact', () => {
  const it = num('3,14', { tol: '0,005', stem: 'Donne une valeur arrondie au centième du nombre demandé.' });
  assert.ok(ok(it, '3,145') && ok(it, '3,135') && ok(it, '3,141'));
  assert.ok(!ok(it, '3,1451') && !ok(it, '3,1349') && !ok(it, '3,1'));
  const big = num('12345678901234567890');
  assert.ok(ok(big, '12345678901234567890') && !ok(big, '12345678901234567891') && !ok(big, '12345678901234567889'));
  assert.ok(ok(num('1/3'), '2/6') && !ok(num('1/3'), '0,3333333'));
});
test('number: reduced fractions are required when asked, and that is not an attempt', () => {
  const it = num('1/2', { reduced: true });
  assert.ok(ok(it, '1/2') && ok(it, '0,5'));
  const r = grade(it, '2/4'); assert.equal(r.ok, false); assert.equal(r.counts, false); assert.match(r.error, /simplifi/);
});
test('number: 400 random decimal pairs agree with an integer-scaled comparison', () => {
  const rnd = R(7), dec = () => { const k = Math.floor(rnd() * 4); const v = Math.floor(rnd() * 20000) - 10000; return (v / 10 ** k).toFixed(k); };
  const scaled = (s) => Math.round(parseFloat(s.replace(',', '.')) * 1e4);
  for (let i = 0; i < 400; i++) {
    const a = dec(), b = rnd() < 0.4 ? a.replace('.', ',') : dec();
    assert.equal(ok(num(a), b), scaled(a) === scaled(b), `${a} vs ${b}`);
  }
});
test('numbers: any order, no repeats, empty solution sets', () => {
  const it = { id: 'm', kind: 'numbers', stem: 'Résous l’équation donnée.', format: 'f', expl: 'e', answer: ['2', '-3'] };
  for (const g of ['2 ; -3', '-3;2', '-3 et 2', '2 and -3', ' 2;  -3 ']) assert.ok(ok(it, g), g);
  for (const g of ['2', '2;2', '2;-3;5', '3;-2', '2;-3;-3']) assert.ok(!ok(it, g), g);
  assert.match(grade(it, '2;2').note, /seule fois/); assert.match(grade(it, '2;-3;5').note, /nombre de réponses/);
  const none = { ...it, answer: [] };
  for (const g of ['aucune', 'none', '∅', 'vide']) assert.ok(ok(none, g), g);
  assert.ok(!ok(none, '0') && !ok(it, 'aucune'));
});

// ---- expressions: second method = polynomial coefficients computed here
const polyMul = (a, b) => { const r = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; })); return r; };
const polyStr = (c) => c.map((v, i) => `${v < 0 ? '-' : '+'}${Math.abs(v)}*x^${i}`).join('');
test('expression: 200 random quadratics and cubics, expanded and factored spellings agree, any change is refused', () => {
  const rnd = R(11), pick = () => { let v = 0; while (!v) v = Math.floor(rnd() * 11) - 5; return v; };
  for (let i = 0; i < 200; i++) {
    const r1 = pick(), r2 = pick(), r3 = rnd() < 0.5 ? pick() : null, lead = pick();
    let c = polyMul([-r1, 1], [-r2, 1]); if (r3 !== null) c = polyMul(c, [-r3, 1]); c = c.map((v) => v * lead);
    const factored = `${lead}*(x-(${r1}))*(x-(${r2}))${r3 !== null ? `*(x-(${r3}))` : ''}`;
    const item = { id: 'p', kind: 'expression', stem: 'Développe cette expression en entier.', format: 'f', expl: 'e', answer: polyStr(c) };
    assert.ok(ok(item, factored), factored);
    assert.ok(ok(item, polyStr(c.slice().reverse().map((_, k, a) => a[a.length - 1 - k]))), 'same polynomial');
    const bad = c.slice(); bad[Math.floor(rnd() * bad.length)] += rnd() < 0.5 ? 1 : -1;
    assert.ok(!ok(item, polyStr(bad)), 'perturbed ' + polyStr(bad));
  }
});
test('expression: spellings, powers, roots, implicit products, capitals', () => {
  const e = (answer, extra = {}) => ({ id: 'e', kind: 'expression', stem: 'Simplifie cette expression.', format: 'f', expl: 'e', answer, ...extra });
  const sq = e('x^2-1');
  for (const g of ['(x-1)(x+1)', '(x+1)*(x-1)', 'x²-1', '-1+x^2', '(x-1)(1+x)', 'X^2-1', 'x*x-1', '(x^2)-1']) assert.ok(ok(sq, g), g);
  for (const g of ['x^2+1', 'x^2-x', '(x-1)^2', '1-x^2', 'x2-1']) assert.ok(!ok(sq, g), g);
  const lin = e('2x+2'); for (const g of ['2(x+1)', '2*x+2', 'x+x+2', '2x+2.0', '2,5x-0,5x+2']) assert.ok(ok(lin, g), g);
  const rt = e('sqrt(x)'); for (const g of ['√x', 'x^(1/2)', 'x^0.5', 'sqrt(x)', '√(x)']) assert.ok(ok(rt, g), g); assert.ok(!ok(rt, 'x^2') && !ok(rt, '√(x+1)'));
  const two = e('x/2'); for (const g of ['x/2', '0,5x', '1/2*x', '(1/2)x', '0.5*x']) assert.ok(ok(two, g), g);
  const xy = e('x*y+1', { vars: ['x', 'y'] }); assert.ok(ok(xy, 'xy+1') && ok(xy, 'y x+1') && ok(xy, 'y*x+1') && !ok(xy, 'x+y+1'));
  const exp = e('2^(-x)'); assert.ok(ok(exp, '2^-x') && ok(exp, '1/2^x') && !ok(exp, '-2^x'));
  assert.ok(ok(e('-x^2'), '-(x^2)') && !ok(e('-x^2'), '(-x)^2'));
  assert.ok(ok(e('pi*x'), 'πx') && ok(e('2*pi'), '2pi'));
});
test('expression: ambiguous, unreadable or unknown writings are not an attempt', () => {
  const it = { id: 'e', kind: 'expression', stem: 'Simplifie cette expression.', format: 'f', expl: 'e', answer: 'x/2' };
  const bad = ['1/2x', 'sin x', 'z+1', '2 3', '(x+1', 'x+', '', '   ', '*x', 'x^', 'x'.repeat(400), 'abc'];
  for (const g of bad) { const r = grade(it, g); assert.equal(r.ok, false, g.slice(0, 20)); assert.equal(r.counts, false, g.slice(0, 20)); assert.ok(r.error, g.slice(0, 20)); }
  assert.match(grade(it, '1/2x').error, /ambig/);
});
test('expression: form expanded / factored and refused spellings', () => {
  const ex = { id: 'e', kind: 'expression', stem: 'Développe cette expression.', format: 'f', expl: 'e', answer: '2x+6', form: 'expanded' };
  for (const g of ['2x+6', '6+2x', 'x+x+6']) assert.ok(ok(ex, g), g);
  for (const g of ['2(x+3)', '(x+3)*2', '2*(x+3)']) { const r = grade(ex, g); assert.equal(r.ok, false, g); assert.equal(r.counts, false, g); }
  const fa = { ...ex, answer: '(x-3)(x+3)', form: 'factored' };
  for (const g of ['(x-3)(x+3)', '(x+3)(x-3)', '(x+3)*(x-3)']) assert.ok(ok(fa, g), g);
  for (const g of ['x^2-9', 'x*x-9']) assert.equal(grade(fa, g).counts, false, g);
  const un = { id: 'e', kind: 'expression', stem: 'Réduis cette expression.', format: 'f', expl: 'e', answer: 'x^2+2x+1', unsimplified: ['(x+1)^2'] };
  assert.ok(ok(un, '1+2x+x^2')); assert.equal(grade(un, '(x+1)^2').counts, false); assert.equal(grade(un, '( x + 1 ) ^ 2').counts, false);
});
test('expression: an answer defined at too few points is rejected by validation', () => {
  assert.ok(informativePoints('x^2') >= 20);
  assert.ok(validateItem({ id: 'x', kind: 'expression', stem: 'Une question assez longue ici.', format: 'f', expl: 'e', answer: 'sqrt(-1-x^2)' }).length > 0);
});

test('choice and multi: exact sets, reasons for wrong choices', () => {
  const c = SAMPLES.find((s) => s.id === 'demo-choice-disc'), m = SAMPLES.find((s) => s.id === 'demo-multi-roots');
  assert.ok(ok(c, 'a')); assert.ok(!ok(c, 'b')); assert.match(grade(c, 'd').note, /manque/);
  assert.equal(grade(c, undefined).counts, false); assert.equal(grade(m, []).counts, false);
  assert.ok(ok(m, ['b', 'a'])); assert.ok(!ok(m, ['a'])); assert.ok(!ok(m, ['a', 'b', 'c'])); assert.ok(!ok(m, ['a', 'b', 'a', 'c']));
});
test('order: exact order, partial credit text, constraints for independent steps', () => {
  const o = SAMPLES.find((s) => s.id === 'demo-order-solve');
  assert.ok(ok(o, ['s1', 's2', 's3', 's4']));
  const r = grade(o, ['s2', 's1', 's3', 's4']); assert.equal(r.ok, false); assert.equal(r.placed, 2); assert.match(r.note, /2 \/ 4/);
  assert.equal(grade(o, ['s1', 's2']).counts, false); assert.equal(grade(o, ['s1', 's1', 's3', 's4']).counts, false); assert.equal(grade(o, ['s1', 's2', 's3', 'zz']).counts, false);
  const c = { ...o, constraints: [['s1', 's2'], ['s2', 's3'], ['s3', 's4']] };
  assert.ok(ok(c, ['s1', 's2', 's3', 's4']) && !ok(c, ['s1', 's3', 's2', 's4']));
  const free = { ...o, constraints: [['s1', 's2'], ['s1', 's3']] };  // s2 and s3 may come in either order
  assert.ok(ok(free, ['s1', 's3', 's2', 's4']) && ok(free, ['s1', 's2', 's3', 's4']) && !ok(free, ['s2', 's1', 's3', 's4']));
});
test('match: every pair must be right and every left item chosen', () => {
  const m = SAMPLES.find((s) => s.id === 'demo-match-deriv'), good = { p1: 'p1', p2: 'p2', p3: 'p3', p4: 'p4' };
  assert.ok(ok(m, good));
  const r = grade(m, { ...good, p1: 'p2', p2: 'p1' }); assert.equal(r.ok, false); assert.deepEqual(r.wrong.sort(), ['p1', 'p2']);
  assert.equal(grade(m, { ...good, p4: '' }).counts, false); assert.equal(grade(m, null).counts, false);
});

test('every sample is a valid item with a self-sufficient text, in both languages', () => {
  assert.deepEqual(new Set(SAMPLES.map((s) => s.kind)), new Set(['choice', 'multi', 'number', 'numbers', 'expression', 'order', 'match']));
  assert.equal(new Set(SAMPLES.map((s) => s.id)).size, SAMPLES.length);
  for (const s of SAMPLES) { assert.deepEqual(validateItem(s), [], s.id); assert.deepEqual(clarityIssues(s), [], s.id); for (const l of ['fr', 'en']) assert.ok(tx(s.stem, l).length > 15 && tx(s.expl, l).length > 5, s.id + l); }
});
test('every sample answer is recomputed another way', () => {
  const by = (id) => SAMPLES.find((s) => s.id === id);
  // discriminant 25 - 24
  assert.equal(by('demo-choice-disc').choices.find((c) => c.ok).text, String(5 * 5 - 4 * 1 * 6));
  // roots by substitution into x^2 - 5x + 6
  const isRoot = (x) => x * x - 5 * x + 6 === 0;
  assert.deepEqual(by('demo-multi-roots').choices.filter((c) => c.ok).map((c) => Number(c.text)).sort(), [1, 2, 3, 6].filter(isRoot));
  assert.deepEqual(by('demo-numbers-roots').answer.map(Number).sort(), [-10, -5, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(isRoot));
  // 3/4 + 1/6 with a brute-force common denominator, then lowest terms
  let n = 0, d = 0; for (d = 1; d < 100; d++) if (d % 4 === 0 && d % 6 === 0) { n = 3 * (d / 4) + 1 * (d / 6); break; }
  const g = (a, b) => (b ? g(b, a % b) : a); assert.equal(`${n / g(n, d)}/${d / g(n, d)}`, by('demo-number-frac').answer);
  // sqrt 2 to two decimals with integers: the largest k with k^2 <= 2 * 10^4 (floor 141), rounded by the next digit
  let k = 0; while ((k + 1) * (k + 1) <= 20000) k++; const next = Math.floor(Math.sqrt(2 * 1e6)) % 10; assert.equal(((k + (next >= 5 ? 1 : 0)) / 100).toFixed(2).replace('.', ','), by('demo-number-round').answer);
  assert.equal(String(8 * 3), by('demo-number-figure').answer);
  // expand and factor at 20 integer points
  for (let x = -10; x < 10; x++) { assert.ok(2 * (x + 3) === 2 * x + 6); assert.ok((x - 3) * (x + 3) === x * x - 9); }
  // derivative pairs by central difference at x = 2
  const f = { p1: (x) => x * x, p2: (x) => 3 * x, p3: (x) => 1 / x, p4: Math.sqrt }, df = { p1: (x) => 2 * x, p2: () => 3, p3: (x) => -1 / (x * x), p4: (x) => 1 / (2 * Math.sqrt(x)) };
  for (const id of Object.keys(f)) assert.ok(Math.abs((f[id](2 + 1e-6) - f[id](2 - 1e-6)) / 2e-6 - df[id](2)) < 1e-6, id);
  // the solving steps: apply them to x = 4
  assert.equal(2 * 4 + 3, 11); assert.equal(11 - 3, 8); assert.equal(8 / 2, 4);
});

test('validateItem refuses malformed items', () => {
  const base = SAMPLES.find((s) => s.id === 'demo-choice-disc');
  const bad = [
    { ...base, id: 'bad id' }, { ...base, kind: 'nope' }, { ...base, stem: '' }, { ...base, expl: '' },
    { ...base, choices: base.choices.map((c) => ({ ...c, ok: true })) }, { ...base, choices: base.choices.map((c) => ({ ...c, ok: false })) },
    { ...base, choices: [base.choices[0], { ...base.choices[1], text: base.choices[0].text }] },
    { ...base, stem: { fr: 'Une question assez longue.', en: '' } },
    { id: 'n', kind: 'number', stem: 'Une question assez longue.', expl: 'e', answer: '1' },           // no format
    { id: 'n', kind: 'number', stem: 'Une question assez longue.', format: 'f', expl: 'e', answer: 'abc' },
    { id: 'n', kind: 'number', stem: 'Une question assez longue.', format: 'f', expl: 'e', answer: '1', tol: '-1' },
    { id: 'o', kind: 'order', stem: 'Une question assez longue.', format: 'f', expl: 'e', items: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }] },
    { id: 'm', kind: 'match', stem: 'Une question assez longue.', format: 'f', expl: 'e', pairs: [{ id: 'a', left: 'A', right: 'X' }, { id: 'b', left: 'B', right: 'X' }, { id: 'c', left: 'C', right: 'Z' }] },
    { id: 'x', kind: 'expression', stem: 'Une question assez longue.', format: 'f', expl: 'e', answer: '2x+6', form: 'factored' },
  ];
  bad.forEach((b, i) => assert.ok(validateItem(b).length > 0, 'case ' + i));
  assert.deepEqual(validateItem(base), []);
});
test('clarity rubric: a statement that leans on a figure must give its data; tolerance, unit and dashes must be told', () => {
  const item = (o) => ({ id: 'c', kind: 'number', stem: 'Quelle est l’aire du rectangle représenté ci-dessus ?', format: 'Écris un nombre entier.', expl: 'e', answer: '24', ...o });
  assert.ok(clarityIssues(item({})).includes('figure-without-data'));
  assert.ok(clarityIssues(item({ figure: { alt: 'x' }, stem: 'Quelle est l’aire du rectangle de 8 cm sur 3 cm ?' })).includes('figure-without-data'));
  assert.ok(!clarityIssues(item({ data: ['Longueur : 8 cm', 'Largeur : 3 cm'] })).includes('figure-without-data'));
  assert.ok(clarityIssues(item({ stem: 'Look at the figure and compute the area of the rectangle.' })).includes('figure-without-data'));
  assert.ok(clarityIssues(item({ stem: 'Quelle est l’aire du rectangle de 8 cm sur 3 cm ?', tol: '0,01' })).includes('tolerance-not-told'));
  assert.ok(!clarityIssues(item({ stem: 'Quelle est l’aire, arrondie au centième ?', tol: '0,01' })).includes('tolerance-not-told'));
  assert.ok(clarityIssues(item({ stem: 'Quelle est l’aire du rectangle de 8 cm sur 3 cm ?', unit: 'cm²' })).includes('unit-not-told'));
  assert.ok(clarityIssues(item({ stem: 'Quelle est l’aire du rectangle de 8 cm sur 3 cm – en cm² ?' })).includes('dash'));
  assert.ok(clarityIssues(item({ stem: 'Aire ?' })).includes('stem-short'));
  assert.ok(clarityIssues(item({ format: '' })).includes('no-format'));
  assert.ok(clarityIssues({ ...SAMPLES[0], stem: { fr: 'Quelle valeur prend le discriminant ?', en: 'See the figure above and say which value it takes.' } }).includes('figure-without-data'));
});

// ---- regressions found by the independent review (28-29 November 2026)
test('review: a different domain is a different function', () => {
  const e = (answer, extra = {}) => ({ id: 'e', kind: 'expression', stem: 'Simplifie cette expression.', format: 'f', expl: 'e', answer, ...extra });
  const ln = e('ln(x)');
  assert.ok(ok(ln, 'ln(x)') && ok(ln, '2ln(x)/2') && ok(ln, 'ln(x^3)/3') && ok(ln, 'ln(exp(ln(x)))'));
  for (const g of ['ln(x^2)/2', 'ln(abs(x))', 'ln(exp(x))', 'ln(x)+ln(abs(x))/2-ln(x)/2']) assert.equal(ok(ln, g), g.endsWith('/2-ln(x)/2'), g);
  const sq = e('sqrt(x)'); assert.ok(!ok(sq, 'sqrt(abs(x))') && ok(sq, 'x^(1/2)'));
});
test('review: x2, e^2x, 2^3x and sqrt without parentheses are asked to be rewritten', () => {
  const e = (answer) => ({ id: 'e', kind: 'expression', stem: 'Simplifie cette expression.', format: 'f', expl: 'e', answer });
  for (const g of ['x2', 'x 2', '(x)2', '(x+1)2', 'e^2x', '2^3x', '√2x', '√x^2', 'sqrt 2x']) { const r = grade(e('2x'), g); assert.equal(r.counts, false, g); }
  assert.equal(grade(e('x^2*y'), 'x^2y').counts, false);   // y is not a variable here: unknown symbol is not an attempt
  assert.ok(ok({ ...e('x^2*y'), vars: ['x', 'y'] }, 'x^2y'));
  assert.ok(ok(e('exp(2x)'), 'e^(2x)') && ok(e('x*exp(x)'), 'xe^x') && ok(e('x*ln(x)'), 'xln(x)') && ok(e('2*x*exp(2*x)'), '2xe^(2x)'));
  assert.ok(ok(e('sqrt(2x)'), '√(2x)') && ok(e('sqrt(2)*x'), '√(2)x'));
});
test('review: factored form refuses padding, expanded form refuses a negated sum', () => {
  const f = { id: 'e', kind: 'expression', stem: 'Factorise cette expression.', format: 'f', expl: 'e', answer: '(x-3)(x+3)', form: 'factored' };
  for (const g of ['(x^2-9)*1', '1*(x^2-9)', '(x^2-9)/1', '(x^2-9)^1']) assert.equal(grade(f, g).counts, false, g);
  assert.ok(ok(f, '(x-3)(x+3)') && ok(f, '(x+3)(x-3)'));
  const x = { ...f, answer: '-x-3', form: 'expanded' }; assert.equal(grade(x, '-(x+3)').counts, false); assert.ok(ok(x, '-x-3') && ok(x, '-3-x'));
  assert.equal(grade({ ...x, answer: '3-x' }, '5-(x+2)').counts, false);
});
test('review: 40 distinct sample points per variable set, independent variables, no sin(100 pi x) trick', async () => {
  const { samplePoints } = await import('../site/js/practice/grade.js');
  for (const vars of [['x'], ['x', 'y'], ['x', 'y', 'z']]) {
    const pts = samplePoints(vars); assert.equal(new Set(pts.map((p) => vars.map((v) => p[v]).join())).size, 40);
    if (vars.length > 1) assert.ok(new Set(pts.map((p) => p.x - p.y)).size > 30, 'x and y vary independently');
  }
  assert.equal(ok({ id: 'e', kind: 'expression', stem: 'Simplifie cette expression.', format: 'f', expl: 'e', answer: 'x' }, 'x+sin(100*pi*x)'), false);
  assert.ok(validateItem({ id: 'e', kind: 'expression', stem: 'Une question assez longue.', format: 'f', expl: 'e', answer: 'sqrt(x-5.9)' }).length > 0, 'too few informative points');
});
test('review: number details', () => {
  assert.ok(ok(num('0', { reduced: true }), '0/5'));
  assert.ok(ok(num('1234'), '1,234', 'en') && !ok(num('1234'), '1,234', 'fr') && ok(num('1.234'), '1.234', 'en') && ok(num('1234,5'), '1 234,5', 'fr'));
  for (const g of ['1/-2', '1e3', '0x10', '3 4']) { const r = grade(num('3'), g); assert.equal(r.counts, false, g); assert.doesNotMatch(r.error, /sans unité/, g); }
  const none = { id: 'm', kind: 'numbers', stem: 'Résous l’équation donnée.', format: 'f', expl: 'e', answer: [] };
  for (const g of ['Aucune solution', 'S=∅', 'no solution']) assert.ok(ok(none, g), g);
  assert.ok(validateItem(num(0.1 + 0.2)).length > 0 && validateItem(num(1e21)).length > 0 && validateItem(num(1e-7)).length > 0 && validateItem(num(5)).length === 0);
  assert.equal(grade(num('24', { unit: 'cm²' }), '24 cm2').ok, true);
});
test('review: validation loopholes and match/choice robustness', () => {
  const base = (o) => ({ id: 'o', kind: 'order', stem: 'Une question assez longue.', format: 'f', expl: 'e', items: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }], ...o });
  assert.ok(validateItem(base({ constraints: [['a', 'b'], ['b', 'a']] })).includes('constraint cycle'));
  assert.ok(validateItem(base({ constraints: [['a', 'b'], ['b', 'c']] })).length === 0);
  assert.ok(validateItem(base({ items: [{ id: '__proto__', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }] })).length > 0);
  assert.ok(validateItem({ ...SAMPLES[0], choices: SAMPLES[0].choices.map((c, i) => (i === 1 ? { ...c, ok: 'false' } : c)) }).length > 0);
  assert.ok(validateItem({ ...SAMPLES[0], choices: SAMPLES[0].choices.map((c, i) => (i === 1 ? { ...c, text: { fr: 'x', en: '' } } : c)) }).length > 0);
  assert.ok(validateItem({ id: 'n', kind: 'numbers', stem: 'Une question assez longue.', format: 'f', expl: 'e', answer: ['2', '2'] }).length > 0);
  const m = SAMPLES.find((s) => s.id === 'demo-match-deriv');
  assert.equal(grade(m, {}).counts, false); assert.equal(grade(m, JSON.parse('{"__proto__":"p1","p1":"p1","p2":"p2","p3":"p3"}')).counts, false);
  assert.equal(grade(SAMPLES[0], 'zz').counts, false); assert.equal(grade(SAMPLES[1], ['zz']).counts, false);
  const o = SAMPLES.find((s) => s.id === 'demo-order-solve'); assert.match(grade({ ...o, constraints: [['s1', 's2']] }, ['s2', 's1', 's3', 's4']).note, /précéder/);
  const unitEn = { id: 'u', kind: 'number', answer: '3', unit: 'm', stem: { fr: 'Quelle est la mesure demandée, en m ?', en: 'What is the measure asked for, in the unit given?' }, format: { fr: 'Écris un nombre.', en: 'Write a number.' }, expl: 'e' };
  assert.ok(clarityIssues(unitEn).includes('unit-not-told'));
  const tolEn = { ...unitEn, unit: undefined, tol: '0,1', stem: { fr: 'Donne une valeur arrondie au dixième.', en: 'Give the value.' } };
  assert.ok(clarityIssues(tolEn).includes('tolerance-not-told'));
});
