// Practice kind `construct` (site/js/practice/construct.js and its grader in site/js/practice/grade.js): for every checker,
// 200 seeded configurations where the formula (solve), the independent verification (verify) and a third method written
// here (complex numbers, polar lines, the angle bisector theorem, tangents of the angles) agree; tolerance kept in both
// directions; known false accepts refused; degenerate configurations rejected; unreadable answers are not an attempt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONSTRUCTIONS, CONSTRUCTION_IDS, constructItem, constructSamples } from '../site/js/practice/construct.js';
import { grade, validateItem, clarityIssues, tx, KINDS_LIST } from '../site/js/practice/grade.js';

const R = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const TOL = 0.01;

// ---- a third method: complex numbers and plain vector algebra, written independently of construct.js
const cx = (p) => ({ re: p[0], im: p[1] });
const pt = (z) => [z.re, z.im];
const cadd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im });
const csub = (a, b) => ({ re: a.re - b.re, im: a.im - b.im });
const cmul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
const cscale = (a, k) => ({ re: a.re * k, im: a.im * k });
const conj = (a) => ({ re: a.re, im: -a.im });
const cabs = (a) => Math.hypot(a.re, a.im);
const cdiv = (a, b) => cscale(cmul(a, conj(b)), 1 / (b.re * b.re + b.im * b.im));
const I = { re: 0, im: 1 };
const d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const angle = (V, X, Y) => { const u = csub(cx(X), cx(V)), w = csub(cx(Y), cx(V)), q = cdiv(w, u); return Math.abs(Math.atan2(q.im, q.re)); };
const frac = (s) => { const [a, b] = String(s).replace(',', '.').split('/').map(Number); return b === undefined ? a : a / b; };
/** The valid answers by the third method, as a list of { askId: [x, y] }. */
const THIRD = {
  midpoint: (g) => [{ M: pt(cadd(cx(g.A), cscale(csub(cx(g.B), cx(g.A)), 0.5))) }],
  parallelogram: (g) => [{ D: pt(cadd(csub(cx(g.A), cx(g.B)), cx(g.C))) }],
  foot: (g) => { const u = csub(cx(g.Q), cx(g.P)), z = cdiv(csub(cx(g.A), cx(g.P)), u); return [{ H: pt(cadd(cx(g.P), cscale(u, z.re))) }]; },
  reflection: (g) => { const u = csub(cx(g.Q), cx(g.P)); return [{ B: pt(cadd(cx(g.P), cmul(u, conj(cdiv(csub(cx(g.A), cx(g.P)), u))))) }]; },
  circumcentre: (g) => {
    const b = csub(cx(g.B), cx(g.A)), c = csub(cx(g.C), cx(g.A));
    const z = cdiv(csub(cscale(c, cabs(b) ** 2), cscale(b, cabs(c) ** 2)), csub(cmul(conj(b), c), cmul(b, conj(c))));
    return [{ O: pt(cadd(cx(g.A), z)) }];
  },
  'centroid-orthocentre': (g) => {
    const tA = Math.tan(angle(g.A, g.B, g.C)), tB = Math.tan(angle(g.B, g.C, g.A)), tC = Math.tan(angle(g.C, g.A, g.B)), s = tA + tB + tC;
    return [{ G: pt(cscale(cadd(cadd(cx(g.A), cx(g.B)), cx(g.C)), 1 / 3)), H: [(tA * g.A[0] + tB * g.B[0] + tC * g.C[0]) / s, (tA * g.A[1] + tB * g.B[1] + tC * g.C[1]) / s] }];
  },
  'bisector-point': (g, p) => { const m = cscale(cadd(cx(g.A), cx(g.B)), 0.5), u = csub(cx(g.B), cx(g.A)), v = cmul(I, cscale(u, frac(p.d) / cabs(u))); return [{ M: pt(cadd(m, v)) }, { M: pt(csub(m, v)) }]; },
  'tangent-points': (g, p) => {   // the polar line of A: (X - O) . (A - O) = r²
    const r = frac(p.r), v = csub(cx(g.A), cx(g.O)), D = cabs(v), foot = cadd(cx(g.O), cscale(v, r * r / (D * D))), h = Math.sqrt(r * r - (r * r / D) ** 2), w = cmul(I, cscale(v, h / D));
    return [{ T: pt(cadd(foot, w)), U: pt(csub(foot, w)) }];
  },
  'rotation-90': (g) => [{ B: pt(cadd(cx(g.O), cmul(I, csub(cx(g.A), cx(g.O))))) }],
  rotation: (g, p) => {   // e^(i 15°) = e^(i 45°) e^(-i 30°), raised to the power angle / 15
    const step = cmul({ re: Math.SQRT1_2, im: Math.SQRT1_2 }, { re: Math.sqrt(3) / 2, im: -0.5 }), n = frac(p.angle) / 15;
    let z = { re: 1, im: 0 };
    for (let i = 0; i < Math.abs(n); i++) z = cmul(z, n > 0 ? step : conj(step));
    return [{ B: pt(cadd(cx(g.O), cmul(z, csub(cx(g.A), cx(g.O))))) }];
  },
  homothety: (g, p) => [{ B: pt(cadd(cx(g.O), cscale(csub(cx(g.A), cx(g.O)), frac(p.k)))) }],
  incentre: (g) => {   // the bisector from A meets [BC] at D with BD / DC = AB / AC, and AI / AD = (b + c) / (a + b + c)
    const a = d2(g.B, g.C), b = d2(g.C, g.A), c = d2(g.A, g.B);
    const D = [(b * g.B[0] + c * g.C[0]) / (b + c), (b * g.B[1] + c * g.C[1]) / (b + c)], k = (b + c) / (a + b + c);
    return [{ I: [g.A[0] + k * (D[0] - g.A[0]), g.A[1] + k * (D[1] - g.A[1])] }];
  },
};

// ---- seeded configurations
const coord = (rnd) => (Math.round((rnd() * 40 - 20) * 10) / 10);
const rawCoord = (rnd) => { const v = coord(rnd); return rnd() < 0.5 ? v : String(v).replace('.', rnd() < 0.5 ? ',' : '.'); };
const KS = ['-3', '-2', '-3/2', '-1', '-1/2', '-1/3', '1/3', '1/2', '2/3', '3/2', '2', '5/2', '3', '-5/4', '4'];
function paramsFor(id, rnd) {
  if (id === 'bisector-point') return { d: String(Math.ceil(rnd() * 20) / 2).replace('.', ',') };
  if (id === 'tangent-points') return { r: Math.ceil(rnd() * 16) / 2 };
  if (id === 'rotation') { let a = 0; while (a % 360 === 0) a = (Math.floor(rnd() * 47) - 23) * 15; return { angle: a }; }
  if (id === 'homothety') return { k: KS[Math.floor(rnd() * KS.length)] };
  return undefined;
}
const num = (v) => (typeof v === 'number' ? v : Number(String(v).replace(',', '.')));
const floats = (given) => Object.fromEntries(Object.entries(given).map(([k, v]) => [k, v.map(num)]));
function configs(id, n = 200, seed = 1) {
  const C = CONSTRUCTIONS[id], rnd = R(seed * 7919 + id.length * 104729), out = [];
  for (let tries = 0; out.length < n && tries < n * 200; tries++) {
    const given = Object.fromEntries(C.given.map((k) => [k, [rawCoord(rnd), rawCoord(rnd)]])), params = paramsFor(id, rnd);
    if (!C.degenerate(given, params)) out.push({ given, params, g: floats(given) });
  }
  assert.equal(out.length, n, `${id}: not enough configurations`);
  return out;
}
const typed = (p, comma) => p.map((v) => { const s = v.toFixed(6); return comma ? s.replace('.', ',') : s; }).join(' ; ');
const answerOf = (sol, ask, comma) => Object.fromEntries(ask.map((k) => [k, typed(sol[k], comma)]));
const accepts = (item, answer) => { const r = grade(item, answer); return r.ok && r.counts; };
const refuses = (item, answer) => { const r = grade(item, answer); return !r.ok && r.counts; };
/** Do two lists of answers agree (any order of the list; inside an answer any order for an unordered construction)? */
function sameAnswers(C, a, b, eps) {
  if (a.length !== b.length) return false;
  const one = (x, y) => (C.unordered ? (d2(x.T, y.T) < eps && d2(x.U, y.U) < eps) || (d2(x.T, y.U) < eps && d2(x.U, y.T) < eps) : C.asks.every((k) => d2(x[k], y[k]) < eps));
  return a.every((x) => b.some((y) => one(x, y)));
}

test('the registry: every construction named by the contract, with its asks; the kind is graded', () => {
  assert.ok(KINDS_LIST.includes('construct'));
  const asks = Object.fromEntries(CONSTRUCTION_IDS.map((id) => [id, CONSTRUCTIONS[id].asks.join(',')]));
  assert.deepEqual(asks, {
    midpoint: 'M', parallelogram: 'D', foot: 'H', reflection: 'B', circumcentre: 'O', 'centroid-orthocentre': 'G,H', 'bisector-point': 'M',
    'tangent-points': 'T,U', 'rotation-90': 'B', rotation: 'B', homothety: 'B', incentre: 'I',
  });
  assert.ok(CONSTRUCTIONS['tangent-points'].unordered && CONSTRUCTIONS['bisector-point'].open);
});

for (const id of CONSTRUCTION_IDS) {
  test(`${id}: 200 seeded configurations, three methods agree, tolerance kept both ways, items valid and clear`, () => {
    const C = CONSTRUCTIONS[id];
    for (const [n, { given, params, g }] of configs(id).entries()) {
      const item = constructItem(id, given, { params });
      assert.deepEqual(validateItem(item), [], JSON.stringify(given));
      assert.deepEqual(clarityIssues(item), [], JSON.stringify(given));
      const all = C.solveAll(given, params), third = THIRD[id](g, params || {});
      assert.ok(sameAnswers(C, all, third, 1e-9), `${id} third method ${JSON.stringify([given, params, all, third])}`);
      for (const sol of all) {
        assert.ok(accepts(item, answerOf(sol, item.ask, n % 2 === 0)), `${id} solve ${JSON.stringify(given)}`);
        assert.ok(C.verify(given, params, sol, TOL).ok);
      }
      const sol = all[n % all.length];
      for (const k of item.ask) for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6 + 0.1, far = { ...sol, [k]: [sol[k][0] + 2 * TOL * Math.cos(a), sol[k][1] + 2 * TOL * Math.sin(a)] };
        const near = { ...sol, [k]: [sol[k][0] + (TOL / 2) * Math.cos(a), sol[k][1] + (TOL / 2) * Math.sin(a)] };
        assert.equal(C.verify(given, params, far, TOL).ok, false, `${id} far ${k} ${i}`);
        assert.equal(C.verify(given, params, near, TOL).ok, true, `${id} near ${k} ${i}`);
        if (i % 4 === 0) { assert.ok(refuses(item, answerOf(far, item.ask, true)), `${id} grade far`); assert.ok(accepts(item, answerOf(near, item.ask, false)), `${id} grade near`); }
      }
    }
  });
}

test('tolerance boundary: a point exactly at tol is accepted, just beyond is refused', () => {
  const item = constructItem('midpoint', { A: [0, 0], B: [4, 2] });
  assert.ok(accepts(item, { M: '2,01 ; 1' }) && accepts(item, { M: '2 ; 0,99' }));
  assert.ok(refuses(item, { M: '2,0101 ; 1' }) && refuses(item, { M: '2,008 ; 1,008' }));
});

// ---- known false accepts
const vec = (a, b) => [b[0] - a[0], b[1] - a[1]];
const plus = (p, v, k = 1) => [p[0] + k * v[0], p[1] + k * v[1]];
const at = (C, given, params, ask, answer) => C.verify(given, params, Object.fromEntries(ask.map((k) => [k, answer[k]])), TOL).ok;
test('traps: midpoint answered as A, as B, or as another point of the perpendicular bisector', () => {
  const C = CONSTRUCTIONS.midpoint;
  for (const { given, g } of configs('midpoint', 60, 2)) {
    const M = C.solve(given).M, u = vec(g.A, g.B), n = [-u[1] / Math.hypot(...u), u[0] / Math.hypot(...u)];
    for (const bad of [g.A, g.B, plus(M, n, 0.5), plus(M, n, -3)]) assert.ok(!C.verify(given, null, { M: bad }, TOL).ok, JSON.stringify(bad));
    const r = C.verify(given, null, { M: g.A }, TOL);
    assert.ok(r.reasons.some((x) => /point A/.test(x.en)));
  }
});
test('traps: circumcentre answered as the centroid, orthocentre as the circumcentre, G and H swapped', () => {
  const O = CONSTRUCTIONS.circumcentre, GH = CONSTRUCTIONS['centroid-orthocentre'];
  let seen = 0;
  for (const { given, g } of configs('centroid-orthocentre', 100, 3)) {
    const G = [(g.A[0] + g.B[0] + g.C[0]) / 3, (g.A[1] + g.B[1] + g.C[1]) / 3], o = O.solve(given).O, s = GH.solve(given);
    assert.ok(!O.verify(given, null, { O: G }, TOL).ok); seen++;
    assert.match(O.verify(given, null, { O: G }, TOL).reasons.map((x) => x.en).join(' '), /centroid/);
    assert.ok(!GH.verify(given, null, { H: o }, TOL).ok);
    assert.ok(!GH.verify(given, null, { G: s.H, H: s.G }, TOL).ok);
    assert.match(GH.verify(given, null, { G: s.H, H: s.G }, TOL).reasons.map((x) => x.en).join(' '), /swapped/);
    assert.ok(!GH.verify(given, null, { G: s.G, H: s.G }, TOL).ok, 'centroid in the orthocentre slot');
    const item = constructItem('centroid-orthocentre', given);
    assert.ok(refuses(item, { G: typed(s.H), H: typed(s.G) }));
    assert.ok(accepts(item, { G: typed(s.G), H: typed(s.H) }));
  }
  assert.ok(seen > 0);
});
test('traps: reflection answered as the foot, or as A itself; foot answered as A or P', () => {
  const S = CONSTRUCTIONS.reflection, F = CONSTRUCTIONS.foot;
  for (const { given, g } of configs('reflection', 80, 4)) {
    const H = F.solve(given).H;
    assert.ok(!S.verify(given, null, { B: H }, TOL).ok);
    assert.match(S.verify(given, null, { B: H }, TOL).reasons.map((x) => x.en).join(' '), /foot/);
    assert.ok(!S.verify(given, null, { B: g.A }, TOL).ok);
    assert.ok(!F.verify(given, null, { H: g.A }, TOL).ok);
    if (d2(H, g.P) > TOL) assert.ok(!F.verify(given, null, { H: g.P }, TOL).ok);
  }
});
test('traps: tangent points given twice, the centre or A, the diametral points', () => {
  const T = CONSTRUCTIONS['tangent-points'];
  for (const { given, params, g } of configs('tangent-points', 80, 5)) {
    const s = T.solve(given, params), r = num(params.r), u = vec(g.O, g.A), D = Math.hypot(...u);
    assert.ok(!T.verify(given, params, { T: s.T, U: s.T }, TOL).ok);
    assert.match(T.verify(given, params, { T: s.T, U: s.T }, TOL).reasons.map((x) => x.en).join(' '), /same point twice/);
    assert.ok(!T.verify(given, params, { T: s.T }, TOL).ok, 'one point only');
    const n = [-u[1] / D, u[0] / D];
    if (r * r / D > 2 * TOL) assert.ok(!T.verify(given, params, { T: plus(g.O, n, r), U: plus(g.O, n, -r) }, TOL).ok, 'ends of the diameter perpendicular to OA');
    assert.ok(T.verify(given, params, { T: s.U, U: s.T }, TOL).ok, 'either order');
    const item = constructItem('tangent-points', given, { params });
    assert.ok(accepts(item, { T: typed(s.U), U: typed(s.T, true) }) && accepts(item, { T: typed(s.T), U: typed(s.U) }));
    assert.ok(refuses(item, { T: typed(s.T), U: typed(s.T) }));
  }
});
test('traps: rotation by the opposite angle, homothety with ratio 1/k or -k, parallelogram in another order', () => {
  const R90 = CONSTRUCTIONS['rotation-90'], ROT = CONSTRUCTIONS.rotation, HOM = CONSTRUCTIONS.homothety, PAR = CONSTRUCTIONS.parallelogram;
  for (const { given, g } of configs('rotation-90', 60, 6)) {
    const minus = [g.O[0] + (g.A[1] - g.O[1]), g.O[1] - (g.A[0] - g.O[0])];
    assert.ok(!R90.verify(given, null, { B: minus }, TOL).ok);
    assert.match(R90.verify(given, null, { B: minus }, TOL).reasons.map((x) => x.en).join(' '), /other way/);
  }
  for (const { given, params } of configs('rotation', 80, 7)) {
    if (Math.abs(params.angle) === 180) continue;
    const back = ROT.solve(given, { angle: -params.angle }).B;
    assert.ok(!ROT.verify(given, params, { B: back }, TOL).ok);
  }
  for (const { given, params } of configs('homothety', 80, 8)) {
    const k = frac(params.k);
    if (Math.abs(k) !== 1) assert.ok(!HOM.verify(given, params, { B: HOM.solve(given, { k: 1 / k }).B }, TOL).ok, '1/k');
    assert.ok(!HOM.verify(given, params, { B: HOM.solve(given, { k: -k }).B }, TOL).ok, '-k');
  }
  for (const { given, g } of configs('parallelogram', 60, 9)) {
    for (const bad of [plus(vec(g.C, g.A), g.B), plus(vec(g.A, g.C), g.B), g.B]) assert.ok(!PAR.verify(given, null, { D: bad }, TOL).ok);
  }
});
test('traps: incentre answered as the centroid or the circumcentre, open bisector point answered as the midpoint', () => {
  const IN = CONSTRUCTIONS.incentre, BP = CONSTRUCTIONS['bisector-point'];
  for (const { given, g } of configs('incentre', 80, 10)) {
    const I0 = IN.solve(given).I, G = [(g.A[0] + g.B[0] + g.C[0]) / 3, (g.A[1] + g.B[1] + g.C[1]) / 3], O = CONSTRUCTIONS.circumcentre.solve(given).O;
    for (const bad of [G, O]) if (d2(bad, I0) > TOL) assert.ok(!IN.verify(given, null, { I: bad }, TOL).ok);
  }
  for (const { given, params, g } of configs('bisector-point', 80, 11)) {
    const m = [(g.A[0] + g.B[0]) / 2, (g.A[1] + g.B[1]) / 2], u = vec(g.A, g.B), L = Math.hypot(...u), d = num(params.d);
    assert.ok(!BP.verify(given, params, { M: m }, TOL).ok);
    assert.ok(!BP.verify(given, params, { M: plus(m, u, d / L) }, TOL).ok, 'along (AB) instead of across');
    const [p1, p2] = BP.solveAll(given, params).map((s) => s.M);
    assert.ok(BP.verify(given, params, { M: p1 }, TOL).ok && BP.verify(given, params, { M: p2 }, TOL).ok, 'both answers accepted');
  }
});

test('degenerate configurations are rejected by validateItem', () => {
  const bad = [
    ['midpoint', { A: [1, 1], B: [1, 1] }],
    ['midpoint', { A: [1, 1], B: [1.2, 1.1] }],
    ['midpoint', { A: [60, 1], B: [1, 1] }],
    ['midpoint', { A: ['1,2345', 1], B: [3, 1] }],
    ['midpoint', { A: [1, 'x'], B: [3, 1] }],
    ['midpoint', { A: [1, 2] }],
    ['parallelogram', { A: [0, 0], B: [1, 1], C: [2, 2] }],
    ['circumcentre', { A: [0, 0], B: [10, 0], C: [5, 0.3] }],
    ['circumcentre', { A: [0, 0], B: [10, 0], C: [20, 1] }],
    ['incentre', { A: [0, 0], B: [0, 0], C: [3, 4] }],
    ['centroid-orthocentre', { A: [0, 0], B: [4, 0], C: [2, '3.464'] }],
    ['centroid-orthocentre', { A: [0, 0], B: [4, 0], C: [0, 3] }],
    ['foot', { A: [1, 1], P: [0, 0], Q: [2, 2] }],
    ['foot', { A: [1, 5], P: [2, 2], Q: [2, 2] }],
    ['reflection', { A: [3, 3.2], P: [0, 0], Q: [5, 5] }],
  ].map(([id, given]) => constructItem(id, given));
  const withParams = [
    ['bisector-point', { A: [0, 0], B: [4, 0] }, { d: 0 }],
    ['bisector-point', { A: [0, 0], B: [4, 0] }, { d: '0,1' }],
    ['bisector-point', { A: [0, 0], B: [4, 0] }, {}],
    ['tangent-points', { O: [0, 0], A: [2, 0] }, { r: 3 }],
    ['tangent-points', { O: [0, 0], A: [3.2, 0] }, { r: 3 }],
    ['tangent-points', { O: [0, 0], A: [5, 0] }, { r: -1 }],
    ['rotation', { O: [0, 0], A: [4, 0] }, { angle: 20 }],
    ['rotation', { O: [0, 0], A: [4, 0] }, { angle: 360 }],
    ['rotation', { O: [0, 0], A: [4, 0] }, { angle: 0 }],
    ['rotation', { O: [0, 0], A: [1, 0] }, { angle: 15 }],
    ['rotation-90', { O: [1, 1], A: [1, 1] }, undefined],
    ['homothety', { O: [0, 0], A: [3, 1] }, { k: 1 }],
    ['homothety', { O: [0, 0], A: [3, 1] }, { k: 0 }],
    ['homothety', { O: [0, 0], A: [3, 1] }, { k: '1/0' }],
    ['homothety', { O: [0, 0], A: [3, 1] }, { k: 100 }],
  ].map(([id, given, params]) => constructItem(id, given, { params }));
  for (const item of [...bad, ...withParams]) assert.ok(validateItem(item).length > 0, `${item.construct} ${JSON.stringify(item.given)} ${JSON.stringify(item.params)}`);
  for (const item of [...bad, ...withParams].slice(0, 3)) assert.ok(CONSTRUCTIONS[item.construct].degenerate(item.given, item.params).fr);
});
test('schema: unknown construction, bad asks, bad tolerance', () => {
  const ok = constructItem('centroid-orthocentre', { A: [0, 0], B: [6, 0], C: [1, 4] });
  assert.deepEqual(validateItem(ok), []);
  for (const change of [{ construct: 'nope' }, { ask: ['Z'] }, { ask: [] }, { ask: ['G', 'G'] }, { tol: '0' }, { tol: '-0.01' }, { tol: '1/3' }, { tol: '0.5' }, { tol: 'abc' }, { given: null }])
    assert.ok(validateItem({ ...ok, ...change }).length > 0, JSON.stringify(change));
  const tan = constructItem('tangent-points', { O: [0, 0], A: [5, 0] }, { params: { r: 3 } });
  assert.ok(validateItem({ ...tan, ask: ['T'] }).length > 0, 'an unordered construction asks all its points');
  assert.deepEqual(validateItem({ ...ok, ask: ['H'] }), []);
  assert.deepEqual(validateItem({ ...ok, tol: 0.05 }), []);
});

test('reading the answer: forms, decimal comma, fractions, minus signs, the label', () => {
  const item = constructItem('midpoint', { A: [1, 2], B: ['4,5', -3] });   // M = (2,75 ; -0,5)
  for (const g of ['2,75 ; -0,5', '2.75;-0.5', '(2,75 ; -0,5)', '( 11/4 ; -1/2 )', '11/4;−1/2', 'M = (2,75 ; -0,5)', 'M(2,75 ; -0,5)', 'M = 2,75 ; -0,5', '2,745 ; – 0,5', { M: '2,75 ; -0,5' }, ['2,75 ; -0,5']])
    assert.ok(accepts(item, g), JSON.stringify(g));
  assert.ok(accepts(item, '2.75 ; -0.5') && grade(item, '2.75 ; -0.5', 'en').ok);
  assert.equal(grade(item, '2,75 ; -0,5').answerText, 'M = (2,75 ; −0,5)');
  assert.equal(grade(item, '', 'en').answerText, 'M = (2.75 ; −0.5)');
});
test('unreadable or incomplete answers are not an attempt, with a clear message in both languages', () => {
  const item = constructItem('midpoint', { A: [1, 2], B: ['4,5', -3] });
  const bad = ['', '   ', 'abc', '2,75', '2,75 ; ', ' ; -0,5', '2,75 ; -0,5 ; 1', '2,75, -0,5', '(2,75 ; -0,5', '2,75 ; -0,5)', 'inf ; 2', '∞ ; 2', '1/0 ; 2', 'NaN ; 1',
    '1e999 ; 2', '10000000 ; 2', '2,7,5 ; 1', 'N = (2,75 ; -0,5)', { M: '' }, {}, null, undefined, { M: '2,75 ; -0,5', Z: '1 ; 1' }];
  for (const g of bad) for (const lang of ['fr', 'en']) {
    const r = grade(item, g, lang);
    assert.equal(r.ok, false, JSON.stringify(g)); assert.equal(r.counts, false, JSON.stringify(g)); assert.ok(r.error && r.answerText, JSON.stringify(g));
    assert.ok(!/[–—]/.test(r.error));
  }
  assert.match(grade(item, 'abc', 'en').error, /semicolon/);
  const two = constructItem('centroid-orthocentre', { A: [0, 0], B: [6, 0], C: [1, 4] });
  const r = grade(two, { G: '7/3 ; 4/3' });
  assert.equal(r.counts, false); assert.match(r.error, /H/);
  assert.equal(grade(two, '7/3 ; 4/3').counts, false, 'one string for two points');
  assert.ok(accepts(two, { G: '7/3 ; 4/3', H: '1 ; 1,25' }) && accepts(two, ['2,333 ; 1,333', '1 ; 5/4']));
});
test('a refused answer carries reasons from the defining properties, in the language asked', () => {
  const item = constructItem('foot', { A: [2, 5], P: [-1, 0], Q: [5, 2] });   // H = (3,2 ; 1,4)
  const fr = grade(item, '3,2 ; 2', 'fr'), en = grade(item, '3,2 ; 2', 'en');
  assert.equal(fr.ok, false); assert.equal(fr.counts, true);
  assert.match(fr.note, /n'est pas sur la droite \(PQ\)/); assert.match(en.note, /not on the line \(PQ\)/);
  const rot = constructItem('rotation-90', { O: [1, 1], A: [4, 2] });   // B = (0 ; 4); clockwise gives (2 ; -2)
  assert.match(grade(rot, '2 ; -2').note, /autre sens/);
  const hom = constructItem('homothety', { O: [1, 2], A: [3, -2] }, { params: { k: '-3/2' } });   // 1/k = -2/3: (-1/3 ; 14/3)
  assert.match(grade(hom, '-1/3 ; 14/3', 'en').note, /1\/k/);
});

test('generated samples: at least 12, every construction, valid and self-sufficient in both languages', () => {
  const S = constructSamples();
  assert.ok(S.length >= 12);
  assert.deepEqual([...new Set(S.map((s) => s.construct))].sort(), CONSTRUCTION_IDS.slice().sort());
  assert.equal(new Set(S.map((s) => s.id)).size, S.length);
  for (const item of S) {
    assert.deepEqual(validateItem(item), [], item.id);
    assert.deepEqual(clarityIssues(item), [], item.id);
    const C = CONSTRUCTIONS[item.construct];
    for (const lang of ['fr', 'en']) {
      const stem = tx(item.stem, lang);
      for (const t of [stem, tx(item.format, lang), tx(item.expl, lang), ...item.data.map((d) => tx(d, lang))]) assert.ok(!/[–—]/.test(t), `${item.id} dash`);
      assert.match(stem, lang === 'fr' ? /repère orthonormé/ : /orthonormal frame/);
      assert.match(stem, lang === 'fr' ? /sous la forme x ; y, à 0,01 près/ : /as x ; y, within 0\.01/);
      for (const k of C.given) assert.ok(stem.includes(`${k}(`), `${item.id} names ${k}`);
      for (const v of Object.values(item.params || {})) assert.ok(stem.includes(String(v).replace('.', lang === 'fr' ? ',' : '.')), `${item.id} param ${v}`);
      for (const k of item.ask) assert.ok(stem.includes(k));
    }
    const sol = C.solve(item.given, item.params);
    assert.ok(accepts(item, answerOf(sol, item.ask, true)), item.id);
    for (const s of THIRD[item.construct](floats(item.given), item.params || {})) assert.ok(accepts(item, answerOf(s, item.ask, false)), `${item.id} third method`);
  }
  // known exact values
  const by = (id) => grade(S.find((s) => s.id === id), '', 'fr').answerText;
  assert.equal(by('construct-demo-circumcentre'), 'O = (3 ; 1,375)');
  assert.equal(by('construct-demo-tangent-points'), 'T = (1,8 ; 2,4) et U = (1,8 ; −2,4) (dans n’importe quel ordre)');
  assert.equal(by('construct-demo-incentre'), 'I = (1 ; 1)');
  assert.equal(by('construct-demo-bisector-point'), 'M = (0 ; 3,5) ou M = (0 ; −1,5)');
  assert.match(by('construct-demo-rotation'), /^B ≈ \(2,8284 ; 2,8284\)$/);
});
test('clarity rubric for constructions: tolerance, frame, every coordinate and parameter told', () => {
  const item = constructItem('homothety', { O: [1, 2], A: ['3.25', -2] }, { params: { k: '-3/2' } });
  assert.deepEqual(clarityIssues(item), []);
  const drop = (re, by = '') => ({ ...item, stem: { fr: item.stem.fr.replace(re, by), en: item.stem.en.replace(re, by) }, data: [] });
  const noTol = { ...drop(/, à 0,01 près|, within 0\.01/), format: { fr: 'Écris chaque point sous la forme x ; y.', en: 'Write each point as x ; y.' } };
  assert.ok(clarityIssues(noTol).includes('tolerance-not-told'));
  assert.ok(!clarityIssues({ ...noTol, format: item.format }).includes('tolerance-not-told'), 'told in the format line is enough');
  assert.ok(clarityIssues(drop(/repère orthonormé|orthonormal frame/, 'plan')).includes('frame-not-named'));
  assert.ok(clarityIssues(drop(/3,25|3\.25/, '3')).includes('data-not-told'));
  assert.ok(clarityIssues(drop(/A\(3[.,]25 ; -2\)/, 'A(3,25 ; 2)')).includes('data-not-told'), 'the minus sign is part of the datum');
  assert.ok(clarityIssues(drop(/-3\/2/, '3/2')).includes('param-not-told') || clarityIssues(drop(/-3\/2/, '3/2')).includes('data-not-told'));
  assert.deepEqual(clarityIssues({ ...item, data: [] }), [], 'the stem alone states every datum');
  assert.ok(clarityIssues({ ...item, stem: { fr: item.stem.fr + ' —', en: item.stem.en } }).includes('dash'));
  assert.ok(clarityIssues({ ...item, format: '' }).includes('no-format'));
});
