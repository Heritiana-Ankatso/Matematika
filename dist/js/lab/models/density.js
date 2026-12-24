// Pure maths of the density laboratory: three laws of a continuous random variable X (uniform on [0 ; 4], exponential of
// rate `rate`, normal N(mu, sigma^2)), their density, their distribution function and the area between a and b,
// P(a <= X <= b) = F(b) - F(a). The normal distribution function uses the erf series with positive terms (no cancellation).
export const LAWS = ["uniform", "exponential", "normal"];
export const UNIFORM = { lo: 0, hi: 4 };
const SQRT2PI = Math.sqrt(2 * Math.PI);

// erf(x) = 2/sqrt(pi) e^(-x^2) sum_n 2^n x^(2n+1) / (1 . 3 . 5 ... (2n+1))
export function erf(x) {
  const ax = Math.abs(x);
  if (ax > 7) return Math.sign(x);
  let term = ax, sum = ax;
  for (let n = 1; n < 400 && term > 1e-18 * sum; n++) { term *= (2 * ax * ax) / (2 * n + 1); sum += term; }
  return Math.sign(x) * (2 / Math.sqrt(Math.PI)) * Math.exp(-ax * ax) * sum;
}

export function pdf(s, x) {
  if (s.law === "uniform") return x >= UNIFORM.lo && x <= UNIFORM.hi ? 1 / (UNIFORM.hi - UNIFORM.lo) : 0;
  if (s.law === "exponential") return x >= 0 ? s.rate * Math.exp(-s.rate * x) : 0;
  const z = (x - s.mu) / s.sigma;
  return Math.exp(-z * z / 2) / (s.sigma * SQRT2PI);
}
export function cdf(s, x) {
  if (s.law === "uniform") return Math.min(1, Math.max(0, (x - UNIFORM.lo) / (UNIFORM.hi - UNIFORM.lo)));
  if (s.law === "exponential") return x < 0 ? 0 : 1 - Math.exp(-s.rate * x);
  return 0.5 * (1 + erf((x - s.mu) / (s.sigma * Math.SQRT2)));
}
export const mean = (s) => (s.law === "uniform" ? (UNIFORM.lo + UNIFORM.hi) / 2 : s.law === "exponential" ? 1 / s.rate : s.mu);
export const sd = (s) => (s.law === "uniform" ? (UNIFORM.hi - UNIFORM.lo) / Math.sqrt(12) : s.law === "exponential" ? 1 / s.rate : s.sigma);
export const between = (s, a, b) => cdf(s, b) - cdf(s, a);
// Part of the area at distance at most k standard deviations from the expectation.
export const within = (s, k) => between(s, mean(s) - k * sd(s), mean(s) + k * sd(s));

export function model(s) {
  return { ...s, prob: between(s, s.a, s.b), mean: mean(s), sd: sd(s), within1: within(s, 1), within2: within(s, 2), within3: within(s, 3) };
}
export const quantities = {
  prob: (s) => between(s, s.a, s.b),
  mean: (s) => mean(s),
  sd: (s) => sd(s),
  within1: (s) => within(s, 1),
  within2: (s) => within(s, 2),
  within3: (s) => within(s, 3),
};
export const quantity = (name, s) => quantities[name](s);
