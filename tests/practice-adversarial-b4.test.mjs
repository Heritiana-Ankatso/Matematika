// The Opus review of batch 4: adversarial answers for the construction checkers (site/js/practice/construct.js and the
// `construct` grader of site/js/practice/grade.js) and for the laboratory and gallery items (site/js/practice/lab-practice.js),
// one regression test per false accept, false reject or wrong statement found. Seeded generators only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONSTRUCTIONS, CONSTRUCTION_IDS, constructItem, pointsOf } from '../site/js/practice/construct.js';
import { grade, validateItem, clarityIssues, tx } from '../site/js/practice/grade.js';
import { labItems } from '../site/js/practice/lab-practice.js';

const R = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const accepts = (item, answer, lang = 'fr') => { const r = grade(item, answer, lang); return r.ok && r.counts; };
const refuses = (item, answer, lang = 'fr') => { const r = grade(item, answer, lang); return !r.ok && r.counts; };
const typed = (p, k = 6, comma = false) => p.map((v) => { const s = v.toFixed(k); return comma ? s.replace('.', ',') : s; }).join(' ; ');
const illConditioned = (item) => validateItem(item).some((e) => /typical wrong answer/.test(e));

// ------------------------------------------------------------------ false rejects found
test('regression: a decimal comma with three decimals is a decimal in English too, never a thousands grouping (0,125 read as 125)', () => {
  const item = constructItem('midpoint', { A: [0, 0], B: ['0.25', 2] }, { tol: '0.001' });
  assert.deepEqual(validateItem(item), []);
  for (const lang of ['fr', 'en']) {
    assert.ok(accepts(item, { M: '0,125 ; 1' }, lang), lang);
    assert.ok(accepts(item, { M: '0.125 ; 1' }, lang), lang);
    assert.ok(accepts(item, { M: '1/8 ; 1,000' }, lang), lang);
  }
  const neg = constructItem('midpoint', { A: [0, 0], B: ['-2.25', '-4.5'] }, { tol: '0.001' });
  assert.ok(accepts(neg, { M: '−1,125 ; −2,250' }, 'en'));
  assert.ok(refuses(neg, { M: '1,125 ; -2,25' }, 'en'), 'a sign error is still refused');
});

test('regression: the label may be followed by a colon ("M : (3 ; 4)")', () => {
  const item = constructItem('midpoint', { A: [1, 2], B: [5, 6] });
  for (const a of ['M : (3 ; 4)', 'M: 3 ; 4', 'M = (3 ; 4)', 'M(3 ; 4)']) assert.ok(accepts(item, { M: a }), a);
  assert.equal(grade(item, { M: 'N : (3 ; 4)' }).counts, false, 'another label is not read');
});

test('regression: the format line says the tolerance is a distance and how many decimals are enough; rounding that way is always accepted', () => {
  const places = { '0.1': 1, '0.05': 2, '0.01': 2, '0.005': 3, '0.001': 3 };
  const rnd = R(4242);
  const coord = () => Math.round((rnd() * 40 - 20) * 1000) / 1000;
  for (const [tol, k] of Object.entries(places)) {
    const sample = constructItem('midpoint', { A: [0, 0], B: [1, 3] }, { tol });
    assert.match(sample.format.fr, new RegExp(`distance au point exact est au plus ${tol.replace('.', ',')}.*${k} décimales?`));
    assert.match(sample.format.en, new RegExp(`distance to the exact point is at most ${tol.replace('.', '\\.')}.*${k} decimal places?`));
    for (const id of CONSTRUCTION_IDS) {
      let n = 0;
      for (let tries = 0; n < 40 && tries < 2000; tries++) {
        const C = CONSTRUCTIONS[id], given = Object.fromEntries(C.given.map((g) => [g, [coord(), coord()]]));
        const params = { 'bisector-point': { d: '7/2' }, 'tangent-points': { r: '2,5' }, rotation: { angle: -135 }, homothety: { k: '-3/2' } }[id];
        const item = constructItem(id, given, { params, tol });
        if (validateItem(item).length) continue;
        n++;
        for (const s of C.solveAll(given, params)) {
          // truncation (not rounding) to k decimals can leave each coordinate a whole step off: rounding is what is promised
          const ans = Object.fromEntries(item.ask.map((a) => [a, typed(s[a], k, n % 2 === 0)]));
          assert.ok(accepts(item, ans, n % 3 ? 'fr' : 'en'), `${id} tol ${tol} ${JSON.stringify([given, ans])}`);
        }
      }
      assert.equal(n, 40, `${id} tol ${tol}: enough configurations`);
    }
  }
});

// ------------------------------------------------------------------ false accepts found
test('regression: a near-equilateral triangle is refused, so the centroid never passes for the incentre or the circumcentre', () => {
  const given = { A: [0, 0], B: [4, 0], C: [2, '3.464'] };
  const G = [2, 3.464 / 3];
  for (const id of ['incentre', 'circumcentre']) {
    const item = constructItem(id, given);
    const ask = item.ask[0];
    // the wrong method lands within the tolerance of the answer: the item must not be valid
    assert.ok(CONSTRUCTIONS[id].verify(given, undefined, { [ask]: G }, 0.01).ok, `${id}: the centroid is within tol here`);
    assert.ok(illConditioned(item), id);
  }
  // with a loose tolerance even a visibly non-equilateral triangle is refused for the incentre
  assert.ok(illConditioned(constructItem('incentre', { A: [0, 0], B: [6, 0], C: [3, 5] }, { tol: '0.1' })));
  assert.deepEqual(validateItem(constructItem('incentre', { A: [0, 0], B: [6, 0], C: [3, 5] }, { tol: '0.01' })), []);
  assert.deepEqual(validateItem(constructItem('incentre', { A: [0, 0], B: [4, 0], C: [0, 3] })), [], 'the right triangle 3-4-5 stays valid');
});

test('regression: a ratio k so close to 1/k that the inverse ratio would pass is refused', () => {
  const item = constructItem('homothety', { O: [0, 0], A: [1, 0] }, { params: { k: '-101/100' } });
  assert.ok(illConditioned(item));
  assert.ok(illConditioned(constructItem('homothety', { O: [0, 0], A: [2, 0] }, { params: { k: '-21/20' }, tol: '0.1' })));
  assert.deepEqual(validateItem(constructItem('homothety', { O: [0, 0], A: [2, 0] }, { params: { k: '-21/20' }, tol: '0.01' })), []);
  assert.deepEqual(validateItem(constructItem('homothety', { O: [0, 0], A: [1, 0] }, { params: { k: -1 } })), [], 'k = -1 = 1/k is one and the same answer');
});

test('regression: an answer that nearly is a given point (a guess passes) is refused; an answer exactly a given point is allowed', () => {
  // the foot of the perpendicular lies 0.05 from Q: answering Q itself would pass at tol 0.1
  const near = constructItem('foot', { A: ['4.05', 3], P: [0, 0], Q: [4, 0] }, { tol: '0.1' });
  assert.ok(CONSTRUCTIONS.foot.verify(near.given, undefined, { H: [4, 0] }, 0.1).ok);
  assert.ok(illConditioned(near));
  const exact = constructItem('foot', { A: [4, 3], P: [0, 0], Q: [4, 0] }, { tol: '0.1' });
  assert.deepEqual(validateItem(exact), []);
});

test('fuzz: thousands of seeded configurations per checker; every valid item satisfies its defining properties and refuses every trap and given point', () => {
  const rnd = R(20261129);
  const c = () => { const sc = rnd() < 0.3 ? 50 : rnd() < 0.5 ? 3 : 15; return Math.round((rnd() * 2 - 1) * sc * 1000) / 1000; };
  const TOLS = ['0.1', '0.05', '0.01', '0.005', '0.001'];
  const KS = ['-3', '-2', '-3/2', '-1', '-1/2', '1/3', '1/2', '2/3', '3/2', '2', '5/2', '10', '-10', '11/10', '-101/100', '0.9'];
  const prm = (id) => (id === 'bisector-point' ? { d: String(Math.round(rnd() * 200) / 10) } : id === 'tangent-points' ? { r: String(Math.round(rnd() * 300) / 10) }
    : id === 'rotation' ? { angle: (Math.floor(rnd() * 49) - 24) * 15 } : id === 'homothety' ? { k: KS[Math.floor(rnd() * KS.length)] } : undefined);
  const fr = (v) => { const [a, b] = String(v).replace(',', '.').split('/').map(Number); return b === undefined ? a : a / b; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], dot = (a, b) => a[0] * b[0] + a[1] * b[1], crs = (a, b) => a[0] * b[1] - a[1] * b[0];
  const len = (a) => Math.hypot(a[0], a[1]), dd = (a, b) => len(sub(a, b)), md = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const ld = (X, A, B) => Math.abs(crs(sub(B, A), sub(X, A))) / dd(A, B);
  // residuals of the defining properties (all must vanish), written from the definitions, not from construct.js
  const RES = {
    midpoint: (g, p, s) => [dd(s.M, g.A) - dd(s.M, g.B), ld(s.M, g.A, g.B)],
    parallelogram: (g, p, s) => [dd(md(g.A, g.C), md(g.B, s.D))],
    foot: (g, p, s) => [ld(s.H, g.P, g.Q), dot(sub(s.H, g.A), sub(g.Q, g.P)) / dd(g.P, g.Q)],
    reflection: (g, p, s) => [ld(md(g.A, s.B), g.P, g.Q), dot(sub(s.B, g.A), sub(g.Q, g.P)) / dd(g.P, g.Q)],
    circumcentre: (g, p, s) => [dd(s.O, g.A) - dd(s.O, g.B), dd(s.O, g.B) - dd(s.O, g.C)],
    'centroid-orthocentre': (g, p, s) => [dd(s.G, [(g.A[0] + g.B[0] + g.C[0]) / 3, (g.A[1] + g.B[1] + g.C[1]) / 3]), dot(sub(s.H, g.A), sub(g.C, g.B)) / dd(g.B, g.C), dot(sub(s.H, g.B), sub(g.C, g.A)) / dd(g.A, g.C)],
    'bisector-point': (g, p, s) => [dd(s.M, g.A) - dd(s.M, g.B), dd(s.M, md(g.A, g.B)) - fr(p.d)],
    'tangent-points': (g, p, s) => ['T', 'U'].flatMap((k) => [dd(s[k], g.O) - fr(p.r), dot(sub(s[k], g.O), sub(s[k], g.A)) / fr(p.r)]).concat(dd(s.T, s.U) > 0.5 ? 0 : 1),
    'rotation-90': (g, p, s) => [dd(s.B, g.O) - dd(g.A, g.O), dot(sub(s.B, g.O), sub(g.A, g.O)) / dd(g.A, g.O), crs(sub(g.A, g.O), sub(s.B, g.O)) > 0 ? 0 : 1],
    rotation: (g, p, s) => { const u = sub(g.A, g.O), w = sub(s.B, g.O), a = Math.atan2(crs(u, w), dot(u, w)) * 180 / Math.PI, t = ((fr(p.angle) % 360) + 540) % 360 - 180; return [len(w) - len(u), Math.min(Math.abs(a - t), 360 - Math.abs(a - t)) * len(u) / 57.3]; },
    homothety: (g, p, s) => [dd(s.B, [g.O[0] + fr(p.k) * (g.A[0] - g.O[0]), g.O[1] + fr(p.k) * (g.A[1] - g.O[1])])],
    incentre: (g, p, s) => { const d = [ld(s.I, g.B, g.C), ld(s.I, g.C, g.A), ld(s.I, g.A, g.B)]; const inside = [[g.A, g.B, g.C], [g.B, g.C, g.A], [g.C, g.A, g.B]].every(([X, Y, Z]) => Math.sign(crs(sub(Y, X), sub(s.I, X))) === Math.sign(crs(sub(Y, X), sub(Z, X)))); return [d[0] - d[1], d[1] - d[2], inside ? 0 : 1]; },
  };
  for (const id of CONSTRUCTION_IDS) {
    const C = CONSTRUCTIONS[id];
    let valid = 0;
    for (let n = 0; n < 2500; n++) {
      const given = Object.fromEntries(C.given.map((k) => [k, [c(), c()]])), params = prm(id), tol = TOLS[n % 5];
      const ask = id === 'centroid-orthocentre' && n % 3 ? [['G'], ['H']][n % 2] : C.asks;
      const item = constructItem(id, given, { params, tol, ask });
      if (validateItem(item).length) continue;
      valid++;
      assert.deepEqual(clarityIssues(item), [], `${id} clarity ${JSON.stringify(given)}`);
      const g = pointsOf(given), all = C.solveAll(given, params);
      for (const s of all) for (const r of RES[id](g, params, s)) assert.ok(Math.abs(r) < 1e-6, `${id} residual ${r} ${JSON.stringify([given, params])}`);
      const s = all[0];
      for (const t of C.traps(given, params)) {
        if (!ask.includes(t.k) || C.unordered) continue;
        const ans = Object.fromEntries(ask.map((k) => [k, typed(k === t.k ? t.p : s[k])]));
        assert.ok(refuses(item, ans), `${id} trap accepted ${JSON.stringify([given, params, tol, ans])}`);
      }
      for (const x of C.given) {
        if (all.some((sol) => ask.some((k) => dd(sol[k], g[x]) < 1e-9))) continue;   // the answer really is that point
        assert.ok(refuses(item, Object.fromEntries(ask.map((k) => [k, typed(g[x])]))), `${id} given point ${x} accepted ${JSON.stringify([given, params, tol])}`);
      }
    }
    assert.ok(valid > 800, `${id}: ${valid} valid configurations`);
  }
});

// ------------------------------------------------------------------ parsing hazards
test('regression: extra or prototype keys in the given points or the parameters are refused; "__proto__" stays a plain key', () => {
  const base = constructItem('midpoint', { A: [1, 2], B: [5, 6] });
  assert.deepEqual(validateItem(base), []);
  const proto = { ...base, given: JSON.parse('{"A":[1,2],"B":[5,6],"__proto__":[1,1]}') };
  assert.ok(validateItem(proto).some((e) => /__proto__/.test(e)));
  assert.ok(validateItem({ ...base, given: { A: [1, 2], B: [5, 6], C: [0, 0] } }).some((e) => /given C/.test(e)));
  assert.ok(validateItem({ ...base, given: [[1, 2], [5, 6]] }).length);
  const inherited = { ...base, given: Object.assign(Object.create({ A: [1, 2] }), { B: [5, 6] }) };
  assert.ok(validateItem(inherited).some((e) => /given A/.test(e)), 'an inherited point is not given');
  const pts = pointsOf(JSON.parse('{"__proto__":[1,1],"A":[1,2]}'));
  assert.equal(Object.getPrototypeOf(pts), Object.prototype);
  assert.deepEqual(pts.__proto__, [1, 1]);
  const hom = constructItem('homothety', { O: [1, 2], A: [3, -2] }, { params: { k: '-3/2' } });
  assert.deepEqual(validateItem(hom), []);
  assert.ok(validateItem({ ...hom, params: { k: '-3/2', d: 2 } }).some((e) => /params/.test(e)));
  assert.ok(validateItem({ ...hom, params: Object.create({ k: 2 }) }).some((e) => /param k/.test(e)));
  for (const bad of [NaN, Infinity, '1e999', '2 cm', null]) assert.ok(validateItem({ ...base, given: { A: [bad, 2], B: [5, 6] } }).length, String(bad));
  for (const bad of ['1e999', 'Infinity', '3 cm', '∞ ; 1', '[3, 4]']) assert.equal(grade(base, { M: bad }).counts, false, bad);
  assert.equal(grade(base, JSON.parse('{"M":"3 ; 4","__proto__":"3 ; 4"}')).counts, false, 'an extra answer is not read as the answer');
});

test('regression: the clarity rubric wants the value of the tolerance, not only a word such as "distance"', () => {
  const item = constructItem('bisector-point', { A: [-3, 1], B: [3, 1] }, { params: { d: '5/2' } });
  assert.deepEqual(clarityIssues(item), []);
  const strip = (t) => t.replace(/0[,.]01/g, '');
  const hidden = { ...item, stem: { fr: strip(item.stem.fr), en: strip(item.stem.en) }, format: { fr: strip(item.format.fr), en: strip(item.format.en) } };
  assert.ok(/distance/.test(hidden.stem.en), 'the stem still says "distance"');
  assert.ok(clarityIssues(hidden).includes('tolerance-not-told'));
});

// ------------------------------------------------------------------ laboratory and gallery items
const items = labItems(), byId = Object.fromEntries(items.map((i) => [i.id, i]));
const plain = (t) => t.toLowerCase().replace(/\\\(.*?\\\)/g, ' ').replace(/[’']/g, "'").replace(/\s+/g, ' ');
test('regression: an ordering stem never lists its steps in the right order (the items are shuffled on the page)', () => {
  for (const it of items.filter((i) => i.kind === 'order')) {
    for (const lang of ['fr', 'en']) {
      const stem = plain(tx(it.stem, lang));
      for (const st of it.items) {
        if (typeof st.text === 'string' && st.text.startsWith('\\(')) continue;   // a formula line: the first one is the data
        const words = plain(tx(st.text, lang)).trim().split(' ').slice(0, 4).join(' ');
        assert.ok(!stem.includes(words), `${it.id} (${lang}) gives away the step "${words}"`);
      }
    }
  }
  assert.ok(!/mesurer la distance entre les deux villes \(5/.test(byId['lab-order-eratosthenes'].stem.fr));
});

test('regression: Cavalieri, the last step depends on the conclusion (a plain cylinder minus cone calculation could come first)', () => {
  const it = byId['gal-order-cavalieri'], c4 = it.items.find((x) => x.id === 'c4');
  assert.match(c4.text.fr, /^En déduire le volume de la demi-sphère/);
  assert.match(c4.text.en, /^Deduce the volume of the hemisphere/);
  assert.equal(grade(it, ['c4', 'c1', 'c2', 'c3']).ok, false);
});

test('regression: Buffon states the condition L <= d of its formula; the two birthdays answer is the exact 1/365', () => {
  const b = byId['lab-buffon-theory'];
  assert.match(b.stem.fr, /L\\le d/);
  assert.match(b.stem.en, /L\\le d/);
  assert.ok(grade(b, '0,318').ok && !grade(b, '0,636').ok && !grade(b, '0,159').ok, '2L/(pi d), not 4L/(pi d) or L/(pi d)');
  const bd = byId['lab-birthdays-2'];
  assert.equal(bd.answer, '1/365');
  assert.ok(grade(bd, '1/365').ok && grade(bd, '0,0027').ok && grade(bd, '0,00274').ok);
  assert.ok(!grade(bd, '364/365').ok && !grade(bd, '2/365').ok && !grade(bd, '0,0029').ok);
});

test('the numeric readings refuse their typical wrong answers and accept a correctly rounded value', () => {
  const cases = {
    'lab-integral-area': [['2,33', '7/3'], ['8/3', '3', '7']],
    'lab-statistics-q3': [['8'], ['7', '12', '7,5']],
    'lab-line-intercept': [['5/2', '2,5'], ['-5/2', '11/2', '-3/2']],
    'lab-secretary-4-1': [['11/24', '0,458'], ['1/4', '0,5', '11/6']],
    'lab-monte-carlo-walk': [['1/6', '0,167'], ['5/6', '1/5', '0,2']],
    'lab-benford-1': [['0,301'], ['0,111', '0,693']],
    'lab-ferris-above': [['6,90', '6,902'], ['11,55', '18,45', '23,1']],
    'lab-ferris-first': [['11,55', '11,549'], ['18,45', '6,9']],
    'gal-sofa-hammersley': [['2,207', '2,2074'], ['2,2195', '2,214', '1,571']],
    'gal-viviani-sum': [['3,464'], ['6,928', '1,732', '12']],
    'gal-cavalieri-hemisphere': [['56,549', '56,5487'], ['56,55', '113,1', '28,27', '84,82']],
    'gal-selfsimilar-sierpinski': [['1,585'], ['0,631', '1,5']],
    'lab-monte-carlo-pi': [['0,0519', '0,052'], ['0,0130', '0,1038']],
    'lab-monte-carlo-lake': [['1,518', '1,52'], ['0,0152', '15,18', '2,304']],
  };
  for (const [id, [good, bad]] of Object.entries(cases)) {
    for (const g of good) assert.ok(grade(byId[id], g).ok, `${id} ${g}`);
    for (const b of bad) assert.equal(grade(byId[id], b).ok, false, `${id} ${b}`);
  }
});
