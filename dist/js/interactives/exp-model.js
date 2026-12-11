// The maths of the workshop « Fonctions exponentielle et logarithme » (exp-log.js), without the page: Euler's method
// for y′ = y, y(0) = 1, the tangents to y = eˣ and y = ln x, the symmetry about y = x, the bases a^x = e^(x ln a) and
// log_a x = ln x / ln a, and the sampling of a curve for drawing. Pure functions, tested in tests/interactives.test.mjs.

export const exp = Math.exp, ln = Math.log;

// Euler's method for y′ = y, y(0) = 1, with step h, on [x0, x1] (x0 ≤ 0 ≤ x1). Forward y(x + h) ≈ (1 + h) y(x),
// backward y(x − h) ≈ (1 − h) y(x). The points [x, y] in increasing x.
export function euler(h, x0, x1) {
  const right = [[0, 1]], left = [];
  for (let k = 1; k * h <= x1 + 1e-9; k++) right.push([k * h, right[k - 1][1] * (1 + h)]);
  let y = 1;
  for (let k = 1; -k * h >= x0 - 1e-9; k++) { y *= 1 - h; left.push([-k * h, y]); }
  return [...left.reverse(), ...right];
}
// Euler's value at x = 1 with step h = 1/n: (1 + 1/n)^n, which tends to e
export const eulerAtOne = (h) => (1 + h) ** Math.round(1 / h);

// the tangent to y = eˣ at a: y = eᵃ (x − a + 1). Its slope is the ordinate eᵃ, and it cuts the x-axis at a − 1, so the
// subtangent always has length 1.
export const expTangent = (a) => ({ slope: exp(a), intercept: exp(a) * (1 - a), root: a - 1 });
// the tangent to y = ln x at b > 0: y = (x − b)/b + ln b, of slope 1/b; it cuts the y-axis at ln b − 1
export const lnTangent = (b) => ({ slope: 1 / b, intercept: ln(b) - 1 });
// the symmetric of a point about the line y = x
export const mirror = ([x, y]) => [y, x];

// a^x = e^(x ln a) for a > 0, and log_a x = ln x / ln a for a > 0, a ≠ 1, x > 0
export const powBase = (a, x) => exp(x * ln(a));
export const logBase = (a, x) => ln(x) / ln(a);
// (a^x)′ = ln a · a^x and (log_a x)′ = 1 / (x ln a)
export const powSlope = (a, x) => ln(a) * powBase(a, x);
export const logSlope = (a, x) => 1 / (x * ln(a));

// y = f(x) sampled on [x0, x1] for drawing, cut into pieces where f is undefined or leaves [y0, y1]: a list of polylines
export function sample(f, x0, x1, y0, y1, steps = 240) {
  const out = [];
  let cur = [];
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps, y = f(x);
    if (Number.isFinite(y) && y >= y0 - 1 && y <= y1 + 1) cur.push([x, y]);
    else if (cur.length) { out.push(cur); cur = []; }
  }
  if (cur.length) out.push(cur);
  return out.filter((c) => c.length > 1);
}
