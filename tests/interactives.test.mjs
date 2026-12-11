// The chapter workshops (site/js/interactives/): the pure maths of the similitudes and of the dihedral groups checked
// against independent computations, the number writing of the shared kit, every self-check answer recomputed, and the
// registry and the two chapter views that mount the workshops. Imports the dist/js copies (run make site first).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as K from '../dist/js/interactives/kit.js';
import * as S from '../dist/js/interactives/similitude-model.js';
import * as W from '../dist/js/interactives/similitudes.js';
import * as D from '../dist/js/interactives/dihedral-model.js';
import { QUESTIONS as DQ } from '../dist/js/interactives/dihedral.js';
import * as A from '../dist/js/interactives/affine-model.js';
import * as I from '../dist/js/interactives/isometries.js';
import * as BM from '../dist/js/interactives/bary-model.js';
import * as BW from '../dist/js/interactives/barycentres.js';
import * as EM from '../dist/js/interactives/exp-model.js';
import * as EW from '../dist/js/interactives/exp-log.js';
import { WORKSHOPS, workshopHosts } from '../dist/js/interactives/registry.js';

const close = (p, q, eps = 1e-9) => Math.hypot(p[0] - q[0], p[1] - q[1]) < eps;
// independent complex arithmetic (not the model's)
const C = {
  mul: ([a, b], [c, d]) => [a * c - b * d, a * d + b * c],
  conj: ([a, b]) => [a, -b],
  add: ([a, b], [c, d]) => [a + c, b + d],
};
const map = (f, z) => C.add(C.mul(f.a, f.conj ? C.conj(z) : z), f.b);
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return Math.round(((seed / 2147483647) * 12 - 6) * 4) / 4; };
const pt = () => [rnd(), rnd()];

test('kit: decimal comma, = only when exact, square roots, angles as multiples of π, parsing', () => {
  assert.equal(K.n(1.5), '1,5');
  assert.equal(K.n(-0.25), '−0,25');
  assert.equal(K.eqn(2 / 3), '≈ 0,67');
  assert.equal(K.eqn(0.5), '= 0,5');
  assert.equal(K.root(Math.SQRT2).text, '√2');
  assert.equal(K.root(Math.sqrt(8)).text, '2√2');
  assert.equal(K.root(2).text, '2');
  assert.equal(K.angle(45).text, 'π/4');
  assert.equal(K.angle(-90).text, '−π/2');
  assert.equal(K.angle(180).text, 'π');
  assert.equal(K.angle(270).text, '−π/2');
  assert.equal(K.angle(150).text, '5π/6');
  assert.equal(K.cx([1, -1]).text, '1 − i');
  assert.equal(K.cx([0, 1]).text, 'i');
  assert.equal(K.cx([0, -2]).text, '−2i');
  assert.equal(K.cx([-0.5, 0]).text, '−0,5');
  for (const [t, v] of [['2', 2], ['-0,5', -0.5], ['−3/4', -0.75], ['√2/2', Math.SQRT1_2], ['-2√2', -2 * Math.SQRT2], ['', 0]]) assert.ok(Math.abs(K.parseReal(t) - v) < 1e-12, t);
  for (const t of ['abc', '2+', '1/', '√']) assert.equal(K.parseReal(t), null, t);
});

test('similitudes: built from centre, ratio and angle; centre fixed, |a| = k, arg a = α (direct) or the axis (indirect)', () => {
  for (let i = 0; i < 60; i++) {
    const w = pt(), k = [0.25, 0.5, 1.5, 2, 3][i % 5], ang = -180 + 15 * (i % 24);
    const f = S.fromParts({ direct: true, centre: w, k, angle: ang });
    assert.ok(close(map(f, w), w));
    assert.ok(Math.abs(Math.hypot(...f.a) - k) < 1e-9);
    assert.ok(Math.abs(Math.cos((ang * Math.PI) / 180) * k - f.a[0]) < 1e-9 && Math.abs(Math.sin((ang * Math.PI) / 180) * k - f.a[1]) < 1e-9);
    // indirect: the centre is fixed, a point of the axis (D) is sent to ω + k (M − ω), one of (D′) to ω − k (M − ω)
    const theta = -75 + 15 * (i % 12), g = S.fromParts({ direct: false, centre: w, k, angle: theta }), u = [Math.cos((theta * Math.PI) / 180), Math.sin((theta * Math.PI) / 180)];
    assert.ok(close(map(g, w), w));
    const M = [w[0] + 2 * u[0], w[1] + 2 * u[1]], N = [w[0] - 2 * u[1], w[1] + 2 * u[0]];
    assert.ok(close(map(g, M), [w[0] + k * 2 * u[0], w[1] + k * 2 * u[1]]));
    assert.ok(close(map(g, N), [w[0] - k * (N[0] - w[0]), w[1] - k * (N[1] - w[1])]));
  }
});

test('similitudes: the one that sends A to A′ and B to B′, direct and indirect; inverse; composition', () => {
  for (let i = 0; i < 80; i++) {
    const A = pt(), B = pt(), A2 = pt(), B2 = pt();
    if (close(A, B) || close(A2, B2)) continue;
    for (const direct of [true, false]) {
      const f = S.fromTwoPoints(A, B, A2, B2, direct);
      assert.ok(close(map(f, A), A2) && close(map(f, B), B2));
      assert.equal(f.conj, !direct);
      const M = pt(); assert.ok(close(map(S.inverse(f), map(f, M)), M));
      const g = S.fromParts({ direct: i % 2 === 0, centre: pt(), k: 2, angle: 30 });
      assert.ok(close(map(S.compose(g, f), M), map(g, map(f, M))), 'g ∘ f applies f first');
      assert.equal(S.compose(g, f).conj, f.conj !== g.conj);
    }
  }
  assert.equal(S.fromTwoPoints([1, 1], [1, 1], [0, 0], [1, 0]), null);
});

test('similitudes: nature, centre, axes, analytic form, as in the course', () => {
  // the lesson example: z′ = 2z̄ + 3i has centre i, axis y = 1, and sends A(1 − i) to A′(2 + 5i)
  const ex = { a: [2, 0], b: [0, 3], conj: true }, d = S.describe(ex);
  assert.equal(d.kind, 'indirect');
  assert.ok(close(d.centre, [0, 1]));
  assert.equal(W.lineText(d.axis), 'y = 1');
  assert.equal(W.lineText(d.second), 'x = 0');
  assert.ok(close(map(ex, [1, -1]), [2, 5]));
  assert.equal(W.formula(ex), 'z′ = 2z̄ + 3i');
  assert.deepEqual(W.analyticText(ex), ['x′ = 2x', 'y′ = −2y + 3']);
  const cases = [
    [{ a: [1, 1], b: [1, -1], conj: false }, 'similitude', 'z′ = (1 + i)z + 1 − i', [1, 1]],
    [{ a: [0, 1], b: [0, 0], conj: false }, 'rotation', 'z′ = iz', [0, 0]],
    [{ a: [-2, 0], b: [3, 0], conj: false }, 'homothety', 'z′ = −2z + 3', [1, 0]],
    [{ a: [-1, 0], b: [2, 2], conj: false }, 'central', 'z′ = −z + 2 + 2i', [1, 1]],
    [{ a: [1, 0], b: [2, -1], conj: false }, 'translation', 'z′ = z + 2 − i', null],
    [{ a: [-1, 0], b: [2, 0], conj: true }, 'reflection', 'z′ = −z̄ + 2', null],
    [{ a: [0, 1], b: [0, 0], conj: true }, 'reflection', 'z′ = iz̄', null],
    [{ a: [1, 0], b: [2, 0], conj: true }, 'glide', 'z′ = z̄ + 2', null],
    [{ a: [1, 0], b: [0, 0], conj: false }, 'identity', 'z′ = z', null],
  ];
  for (const [f, kind, text, centre] of cases) {
    const e = S.describe(f);
    assert.equal(e.kind, kind, text);
    assert.equal(W.formula(f), text);
    if (centre) assert.ok(close(e.centre, centre), text); else assert.equal(e.centre, null, text);
  }
  assert.equal(W.lineText(S.describe({ a: [-1, 0], b: [2, 0], conj: true }).axis), 'x = 1');
  assert.equal(W.lineText(S.describe({ a: [0, 1], b: [0, 0], conj: true }).axis), 'y = x');
  // a reflection fixes every point of its axis; a glide moves every point by its vector along the axis' direction
  for (let i = 0; i < 40; i++) {
    const theta = -75 + 15 * (i % 12), w = pt(), refl = S.fromParts({ direct: false, centre: w, k: 1, angle: theta }), rd = S.describe(refl);
    assert.equal(rd.kind, theta === 0 && false ? '' : 'reflection');
    const P = [rd.axis.point[0] + 1.5 * Math.cos((rd.axis.dir * Math.PI) / 180), rd.axis.point[1] + 1.5 * Math.sin((rd.axis.dir * Math.PI) / 180)];
    assert.ok(close(map(refl, P), P) && close(map(refl, w), w));
    const t = [Math.cos((theta * Math.PI) / 180), Math.sin((theta * Math.PI) / 180)], glide = { ...refl, b: C.add(refl.b, t) }, gd = S.describe(glide);
    assert.equal(gd.kind, 'glide');
    assert.ok(close(gd.vector, t));
    assert.ok(close(map(glide, gd.axis.point), C.add(gd.axis.point, t)));
  }
  // analytic form = the map, on random points
  for (let i = 0; i < 40; i++) {
    const f = { a: pt(), b: pt(), conj: i % 2 === 1 }, [r1, r2] = S.analytic(f), M = pt(), [x, y] = M;
    assert.ok(close([r1[0] * x + r1[1] * y + r1[2], r2[0] * x + r2[1] * y + r2[2]], map(f, M)));
    // the decomposition: the intermediate point is on the way (rotation then homothety, or reflection then homothety)
    if (Math.hypot(...f.a) < 0.1) continue;
    const d2 = S.describe(f), M1 = S.intermediate(f, M);
    if (d2.centre && M1) {
      const r = Math.hypot(M[0] - d2.centre[0], M[1] - d2.centre[1]), r1 = Math.hypot(M1[0] - d2.centre[0], M1[1] - d2.centre[1]);
      assert.ok(Math.abs(r - r1) < 1e-9, 'the first step keeps the distance to the centre');
      const k = Math.hypot(...f.a), M2 = map(f, M);
      assert.ok(close(M2, [d2.centre[0] + k * (M1[0] - d2.centre[0]), d2.centre[1] + k * (M1[1] - d2.centre[1])]), 'then the homothety of ratio k');
    }
  }
});

test('similitudes: every self-check answer is right', () => {
  const Q = Object.fromEntries(W.QUESTIONS.map((q) => [q.id, q]));
  assert.equal(W.QUESTIONS.length, Object.keys(Q).length, 'unique ids');
  const ans = (id) => Q[id].choices[Q[id].answer];
  for (const q of W.QUESTIONS) { assert.ok(q.answer >= 0 && q.answer < q.choices.length, q.id); assert.equal(new Set(q.choices).size, q.choices.length, q.id); assert.ok(q.why.length > 20, q.id); }
  let d = S.describe({ a: [0, 2], b: [1, 0], conj: false });
  assert.equal(ans('k-angle'), `k = ${K.n(d.k)} et α = ${K.angle(d.angle).text}`);
  assert.equal(ans('area'), '9');
  d = S.describe({ a: [3, 0], b: [-4, 0], conj: false });
  assert.equal(ans('centre-direct'), K.cx(d.centre).text);
  assert.equal(ans('write'), W.formula(S.fromParts({ direct: true, centre: [0, 1], k: 2, angle: 90 })));
  assert.equal(ans('ratio-two'), '5/2');
  assert.equal(S.describe({ a: [1, 0], b: [2, -1], conj: false }).kind, 'translation');
  assert.match(ans('translation'), /translation de vecteur d’affixe 2 − i/);
  d = S.describe({ a: [-2, 0], b: [3, 0], conj: false });
  assert.equal(ans('homothety'), `l’homothétie de centre ${K.cx(d.centre).text} et de rapport ${K.n(d.hratio)}`);
  // two fixed points: a = 1, b = 0
  const f2 = S.fromTwoPoints([0, 0], [1, 2], [0, 0], [1, 2]);
  assert.equal(S.describe(f2).kind, 'identity'); assert.equal(ans('two-fixed'), 'l’identité');
  assert.equal(ans('reflection'), `la réflexion d’axe ${W.lineText(S.describe({ a: [-1, 0], b: [2, 0], conj: true }).axis)}`);
  assert.equal(ans('centre-indirect'), K.cx(S.describe({ a: [2, 0], b: [0, 3], conj: true }).centre).text);
  for (let i = 0; i < 20; i++) { const f = { a: pt(), b: pt(), conj: true }, g = { a: pt(), b: pt(), conj: true }; if (Math.hypot(...f.a) && Math.hypot(...g.a)) assert.equal(S.compose(g, f).conj, false); }
  assert.equal(ans('compose-indirect'), 'une similitude directe');
  assert.equal(S.describe({ a: [0, 1], b: [3, 0], conj: true }).kind, 'glide');
  assert.equal(ans('glide'), 'une symétrie glissée');
  // the direct-only workshop (t11s ch. 15) leaves out exactly the indirect questions
  assert.deepEqual(W.QUESTIONS.filter((q) => q.tags?.includes('indirect')).map((q) => q.id), ['reflection', 'centre-indirect', 'compose-indirect', 'glide']);
});

test('dihedral: group laws, relations, action on the vertices and the drawn motions agree', () => {
  for (let n = 3; n <= 8; n++) {
    const G = D.elements(n);
    assert.equal(G.length, 2 * n);
    assert.equal(D.elements(n, true).length, n);
    for (const x of G) for (const y of G) for (const z of G) {
      assert.ok(D.eq(D.mul(n, D.mul(n, x, y), z), D.mul(n, x, D.mul(n, y, z))));
    }
    for (const x of G) { assert.ok(D.eq(D.mul(n, x, D.inv(n, x)), D.E)); let p = x; let o = 1; while (!D.eq(p, D.E)) { p = D.mul(n, x, p); o++; } assert.equal(o, D.order(n, x)); }
    const r = D.R(1), t = D.TAU;
    assert.ok(D.eq(D.mul(n, t, D.mul(n, r, t)), D.R(n - 1)), 'τ r τ = r⁻¹');
    for (let k = 0; k < n; k++) for (let l = 0; l < n; l++) assert.ok(D.eq(D.mul(n, { k, s: 1 }, { k: l, s: 1 }), D.R(D.mod(k - l, n))));
    // the plane motions: the image of vertex i by x is the vertex place perm(x)[i], and motion(x ∘ y) = motion(x) after motion(y)
    for (const x of G) {
      const P = D.perm(n, x);
      for (let i = 0; i < n; i++) {
        const a = (D.vertexAngle(n, i) * Math.PI) / 180, b = (D.vertexAngle(n, P[i]) * Math.PI) / 180;
        assert.ok(close(D.moveAt(n, x, [Math.cos(a), Math.sin(a)]), [Math.cos(b), Math.sin(b)]));
      }
      for (const y of G) assert.ok(close(D.moveAt(n, D.mul(n, x, y), [0.3, 0.8]), D.moveAt(n, x, D.moveAt(n, y, [0.3, 0.8]))));
    }
    // a reflection drawn halfway is flat on its axis, a rotation by its turns
    assert.ok(close(D.moveAt(n, D.TAU, [1, 0], 0.5), [0, 0]));
  }
});

test('dihedral: subgroups (τ(n) + σ(n) of them), normality, cosets, centre', () => {
  for (let n = 3; n <= 8; n++) {
    const subs = D.subgroups(n), G = D.elements(n);
    assert.equal(subs.length, D.subgroupCount(n));
    assert.equal(new Set(subs.map((h) => h.name)).size, subs.length, 'names are unique');
    for (const { elements: H } of subs) {
      assert.equal((2 * n) % H.length, 0, 'Lagrange');
      for (const x of H) for (const y of H) assert.ok(D.contains(n, H, D.mul(n, x, y)), 'closed');
      // normal by the definition against an independent rule: ⟨r^d⟩ always; with reflections only when d ∈ {1, 2}; {e}
      const refl = H.filter((x) => x.s), rots = H.filter((x) => !x.s && x.k), d = rots.length ? Math.min(...rots.map((x) => x.k)) : n;
      const expect = H.length === 1 || !refl.length || d === 1 || (d === 2 && n % 2 === 0) || H.length * 2 === 2 * n;
      assert.equal(D.isNormal(n, H), expect, `${n} ${D.subgroupName(n, H)}`);
      const L = D.cosets(n, H, 'left'), R = D.cosets(n, H, 'right');
      assert.equal(L.length, (2 * n) / H.length);
      assert.equal(L.flat().length, 2 * n);
      const same = L.every((c) => R.some((e) => e.length === c.length && e.every((x) => D.contains(n, c, x))));
      assert.equal(same, D.isNormal(n, H), 'left and right cosets agree exactly for a normal subgroup');
    }
    assert.deepEqual(D.centre(n).map(D.name), n % 2 ? ['e'] : ['e', D.name(D.R(n / 2))]);
    assert.equal(D.subgroups(n, true).length, [...Array(n).keys()].filter((k) => n % (k + 1) === 0).length);
    assert.equal(D.closure(n, [D.TAU, { k: 1, s: 1 }]).length, 2 * n);
    assert.ok(G.every((x) => D.closure(n, [x]).length === D.order(n, x)));
  }
});

test('dihedral: every self-check answer is right', () => {
  const Q = Object.fromEntries(DQ.map((q) => [q.id, q])), ans = (id) => Q[id].choices[Q[id].answer];
  for (const q of DQ) { assert.ok(q.answer >= 0 && q.answer < q.choices.length, q.id); assert.equal(new Set(q.choices).size, q.choices.length, q.id); }
  assert.equal(ans('two-reflections'), 'rᵏ⁻ˡ');
  assert.equal(ans('order-D6'), String(D.elements(6).length));
  assert.equal(ans('order2-D6'), String(D.elements(6).filter((x) => D.order(6, x) === 2).length));
  assert.equal(ans('subgroups-D4'), String(D.subgroups(4).length));
  assert.equal(ans('centre-D5'), `{${D.centre(5).map(D.name).join(', ')}}`);
  assert.equal(ans('conjugate-D8'), D.name(D.mul(8, D.TAU, D.mul(8, D.R(3), D.TAU))));
  assert.equal(ans('normal-r2-D6'), D.isNormal(6, D.closure(6, [D.R(2)])) ? 'Oui' : 'Non');
  assert.equal(ans('normal-tau-D3'), D.isNormal(3, D.closure(3, [D.TAU])) ? 'Oui' : 'Non');
  assert.equal(ans('order-r4-D6'), String(D.order(6, D.R(4))));
  assert.equal(ans('sign-tau-D5'), D.sign(D.perm(5, D.TAU)) > 0 ? '+1' : '−1');
  const comm = (n, cyclic) => D.elements(n, cyclic).every((x) => D.elements(n, cyclic).every((y) => D.commute(n, x, y)));
  assert.ok(comm(5, true) && !comm(5, false)); assert.equal(ans('cyclic'), 'Cₙ est commutatif, Dₙ ne l’est pas');
});

test('registry: the chapters with a workshop exist and both chapter views mount them', () => {
  const manifest = JSON.parse(readFileSync(new URL('../content/data/manifest.json', import.meta.url), 'utf8'));
  const ids = new Set(JSON.stringify(manifest).match(/"id":"[^"]+"|"id": "[^"]+"/g).map((s) => s.split('"')[3]));
  for (const id of Object.keys(WORKSHOPS)) assert.ok(ids.has(id), id);
  assert.match(workshopHosts('t11s-15'), /data-ix="similitudes"/);
  assert.match(workshopHosts('t11s-15'), /directOnly/);
  assert.match(workshopHosts('t12c-06'), /data-ix="isometries"/);
  assert.match(workshopHosts('t12c-05'), /data-ix="barycentres"/); assert.match(workshopHosts('t11s-14'), /data-ix="barycentres"/);
  assert.equal(workshopHosts('seconde-01'), '');
  const copybook = readFileSync(new URL('../dist/js/v8/copybook.js', import.meta.url), 'utf8');
  const sequence = readFileSync(new URL('../dist/js/chapter-sequence.js', import.meta.url), 'utf8');
  const a1 = readFileSync(new URL('../dist/js/algebra1-widgets.js', import.meta.url), 'utf8');
  assert.match(copybook, /lazyWorkshop/); assert.match(sequence, /lazyWorkshop/);
  assert.match(a1, /interactives\/dihedral\.js/);
  // no dashes in the visible text of the workshops (house rule); the minus sign − is fine
  for (const f of ['kit.js', 'similitudes.js', 'dihedral.js', 'registry.js', 'affine-model.js', 'isometries.js', 'bary-model.js', 'barycentres.js', 'exp-model.js', 'exp-log.js']) assert.doesNotMatch(readFileSync(new URL(`../dist/js/interactives/${f}`, import.meta.url), 'utf8'), /[—–]/, f);
});

test('affine maps: three points and their images, Δ, invariant points, the course\'s classification', () => {
  for (let i = 0; i < 200; i++) {
    const P = [pt(), pt(), pt()], Q = [pt(), pt(), pt()], f = A.fromThree(...P, ...Q);
    if (A.aligned(...P)) { assert.equal(f, null); continue; }
    P.forEach((p, j) => assert.ok(close(A.apply(f, p), Q[j], 1e-7)));
    // an affine map keeps barycentres: the image of the midpoint is the midpoint of the images
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    assert.ok(close(A.apply(f, mid(P[0], P[1])), mid(Q[0], Q[1]), 1e-7));
    const inv = A.invariant(f);
    if (inv.point) assert.ok(close(A.apply(f, inv.point), inv.point, 1e-6));
    if (inv.kind === 'line') { const r = (inv.dir * Math.PI) / 180, M = [inv.point[0] + 2 * Math.cos(r), inv.point[1] + 2 * Math.sin(r)]; assert.ok(close(A.apply(f, M), M, 1e-6)); }
  }
  // x′ = −y + 1, y′ = x + 2: rotation of angle π/2 about (−1/2 ; 3/2)
  let f = { m: [[0, -1], [1, 0]], c: [1, 2] }, nat = A.nature(f);
  assert.equal(nat.kind, 'displacement'); assert.equal(nat.describe.kind, 'rotation'); assert.equal(nat.describe.angle, 90);
  assert.ok(close(nat.inv.point, [-0.5, 1.5])); assert.deepEqual(I.analytic(f), ['x′ = −y + 1', 'y′ = x + 2']);
  // x′ = y, y′ = x: the reflection in y = x
  f = { m: [[0, 1], [1, 0]], c: [0, 0] }; nat = A.nature(f);
  assert.equal(nat.kind, 'antidisplacement'); assert.equal(nat.describe.kind, 'reflection'); assert.equal(A.invariant(f).kind, 'line'); assert.equal(A.invariant(f).dir, 45);
  assert.equal(A.det2(f.m), -1);
  // Δ = 1 is not enough
  f = { m: [[2, 1], [1, 1]], c: [0, 1] }; assert.equal(A.det2(f.m), 1); assert.equal(A.nature(f).kind, 'affine'); assert.equal(A.isIsometry(f), false);
  // Δ = 0: the plane is flattened
  assert.equal(A.nature({ m: [[1, 2], [2, 4]], c: [0, 0] }).kind, 'flat');
  // identity, translation: the plane, then no invariant point
  assert.equal(A.invariant({ m: [[1, 0], [0, 1]], c: [0, 0] }).kind, 'plane');
  assert.equal(A.invariant({ m: [[1, 0], [0, 1]], c: [2, -1] }).kind, 'none');
  // complex and analytic forms agree
  for (let i = 0; i < 50; i++) {
    const s = { a: pt(), b: pt(), conj: i % 2 === 1 }; if (Math.hypot(...s.a) < 1e-9) continue;
    const g = A.fromComplex(s), M = pt();
    assert.ok(close(A.apply(g, M), map(s, M), 1e-9)); assert.deepEqual(A.toComplex(g), s);
    assert.equal(A.det2(g.m) > 0, !s.conj);
  }
});

test('isometries: two reflections give a translation of vector 2 H₁H₂ or a rotation of angle 2θ', () => {
  for (let i = 0; i < 200; i++) {
    const P1 = pt(), Q1 = pt(), P2 = pt(); let Q2 = pt();
    if (close(P1, Q1) || close(P2, Q2)) continue;
    if (i % 4 === 0) Q2 = [P2[0] + Q1[0] - P1[0], P2[1] + Q1[1] - P1[1]]; // parallel axes
    const r = A.twoReflections(P1, Q1, P2, Q2), M = pt();
    const direct = map(r.s2, map(r.s1, M));
    assert.ok(close(map(r.f, M), direct, 1e-7));
    // each reflection fixes its own line and is an involution
    assert.ok(close(map(r.s1, P1), P1, 1e-7) && close(map(r.s1, Q1), Q1, 1e-7));
    assert.ok(close(map(r.s1, map(r.s1, M)), M, 1e-7));
    if (r.kind === 'translation') assert.ok(close(direct, [M[0] + r.vector[0], M[1] + r.vector[1]], 1e-7));
    else if (r.kind === 'rotation') {
      const t = (r.angle * Math.PI) / 180, u = [M[0] - r.centre[0], M[1] - r.centre[1]];
      assert.ok(close(direct, [r.centre[0] + u[0] * Math.cos(t) - u[1] * Math.sin(t), r.centre[1] + u[0] * Math.sin(t) + u[1] * Math.cos(t)], 1e-6));
      assert.ok(Math.abs(S.turn(r.angle - 2 * r.theta)) < 1e-9);
    } else assert.ok(close(direct, M, 1e-7));
  }
  let r = A.twoReflections([0, 0], [0, 1], [3, 0], [3, 1]);
  assert.equal(r.kind, 'translation'); assert.ok(close(r.vector, [6, 0]));
  r = A.twoReflections([0, 0], [1, 0], [0, 0], [1, 1]);
  assert.equal(r.kind, 'rotation'); assert.equal(r.theta, 45); assert.equal(r.angle, 90);
});

test('isometries: every self-check answer is right', () => {
  const Q = Object.fromEntries(I.QUESTIONS.map((q) => [q.id, q]));
  assert.equal(I.QUESTIONS.length, Object.keys(Q).length, 'unique ids');
  for (const q of I.QUESTIONS) { assert.ok(q.answer >= 0 && q.answer < q.choices.length, q.id); assert.equal(new Set(q.choices).size, q.choices.length, q.id); assert.ok(q.why.length > 20, q.id); }
  const ans = (id) => Q[id].choices[Q[id].answer];
  let nat = A.nature({ m: [[0, -1], [1, 0]], c: [1, 2] });
  assert.ok(close(nat.describe.centre, [-0.5, 1.5])); assert.equal(K.angle(nat.describe.angle).text, 'π/2');
  assert.match(ans('rotation-analytic'), /\(−1\/2 ; 3\/2\).*π\/2/);
  assert.equal(A.nature({ m: [[0, 1], [1, 0]], c: [0, 0] }).describe.kind, 'reflection'); assert.equal(ans('swap'), 'la réflexion d’axe y = x');
  assert.equal(A.isIsometry({ m: [[2, 1], [1, 0 + 1]], c: [0, 1] }), false); assert.match(ans('det-not-enough'), /^Non/);
  assert.ok(close(A.twoReflections([0, 0], [0, 1], [3, 0], [3, 1]).vector, [6, 0])); assert.match(ans('parallel'), /longueur 6/);
  const sec = A.twoReflections([0, 0], [1, 0], [0, 0], [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)]);
  assert.ok(Math.abs(sec.angle - 60) < 1e-9); assert.equal(ans('secant'), 'la rotation r(Ω, π/3)');
  let d = S.describe({ a: [0, 1], b: [0, 0], conj: true });
  assert.equal(d.kind, 'reflection'); assert.equal(W.lineText(d.axis), 'y = x'); assert.equal(ans('iz-bar'), 'la réflexion d’axe y = x');
  d = S.describe({ a: [1, 0], b: [0, 2], conj: true });
  assert.equal(d.kind, 'reflection'); assert.equal(ans('zbar-2i'), `la réflexion d’axe ${W.lineText(d.axis)}`);
  d = S.describe({ a: [-1, 0], b: [1, 1], conj: true });
  assert.equal(d.kind, 'glide'); assert.equal(W.lineText(d.axis), 'x = 0,5'); assert.ok(close(d.vector, [0, 1]));
  assert.equal(ans('glide'), 'la symétrie glissée d’axe x = 1/2 et de vecteur d’affixe i');
  assert.equal(A.invariant({ m: [[1, 0], [0, 1]], c: [1, 0] }).kind, 'none'); assert.equal(ans('no-fixed'), 'une translation de vecteur non nul');
  for (let i = 0; i < 30; i++) { const f = { a: pt(), b: pt(), conj: true }, g = { a: pt(), b: pt(), conj: true }; if (Math.hypot(...f.a) && Math.hypot(...g.a)) assert.ok(A.det2(A.fromComplex(S.compose(g, f)).m) > 0); }
  assert.equal(ans('two-anti'), 'un déplacement');
  const r1 = S.fromParts({ direct: true, centre: [0, 0], k: 1, angle: 60 }), r2 = S.fromParts({ direct: true, centre: [2, 1], k: 1, angle: -60 });
  assert.equal(S.describe(S.compose(r2, r1)).kind, 'translation'); assert.equal(ans('two-rotations'), 'une translation');
  assert.equal(ans('three-points'), 'trois points non alignés');
  assert.equal(ans('area'), 'multipliées par 2');
  // the text of the classification table follows the model
  assert.match(I.isometryText({ m: [[-1, 0], [0, 1]], c: [1, 1] }), /^t<sub>u<\/sub> ∘ s<sub>\(D\)<\/sub>, d’axe \(D\) : x = 0,5/);
  assert.match(I.isometryText({ m: [[1, 0], [0, 1]], c: [2, -1] }), /translation .* 2 − i/);
});

test('barycentres: definition, f(M) = m MG, φ(M) = m MG² + φ(G), level lines and MA · MB = k', () => {
  const sq = (u) => u[0] * u[0] + u[1] * u[1], vec = (p, q) => [q[0] - p[0], q[1] - p[1]];
  const phi = (P, w, M) => P.reduce((t, p, i) => t + w[i] * sq(vec(M, p)), 0);
  for (let i = 0; i < 300; i++) {
    const c = 2 + (i % 3), P = Array.from({ length: c }, pt), w = Array.from({ length: c }, () => Math.round(rnd()) / 2), m = w.reduce((a, b) => a + b, 0), M = pt();
    const G = BM.barycentre(P, w);
    if (Math.abs(m) < 1e-9) {
      assert.equal(G, null);
      assert.ok(close(BM.leibnizVector(P, w, M), BM.leibnizVector(P, w, pt()), 1e-9)); // f is constant
    } else {
      const s = P.reduce((t, p, j) => [t[0] + w[j] * (p[0] - G[0]), t[1] + w[j] * (p[1] - G[1])], [0, 0]);
      assert.ok(close(s, [0, 0], 1e-7), 'Σ αᵢ GAᵢ = 0');
      const f = BM.leibnizVector(P, w, M); assert.ok(close(f, [m * (G[0] - M[0]), m * (G[1] - M[1])], 1e-7), 'f(M) = m MG');
      assert.ok(Math.abs(BM.leibnizScalar(P, w, M) - (m * sq(vec(M, G)) + phi(P, w, G))) < 1e-6, 'φ(M) = m MG² + φ(G)');
      assert.ok(close(BM.chain(P, w, G).at(-1), G, 1e-7));
      // associativity: G is the barycentre of (H, α₁ + α₂) and the others
      if (c > 2 && Math.abs(w[0] + w[1]) > 1e-9) { const H = BM.partial(P, w, 2); assert.ok(close(BM.barycentre([H, ...P.slice(2)], [w[0] + w[1], ...w.slice(2)]), G, 1e-7)); }
    }
    const k = rnd() * 6, L = BM.levelLine(P, w, k);
    if (L.kind === 'circle') for (let t = 0; t < 6; t++) { const Q = [L.centre[0] + L.radius * Math.cos(t), L.centre[1] + L.radius * Math.sin(t)]; assert.ok(Math.abs(phi(P, w, Q) - k) < 1e-6); }
    if (L.kind === 'point') assert.ok(Math.abs(phi(P, w, L.centre) - k) < 1e-6);
    if (L.kind === 'empty') assert.ok(m * (k - phi(P, w, G)) < 0);
    if (L.kind === 'line') for (const t of [-3, 0, 2]) { const Q = [L.point[0] + t * L.dir[0], L.point[1] + t * L.dir[1]]; assert.ok(Math.abs(phi(P, w, Q) - k) < 1e-6); }
    const A = P[0], Bp = P[1], D = BM.dotLocus(A, Bp, k);
    if (D.kind === 'circle') for (let t = 0; t < 6; t++) { const Q = [D.centre[0] + D.radius * Math.cos(t), D.centre[1] + D.radius * Math.sin(t)]; assert.ok(Math.abs(BM.scalarMAMB(A, Bp, Q) - k) < 1e-6); }
  }
  assert.equal(BM.ratioOnLine(1, 3), 0.75); assert.equal(BM.ratioOnLine(2, -1), -1); assert.equal(BM.ratioOnLine(1, -1), null);
  assert.equal(BW.phiText([2, 1, -3]), '2MA² + MB² − 3MC²'); assert.equal(BW.phiText([1, -1], false), 'MA − MB');
});

test('barycentres: every self-check answer is right', () => {
  const Q = Object.fromEntries(BW.QUESTIONS.map((q) => [q.id, q]));
  assert.equal(BW.QUESTIONS.length, Object.keys(Q).length, 'unique ids');
  for (const q of BW.QUESTIONS) { assert.ok(q.answer >= 0 && q.answer < q.choices.length, q.id); assert.equal(new Set(q.choices).size, q.choices.length, q.id); assert.ok(q.why.length > 20, q.id); }
  const ans = (id) => Q[id].choices[Q[id].answer];
  assert.equal(BM.ratioOnLine(1, 3), 0.75); assert.equal(ans('ratio-13'), 'AG = 3/4 AB');
  const A = [1, -1], Bp = [2, 1];
  // (A, 2), (B, −1): A is the midpoint of [BG]
  let G = BM.barycentre([A, Bp], [2, -1]); assert.ok(close([(G[0] + Bp[0]) / 2, (G[1] + Bp[1]) / 2], A)); assert.equal(ans('ratio-2m1'), 'le symétrique de B par rapport à A');
  G = BM.barycentre([A, Bp], [1, -2]); assert.deepEqual(G, [3, 3]); assert.equal(ans('coords'), '(3 ; 3)');
  assert.equal(BM.barycentre([A, Bp, [0, 0]], [1, 1, -2]), null); assert.match(ans('exists'), /≠ 0/);
  const T = [[0, 0], [6, 0], [1, 5]]; G = BM.barycentre(T, [1, 1, 1]);
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], onLine = (p, q, r) => Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) < 1e-9;
  assert.ok(onLine(T[0], mid(T[1], T[2]), G) && onLine(T[1], mid(T[0], T[2]), G)); assert.equal(ans('centroid'), 'le centre de gravité du triangle ABC');
  G = BM.barycentre(T, [1, 1, 2]); assert.ok(close(G, mid(mid(T[0], T[1]), T[2]))); assert.equal(ans('assoc'), 'le milieu de [IC]');
  assert.equal(ans('f-m'), 'f(M) = m MG'); assert.equal(ans('f-zero'), 'un vecteur constant');
  // 2MA² + MB² = 3MG² + 2GA² + GB²
  G = BM.barycentre([A, Bp], [2, 1]); const M = [4, -2], sq = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
  assert.ok(Math.abs(BM.leibnizScalar([A, Bp], [2, 1], M) - (3 * sq(M, G) + 2 * sq(G, A) + sq(G, Bp))) < 1e-9); assert.equal(ans('phi-reduce'), '3MG² + 2GA² + GB²');
  let L = BM.levelLine([[0, 0], [4, 0]], [1, 1], 18); assert.equal(L.kind, 'circle'); assert.ok(close(L.centre, [2, 0])); assert.ok(Math.abs(L.radius - Math.sqrt(5)) < 1e-9);
  assert.equal(ans('median'), 'le cercle de centre I et de rayon √5');
  L = BM.levelLine([[0, 0], [4, 1]], [1, -1], 3); assert.equal(L.kind, 'line'); assert.ok(Math.abs(L.dir[0] * 4 + L.dir[1] * 1) < 1e-9); assert.equal(ans('difference'), 'une droite perpendiculaire à (AB)');
  let D = BM.dotLocus([0, 0], [4, 0], 0); assert.equal(D.kind, 'circle'); assert.ok(close(D.centre, [2, 0])); assert.equal(D.radius, 2); assert.equal(ans('right-angle'), 'le cercle de diamètre [AB]');
  D = BM.dotLocus([0, 0], [6, 0], -10); assert.equal(D.kind, 'empty'); assert.equal(BM.dotLocus([0, 0], [6, 0], -9).kind, 'point'); assert.equal(ans('dot-empty'), 'l’ensemble vide');
});

test('exp and ln: Euler, tangents, mirror, bases a^x and log_a', () => {
  // Euler with h = 1/n reaches (1 + 1/n)^n at 1, and the points follow y(x + h) = (1 + h) y(x)
  for (const h of [1, 0.5, 0.25, 0.1, 0.01]) {
    const E = EM.euler(h, -2, 2), at1 = E.find((p) => Math.abs(p[0] - 1) < 1e-9);
    assert.ok(at1, `point at 1 for h = ${h}`); assert.ok(Math.abs(at1[1] - (1 + h) ** Math.round(1 / h)) < 1e-9);
    assert.ok(Math.abs(EM.eulerAtOne(h) - at1[1]) < 1e-9);
    for (let i = 1; i < E.length; i++) assert.ok(E[i][0] > E[i - 1][0], 'increasing x');
  }
  assert.ok(Math.abs(EM.eulerAtOne(0.1) - 2.5937424601) < 1e-9); assert.ok(Math.abs(EM.eulerAtOne(0.01) - 2.704813829) < 1e-8);
  assert.ok(EM.eulerAtOne(0.01) < Math.E && Math.E - EM.eulerAtOne(0.01) < 0.014);
  // the tangent to exp at a goes through (a, e^a) with slope e^a and vanishes at a − 1
  for (const a of [-2, -0.5, 0, 1, 1.7]) {
    const t = EM.expTangent(a);
    assert.ok(Math.abs(t.slope * a + t.intercept - Math.exp(a)) < 1e-12); assert.ok(Math.abs(t.slope - (Math.exp(a + 1e-6) - Math.exp(a - 1e-6)) / 2e-6) < 1e-5);
    assert.ok(Math.abs(t.slope * t.root + t.intercept) < 1e-12); assert.ok(Math.abs(a - t.root - 1) < 1e-12);
  }
  // at 1 the tangent is y = ex, through O; at 0 it is y = x + 1
  assert.ok(Math.abs(EM.expTangent(1).intercept) < 1e-12); assert.equal(EM.expTangent(0).slope, 1); assert.equal(EM.expTangent(0).intercept, 1);
  // ln: the tangent at b has slope 1/b, the mirrored point is on exp with slope b
  for (const b of [0.25, 1, 2, 4, 6.5]) {
    const t = EM.lnTangent(b), A = EM.mirror([b, Math.log(b)]);
    assert.ok(Math.abs(t.slope * b + t.intercept - Math.log(b)) < 1e-12);
    assert.ok(Math.abs(Math.exp(A[0]) - A[1]) < 1e-12); assert.ok(Math.abs(EM.expTangent(A[0]).slope * t.slope - 1) < 1e-12);
  }
  // bases
  assert.ok(Math.abs(EM.powBase(2, 3) - 8) < 1e-12); assert.ok(Math.abs(EM.logBase(2, 8) - 3) < 1e-12); assert.ok(Math.abs(EM.logBase(10, 1000) - Math.log10(1000)) < 1e-12);
  for (const a of [0.5, 2, Math.E, 10]) for (const x of [-1.5, 0.3, 2]) {
    assert.ok(Math.abs(EM.powBase(a, x) - a ** x) < 1e-9);
    assert.ok(Math.abs(EM.powSlope(a, x) - (a ** (x + 1e-6) - a ** (x - 1e-6)) / 2e-6) < 1e-4);
    if (x > 0) { assert.ok(Math.abs(EM.powBase(a, EM.logBase(a, x)) - x) < 1e-9); assert.ok(Math.abs(EM.logSlope(a, x) - (EM.logBase(a, x + 1e-6) - EM.logBase(a, x - 1e-6)) / 2e-6) < 1e-4); }
  }
  assert.ok(Math.abs(EM.powBase(0.5, 1.3) - EM.powBase(2, -1.3)) < 1e-12, '(1/2)^x = 2^(−x)');
  // sampling: ln is cut where it is undefined, every point lies in the view band
  const L = EM.sample(Math.log, -4, 7, -3, 7);
  assert.equal(L.length, 1); assert.ok(L[0].every(([x, y]) => x > 0 && y >= -4 && y <= 8));
});

test('exp and ln: every self-check answer is right', () => {
  const Q = Object.fromEntries(EW.QUESTIONS.map((q) => [q.id, q]));
  assert.equal(EW.QUESTIONS.length, Object.keys(Q).length, 'unique ids');
  for (const q of EW.QUESTIONS) { assert.ok(q.answer >= 0 && q.answer < q.choices.length, q.id); assert.equal(new Set(q.choices).size, q.choices.length, q.id); assert.ok(q.why.length > 20, q.id); }
  const ans = (id) => Q[id].choices[Q[id].answer];
  assert.equal(ans('def'), 'f′ = f et f(0) = 1');
  const t0 = EM.expTangent(0); assert.equal(t0.slope, 1); assert.equal(t0.intercept, 1); assert.equal(ans('tangent0'), 'y = x + 1');
  assert.ok(Math.abs(EM.expTangent(0.7).root - (0.7 - 1)) < 1e-12); assert.equal(ans('subtangent'), 'a − 1');
  for (const n of [1, 2, 10]) assert.ok(Math.abs(EM.eulerAtOne(1 / n) - (1 + 1 / n) ** n) < 1e-12); assert.equal(ans('euler'), '(1 + 1/n)ⁿ');
  assert.ok(Math.abs((Math.exp(2) * Math.exp(-3)) / Math.exp(-1) - 1) < 1e-12); assert.equal(ans('algebra'), '1');
  assert.ok(Math.abs(Math.log(Math.exp(2)) - Math.log(1) - 2) < 1e-12); assert.equal(ans('ln-values'), '2');
  assert.ok(Math.abs(Math.exp(2 * (Math.log(5) / 2)) - 5) < 1e-12); assert.equal(ans('solve'), 'x = (ln 5)/2');
  assert.ok(Math.log(0.5) < 0 && Math.log(1.5) > 0); assert.equal(ans('sign'), '0 < x < 1');
  const d = (f, x) => (f(x + 1e-6) - f(x - 1e-6)) / 2e-6;
  for (const x of [-1, 0, 0.8]) assert.ok(Math.abs(d((u) => Math.exp(3 * u - 1), x) - 3 * Math.exp(3 * x - 1)) < 1e-4);
  assert.equal(ans('exp-deriv'), 'x ↦ 3e³ˣ⁻¹');
  for (const x of [-2, 0.5, 3]) assert.ok(Math.abs(d((u) => Math.log(u * u + 1), x) - (2 * x) / (x * x + 1)) < 1e-6);
  assert.equal(ans('ln-deriv'), 'x ↦ 2x/(x² + 1)');
  assert.ok(Math.abs(Math.log(EM.mirror([0.4, Math.exp(0.4)])[0]) - 0.4) < 1e-12); assert.equal(ans('mirror'), 'la droite d’équation y = x');
  assert.ok(50 ** 3 * Math.exp(-50) < 1e-15); assert.equal(ans('limit'), '0');
  assert.ok(Math.abs(EM.powBase(2, 1.7) - Math.exp(1.7 * Math.log(2))) < 1e-12); assert.equal(ans('base'), 'e^(x ln 2)');
  assert.ok(Math.abs(EM.logBase(2, 8) - 3) < 1e-12); assert.equal(ans('log2'), '3');
  assert.ok(EM.logBase(0.5, 2) < EM.logBase(0.5, 1)); assert.equal(ans('decreasing'), 'strictement décroissante');
  assert.match(workshopHosts('t12c-10'), /data-ix="exp-log"/); assert.match(workshopHosts('t12d-07'), /data-ix="exp-log"/);
});
