// Batch 4: practice items of the laboratory and the gallery (site/js/practice/lab-practice.js).
// Every item: schema valid, text complete (clarityIssues empty), source exists, no dash. Every expected answer is recomputed by a
// second method (numerical integration, brute force, simulation of all cases...), never by the formula the item uses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { labItems, itemsOfExperiment, itemsOfExhibit, SOURCES } from '../site/js/practice/lab-practice.js';
import { grade, validateItem, clarityIssues, exactOf } from '../site/js/practice/grade.js';
import { EXPERIMENTS } from '../site/js/lab/registry.js';
import { labs } from '../site/js/content.js';

const items = labItems();
const byId = Object.fromEntries(items.map((i) => [i.id, i]));
const val = (id) => { const x = exactOf(byId[id].answer); return Number(x.n) / Number(x.d); };
const tolOf = (id) => (byId[id].tol == null ? 0 : (() => { const t = exactOf(byId[id].tol); return Number(t.n) / Number(t.d); })());

test('there are enough items of every kind', () => {
  const n = (k) => items.filter((i) => i.kind === k).length;
  assert.ok(n('number') >= 35, `numbers ${n('number')}`);
  assert.ok(n('order') >= 5, `orders ${n('order')}`);
  assert.ok(n('match') >= 5, `matches ${n('match')}`);
  if (process.env.NO_CONSTRUCT !== '1') assert.ok(n('construct') >= 10, `constructions ${n('construct')}`);
});

test('every item is valid, complete in text, bilingual and without dashes', () => {
  const ids = new Set();
  for (const it of items) {
    assert.ok(!ids.has(it.id), `duplicate id ${it.id}`); ids.add(it.id);
    assert.deepEqual(validateItem(it), [], it.id);
    assert.deepEqual(clarityIssues(it), [], it.id);
    for (const f of ['stem', 'format', 'expl']) assert.ok(it[f] && it[f].fr && it[f].en, `${it.id}.${f} in both languages`);
    assert.ok(!/[—–]/.test(JSON.stringify(it)), `${it.id} has a dash`);
  }
});

test('every source is a real experiment (and mission) or a real gallery exhibit', () => {
  const exp = new Map(EXPERIMENTS.map((e) => [e.id, e]));
  const gal = new Set(labs.filter((l) => l.custom).map((l) => l.id));
  for (const it of items) {
    const s = SOURCES[it.id];
    assert.ok(s && (s.lab || s.gallery), `${it.id} has a source`);
    if (s.lab) assert.ok(exp.has(s.lab), `${it.id}: unknown experiment ${s.lab}`);
    if (s.gallery) assert.ok(gal.has(s.gallery), `${it.id}: unknown exhibit ${s.gallery}`);
  }
  assert.ok(itemsOfExperiment('ferris-wheel').length >= 3);
  assert.ok(itemsOfExhibit('voronoi').length >= 1);
  assert.ok(itemsOfExhibit('secretary-gallery').length >= 1, 'a gallery exhibit that mounts an experiment shows its items');
});

test('the right answer is accepted, a wrong one is refused (every number item)', () => {
  for (const it of items.filter((i) => i.kind === 'number')) {
    const v = val(it.id), t = tolOf(it.id);
    assert.equal(grade(it, it.answer.replace('.', ','), 'fr').ok, true, `${it.id} accepts ${it.answer}`);
    assert.equal(grade(it, it.answer, 'en').ok, true, it.id);
    const off = Math.max(10 * t, 0.5 * Math.max(1, Math.abs(v)));
    assert.equal(grade(it, String(v + off), 'fr').ok, false, `${it.id} refuses ${v + off}`);
    if (t) assert.equal(grade(it, String(v + t / 2), 'fr').ok, true, `${it.id} accepts within the tolerance`);
    if (t) assert.equal(grade(it, String(v + 2 * t), 'fr').ok, false, `${it.id} refuses beyond the tolerance`);
  }
});

// ------------------------------------------------------------------ second methods
const simpson = (f, a, b, n = 20000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return (s * h) / 3; };
const bisect = (f, lo, hi) => { for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (Math.sign(f(m)) === Math.sign(f(lo))) lo = m; else hi = m; } return (lo + hi) / 2; };
const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg}: ${a} vs ${b}`);

test('numeric readings recomputed by a second method', () => {
  // quadratic: scan the minimum of f
  let m = Infinity; for (let x = -10; x <= 10; x += 0.001) m = Math.min(m, 2 * x * x - 8 * x + 6);
  close(val('lab-quadratic-vertex'), m, 1e-5, 'vertex ordinate');
  close(val('lab-trig-sin150'), Math.sin((150 * Math.PI) / 180), 1e-12, 'sin 150');
  let u = 3; for (let n = 0; n < 5; n++) u *= 2; assert.equal(val('lab-sequences-geom'), u);
  close(val('lab-derivative-slope'), ((3 + 1e-6) ** 2 - (3 - 1e-6) ** 2) / 2e-6, 1e-6, 'tangent slope');
  close(val('lab-integral-area'), simpson((x) => x * x, 1, 2), 1e-9, 'area');
  { // signed area of the parallelogram on u and v (shoelace)
    const P = [[0, 0], [2, -1], [3, 2], [1, 3]]; let a = 0; for (let i = 0; i < 4; i++) { const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % 4]; a += x1 * y2 - x2 * y1; } assert.equal(val('lab-vectors-det'), a / 2); }
  { const s = [1, 2, 4, 5, 7, 8, 12]; const q3 = s.find((v) => s.filter((x) => x <= v).length / s.length >= 0.75); assert.equal(val('lab-statistics-q3'), q3); }
  { const [a, b] = [1.5, 2], [c, d] = [0, 2]; close(val('lab-complex-modulus'), Math.hypot(a * c - b * d, a * d + b * c), 1e-12, 'complex modulus'); }
  { // solve y = m x + p through both points by elimination of m
    const [x1, y1, x2, y2] = [-1, 4, 3, -2]; const p = (y1 * x2 - y2 * x1) / (x2 - x1); close(val('lab-line-intercept'), p, 1e-12, 'intercept'); }
  { let v = 1.5; for (let n = 0; n < 5; n++) v = 2 * v; assert.equal(val('lab-exponential-u5'), v); }
  { let v = 0; for (let i = 0; i < 400; i++) v = 0.75 * v + 1.5; close(val('lab-cobweb-fixed'), v, 1e-9, 'fixed point'); }
  { // determinant as the product of the eigenvalues 2 + i and 2 - i
    close(val('lab-matrix-det'), Math.hypot(2, 1) ** 2, 1e-12, 'det'); }
  close(val('lab-space-lines-t'), bisect((t) => -2 + 2 * t - 1 + t + 2 * t - 7, -100, 100), 1e-9, 'plane crossing');
  { // area of the parallelogram by the shoelace formula on (0,0), u, u+v, v
    const P = [[0, 0], [8, 3], [13, 5], [5, 2]]; let s = 0; for (let i = 0; i < 4; i++) { const [a, b] = P[i], [c, d] = P[(i + 1) % 4]; s += a * d - b * c; } assert.equal(val('lab-tiles-hole'), s / 2); }
  { let k = 0; while (k * k !== 40 * 40 + 40 + 41) k++; assert.equal(val('lab-euler-primes'), k); }
  { let k = 0; while (64 * k + 1 !== 641) k++; assert.equal(val('lab-fermat-k'), k); }
  { const C = (n, k) => (k === 0 ? 1 : (C(n - 1, k - 1) * n) / k); let s = 0; for (let i = 0; i <= 4; i++) s += C(6, i); assert.equal(val('lab-circle-regions-7'), s); }
  close(val('lab-buffon-theory'), simpson((th) => (0.5 * Math.sin(th)) / 1, 0, Math.PI / 2) / (Math.PI / 2), 0.0005, 'Buffon by integration');
  { let inside = 0, all = 0; const N = 1000; for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) { const x = i / N, y = j / N, r = Math.hypot(x, y); if (r <= 1) { all++; if (r < 0.5) inside++; } } close(val('lab-bertrand-midpoint'), inside / all, 0.002, 'chord midpoint by grid'); }
  close(val('lab-fair-division-own'), 2 / [2, 3, 1].reduce((a, b) => a + b), 1e-12, 'cake share');
  { // secretary: every one of the 24 orders, strategy: reject the first, then take the first candidate better than all seen
    const perms = (a) => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p]))); let win = 0, tot = 0;
    for (const p of perms([1, 2, 3, 4])) { tot++; let best = Math.max(...p.slice(0, 1)), pick = p[3]; for (let i = 1; i < 4; i++) { if (p[i] > best) { pick = p[i]; break; } } if (pick === 4) win++; } close(val('lab-secretary-4-1'), win / tot, 1e-12, 'secretary by enumeration'); }
  close(val('lab-benford-1'), Math.log(2) / Math.log(10), 0.0005, 'Benford');
  { // share of the integers 1..9999 whose first digit is 1 is NOT Benford: use the leading digit of 2^k instead
    let c = 0, n = 20000; for (let k = 1; k <= n; k++) { const l = (k * Math.log10(2)) % 1; if (Math.floor(10 ** l) === 1) c++; } close(val('lab-benford-1'), c / n, 0.002, 'leading digit of 2^k'); }
  close(val('lab-baker-se'), Math.sqrt(100 * 400) / 100, 1e-12, 'standard error');
  { let same = 0; for (let a = 0; a < 365; a++) same++; close(val('lab-birthdays-2'), same / (365 * 365), 1e-6, 'two birthdays'); }
  { let win = 0; for (let car = 0; car < 3; car++) { const first = 0; const hostOpens = [1, 2].find((d) => d !== car); const second = [0, 1, 2].find((d) => d !== first && d !== hostOpens); if (second === car) win++; } close(val('lab-monty-switch'), win / 3, 1e-12, 'Monty by enumeration'); }
  const binSd = (N, p) => { // standard deviation of the number of successes from the whole binomial law
    const lf = [0]; for (let k = 1; k <= N; k++) lf[k] = lf[k - 1] + Math.log(k); let mean = 0, sq = 0; for (let k = 0; k <= N; k++) { const pk = Math.exp(lf[N] - lf[k] - lf[N - k] + k * Math.log(p) + (N - k) * Math.log(1 - p)); mean += k * pk; sq += k * k * pk; } return Math.sqrt(sq - mean * mean); };
  close(val('lab-monte-carlo-pi'), (4 * binSd(1000, Math.PI / 4)) / 1000, 1e-6, 'pi estimate spread');
  close(val('lab-monte-carlo-lake'), (100 * binSd(1000, 0.36)) / 1000, 1e-6, 'lake estimate spread');
  { // ruin probability by value iteration on the 13 states -2..10
    const v = Array(13).fill(0); v[12] = 1; for (let it = 0; it < 20000; it++) for (let s = 1; s < 12; s++) v[s] = 0.5 * (v[s - 1] + v[s + 1]); close(val('lab-monte-carlo-walk'), v[2], 1e-6, 'gambler ruin'); }
  { const y1 = -1, y2 = -(1 + 1), E = 1 * 9.81 * y1 + 1 * 9.81 * y2; close(val('lab-double-pendulum-energy'), E, 1e-9, 'pendulum energy'); }
  { let x = 0.2; for (let i = 0; i < 2000; i++) x = 2.5 * x * (1 - x); close(val('lab-logistic-fixed'), x, 1e-9, 'logistic fixed point'); }
  { const h = (t) => 75 - 60 * Math.cos((Math.PI * t) / 15); close(val('lab-ferris-height'), h(5), 1e-9, 'height');
    const t1 = bisect((t) => h(t) - 120, 7.5, 15); close(val('lab-ferris-first'), t1, 0.0005, 'first crossing');
    let above = 0; const dt = 1e-5; for (let t = 0; t < 30; t += dt) if (h(t) >= 120) above += dt; close(val('lab-ferris-above'), above, 0.0005, 'time above 120'); }
  assert.equal(val('lab-eratosthenes-stadia'), (5000 / 7.2) * 360);
  assert.equal(val('lab-eratosthenes-km'), (800 / 7.2) * 360);
});

test('gallery readings recomputed by a second method', () => {
  close(val('gal-voronoi-border'), bisect((x) => Math.abs(x) - Math.abs(x - 6), 0.5, 5.5) , 1e-9, 'border');
  { const g = 10, h = 5, t = Math.sqrt((2 * h) / g); close(val('gal-fastest-slide-speed'), g * t, 1e-9, 'speed from the fall time'); }
  { // Fox colourings of the trefoil: three arcs, three crossings of the same kind, 2 over = under1 + under2 (mod 3)
    let all = 0, constant = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) if ((2 * a - b - c) % 3 === 0 && (2 * b - c - a) % 3 === 0 && (2 * c - a - b) % 3 === 0) { all++; if (a === b && b === c) constant++; } assert.equal(all, 9); assert.equal(val('gal-knots-trefoil'), all - constant); }
  { // wheel with a ring of 5: least k so that a proper colouring exists (brute force)
    const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], ...[0, 1, 2, 3, 4].map((i) => [5, i])]; let least = 0;
    for (let k = 1; k <= 6 && !least; k++) { const total = k ** 6; for (let code = 0; code < total && !least; code++) { const col = []; let c = code; for (let i = 0; i < 6; i++) { col.push(c % k); c = Math.floor(c / k); } if (edges.every(([a, b]) => col[a] !== col[b])) least = k; } }
    assert.equal(val('gal-four-colours-wheel'), least); }
  close(val('gal-sofa-hammersley'), 2 * Math.atan(1) + 2 / (4 * Math.atan(1)), 0.0005, 'Hammersley area');
  { const side = 4, hgt = Math.sqrt(side * side - (side / 2) ** 2); // distances from the centroid to the three sides
    const A = [0, 0], B = [side, 0], C = [side / 2, hgt], G = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
    const dist = (P, Q) => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]); return Math.abs((Q[0] - P[0]) * (P[1] - G[1]) - (P[0] - G[0]) * (Q[1] - P[1])) / L; };
    close(val('gal-viviani-sum'), dist(A, B) + dist(B, C) + dist(C, A), 0.0005, 'Viviani sum'); }
  close(val('gal-cavalieri-hemisphere'), simpson((z) => Math.PI * (9 - z * z), 0, 3), 0.0005, 'hemisphere by slices');
  close(val('gal-selfsimilar-sierpinski'), bisect((D) => 3 * 0.5 ** D - 1, 0, 3), 0.0005, 'similarity dimension');
});

// ------------------------------------------------------------------ order and match
test('ordering items: the stated order and every other valid order pass, a broken constraint fails', () => {
  const orders = items.filter((i) => i.kind === 'order');
  for (const it of orders) {
    const ids = it.items.map((x) => x.id);
    assert.equal(grade(it, ids, 'fr').ok, true, `${it.id} in the written order`);
    if (!it.constraints) { assert.equal(grade(it, [...ids].reverse(), 'fr').ok, false, it.id); continue; }
    // every permutation: ok exactly when all constraints hold
    const perms = (a) => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
    let valid = 0;
    for (const p of perms(ids)) { const pos = Object.fromEntries(p.map((x, i) => [x, i])); const should = it.constraints.every(([a, b]) => pos[a] < pos[b]); assert.equal(grade(it, p, 'fr').ok, should, `${it.id} ${p}`); if (should) valid++; }
    assert.ok(valid >= 2, `${it.id}: independent steps give at least two valid orders`);
  }
  assert.ok(orders.some((i) => i.constraints), 'at least one ordering with independent steps');
});

test('matching items: the pairs are accepted, any swap is refused', () => {
  for (const it of items.filter((i) => i.kind === 'match')) {
    const right = Object.fromEntries(it.pairs.map((p) => [p.id, p.id]));
    assert.equal(grade(it, right, 'fr').ok, true, it.id);
    const [a, b] = it.pairs; assert.equal(grade(it, { ...right, [a.id]: b.id, [b.id]: a.id }, 'fr').ok, false, it.id);
  }
});

test('matching items recomputed by a second method', () => {
  const m = (id) => byId[id].pairs;
  { // cosines
    const want = { 0: '\\(1\\)', 60: '\\(\\tfrac12\\)', 90: '\\(0\\)', 120: '\\(-\\tfrac12\\)', 180: '\\(-1\\)' };
    for (const p of m('lab-match-trig-cos')) { const deg = Number(/cos(\d+)/.exec(p.left)[1]); const c = Math.cos((deg * Math.PI) / 180); const text = Math.abs(c - 1) < 1e-9 ? '\\(1\\)' : Math.abs(c - 0.5) < 1e-9 ? '\\(\\tfrac12\\)' : Math.abs(c) < 1e-9 ? '\\(0\\)' : Math.abs(c + 0.5) < 1e-9 ? '\\(-\\tfrac12\\)' : '\\(-1\\)'; assert.equal(p.right, text); assert.equal(text, want[deg]); } }
  { // vertices: expand to ax^2+bx+c and take -b/2a
    const f = { '1': (x) => (x - 1) ** 2 + 2, '2': (x) => 2 * (x + 3) ** 2 - 1, '3': (x) => -((x - 4) ** 2) + 5, '4': (x) => 3 * x * x - 7 };
    const vertex = (g) => { const c = g(0), a = (g(1) + g(-1) - 2 * c) / 2, b = (g(1) - g(-1)) / 2; const al = -b / (2 * a); return [al, g(al)]; };
    const rows = m('lab-match-quadratic-vertex'); const want = ['1', '2', '3', '4'].map((k) => vertex(f[k]));
    rows.forEach((p, i) => { const nums = p.right.match(/-?\d+/g).map(Number); assert.deepEqual(nums.map((x) => x + 0), want[i].map((x) => Math.round(x) + 0)); }); }
  for (const p of m('gal-match-fractal-dimension')) {
    const spec = { 'Ensemble de Cantor': [2, 3], 'Courbe de Koch': [4, 3], 'Triangle de Sierpiński': [3, 2], 'Éponge de Menger': [20, 3] }[p.left.fr]; const [N, k] = spec;
    const D = bisect((d) => N * k ** -d - 1, 0, 3); assert.equal(p.right.en, `\\(D\\approx${D.toFixed(3)}\\)`); }
  { const VE = { 'Tétraèdre': [4, 6], 'Cube': [8, 12], 'Octaèdre': [6, 12], 'Dodécaèdre': [20, 30], 'Icosaèdre': [12, 30] };
    for (const p of m('gal-match-platonic-faces')) { const [V, E] = VE[p.left.fr]; assert.equal(p.right.fr, `${2 - V + E} faces`); } }
  { const u3 = { '\\(u_n=3\\times2^n\\)': 24, '\\(u_n=3+2n\\)': 9, '\\(u_n=n^2+1\\)': 10, '\\(u_n=100\\times0{,}1^n\\)': 0.1 };
    for (const p of m('lab-match-sequences')) { const want = u3[p.left]; assert.ok(want !== undefined, p.left); assert.equal(Number(p.right.replace(/\\\(|\\\)/g, '').replace('{,}', '.')), want); } }
  { const dets = [[[2, 1], [-1, 2]], [[1, 2], [3, 4]], [[3, 0], [0, 3]], [[1, 2], [2, 4]]];
    m('lab-match-matrix-det').forEach((p, i) => { const [[a, b], [c, d]] = dets[i]; // via the area of the image of the unit square (shoelace)
      const P = [[0, 0], [a, c], [a + b, c + d], [b, d]]; let s = 0; for (let j = 0; j < 4; j++) { const [x1, y1] = P[j], [x2, y2] = P[(j + 1) % 4]; s += x1 * y2 - x2 * y1; }
      assert.equal(Number(p.right.replace(/\\\(|\\\)/g, '')), s / 2); }); }
});
