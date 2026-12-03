// Pure maths of the experiment `bezout`: the line a x + b y = c of the plane, its integer points, and the extended Euclidean
// table of (a, b) that produces one of them. Integer solutions exist exactly when gcd(a, b) divides c; from one solution
// (x0, y0) all the others are (x0 + k b/d, y0 - k a/d). No DOM.
import { gcd, extended } from "./euclid.js";

// The equations offered (a, b): coprime pairs, a pair with gcd 2 and pairs of consecutive Fibonacci numbers.
export const PAIRS = [[5, 3], [7, 5], [13, 8], [6, 4], [9, 6], [12, 7]];
export const RANGE = 10;   // the figure shows -10 <= x, y <= 10

// Integer points of a x + b y = c with |x|, |y| <= RANGE, x increasing.
export function latticePoints(a, b, c, range = RANGE) {
  const out = [];
  for (let x = -range; x <= range; x++) { const t = c - a * x; if (t % b === 0 && Math.abs(t / b) <= range) out.push([x, t / b]); }
  return out;
}

export function model(s) {
  const { a, b, c, x, y } = s, d = gcd(a, b), ext = extended(a, b), solvable = c % d === 0;
  // the particular solution the table gives: multiply Bézout's relation by c / d
  const particular = solvable ? [ext.u * (c / d), ext.v * (c / d)] : null;
  return {
    a, b, c, d, value: a * x + b * y, onLine: a * x + b * y === c, solvable, ext, u: ext.u, v: ext.v, particular,
    step: [b / d, -a / d], points: latticePoints(a, b, c),
  };
}

export const quantities = {
  u: (s) => model(s).u,
  v: (s) => model(s).v,
  gcd: (s) => model(s).d,
};
export const quantity = (name, s) => quantities[name](s);
