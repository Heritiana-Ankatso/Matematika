// Pure maths of the experiment `modular`: multiplication by a on the dial of the residues 0, 1, ..., n - 1. Each k is sent to
// a k mod n; the map is a permutation (every residue receives exactly one arrow) exactly when gcd(a, n) = 1, and then the
// residue sent to 1 is the inverse of a modulo n, the coefficient u of Bézout's relation a u + n v = 1. No DOM.
import { gcd, extended } from "./euclid.js";

export const N_RANGE = [2, 30];
export const mod = (x, n) => ((x % n) + n) % n;

// The residue sent to 1, or null when a has no inverse modulo n (found by the extended algorithm, not by search).
export function inverse(a, n) {
  if (gcd(a, n) !== 1) return null;
  return mod(extended(a, n).u, n);
}

export function model(s) {
  const { n, a } = s, image = Array.from({ length: n }, (_, k) => mod(a * k, n));
  const hits = Array(n).fill(0);
  for (const j of image) hits[j]++;
  const reached = hits.filter((h) => h > 0).length, d = gcd(a, n);
  return { n, a, d, image, hits, reached, bijective: reached === n, inverse: inverse(a, n), missed: n - reached };
}

export const quantities = {
  inverse: (s) => model(s).inverse ?? NaN,
  reached: (s) => model(s).reached,
  gcd: (s) => model(s).d,
};
export const quantity = (name, s) => quantities[name](s);
