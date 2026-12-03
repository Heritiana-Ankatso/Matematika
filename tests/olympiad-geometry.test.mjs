// The geometry strategies of the Olympiad section (angle chasing, areas, reflections and rotations, vectors and complex
// numbers in site/js/olympiad-content.js): every statement is checked numerically on random figures, every printed
// value is recomputed, and the models of their figures (site/js/olympiad-widgets.js: the river walk, Viviani's
// distances, the pirate's treasure) agree with the theorem each one illustrates.
import test from 'node:test';
import assert from 'node:assert/strict';
import { riverWalk, sideDistances, treasure } from '../site/js/olympiad-widgets.js';

let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// complex numbers as [x, y]
const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const sc = (k, a) => [k * a[0], k * a[1]], div = (a, b) => { const d = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const I = [0, 1], abs = (a) => Math.hypot(...a), dist = (a, b) => abs(sub(a, b)), dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const rot = (c, z, t) => add(c, mul([Math.cos(t), Math.sin(t)], sub(z, c)));
const area = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
const angle = (m, a, b) => Math.acos(dot(sub(a, m), sub(b, m)) / (dist(a, m) * dist(b, m)));
const pt = () => [rnd() * 10 - 5, rnd() * 10 - 5];
const near = (x, y, e = 1e-9) => Math.abs(x - y) < e;
const ccwTriangle = () => { for (;;) { const t = [pt(), pt(), pt()]; if (area(...t) > 2) return t; } };
const acute = () => { for (;;) { const t = ccwTriangle(); if ([0, 1, 2].every((i) => angle(t[i], t[(i + 1) % 3], t[(i + 2) % 3]) < Math.PI / 2 - 0.05)) return t; } };
const foot = (p, a, b) => { const u = sub(b, a), k = dot(sub(p, a), u) / dot(u, u); return add(a, sc(k, u)); };
const meet = (a, b, c, d) => { const r = sub(b, a), s = sub(d, c), den = r[0] * s[1] - r[1] * s[0], t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den; return add(a, sc(t, r)); };

test('figures: the river walk is shortest through the reflection, Viviani’s sum is the height, the treasure ignores the post', () => {
  for (let k = 0; k < 200; k++) {
    const A = [rnd() * 600, 20 + rnd() * 300], B = [rnd() * 600, 20 + rnd() * 300], w = riverWalk(A, B, 0, 370);
    assert.ok(near(riverWalk(A, B, w.bestX, 370).len, w.best, 1e-6));
    for (let x = -50; x <= 650; x += 37) assert.ok(riverWalk(A, B, x, 370).len >= w.best - 1e-9);
    const T = [[0, 0], [2, 0], [1, Math.sqrt(3)]], P = [rnd() * 4 - 1, rnd() * 4 - 1];
    assert.ok(near(sideDistances(P, T).reduce((a, b) => a + b, 0), Math.sqrt(3)));
    const r = pt(), kk = pt(), t1 = treasure(pt(), r, kk).t, t2 = treasure(pt(), r, kk).t;
    assert.ok(near(t1[0], t2[0]) && near(t1[1], t2[1]));
    const m = sc(0.5, add(r, kk)), expect = add(m, mul(I, sub(r, m)));   // quarter turn left of mR about m
    assert.ok(near(t1[0], expect[0]) && near(t1[1], expect[1]));
  }
});

test('angle chasing: the square and the equilateral triangle, the altitudes, Reim', () => {
  const A = [0, 0], B = [1, 0], C = [1, 1], D = [0, 1], E = [0.5, Math.sqrt(3) / 2];
  assert.ok(near(angle(E, D, C) * 180 / Math.PI, 150));
  for (let k = 0; k < 200; k++) {
    const [a, b, c] = acute(), e = foot(b, c, a), f = foot(c, a, b), h = meet(b, e, c, f);
    assert.ok(Math.abs(dot(sub(h, a), sub(c, b))) < 1e-7, 'AH not perpendicular to BC');
    // Reim: two circles through P and Q; lines through P and Q; AB parallel to CD
    const P = [0, 1], Q = [0, -1], o1 = [-rnd() * 2 - 0.2, 0], o2 = [rnd() * 2 + 0.2, 0];
    const second = (o, p, dir) => { const t = -2 * dot(sub(p, o), dir) / dot(dir, dir); return add(p, sc(t, dir)); };
    const u = [Math.cos(rnd() * 0.8 - 0.4), Math.sin(rnd() * 0.8 - 0.4)], v = [Math.cos(rnd() * 0.8 - 0.4), Math.sin(rnd() * 0.8 - 0.4)];
    const A1 = second(o1, P, u), C1 = second(o2, P, u), B1 = second(o1, Q, v), D1 = second(o2, Q, v);
    const ab = sub(B1, A1), cd = sub(D1, C1);
    assert.ok(Math.abs(ab[0] * cd[1] - ab[1] * cd[0]) < 1e-7 * abs(ab) * abs(cd), 'Reim');
  }
});

test('areas: one third, six equal triangles, Viviani, the diagonals, the one-seventh triangle', () => {
  for (let k = 0; k < 200; k++) {
    const [a, b, c] = ccwTriangle(), S = area(a, b, c);
    const d = add(b, sc(2 / 3, sub(c, b))), e = sc(0.5, add(a, d));
    assert.ok(near(area(a, b, e) / S, 1 / 3));
    const g = sc(1 / 3, add(add(a, b), c)), mids = [sc(0.5, add(b, c)), sc(0.5, add(c, a)), sc(0.5, add(a, b))];
    for (const [p, q] of [[b, mids[0]], [mids[0], c], [c, mids[1]], [mids[1], a], [a, mids[2]], [mids[2], b]]) assert.ok(near(Math.abs(area(g, p, q)) / S, 1 / 6));
    const [p, q, r, s] = [pt(), pt(), pt(), pt()], o = meet(p, r, q, s);
    if (Math.abs(area(p, q, r)) > 0.5 && Math.abs(area(q, r, s)) > 0.5) assert.ok(near(area(p, o, q) * area(r, o, s), area(q, o, r) * area(s, o, p), 1e-6));
    const D = add(b, sc(1 / 3, sub(c, b))), E = add(c, sc(1 / 3, sub(a, c))), F = add(a, sc(1 / 3, sub(b, a)));
    const R = meet(a, D, b, E), P = meet(b, E, c, F), Q = meet(c, F, a, D);
    assert.ok(near(Math.abs(area(P, Q, R)) / S, 1 / 7), 'one seventh');
    assert.ok(near(dist(a, R) / dist(a, D), 6 / 7) && near(area(a, b, R) / S, 2 / 7));
  }
});

test('transformations: Pompeiu, the 45° angle, two squares, the Fermat point, Fagnano', () => {
  for (let k = 0; k < 200; k++) {
    // Pompeiu
    const A = [0, 1], t = -Math.PI / 2 + (rnd() - 0.5) * (2 * Math.PI / 3);
    const Bp = [Math.cos(Math.PI / 2 + 2 * Math.PI / 3), Math.sin(Math.PI / 2 + 2 * Math.PI / 3)], Cp = [Math.cos(Math.PI / 2 - 2 * Math.PI / 3), Math.sin(Math.PI / 2 - 2 * Math.PI / 3)];
    const M = [Math.cos(t), Math.sin(t)];
    assert.ok(near(dist(M, A), dist(M, Bp) + dist(M, Cp)), 'Pompeiu');
    // 45°: E on BC, F on CD with angle EAF = 45°; A=(0,0), B=(1,0), C=(1,1), D=(0,1)
    const be = rnd(), angF = Math.PI / 4 + Math.atan(be), F = [1 / Math.tan(angF), 1];
    if (F[0] >= 0 && F[0] <= 1) assert.ok(near(dist([1, be], F), be + (F[0] - 0)), '45°');
    // two squares outwards on AB and AC (triangle anticlockwise): E = A + i^-1 (B - A)... outward from AB is right of A to B
    const [a, b, c] = ccwTriangle(), Eq = add(a, mul([0, 1], sub(b, a))), Gq = add(a, mul([0, -1], sub(c, a)));
    assert.ok(near(dist(Eq, c), dist(b, Gq)) && Math.abs(dot(sub(c, Eq), sub(Gq, b))) < 1e-7, 'two squares');
  }
  // Fermat: the minimum of PA + PB + PC is A'C, reached at the 120° point (acute enough triangles)
  for (let k = 0; k < 30; k++) {
    const [a, b, c] = acute(), A2 = rot(b, a, Math.PI / 3), lower = dist(A2, c);
    const A3 = rot(b, a, -Math.PI / 3), bound = Math.max(lower, dist(A3, c));   // the outward one is the larger
    let best = Infinity, P = sc(1 / 3, add(add(a, b), c)), step = 1;
    const f = (p) => dist(p, a) + dist(p, b) + dist(p, c);
    while (step > 1e-9) { let moved = false; for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = add(P, sc(step, d)); if (f(q) < f(P)) { P = q; moved = true; } } if (!moved) step /= 2; }
    best = f(P);
    assert.ok(near(best, bound, 1e-6), `Fermat ${best} ${bound}`);
    for (const [u, v] of [[a, b], [b, c], [c, a]]) assert.ok(near(angle(P, u, v), 2 * Math.PI / 3, 1e-4));
  }
  // Fagnano: the orthic triangle beats every random inscribed triangle
  for (let k = 0; k < 30; k++) {
    const [a, b, c] = acute(), per = (d, e, f) => dist(d, e) + dist(e, f) + dist(f, d);
    const orthic = per(foot(a, b, c), foot(b, c, a), foot(c, a, b));
    for (let j = 0; j < 300; j++) { const on = (u, v) => add(u, sc(rnd(), sub(v, u))); assert.ok(per(on(b, c), on(c, a), on(a, b)) >= orthic - 1e-9); }
    const D = foot(a, b, c), D1 = add(foot(D, a, b), sub(foot(D, a, b), D)), D2 = add(foot(D, a, c), sub(foot(D, a, c), D));
    assert.ok(near(dist(D1, D2), 2 * dist(a, D) * Math.sin(angle(a, b, c))) && near(orthic, dist(D1, D2), 1e-9));
  }
});

test('vectors and complex numbers: medians, perpendicular diagonals, Leibniz, Van Aubel, Napoleon', () => {
  for (let k = 0; k < 200; k++) {
    const [a, b, c] = ccwTriangle(), g = sc(1 / 3, add(add(a, b), c));
    for (const [u, v, w] of [[a, b, c], [b, c, a], [c, a, b]]) { const m = sc(0.5, add(v, w)), x = add(u, sc(2 / 3, sub(m, u))); assert.ok(near(x[0], g[0]) && near(x[1], g[1])); }
    const P = pt(), s2 = (p) => dist(p, a) ** 2 + dist(p, b) ** 2 + dist(p, c) ** 2;
    assert.ok(near(s2(P), 3 * dist(P, g) ** 2 + s2(g), 1e-7));
    const [p, q, r, s] = [pt(), pt(), pt(), pt()];
    assert.ok(near(dist(p, q) ** 2 + dist(r, s) ** 2 - dist(q, r) ** 2 - dist(s, p) ** 2, 2 * dot(sub(r, p), sub(q, s)), 1e-7));
    // Van Aubel on a convex anticlockwise quadrilateral (points on a circle in order)
    const ts = [rnd(), rnd(), rnd(), rnd()].map((x) => x * 2 * Math.PI).sort((x, y) => x - y), Q = ts.map((x) => [Math.cos(x) * (1 + rnd()), Math.sin(x) * (1 + rnd())]);
    if (Q.every((_, i) => area(Q[i], Q[(i + 1) % 4], Q[(i + 2) % 4]) > 1e-3)) {
      const centre = (u, v) => add(sc(0.5, add(u, v)), mul(I, sc(0.5, sub(u, v))));
      const [X, Y, Z, U] = Q.map((u, i) => centre(u, Q[(i + 1) % 4]));
      // the centre lies outside: on the other side of the side from the quadrilateral
      assert.ok(area(Q[0], Q[1], X) < 0);
      const lhs = sub(U, Y), rhs = mul(I, sub(Z, X));
      assert.ok(near(lhs[0], rhs[0]) && near(lhs[1], rhs[1]), 'Van Aubel');
    }
    // Napoleon with the solution's formulas, and the centres outside the triangle
    const w = [Math.cos(2 * Math.PI / 3), Math.sin(2 * Math.PI / 3)], one = [1, 0], den = sub(one, w);
    const oa = div(sub(b, mul(w, c)), den), ob = div(sub(c, mul(w, a)), den), oc = div(sub(a, mul(w, b)), den);
    assert.ok(area(b, c, oa) < 0 && area(c, a, ob) < 0 && area(a, b, oc) < 0, 'centres outside');
    assert.ok(near(dist(oa, b), dist(oa, c)) && near(angle(oa, b, c), 2 * Math.PI / 3), 'o_a is the centre');
    assert.ok(near(dist(oa, ob), dist(ob, oc), 1e-7) && near(dist(ob, oc), dist(oc, oa), 1e-7), 'Napoleon');
  }
});
