// Analyse 1: pure maths behind the interactive figures of the university lessons (no DOM).
// Every function here is deterministic and covered by tests/analysis1.test.mjs.

export const E = x => Math.floor(x);
const TAU = 2 * Math.PI;

// ------------------------------------------------------------------ catalogue of functions used by the figures
// f: the function (NaN outside its domain); df: its derivative where it exists; tex: a plain-text label.
export const FUNCS = {
  square: { label: 'x²', f: x => x * x, df: x => 2 * x },
  cube: { label: 'x³', f: x => x ** 3, df: x => 3 * x * x },
  sqrt: { label: '√x', f: x => (x >= 0 ? Math.sqrt(x) : NaN), df: x => (x > 0 ? 1 / (2 * Math.sqrt(x)) : NaN) },
  abs: { label: '|x|', f: x => Math.abs(x), df: x => (x === 0 ? NaN : Math.sign(x)) },
  step: { label: 'E(x)', f: E, df: x => (Number.isInteger(x) ? NaN : 0), jumps: true },
  sign: { label: 'signe de x', f: x => Math.sign(x), df: x => (x === 0 ? NaN : 0), jumps: true },
  sinInv: { label: 'sin(1/x)', f: x => (x === 0 ? NaN : Math.sin(1 / x)), df: x => (x === 0 ? NaN : -Math.cos(1 / x) / (x * x)), wild: true },
  xSinInv: { label: 'x sin(1/x)', f: x => (x === 0 ? 0 : x * Math.sin(1 / x)), df: x => (x === 0 ? NaN : Math.sin(1 / x) - Math.cos(1 / x) / x), wild: true },
  x2SinInv: { label: 'x² sin(1/x)', f: x => (x === 0 ? 0 : x * x * Math.sin(1 / x)), df: x => (x === 0 ? 0 : 2 * x * Math.sin(1 / x) - Math.cos(1 / x)), wild: true },
  sinc: { label: 'sin(x)/x', f: x => (x === 0 ? NaN : Math.sin(x) / x), df: x => (x === 0 ? NaN : (x * Math.cos(x) - Math.sin(x)) / (x * x)) },
  exp: { label: 'eˣ', f: Math.exp, df: Math.exp },
  ln: { label: 'ln x', f: x => (x > 0 ? Math.log(x) : NaN), df: x => (x > 0 ? 1 / x : NaN) },
  sin: { label: 'sin x', f: Math.sin, df: Math.cos },
  cos: { label: 'cos x', f: Math.cos, df: x => -Math.sin(x) },
  tan: { label: 'tan x', f: x => (Math.abs(Math.cos(x)) < 1e-12 ? NaN : Math.tan(x)), df: x => 1 / Math.cos(x) ** 2 },
  cubicPlus: { label: 'x³ + x', f: x => x ** 3 + x, df: x => 3 * x * x + 1 },
};

// ------------------------------------------------------------------ chapter 1: ε and δ
// Largest δ in (0, dmax] (on a grid of `steps` values) such that |f(x) - L| <= eps for every sampled x with
// 0 < |x - a| <= δ; 0 when even the smallest grid step fails. Sampling is fine enough for the figures' functions.
export function bestDelta(f, a, L, eps, dmax = 2, steps = 400, samples = 60) {
  let best = 0;
  for (let k = 1; k <= steps; k++) {
    const d = dmax * k / steps;
    if (!deltaWorks(f, a, L, eps, d, samples)) break;
    best = d;
  }
  return best;
}
// Does δ work? Returns the first witness x with |f(x) - L| > eps, or null.
export function deltaWitness(f, a, L, eps, d, samples = 240) {
  for (let i = 1; i <= samples; i++) {
    const t = d * i / samples;
    for (const x of [a - t, a + t]) {
      const y = f(x);
      if (!Number.isFinite(y)) continue;
      if (Math.abs(y - L) > eps + 1e-12) return x;
    }
  }
  return null;
}
export const deltaWorks = (f, a, L, eps, d, samples = 240) => deltaWitness(f, a, L, eps, d, samples) === null;

// ------------------------------------------------------------------ chapter 1: sequences
// Named sequences tending to a: the n-th term for n >= 1.
export const SEQUENCES = {
  harmonic: { label: 'a + 1/n', at: (a, n) => a + 1 / n },
  alternate: { label: 'a + (-1)ⁿ/n', at: (a, n) => a + (n % 2 ? -1 : 1) / n },
  peaks: { label: 'a + 1/(2nπ + π/2)', at: (a, n) => a + 1 / (TAU * n + Math.PI / 2) },
  troughs: { label: 'a + 1/(2nπ - π/2)', at: (a, n) => a + 1 / (TAU * n - Math.PI / 2) },
  left: { label: 'a - 1/n', at: (a, n) => a - 1 / n },
};
export const seqTerms = (seq, a, n) => Array.from({ length: n }, (_, k) => seq.at(a, k + 1));

// ------------------------------------------------------------------ chapter 2: bisection
// Steps of the bisection method for a continuous f with f(a) f(b) <= 0: list of [a, b] intervals.
export function bisection(f, a, b, steps = 10) {
  let fa = f(a);
  const out = [[a, b]];
  for (let k = 0; k < steps; k++) {
    const m = (a + b) / 2, fm = f(m);
    if (fm === 0) { out.push([m, m]); break; }
    if (Math.sign(fm) === Math.sign(fa)) { a = m; fa = fm; } else b = m;
    out.push([a, b]);
  }
  return out;
}
// All solutions of f(x) = y on [a, b] found by sign changes on a grid, refined by bisection.
export function solveAll(f, y, a, b, grid = 800) {
  const g = x => f(x) - y, roots = [];
  let x0 = a, g0 = g(a);
  if (Math.abs(g0) < 1e-12) roots.push(a);
  for (let i = 1; i <= grid; i++) {
    const x1 = a + (b - a) * i / grid, g1 = g(x1);
    if (Number.isFinite(g0) && Number.isFinite(g1)) {
      if (Math.abs(g1) < 1e-12) roots.push(x1);
      else if (g0 * g1 < 0 && Math.abs(g0) > 1e-12) {
        const iv = bisection(g, x0, x1, 50).at(-1); roots.push((iv[0] + iv[1]) / 2);
      }
    }
    x0 = x1; g0 = g1;
  }
  // a sign change across a jump is not a solution: keep only the points where f really takes the value y
  return roots.filter((r, i) => (i === 0 || Math.abs(r - roots[i - 1]) > 1e-9) && Math.abs(g(r)) < 1e-6 * (1 + Math.abs(y)));
}

// ------------------------------------------------------------------ chapter 4: rates of change
export const rate = (f, a, h) => (f(a + h) - f(a)) / h;

// ------------------------------------------------------------------ chapter 5: mean value theorem
// The points c in (a, b) where df(c) equals the slope of the chord (empty when the hypotheses fail and no c exists).
export function mvtPoints(fn, a, b) {
  const p = (fn.f(b) - fn.f(a)) / (b - a);
  const lo = Math.min(a, b), hi = Math.max(a, b), eps = (hi - lo) * 1e-6;
  return solveAll(fn.df, p, lo + eps, hi - eps).filter(c => Math.abs(fn.df(c) - p) < 1e-6);
}
export const chordSlope = (f, a, b) => (f(b) - f(a)) / (b - a);

// ------------------------------------------------------------------ chapter 5: Taylor
// k-th derivative at x of the five functions of the Taylor figure.
export const TAYLOR = {
  exp: { label: 'eˣ', f: Math.exp, d: (k, x) => Math.exp(x), dom: [-Infinity, Infinity] },
  sin: { label: 'sin x', f: Math.sin, d: (k, x) => Math.sin(x + k * Math.PI / 2), dom: [-Infinity, Infinity] },
  cos: { label: 'cos x', f: Math.cos, d: (k, x) => Math.cos(x + k * Math.PI / 2), dom: [-Infinity, Infinity] },
  ln1p: { label: 'ln(1 + x)', f: x => (x > -1 ? Math.log1p(x) : NaN), d: (k, x) => (x <= -1 ? NaN : k === 0 ? Math.log1p(x) : (k % 2 ? 1 : -1) * factorial(k - 1) / (1 + x) ** k), dom: [-1, Infinity] },
  geom: { label: '1/(1 - x)', f: x => (x < 1 ? 1 / (1 - x) : NaN), d: (k, x) => (x >= 1 ? NaN : factorial(k) / (1 - x) ** (k + 1)), dom: [-Infinity, 1] },
};
export function factorial(n) { let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; }
// Coefficients c_k = f^(k)(a) / k! for k = 0..n.
export const taylorCoeffs = (fn, a, n) => Array.from({ length: n + 1 }, (_, k) => fn.d(k, a) / factorial(k));
export const taylorEval = (coeffs, a, x) => coeffs.reduceRight((acc, c) => acc * (x - a) + c, 0);
// Lagrange bound M |x - a|^(n+1) / (n+1)!, with M = max |f^(n+1)| between a and x (sampled, endpoints included).
export function lagrangeBound(fn, a, n, x, samples = 200) {
  let M = 0;
  for (let i = 0; i <= samples; i++) {
    const v = Math.abs(fn.d(n + 1, a + (x - a) * i / samples));
    if (!Number.isFinite(v)) return Infinity;
    M = Math.max(M, v);
  }
  return M * Math.abs(x - a) ** (n + 1) / factorial(n + 1);
}

// ------------------------------------------------------------------ chapter 5: extrema of a family
export const FAMILIES = {
  quartic: { label: 'x⁴ − 2λx²', f: (l, x) => x ** 4 - 2 * l * x * x, df: (l, x) => 4 * x * (x * x - l) },
  cubic: { label: 'x³ − 3λx', f: (l, x) => x ** 3 - 3 * l * x, df: (l, x) => 3 * (x * x - l) },
  bump: { label: 'x e^(−λx²)', f: (l, x) => x * Math.exp(-l * x * x), df: (l, x) => (1 - 2 * l * x * x) * Math.exp(-l * x * x) },
};
// Critical points on [lo, hi] with their nature from the sign of f' on each side:
// 'max', 'min' or 'none' (f' keeps its sign: no extremum).
export function criticalPoints(df, lo, hi) {
  const roots = solveAll(df, 0, lo, hi, 1200);
  // also catch double roots (no sign change): local minima of |df| near zero
  const n = 1200, xs = [];
  for (let i = 1; i < n; i++) {
    const x = lo + (hi - lo) * i / n, h = (hi - lo) / n;
    const v = Math.abs(df(x));
    if (v < 1e-9 && v <= Math.abs(df(x - h)) && v <= Math.abs(df(x + h))) xs.push(x);
  }
  const all = [...roots, ...xs].sort((a, b) => a - b).filter((r, i, a) => i === 0 || Math.abs(r - a[i - 1]) > 1e-4);
  const d = (hi - lo) * 1e-3;
  return all.map(x => {
    const l = Math.sign(df(x - d)), r = Math.sign(df(x + d));
    return { x, kind: l > 0 && r < 0 ? 'max' : l < 0 && r > 0 ? 'min' : 'none' };
  });
}

// ------------------------------------------------------------------ drawing helper (pure)
// Polyline pieces of the graph of f on [x0, x1], broken where f is undefined, leaves [ymin, ymax] widely,
// or jumps (|Δy| larger than `jump` in screen units). `X` and `Y` map to screen coordinates.
export function graphPieces(f, x0, x1, X, Y, { n = 600, ymin = -1e9, ymax = 1e9, jump = 60 } = {}) {
  const pieces = []; let cur = [], prev = null;
  const span = ymax - ymin;
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, y = f(x);
    const ok = Number.isFinite(y) && y > ymin - span && y < ymax + span;
    if (!ok) { if (cur.length > 1) pieces.push(cur); cur = []; prev = null; continue; }
    const p = [X(x), Y(y)];
    if (prev && Math.abs(p[1] - prev[1]) > jump) { if (cur.length > 1) pieces.push(cur); cur = []; }
    cur.push(p); prev = p;
  }
  if (cur.length > 1) pieces.push(cur);
  return pieces;
}
export const piecesToPath = pieces => pieces.map(p => 'M' + p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')).join('');

// Number format of the figures: decimal comma, `d` decimals, trailing zeros removed.
export function fmt(x, d = 3) {
  if (!Number.isFinite(x)) return x > 0 ? '+∞' : x < 0 ? '−∞' : 'non défini';
  const s = (Math.abs(x) < 10 ** -d / 2 ? 0 : x).toFixed(d).replace(/\.?0+$/, '');
  return s.replace('-', '−').replace('.', ',');
}
