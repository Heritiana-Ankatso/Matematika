// Pure maths of the workshop « Applications affines et isométries » (Malagasy Terminale C chapter 6). An affine map
// of the plane is f(X) = M X + c, written as in the course: x′ = a₁x + a₂y + a₃, y′ = b₁x + b₂y + b₃, with the matrix
// A = (a₁ a₂ ; b₁ b₂) and Δ = a₁b₂ − b₁a₂. It is fixed by the images of three points that are not aligned. An isometry
// has A = (a −b ; b a) (déplacement, Δ = 1) or (a b ; b −a) (antidéplacement, Δ = −1) with a² + b² = 1; its complex
// form is z′ = (a + ib) z + b or (a + ib) z̄ + b. No DOM.
import * as S from './similitude-model.js';

const EPS = 1e-9;
const close = (x, y, e = 1e-7) => Math.abs(x - y) < e;
export const det2 = (m) => m[0][0] * m[1][1] - m[0][1] * m[1][0];
export const apply = (f, [x, y]) => [f.m[0][0] * x + f.m[0][1] * y + f.c[0], f.m[1][0] * x + f.m[1][1] * y + f.c[1]];
export const linear = (f, [x, y]) => [f.m[0][0] * x + f.m[0][1] * y, f.m[1][0] * x + f.m[1][1] * y];
// f ∘ g: g first
export const compose = (f, g) => ({
  m: [[f.m[0][0] * g.m[0][0] + f.m[0][1] * g.m[1][0], f.m[0][0] * g.m[0][1] + f.m[0][1] * g.m[1][1]],
      [f.m[1][0] * g.m[0][0] + f.m[1][1] * g.m[1][0], f.m[1][0] * g.m[0][1] + f.m[1][1] * g.m[1][1]]],
  c: apply(f, g.c),
});
export const aligned = (A, B, C) => Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) < EPS;

// the affine map sending A, B, C (not aligned) to A′, B′, C′: A′M′ = x A′B′ + y A′C′ when AM = x AB + y AC
export function fromThree(A, B, C, A2, B2, C2) {
  const u = [B[0] - A[0], B[1] - A[1]], v = [C[0] - A[0], C[1] - A[1]], d = u[0] * v[1] - u[1] * v[0];
  if (Math.abs(d) < EPS) return null;
  const u2 = [B2[0] - A2[0], B2[1] - A2[1]], v2 = [C2[0] - A2[0], C2[1] - A2[1]];
  // M = [u2 v2] · [u v]⁻¹, with [u v]⁻¹ = (1/d) (v₁ −v₀ ; −u₁ u₀)
  const inv = [[v[1] / d, -v[0] / d], [-u[1] / d, u[0] / d]];
  const m = [[u2[0] * inv[0][0] + v2[0] * inv[1][0], u2[0] * inv[0][1] + v2[0] * inv[1][1]],
             [u2[1] * inv[0][0] + v2[1] * inv[1][0], u2[1] * inv[0][1] + v2[1] * inv[1][1]]];
  const tidy = (x) => (Math.abs(x - Math.round(x * 1e6) / 1e6) < 1e-9 ? Math.round(x * 1e6) / 1e6 : x) + 0;
  const f = { m: m.map((r) => r.map(tidy)), c: [0, 0] };
  const MA = linear(f, A); f.c = [tidy(A2[0] - MA[0]), tidy(A2[1] - MA[1])];
  return f;
}

// the course's test: A = (a −b ; b a) or (a b ; b −a) with a² + b² = 1
export function matrixType(m) {
  const [[a1, a2], [b1, b2]] = m;
  if (close(a1, b2) && close(a2, -b1)) return { kind: 'direct', a: a1, b: b1 };
  if (close(a1, -b2) && close(a2, b1)) return { kind: 'indirect', a: a1, b: b1 };
  return { kind: 'other' };
}
export function isIsometry(f) { const t = matrixType(f.m); return t.kind !== 'other' && close(t.a * t.a + t.b * t.b, 1); }
// the similitude with the same action, or null: z′ = (a + ib) z + (a₃ + i b₃), or with z̄
export function toComplex(f) {
  const t = matrixType(f.m);
  if (t.kind === 'other' || close(t.a * t.a + t.b * t.b, 0)) return null;
  return { a: [t.a, t.b], b: [f.c[0], f.c[1]], conj: t.kind === 'indirect' };
}
// the affine form of a similitude
export function fromComplex(s) {
  const [p, q] = s.a;
  return s.conj ? { m: [[p, q], [q, -p]], c: [s.b[0], s.b[1]] } : { m: [[p, -q], [q, p]], c: [s.b[0], s.b[1]] };
}

// the invariant points: solve (A − I) X = −c. { kind: 'plane' | 'line' | 'point' | 'none', point?, dir? (degrees) }
export function invariant(f) {
  const n = [[f.m[0][0] - 1, f.m[0][1]], [f.m[1][0], f.m[1][1] - 1]], r = [-f.c[0], -f.c[1]], d = det2(n);
  if (Math.abs(d) > EPS) return { kind: 'point', point: [(r[0] * n[1][1] - n[0][1] * r[1]) / d, (n[0][0] * r[1] - r[0] * n[1][0]) / d].map((x) => (Math.abs(x) < 1e-12 ? 0 : x)) };
  const zero = n.every((row) => row.every((x) => Math.abs(x) < EPS));
  if (zero) return { kind: Math.abs(r[0]) < EPS && Math.abs(r[1]) < EPS ? 'plane' : 'none' };
  // rank 1: one nonzero row (a, b) gives the line a x + b y = r, provided the system is consistent
  const i = Math.hypot(...n[0]) >= Math.hypot(...n[1]) ? 0 : 1, [a, b] = n[i], j = 1 - i;
  // row j is λ row i: consistency needs r_j = λ r_i
  const lam = Math.abs(a) > Math.abs(b) ? n[j][0] / a : n[j][1] / b;
  if (Math.abs(r[j] - lam * r[i]) > 1e-7) return { kind: 'none' };
  const h = a * a + b * b, point = [(a * r[i]) / h, (b * r[i]) / h];
  let dir = (Math.atan2(a, -b) * 180) / Math.PI; dir = ((dir % 180) + 180) % 180; if (dir > 90) dir -= 180;
  return { kind: 'line', point, dir };
}

// what f is, in the course's words
export function nature(f) {
  const t = matrixType(f.m), D = det2(f.m), inv = invariant(f);
  if (Math.abs(D) < EPS) return { kind: 'flat', det: D, inv };
  if (t.kind !== 'other') {
    const k = Math.hypot(t.a, t.b), s = toComplex(f), d = S.describe(s);
    if (close(k, 1)) return { kind: t.kind === 'direct' ? 'displacement' : 'antidisplacement', sub: d.kind, describe: d, det: D, inv, complex: s };
    return { kind: 'similitude', direct: t.kind === 'direct', k, describe: d, det: D, inv, complex: s };
  }
  return { kind: 'affine', det: D, inv };
}

// the reflection in the line through P and Q, as a similitude (z′ = a z̄ + b, |a| = 1)
export function reflection(P, Q) {
  const theta = (Math.atan2(Q[1] - P[1], Q[0] - P[0]) * 180) / Math.PI;
  return S.fromParts({ direct: false, centre: P, k: 1, angle: theta });
}
export const projection = (M, P, Q) => {
  const u = [Q[0] - P[0], Q[1] - P[1]], t = ((M[0] - P[0]) * u[0] + (M[1] - P[1]) * u[1]) / (u[0] * u[0] + u[1] * u[1]);
  return [P[0] + t * u[0], P[1] + t * u[1]];
};
// the angle (D₁, D₂) modulo π, in ]−90 ; 90], in degrees
export function lineAngle(P1, Q1, P2, Q2) {
  const a1 = Math.atan2(Q1[1] - P1[1], Q1[0] - P1[0]), a2 = Math.atan2(Q2[1] - P2[1], Q2[0] - P2[0]);
  let t = ((a2 - a1) * 180) / Math.PI; t = ((t % 180) + 180) % 180; if (t > 90) t -= 180; if (close(t, -90)) t = 90;
  return Math.abs(t) < 1e-9 ? 0 : t;
}
// s_(D₂) ∘ s_(D₁): the course's two cases
export function twoReflections(P1, Q1, P2, Q2) {
  const s1 = reflection(P1, Q1), s2 = reflection(P2, Q2), f = S.compose(s2, s1), theta = lineAngle(P1, Q1, P2, Q2);
  if (theta === 0) {
    const H1 = P1, H2 = projection(P1, P2, Q2), u = [2 * (H2[0] - H1[0]), 2 * (H2[1] - H1[1])];
    return { kind: close(Math.hypot(...u), 0) ? 'identity' : 'translation', f, s1, s2, theta, H1, H2, vector: u };
  }
  const d1 = [Q1[0] - P1[0], Q1[1] - P1[1]], d2 = [Q2[0] - P2[0], Q2[1] - P2[1]], den = d1[0] * d2[1] - d1[1] * d2[0];
  const t = ((P2[0] - P1[0]) * d2[1] - (P2[1] - P1[1]) * d2[0]) / den, O = [P1[0] + t * d1[0], P1[1] + t * d1[1]];
  return { kind: 'rotation', f, s1, s2, theta, centre: O, angle: S.turn(2 * theta) };
}
