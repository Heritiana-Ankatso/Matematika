// Pure maths of the similitudes workshop (similitudes.js). A similitude is {a, b, conj}: z' = a z + b (direct) or
// z' = a z̄ + b (indirect), a ≠ 0, as in the Malagasy Terminale course (T12 C ch. 7, T12 D ch. 4). Points are [x, y].
// The complex arithmetic is the lab's (lab/models/similitude.js); this file adds what the workshop shows: building a
// similitude from its centre, ratio and angle or from two points and their images, its nature, its centre, its axis,
// the analytic form, the reduced form, the inverse and the powers. No DOM.
import { add, sub, mul, conj, abs, div, polar, tidy, arg, turn, apply, compose, fixedPoint } from '../lab/models/similitude.js';

export { add, sub, mul, conj, abs, div, polar, apply, compose, fixedPoint, turn };
const EPS = 1e-9;
const near = (x, y) => Math.abs(x - y) < EPS;
const nearP = (p, q) => abs(sub(p, q)) < EPS;
const T = (f) => ({ a: tidy(f.a), b: tidy(f.b), conj: !!f.conj });

// Direct: centre w, ratio k > 0, angle alpha (degrees): a = k e^{iα}, b = w(1 − a).
// Indirect: centre w, ratio k, direction theta (degrees) of the axis (D) through w: a = k e^{2iθ}, b = w − a w̄.
export function fromParts({ direct, centre: w, k, angle }) {
  if (direct) { const a = polar(k, angle); return T({ a, b: mul(w, sub([1, 0], a)), conj: false }); }
  const a = polar(k, 2 * angle);
  return T({ a, b: sub(w, mul(a, conj(w))), conj: true });
}
// The direct (or indirect) similitude that sends A to A2 and B to B2 (A ≠ B, A2 ≠ B2), else null.
export function fromTwoPoints(A, B, A2, B2, direct = true) {
  const d = sub(A, B), d2 = sub(B2, A2).map((v) => -v);
  if (abs(d) < EPS || abs(d2) < EPS) return null;
  const a = direct ? div(d2, d) : div(d2, conj(d));
  return T({ a, b: sub(A2, mul(a, direct ? A : conj(A))), conj: !direct });
}
export const inverse = (f) => (f.conj
  ? T({ a: div([1, 0], conj(f.a)), b: div(conj(f.b), conj(f.a)).map((v) => -v), conj: true })
  : T({ a: div([1, 0], f.a), b: div(f.b, f.a).map((v) => -v), conj: false }));
export const identity = () => ({ a: [1, 0], b: [0, 0], conj: false });
// f^n for n ≥ 0
export function power(f, n) { let g = identity(); for (let i = 0; i < n; i++) g = compose(f, g); return g; }
export const ratio = (f) => abs(f.a);
export const same = (f, g) => f.conj === g.conj && nearP(f.a, g.a) && nearP(f.b, g.b);

// z' = a z + b gives x' = p x − q y + x0, y' = q x + p y + y0; z' = a z̄ + b gives x' = p x + q y + x0, y' = q x − p y + y0
// (a = p + iq, b = x0 + i y0). Returned as coefficient rows [[cx, cy, c0], [dx, dy, d0]].
export function analytic(f) {
  const [p, q] = f.a, [x0, y0] = f.b;
  return f.conj ? [[p, q, x0], [q, -p, y0]] : [[p, -q, x0], [q, p, y0]];
}

// Everything the workshop says about f.
// kind: identity | translation | rotation | central (symétrie centrale) | homothety | similitude (direct)
//       reflection | glide | indirect (indirect with k ≠ 1)
// centre: the fixed point when there is exactly one; axis: {point, dir} for an indirect map (dir in degrees, ]-90, 90]);
// second: the second line (D') through the centre for an indirect map with k ≠ 1; vector: of a translation or a glide.
export function describe(f) {
  const k = ratio(f), A = arg(f.a);
  if (!f.conj) {
    const centre = fixedPoint(f);
    if (centre === null) return nearP(f.b, [0, 0]) ? { kind: 'identity', k: 1, angle: 0, centre: null } : { kind: 'translation', k: 1, angle: 0, centre: null, vector: f.b };
    let kind = 'similitude';
    if (near(k, 1)) kind = near(Math.abs(A), 180) ? 'central' : 'rotation';
    else if (near(A, 0) || near(Math.abs(A), 180)) kind = 'homothety';
    return { kind, k, angle: A, centre, hratio: kind === 'homothety' ? f.a[0] : null };
  }
  const dir = turn(A) / 2; // direction of the axis, ]-90, 90]
  if (near(k, 1)) {
    const t = add(mul(f.a, conj(f.b)), f.b); // f∘f is the translation by a b̄ + b
    const vector = tidy(t.map((v) => v / 2));
    const point = tidy(f.b.map((v) => v / 2)); // the midpoint of O and f(O) is on the axis
    const reflection = abs(vector) < EPS;
    return { kind: reflection ? 'reflection' : 'glide', k: 1, angle: null, centre: null, axis: { point, dir }, vector: reflection ? null : vector };
  }
  const centre = fixedPoint(f);
  return { kind: 'indirect', k, angle: null, centre, axis: { point: centre, dir }, second: { point: centre, dir: dir > 0 ? dir - 90 : dir + 90 } };
}
// A line through `point` with direction `dir` degrees, as an equation a x + b y = c with small whole or decimal numbers.
export function lineEquation({ point: [x, y], dir }) {
  const d = turn(dir);
  if (near(Math.abs(d), 90)) return { vertical: true, x };
  if (near(d, 0) || near(Math.abs(d), 180)) return { horizontal: true, y };
  const m = Math.tan((d * Math.PI) / 180);
  return { slope: Math.abs(m - Math.round(m)) < 1e-9 ? Math.round(m) : m, intercept: y - m * x };
}

// For a direct map with a centre: the rotation r(I, α) sends M to M1, then the homothety h(I, k) sends M1 to M'.
// For an indirect map with a centre: the reflection s_(D) sends M to M1, then h(Ω, k) sends M1 to M'.
// For a glide reflection: the reflection, then the translation. Returns the intermediate point M1 or null.
export function intermediate(f, M) {
  const d = describe(f);
  if (d.kind === 'similitude' || d.kind === 'homothety' || d.kind === 'rotation' || d.kind === 'central') {
    const r = { a: polar(1, d.angle), b: mul(d.centre, sub([1, 0], polar(1, d.angle))), conj: false };
    return tidy(apply(r, M));
  }
  if (d.kind === 'indirect' || d.kind === 'glide') {
    const s = fromParts({ direct: false, centre: d.axis.point, k: 1, angle: d.axis.dir });
    return tidy(apply(s, M));
  }
  return null;
}
export const area = (P) => Math.abs(P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
export const orientation = (A, B, C) => Math.sign((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]));
// oriented angle (degrees, ]-180, 180]) from vector u to vector v
export const angleBetween = (u, v) => arg(div(v, u));
