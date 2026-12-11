// Pure maths of weighted points in the plane (chapter « Barycentres », Malagasy Terminale C chapter 5, T11 S chapter 14).
// Points are [x, y], weights are real numbers. The Leibniz functions of the course:
//   vector f(M) = Σ αᵢ MAᵢ,  scalar φ(M) = Σ αᵢ MAᵢ²,  m = Σ αᵢ.
// If m ≠ 0 the barycentre G exists, f(M) = m MG and φ(M) = m MG² + φ(G); the level line φ(M) = k is a circle of
// centre G, the point G, or empty, as a = (k − φ(G)) / m is > 0, = 0 or < 0. If m = 0, f is a constant vector v and
// φ(M) = 2 MO · v + φ(O): the level line is a line perpendicular to v (v ≠ 0), or the plane or nothing (v = 0).
const EPS = 1e-9;
const sum = (a) => a.reduce((t, x) => t + x, 0);
export const mass = (w) => sum(w);
const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const tidy = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : x) || 0;
const tidyP = (p) => p.map(tidy);

// the barycentre of the system, or null when the weights add up to 0
export function barycentre(P, w) {
  const m = mass(w);
  if (Math.abs(m) < EPS) return null;
  return tidyP([sum(P.map((p, i) => w[i] * p[0])) / m, sum(P.map((p, i) => w[i] * p[1])) / m]);
}
// f(M) = Σ αᵢ MAᵢ
export const leibnizVector = (P, w, M) => tidyP([sum(P.map((p, i) => w[i] * (p[0] - M[0]))), sum(P.map((p, i) => w[i] * (p[1] - M[1])))]);
// φ(M) = Σ αᵢ MAᵢ²
export const leibnizScalar = (P, w, M) => tidy(sum(P.map((p, i) => w[i] * dot(sub(p, M), sub(p, M)))));
// AG = β / (α + β) AB for two points: the coefficient t with G = A + t AB
export const ratioOnLine = (a, b) => (Math.abs(a + b) < EPS ? null : tidy(b / (a + b)));

// the level line φ(M) = k, in the course's cases
export function levelLine(P, w, k) {
  const m = mass(w);
  if (Math.abs(m) > EPS) {
    const G = barycentre(P, w), phiG = leibnizScalar(P, w, G), a = tidy((k - phiG) / m);
    if (a > EPS) return { kind: 'circle', m, G, phiG, a, centre: G, radius: Math.sqrt(a) };
    if (a > -EPS) return { kind: 'point', m, G, phiG, a: 0, centre: G };
    return { kind: 'empty', m, G, phiG, a };
  }
  // m = 0: v = Σ αᵢ OAᵢ, φ(M) = φ(O) − 2 OM · v
  const v = leibnizVector(P, w, [0, 0]), phiO = leibnizScalar(P, w, [0, 0]), vv = dot(v, v);
  if (vv < EPS) return Math.abs(k - phiO) < EPS ? { kind: 'plane', m: 0, v, phiO } : { kind: 'none', m: 0, v, phiO };
  const c = (phiO - k) / 2; // the line OM · v = c
  return { kind: 'line', m: 0, v, phiO, c, point: tidyP([(c * v[0]) / vv, (c * v[1]) / vv]), dir: [-v[1], v[0]] };
}
// the locus MA · MB = k: MI² = k + AB²/4 with I the midpoint of [AB]
export function dotLocus(A, B, k) {
  const I = tidyP([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]), r2 = tidy(k + dot(sub(B, A), sub(B, A)) / 4);
  if (r2 > EPS) return { kind: 'circle', I, r2, centre: I, radius: Math.sqrt(r2) };
  if (r2 > -EPS) return { kind: 'point', I, r2: 0, centre: I };
  return { kind: 'empty', I, r2 };
}
export const scalarMAMB = (A, B, M) => tidy(dot(sub(A, M), sub(B, M)));
// the partial barycentre of the first `p` points, if their weights do not add up to 0 (associativity)
export function partial(P, w, p) { return barycentre(P.slice(0, p), w.slice(0, p)); }
// the chain G, G + α₁GA₁, G + α₁GA₁ + α₂GA₂, …: it comes back to G
export function chain(P, w, G) {
  const out = [G]; let cur = G;
  P.forEach((p, i) => { cur = [cur[0] + w[i] * (p[0] - G[0]), cur[1] + w[i] * (p[1] - G[1])]; out.push(cur); });
  return out;
}
