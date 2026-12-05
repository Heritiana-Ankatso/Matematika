// Pure maths of the experiment `euler-exp`: Euler's method for the function f with f′ = f and f(0) = 1 (the exponential), with n
// steps per unit, so the step is h = 1/n. Each step replaces the curve by its tangent over a length h: y_{k+1} = y_k + h y_k =
// (1 + h) y_k, so y_k = (1 + h)^k and the value reached at x = 1 is (1 + 1/n)^n, which increases with n towards e. No DOM.
export const LIMITS = { n: [1, 100] };
export const XMAX = 2;
// the corners (k h ; (1 + h)^k) of the broken line from x = 0 to x = XMAX
export function corners(n, xmax = XMAX) {
  const h = 1 / n, out = [];
  let y = 1;
  for (let k = 0; k <= Math.round(xmax * n); k++) { out.push([k * h, y]); y *= 1 + h; }
  return out;
}
// the value of the broken line at x = 1 (n steps from 0), by repeated multiplication
export function atOne(n) { let y = 1; for (let k = 0; k < n; k++) y *= 1 + 1 / n; return y; }
export function model(s) {
  const n = s.n, h = 1 / n, value = atOne(n);
  return { n, h, corners: corners(n), value, gap: Math.E - value, relative: (Math.E - value) / Math.E };
}
export const quantities = {
  atOne: (s) => atOne(s.n),
  gap: (s) => Math.E - atOne(s.n),
};
export const quantity = (name, s) => quantities[name](s);
