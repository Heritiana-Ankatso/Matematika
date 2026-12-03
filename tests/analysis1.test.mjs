// Analyse 1: the pure maths of the interactive figures (site/js/analysis1-model.js) and the question banks
// (site/js/analysis1-bank-c<n>.js): every generator, over many seeds, gives a well-formed question, and every quiz
// answer is accepted in its own written form. The lessons name only figures and banks that exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../site/js/analysis1-model.js';
import * as Q from '../site/js/algebra1-qbank.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`);
const DIR = new URL('../content/university/analyse-1/', import.meta.url);
const LESSONS = ['01-limites', '02-continuite', '03-bijections', '04-derivabilite', '05-accroissements-finis'];

test('ε-δ: the largest δ for x² at 1 is close to √(1 + ε) − 1, and a jump admits no δ', () => {
  const d = M.bestDelta(x => x * x, 1, 1, 0.1, 1, 2000, 80);
  assert.ok(d <= Math.sqrt(1.1) - 1 + 1e-9 && d > Math.sqrt(1.1) - 1 - 0.001, String(d));
  assert.equal(M.bestDelta(M.FUNCS.sign.f, 0, 0, 0.5), 0);
  assert.equal(M.bestDelta(M.FUNCS.sinInv.f, 0, 0, 0.5), 0);
  assert.ok(M.deltaWorks(M.FUNCS.xSinInv.f, 0, 0, 0.1, 0.1));
  near(M.deltaWitness(x => x, 0, 0, 0.5, 1, 10), -0.6, 1e-12);
});

test('sequences, bisection and equation solving', () => {
  const xs = M.seqTerms(M.SEQUENCES.peaks, 0, 5);
  xs.forEach(x => near(Math.sin(1 / x), 1, 1e-9));
  M.seqTerms(M.SEQUENCES.troughs, 0, 5).forEach(x => near(Math.sin(1 / x), -1, 1e-9));
  const iv = M.bisection(x => x ** 3 + x - 1, 0, 1, 20), [a, b] = iv.at(-1);
  assert.equal(iv.length, 21); near(b - a, 2 ** -20, 1e-15); assert.ok(a ** 3 + a - 1 <= 0 && b ** 3 + b - 1 >= 0);
  const r = M.solveAll(x => x ** 5 - 5 * x + 1, 0, -2, 2);
  assert.equal(r.length, 3); r.forEach(x => near(x ** 5 - 5 * x + 1, 0, 1e-9));
  assert.deepEqual(M.solveAll(x => (x < 1 ? x : x + 1), 1.5, 0, 2), []);
});

test('mean value theorem points: the chord slope is reached, and |x| on [-1, 1] has none', () => {
  assert.deepEqual(M.mvtPoints(M.FUNCS.square, 1, 3).map(c => Math.round(c * 1e6) / 1e6), [2]);
  assert.deepEqual(M.mvtPoints(M.FUNCS.abs, -1, 1.5), []);
  const cs = M.mvtPoints({ f: x => x ** 3 - 3 * x, df: x => 3 * x * x - 3 }, -1.8, 2.1);
  assert.equal(cs.length, 2);
  const p = M.chordSlope(x => x ** 3 - 3 * x, -1.8, 2.1); cs.forEach(c => near(3 * c * c - 3, p));
  near(M.mvtPoints(M.FUNCS.exp, 0, 1)[0], Math.log(Math.E - 1));
});

test('Taylor: coefficients, evaluation and the Lagrange bound hold', () => {
  const c = M.taylorCoeffs(M.TAYLOR.exp, 0, 9);
  near(c[3], 1 / 6); near(M.taylorEval(c, 0, 1), 98641 / 36288, 1e-12);
  assert.deepEqual(M.taylorCoeffs(M.TAYLOR.ln1p, 0, 4).map(x => Math.round(x * 1e9) / 1e9 + 0), [0, 1, -0.5, 0.333333333, -0.25]);
  assert.deepEqual(M.taylorCoeffs(M.TAYLOR.sin, 0, 5).map(x => Math.round(x * 1e9) / 1e9 + 0), [0, 1, 0, -0.166666667, 0, 0.008333333]);
  for (const [k, F] of Object.entries(M.TAYLOR)) for (const n of [0, 2, 5]) for (const x of [-0.6, 0.4, 0.9]) {
    const err = Math.abs(F.f(x) - M.taylorEval(M.taylorCoeffs(F, 0, n), 0, x));
    assert.ok(err <= M.lagrangeBound(F, 0, n, x) * (1 + 1e-9) + 1e-12, `${k} n=${n} x=${x}`);
  }
  assert.equal(M.factorial(10), 3628800);
});

test('critical points of the families and their nature', () => {
  const q = M.criticalPoints(x => M.FAMILIES.quartic.df(1, x), -2, 2);
  assert.deepEqual(q.map(c => [Math.round(c.x * 1e4) / 1e4, c.kind]), [[-1, 'min'], [0, 'max'], [1, 'min']]);
  assert.deepEqual(M.criticalPoints(x => M.FAMILIES.cubic.df(0, x), -2, 2).map(c => c.kind), ['none']);
  assert.deepEqual(M.criticalPoints(x => M.FAMILIES.cubic.df(-1, x), -2, 2), []);
  assert.deepEqual(M.criticalPoints(x => M.FAMILIES.bump.df(0.5, x), -3, 3).map(c => c.kind), ['min', 'max']);
});

test('graph pieces break at jumps and outside the domain; numbers use a decimal comma', () => {
  const X = x => x * 100, Y = y => -y * 100;
  assert.equal(M.graphPieces(M.E, -0.5, 2.5, X, Y, { n: 300, jump: 50 }).length, 4);
  assert.equal(M.graphPieces(M.FUNCS.ln.f, -1, 2, X, Y, { n: 300, ymin: -3, ymax: 3 }).length, 1);
  assert.equal(M.fmt(-0.1234), '−0,123'); assert.equal(M.fmt(2), '2'); assert.equal(M.fmt(Infinity), '+∞');
});

test('every figure named in a lesson is a mounted widget, and every bank named exists', async () => {
  const W = fs.readFileSync(new URL('../site/js/analysis1-widgets.js', import.meta.url), 'utf8');
  const exported = W.match(/export const WIDGETS = \{([^}]*)\}/)[1].split(',').map(s => s.trim());
  for (const name of LESSONS) {
    const tex = fs.readFileSync(new URL(name + '.tex', DIR), 'utf8');
    for (const [, w] of tex.matchAll(/\\widget\{([^}]+)\}/g)) assert.ok(exported.includes(w), `${name}: widget ${w}`);
    for (const [, b] of tex.matchAll(/\\banque\{([^}]+)\}/g)) assert.ok(fs.existsSync(new URL(`../site/js/${b}.js`, import.meta.url)), `${name}: bank ${b}`);
  }
});

const SEEDS = Number(process.env.BANK_SEEDS || 120);
const bad = /undefined|NaN|Infinity|\[object|\$\$|—|–/;
function checkMathDollars(text, where) {
  const n = (String(text).match(/(?<!\\)\$/g) || []).length;
  assert.equal(n % 2, 0, `${where}: unbalanced $ in ${text}`);
  let depth = 0; for (const c of String(text)) { if (c === '{') depth++; if (c === '}') depth--; assert.ok(depth >= 0, `${where}: brace order in ${text}`); }
  assert.equal(depth, 0, `${where}: unbalanced braces in ${text}`);
}
LESSONS.forEach((lesson, k) => {
  const key = `c${k + 1}`, file = new URL(`../site/js/analysis1-bank-${key}.js`, import.meta.url);
  test(`bank ${key}: more than 30 QCM questions (generators and fixed questions of the lesson), quizzes, unique ids`, async () => {
    const items = (await import(file)).ITEMS, ids = items.map(i => i.id);
    assert.equal(new Set(ids).size, ids.length, 'duplicate id');
    const tex = fs.readFileSync(new URL(lesson + '.tex', DIR), 'utf8');
    const fixed = (tex.match(/\\begin\{question\}/g) || []).length, gens = items.filter(i => i.kind === 'qcm').length;
    assert.ok(gens + fixed > 30, `${key}: ${gens} generators + ${fixed} fixed`);
    assert.ok(items.filter(i => i.kind === 'quiz').length >= 8, `${key}: quiz generators`);
  });
  test(`bank ${key}: every instance over ${SEEDS} seeds is well formed`, async () => {
    const items = (await import(file)).ITEMS;
    for (const it of items) for (let s = 1; s <= SEEDS; s++) {
      const q = Q.instance(it, s * 104729 + 17), where = `${it.id} seed ${s}`;
      assert.ok(q.stem && !bad.test(q.stem), `${where}: stem ${q.stem}`);
      for (const txt of [q.stem, q.expl, ...(q.choices || []).flatMap(c => [c[1], c[2]])]) {
        checkMathDollars(txt, where);
        const outside = Q.richText(txt).replace(/\\\(.*?\\\)/g, '');
        assert.ok(!/\\/.test(outside), `${where}: TeX macro outside a formula in « ${txt} »`);
      }
      if (it.kind === 'qcm') {
        assert.ok(q.choices.length >= 3, where);
        const oks = q.choices.filter(c => c[0]).length;
        if (q.multi) assert.ok(oks >= 1, where); else assert.equal(oks, 1, where);
        assert.equal(new Set(q.choices.map(c => c[1].replace(/\s+/g, ''))).size, q.choices.length, `${where}: duplicate choices`);
        for (const [, t, fb] of q.choices) assert.ok(t && fb && !bad.test(t) && !bad.test(fb), `${where}: ${t} / ${fb}`);
        assert.ok(q.expl && !bad.test(q.expl), `${where}: explanation`);
      } else {
        assert.ok(Q.FORMATS[q.type], `${where}: type ${q.type}`);
        assert.ok(q.expl && !bad.test(q.expl), `${where}: explanation`);
        const own = Q.answerText(q).replace(/ \(modulo \d+\)$/, '');
        const r = Q.checkAnswer(q, own);
        assert.ok(r.ok, `${where}: its own answer « ${own} » is refused (${r.error || r.note || ''})`);
      }
    }
  });
});
