// Pure maths of the experiment `euclid` (Euclid's algorithm drawn as squares cut from a rectangle) and the arithmetic shared
// with `bezout` and `modular`: the chain of Euclidean divisions, the extended table (each remainder written a u + b v), the
// greedy tiling of an a × b rectangle by squares (one square size per division, the last one of side gcd(a, b)). No DOM.

export const gcd = (x, y) => { x = Math.abs(x); y = Math.abs(y); while (y) [x, y] = [y, x % y]; return x; };

// The divisions of Euclid's algorithm, larger number first: [{ n, d, q, r }] with n = d q + r and 0 <= r < d, ending at r = 0.
export function divisions(a, b) {
  let [n, d] = a >= b ? [a, b] : [b, a];
  const out = [];
  while (d > 0) { const q = Math.floor(n / d), r = n - q * d; out.push({ n, d, q, r }); [n, d] = [d, r]; }
  return out;
}

// The extended algorithm on (a, b) in this order: rows { r, q, u, v } with r = a u + b v; the first two rows are a and b,
// each next remainder is r(k-1) - q r(k), and the same combination is made on u and v. The last non-zero r is gcd(a, b),
// and its u, v are the Bézout coefficients the algorithm gives.
export function extended(a, b) {
  const rows = [{ r: a, q: null, u: 1, v: 0 }, { r: b, q: null, u: 0, v: 1 }];
  while (rows.at(-1).r !== 0) {
    const [p, c] = rows.slice(-2), q = Math.floor(p.r / c.r);
    c.q = q;
    rows.push({ r: p.r - q * c.r, q: null, u: p.u - q * c.u, v: p.v - q * c.v });
  }
  const last = rows.at(-2);
  return { rows, d: last.r, u: last.u, v: last.v };
}

// The squares of the greedy tiling of the rectangle [0, a] × [0, b]: at each step the largest square fits as many times as
// the quotient says, along the longer side; the rest is a smaller rectangle. Each square { x, y, side, step }.
export function squares(a, b) {
  const out = [];
  let x = 0, y = 0, w = a, h = b, step = 0;
  while (w > 0 && h > 0) {
    if (w >= h) { const q = Math.floor(w / h); for (let i = 0; i < q; i++) out.push({ x: x + i * h, y, side: h, step }); x += q * h; w -= q * h; }
    else { const q = Math.floor(h / w); for (let i = 0; i < q; i++) out.push({ x, y: y + i * w, side: w, step }); y += q * w; h -= q * w; }
    step++;
  }
  return out;
}

export const LIMITS = { a: [1, 40], b: [1, 26] };

export function model(s) {
  const steps = divisions(s.a, s.b), tiles = squares(s.a, s.b), d = gcd(s.a, s.b);
  return { a: s.a, b: s.b, gcd: d, steps, divisions: steps.length, squares: tiles.length, tiles, last: tiles.at(-1).side };
}

export const quantities = {
  gcd: (s) => model(s).gcd,
  divisions: (s) => model(s).divisions,
  squares: (s) => model(s).squares,
};
export const quantity = (name, s) => quantities[name](s);
