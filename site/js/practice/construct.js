// Geometric constructions with checkers: the practice item kind `construct` (graded by grade.js). Pure: no DOM, no clock,
// no randomness. Points are [x, y] in an orthonormal frame; given coordinates are numbers or strings (decimal comma or
// point, at most 3 decimals, |x|, |y| <= 50), parameters may also be fractions a/b.
//
// CONSTRUCTIONS[id] = { title, given, asks, params, open?, unordered?, solve, solveAll, verify, degenerate, task, explain }
//   solve(given, params)               the first method, a formula: one answer { askId: [x, y] }
//   solveAll(given, params)            every valid answer by the first method (two only for an open construction)
//   verify(given, params, answer, tol) the SECOND, independent method: every valid answer is recomputed another way (line
//                                      intersections by Cramer's rule, intersections of circles, angle bisectors, powers of
//                                      the rotation by 15 degrees); a point within tol of a valid answer is accepted, a point
//                                      farther is refused, with reasons read from the defining properties. `answer` may hold
//                                      only some of the asks (an unordered construction needs them all).
//   degenerate(given, params)          null, or { fr, en }: missing or huge data, coincident or too close points, flat
//                                      triangles (an angle under 10 degrees), a point on the line or inside the circle, answers
//                                      too close to each other or too far away (|x|, |y| > 200) for the tolerance to decide.
//   traps(given, params)               typical wrong answers [{ k, p }] (the centroid for the incentre, the ratio 1/k, the
//                                      other sense of rotation, a given point...): validateItem refuses an item where one of them lies within
//                                      2 tol of a valid answer while being a different point, so a wrong method never passes.
//   open: several valid answers, any one accepted; unordered: the asked points may be given in any order.
// constructItem(construct, given, opts) writes the whole item (statement, data list, format, explanation) from the
// checker and the data, so the wording is generated, never copied by hand.

const P = (fr, en) => ({ fr, en });
const L = (f) => ({ fr: f('fr'), en: f('en') });

// ------------------------------------------------------------------ vectors
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const len = (a) => Math.hypot(a[0], a[1]);
const dist = (a, b) => len(sub(a, b));
const perp = (a) => [-a[1], a[0]];
const unit = (a) => mul(a, 1 / len(a));
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
/** The point X with n1 . X = c1 and n2 . X = c2 (Cramer's rule). */
const cramer = (n1, c1, n2, c2) => { const det = cross(n1, n2); return [(c1 * n2[1] - n1[1] * c2) / det, (n1[0] * c2 - c1 * n2[0]) / det]; };
const lineDist = (X, A, B) => Math.abs(cross(sub(B, A), sub(X, A))) / dist(A, B);
/** The two common points of the circles (C1, r1) and (C2, r2) (assumed to meet). */
function circles(C1, r1, C2, r2) {
  const d = dist(C1, C2), a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const u = unit(sub(C2, C1)), base = add(C1, mul(u, a));
  return [add(base, mul(perp(u), h)), sub(base, mul(perp(u), h))];
}
const rotCS = (O, A, c, s) => { const v = sub(A, O); return [O[0] + c * v[0] - s * v[1], O[1] + s * v[0] + c * v[1]]; };
const angleAt = (V, X, Y) => { const u = sub(X, V), w = sub(Y, V); return Math.acos(Math.max(-1, Math.min(1, dot(u, w) / (len(u) * len(w))))) * 180 / Math.PI; };

// ------------------------------------------------------------------ numbers
const MINUS = /[−–—]/g;
/** A plain number from a number or a string: integer, decimal (comma or point, or {,}), fraction a/b. NaN when unreadable. */
export function num(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
  if (typeof v !== 'string') return NaN;
  const s = v.replace(/[\s   ]/g, '').replace(MINUS, '-').replace(/\{,\}/g, ',');
  let m = s.match(/^([+-]?\d+)\/([+-]?\d+)$/);
  if (m) { const d = Number(m[2]); return d ? Number(m[1]) / d : NaN; }
  m = s.match(/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/);
  return m ? Number(s.replace(',', '.')) : NaN;
}
/** The given points as numbers: { A: [x, y] } (null for a point that is not a pair). */
export function pointsOf(given) {
  // fromEntries, never out[k] = ...: an own key "__proto__" (JSON.parse makes one) must stay a plain key, not a prototype
  return Object.fromEntries(Object.entries(given || {}).map(([k, v]) => [k, Array.isArray(v) && v.length === 2 ? [num(v[0]), num(v[1])] : null]));
}
const paramsOf = (params) => Object.fromEntries(Object.entries(params || {}).map(([k, v]) => [k, num(v)]));
/** A computed coordinate for the correction: rounded to 4 decimals, with whether that is exact. */
export function roundNum(x, lang = 'fr') {
  const scaled = x * 1e4, r = Math.round(scaled), exact = Math.abs(scaled - r) < 1e-5 * Math.max(1, Math.abs(x));
  let s = (Math.abs(r) / 1e4).toFixed(4).replace(/\.?0+$/, '');
  if (lang !== 'en') s = s.replace('.', ',');
  return { text: (r < 0 ? '−' : '') + s, exact };
}
/** "M = (3 ; 4)", or "M ≈ (0,3333 ; 2)" when a coordinate is rounded. */
export function pointText(label, p, lang = 'fr') {
  const x = roundNum(p[0], lang), y = roundNum(p[1], lang);
  return `${label} ${x.exact && y.exact ? '=' : '≈'} (${x.text} ; ${y.text})`;
}
/** A datum as written in a statement: the decimal separator of the language, '-' as the minus sign, fractions kept. */
export function dataText(v, lang = 'fr') {
  const s = (typeof v === 'number' ? String(v) : String(v).trim()).replace(MINUS, '-').replace(/\{,\}/g, ',').replace(/\s+/g, '');
  return s.includes('/') ? s : lang === 'en' ? s.replace(',', '.') : s.replace('.', ',');
}

// ------------------------------------------------------------------ shared checks
const MIN = 0.5, GIVEN_MAX = 50, ANSWER_MAX = 200, MIN_ANGLE = 10;
const R = {
  close: (a, b) => P(`Les points ${a} et ${b} sont confondus ou trop proches (moins de 0,5).`, `The points ${a} and ${b} coincide or are too close (less than 0.5 apart).`),
  flat: (t) => P(`Le triangle ${t} est trop aplati : un de ses angles est inférieur à ${MIN_ANGLE}°.`, `The triangle ${t} is too flat: one of its angles is under ${MIN_ANGLE}°.`),
  onLine: (a, l) => P(`Le point ${a} est sur la droite (${l}) ou trop près d'elle.`, `The point ${a} is on the line (${l}) or too close to it.`),
  param: (p) => P(`Le paramètre ${p} manque, est illisible ou ne convient pas.`, `The parameter ${p} is missing, unreadable or not suitable.`),
  given: (a) => P(`Le point ${a} manque ou ses coordonnées sont illisibles.`, `The point ${a} is missing or its coordinates are unreadable.`),
  big: () => P(`Les coordonnées des points donnés doivent rester entre -${GIVEN_MAX} et ${GIVEN_MAX}.`, `The coordinates of the given points must stay between -${GIVEN_MAX} and ${GIVEN_MAX}.`),
  far: () => P(`Le point cherché est trop loin des points donnés (une coordonnée dépasse ${ANSWER_MAX}).`, `The point sought is too far from the given points (a coordinate exceeds ${ANSWER_MAX}).`),
  answersClose: () => P('Les réponses possibles sont trop proches les unes des autres pour être distinguées.', 'The possible answers are too close to each other to be told apart.'),
};
function triangle(g, a, b, c) {
  const [A, B, C] = [g[a], g[b], g[c]];
  for (const [x, y, X, Y] of [[a, b, A, B], [b, c, B, C], [a, c, A, C]]) if (dist(X, Y) < MIN) return R.close(x, y);
  if (Math.min(angleAt(A, B, C), angleAt(B, A, C), angleAt(C, A, B)) < MIN_ANGLE) return R.flat(a + b + c);
  return null;
}
const tolText = (tol, lang) => dataText(tol, lang);
// reasons refusing an answer
const W = {
  notOnLine: (m, l) => P(`${m} n'est pas sur la droite (${l}).`, `${m} is not on the line (${l}).`),
  notEqual: (m, a, b) => P(`Les distances ${m}${a} et ${m}${b} ne sont pas égales.`, `The distances ${m}${a} and ${m}${b} are not equal.`),
  notPerp: (l1, l2) => P(`Les droites (${l1}) et (${l2}) ne sont pas perpendiculaires.`, `The lines (${l1}) and (${l2}) are not perpendicular.`),
  isGiven: (m, a) => P(`Le point ${m} que tu donnes est le point ${a}.`, `The point ${m} you give is the point ${a}.`),
  twice: (m, n) => P(`Tu as donné deux fois le même point : ${m} et ${n} doivent être distincts.`, `You gave the same point twice: ${m} and ${n} must be distinct.`),
  far: (m, tol) => P(`Le point ${m} n'est pas à moins de ${tolText(tol, 'fr')} du point attendu.`, `The point ${m} is not within ${tolText(tol, 'en')} of the expected point.`),
};

// ------------------------------------------------------------------ the constructions
const centroidOf = (g) => mul(add(add(g.A, g.B), g.C), 1 / 3);
const DEFS = {
  midpoint: {
    title: P('Milieu d’un segment', 'Midpoint of a segment'), given: ['A', 'B'], asks: ['M'],
    solve: (g) => ({ M: [(g.A[0] + g.B[0]) / 2, (g.A[1] + g.B[1]) / 2] }),
    // the point of (AB) on the perpendicular bisector: (B - A) . M = (|B|² - |A|²) / 2 and perp(B - A) . M = perp(B - A) . A
    alt: (g) => { const n = sub(g.B, g.A); return [{ M: cramer(n, (dot(g.B, g.B) - dot(g.A, g.A)) / 2, perp(n), dot(perp(n), g.A)) }]; },
    props: (g, p, a, tol) => {
      const out = [];
      if (lineDist(a.M, g.A, g.B) > tol) out.push(W.notOnLine('M', 'AB'));
      if (Math.abs(dist(a.M, g.A) - dist(a.M, g.B)) > tol) out.push(W.notEqual('M', 'A', 'B'));
      return out;
    },
    degen: (g) => (dist(g.A, g.B) < MIN ? R.close('A', 'B') : null),
    task: () => P('Construis le milieu M du segment [AB].', 'Construct the midpoint M of the segment [AB].'),
    explain: (g, p, s) => L((l) => (l === 'fr'
      ? `Les coordonnées du milieu sont les moyennes de celles de A et de B : M = ((xA + xB)/2 ; (yA + yB)/2), d'où ${pointText('M', s.M, l)}.`
      : `The coordinates of the midpoint are the means of those of A and B: M = ((xA + xB)/2 ; (yA + yB)/2), so ${pointText('M', s.M, l)}.`)),
  },
  parallelogram: {
    title: P('Quatrième sommet d’un parallélogramme', 'Fourth vertex of a parallelogram'), given: ['A', 'B', 'C'], asks: ['D'],
    solve: (g) => ({ D: [g.A[0] + g.C[0] - g.B[0], g.A[1] + g.C[1] - g.B[1]] }),
    // the diagonals [AC] and [BD] share their midpoint: D is the image of B by the point reflection in the midpoint of [AC]
    alt: (g) => [{ D: sub(mul(mid(g.A, g.C), 2), g.B) }],
    props: (g, p, a, tol) => {
      const out = [];
      if (dist(mid(g.A, g.C), mid(g.B, a.D)) > tol / 2) out.push(P('Les diagonales [AC] et [BD] n’ont pas le même milieu.', 'The diagonals [AC] and [BD] do not share their midpoint.'));
      const others = [add(sub(g.A, g.C), g.B), add(sub(g.C, g.A), g.B)];   // ABDC and ADBC orders
      if (others.some((o) => dist(o, a.D) <= tol)) out.push(P('C’est bien un parallélogramme, mais pas ABCD avec les sommets dans cet ordre.', 'That is a parallelogram, but not ABCD with the vertices in this order.'));
      return out;
    },
    degen: (g) => triangle(g, 'A', 'B', 'C'),
    traps: (g) => [{ k: 'D', p: add(sub(g.A, g.C), g.B) }, { k: 'D', p: add(sub(g.C, g.A), g.B) }],
    task: () => P('Construis le point D tel que ABCD soit un parallélogramme (sommets dans cet ordre).', 'Construct the point D such that ABCD is a parallelogram (vertices in this order).'),
    explain: (g, p, s) => L((l) => (l === 'fr'
      ? `ABCD est un parallélogramme exactement quand ses diagonales [AC] et [BD] ont le même milieu, ce qui donne D = A + C - B, coordonnée par coordonnée : ${pointText('D', s.D, l)}.`
      : `ABCD is a parallelogram exactly when its diagonals [AC] and [BD] share their midpoint, which gives D = A + C - B, coordinate by coordinate: ${pointText('D', s.D, l)}.`)),
  },
  foot: {
    title: P('Projeté orthogonal sur une droite', 'Foot of a perpendicular'), given: ['A', 'P', 'Q'], asks: ['H'],
    solve: (g) => { const u = sub(g.Q, g.P), t = dot(sub(g.A, g.P), u) / dot(u, u); return { H: add(g.P, mul(u, t)) }; },
    // (H - A) . PQ = 0 and H on (PQ), by Cramer's rule
    alt: (g) => { const u = sub(g.Q, g.P); return [{ H: cramer(u, dot(u, g.A), perp(u), dot(perp(u), g.P)) }]; },
    props: (g, p, a, tol) => {
      const out = [];
      if (lineDist(a.H, g.P, g.Q) > tol) out.push(W.notOnLine('H', 'PQ'));
      if (Math.abs(dot(sub(a.H, g.A), unit(sub(g.Q, g.P)))) > tol) out.push(W.notPerp('AH', 'PQ'));
      return out;
    },
    degen: (g) => (dist(g.P, g.Q) < MIN ? R.close('P', 'Q') : lineDist(g.A, g.P, g.Q) < MIN ? R.onLine('A', 'PQ') : null),
    task: () => P('Construis le projeté orthogonal H du point A sur la droite (PQ).', 'Construct the foot H of the perpendicular from the point A to the line (PQ).'),
    explain: (g, p, s) => L((l) => (l === 'fr'
      ? `H est sur (PQ) et (AH) est perpendiculaire à (PQ) : H = P + t·PQ (vecteurs) avec t = (PA · PQ) / PQ², d'où ${pointText('H', s.H, l)}.`
      : `H lies on (PQ) and (AH) is perpendicular to (PQ): H = P + t·PQ (vectors) with t = (PA · PQ) / PQ², so ${pointText('H', s.H, l)}.`)),
  },
  reflection: {
    title: P('Symétrique par rapport à une droite', 'Reflection in a line'), given: ['A', 'P', 'Q'], asks: ['B'],
    solve: (g) => { const u = sub(g.Q, g.P), H = add(g.P, mul(u, dot(sub(g.A, g.P), u) / dot(u, u))); return { B: sub(mul(H, 2), g.A) }; },
    // the matrix of the reflection in a line of angle t: [[cos 2t, sin 2t], [sin 2t, -cos 2t]]
    alt: (g) => {
      const t = Math.atan2(g.Q[1] - g.P[1], g.Q[0] - g.P[0]), c = Math.cos(2 * t), s = Math.sin(2 * t), d = sub(g.A, g.P);
      return [{ B: [g.P[0] + c * d[0] + s * d[1], g.P[1] + s * d[0] - c * d[1]] }];
    },
    props: (g, p, a, tol) => {
      const out = [], u = unit(sub(g.Q, g.P));
      if (lineDist(mid(g.A, a.B), g.P, g.Q) > tol / 2) out.push(P('Le milieu de [AB] n’est pas sur la droite (PQ).', 'The midpoint of [AB] is not on the line (PQ).'));
      if (Math.abs(dot(sub(a.B, g.A), u)) > tol) out.push(W.notPerp('AB', 'PQ'));
      const H = DEFS.foot.solve(g).H;
      if (dist(a.B, H) <= tol) out.push(P('C’est le projeté orthogonal de A sur (PQ), pas son symétrique.', 'That is the foot of the perpendicular from A, not the reflection of A.'));
      return out;
    },
    degen: (g) => DEFS.foot.degen(g),
    traps: (g) => [{ k: 'B', p: DEFS.foot.solve(g).H }],
    task: () => P('Construis le symétrique B du point A par rapport à la droite (PQ).', 'Construct the reflection B of the point A in the line (PQ).'),
    explain: (g, p, s) => L((l) => (l === 'fr'
      ? `(PQ) est la médiatrice de [AB] : on calcule le projeté orthogonal H de A sur (PQ), qui est le milieu de [AB], puis B = 2H - A, d'où ${pointText('B', s.B, l)}.`
      : `(PQ) is the perpendicular bisector of [AB]: compute the foot H of the perpendicular from A to (PQ), which is the midpoint of [AB], then B = 2H - A, so ${pointText('B', s.B, l)}.`)),
  },
  circumcentre: {
    title: P('Centre du cercle circonscrit', 'Circumcentre of a triangle'), given: ['A', 'B', 'C'], asks: ['O'],
    solve: (g) => {
      const [ax, ay] = g.A, [bx, by] = g.B, [cx, cy] = g.C, D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
      const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
      return { O: [(a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / D, (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / D] };
    },
    // the perpendicular bisectors of [AB] and [BC] as parametric lines, met by a cross product
    alt: (g) => {
      const m1 = mid(g.A, g.B), d1 = perp(sub(g.B, g.A)), m2 = mid(g.B, g.C), d2 = perp(sub(g.C, g.B));
      return [{ O: add(m1, mul(d1, cross(sub(m2, m1), d2) / cross(d1, d2))) }];
    },
    props: (g, p, a, tol) => {
      const out = [], [ra, rb, rc] = ['A', 'B', 'C'].map((k) => dist(a.O, g[k]));
      if (Math.max(ra, rb, rc) - Math.min(ra, rb, rc) > tol) out.push(P('Les distances OA, OB et OC ne sont pas égales.', 'The distances OA, OB and OC are not equal.'));
      const G = mul(add(add(g.A, g.B), g.C), 1 / 3);
      if (dist(a.O, G) <= tol) out.push(P('Ce point est le centre de gravité, pas le centre du cercle circonscrit.', 'That point is the centroid, not the circumcentre.'));
      return out;
    },
    degen: (g) => triangle(g, 'A', 'B', 'C'),
    traps: (g) => [centroidOf(g), DEFS['centroid-orthocentre'].solve(g).H, DEFS.incentre.solve(g).I].map((p) => ({ k: 'O', p })),
    task: () => P('Construis le centre O du cercle circonscrit au triangle ABC.', 'Construct the centre O of the circumcircle of the triangle ABC.'),
    explain: (g, p, s) => L((l) => (l === 'fr'
      ? `Le centre du cercle circonscrit est à égale distance des trois sommets : c'est l'intersection des médiatrices de [AB] et de [BC], solution du système OA² = OB² et OB² = OC², d'où ${pointText('O', s.O, l)}.`
      : `The circumcentre is equidistant from the three vertices: it is where the perpendicular bisectors of [AB] and [BC] meet, the solution of OA² = OB² and OB² = OC², so ${pointText('O', s.O, l)}.`)),
  },
  'centroid-orthocentre': {
    title: P('Centre de gravité et orthocentre', 'Centroid and orthocentre'), given: ['A', 'B', 'C'], asks: ['G', 'H'],
    solve: (g) => {
      const S = add(add(g.A, g.B), g.C), O = DEFS.circumcentre.solve(g).O;
      return { G: mul(S, 1 / 3), H: sub(S, mul(O, 2)) };   // Euler: OH = OA + OB + OC
    },
    // G two thirds of the way along the median from A; H where the altitudes from A and B meet (Cramer's rule)
    alt: (g) => {
      const n1 = sub(g.C, g.B), n2 = sub(g.C, g.A);
      return [{ G: add(g.A, mul(sub(mid(g.B, g.C), g.A), 2 / 3)), H: cramer(n1, dot(n1, g.A), n2, dot(n2, g.B)) }];
    },
    props: (g, p, a, tol) => {
      const out = [], s = DEFS['centroid-orthocentre'].solve(g);
      if (a.G) {
        if (lineDist(a.G, g.A, mid(g.B, g.C)) > tol) out.push(P('G n’est pas sur la médiane issue de A.', 'G is not on the median from A.'));
        else if (lineDist(a.G, g.B, mid(g.A, g.C)) > tol) out.push(P('G n’est pas sur la médiane issue de B.', 'G is not on the median from B.'));
      }
      if (a.H) {
        if (Math.abs(dot(sub(a.H, g.A), unit(sub(g.C, g.B)))) > tol) out.push(W.notPerp('AH', 'BC'));
        else if (Math.abs(dot(sub(a.H, g.B), unit(sub(g.C, g.A)))) > tol) out.push(W.notPerp('BH', 'AC'));
        if (dist(a.H, DEFS.circumcentre.solve(g).O) <= tol) out.push(P('Ce point H est le centre du cercle circonscrit, pas l’orthocentre.', 'That point H is the circumcentre, not the orthocentre.'));
      }
      if ((a.G && dist(a.G, s.H) <= tol) || (a.H && dist(a.H, s.G) <= tol)) out.push(P('Tu as peut-être échangé G et H.', 'You may have swapped G and H.'));
      return out;
    },
    degen: (g) => {
      const t = triangle(g, 'A', 'B', 'C');
      if (t) return t;
      const s = DEFS['centroid-orthocentre'].solve(g);
      if (dist(s.G, s.H) < MIN) return P('Le triangle est presque équilatéral : G, H et le centre du cercle circonscrit sont presque confondus.', 'The triangle is nearly equilateral: G, H and the circumcentre almost coincide.');
      if (['A', 'B', 'C'].some((k) => dist(s.H, g[k]) < MIN)) return P('Le triangle est presque rectangle : l’orthocentre est presque un sommet.', 'The triangle is nearly right angled: the orthocentre is almost a vertex.');
      return null;
    },
    traps: (g) => {
      const s = DEFS['centroid-orthocentre'].solve(g), O = DEFS.circumcentre.solve(g).O, I = DEFS.incentre.solve(g).I;
      return [{ k: 'G', p: s.H }, { k: 'G', p: O }, { k: 'G', p: I }, { k: 'H', p: s.G }, { k: 'H', p: O }, { k: 'H', p: I }];
    },
    task: (p, ask) => {
      const fr = { G: 'le centre de gravité G', H: 'l’orthocentre H' }, en = { G: 'the centroid G', H: 'the orthocentre H' };
      return P(`Construis ${ask.map((k) => fr[k]).join(' et ')} du triangle ABC.`, `Construct ${ask.map((k) => en[k]).join(' and ')} of the triangle ABC.`);
    },
    explain: (g, p, s, ask) => L((l) => ask.map((k) => (k === 'G'
      ? (l === 'fr' ? `Le centre de gravité est la moyenne des trois sommets : G = (A + B + C)/3, d'où ${pointText('G', s.G, l)}.` : `The centroid is the mean of the three vertices: G = (A + B + C)/3, so ${pointText('G', s.G, l)}.`)
      : (l === 'fr' ? `L'orthocentre est l'intersection des hauteurs : on résout (AH) ⊥ (BC) et (BH) ⊥ (AC) ; avec le centre O du cercle circonscrit on a aussi H = A + B + C - 2O (droite d'Euler), d'où ${pointText('H', s.H, l)}.` : `The orthocentre is where the altitudes meet: solve (AH) ⊥ (BC) and (BH) ⊥ (AC); with the circumcentre O also H = A + B + C - 2O (Euler line), so ${pointText('H', s.H, l)}.`))).join(' ')),
  },
  'bisector-point': {
    title: P('Point de la médiatrice à une distance donnée', 'Point of a perpendicular bisector at a given distance'), given: ['A', 'B'], asks: ['M'], params: ['d'], open: true,
    solve: (g, p) => ({ M: add(mid(g.A, g.B), mul(unit(perp(sub(g.B, g.A))), p.d)) }),
    solveAll: (g, p) => [1, -1].map((s) => ({ M: add(mid(g.A, g.B), mul(unit(perp(sub(g.B, g.A))), s * p.d)) })),
    // the points at distance sqrt(AB²/4 + d²) from both A and B: the two common points of two circles
    alt: (g, p) => { const r = Math.sqrt(dist(g.A, g.B) ** 2 / 4 + p.d * p.d); return circles(g.A, r, g.B, r).map((M) => ({ M })); },
    props: (g, p, a, tol) => {
      const out = [];
      if (Math.abs(dist(a.M, g.A) - dist(a.M, g.B)) > tol) out.push(W.notEqual('M', 'A', 'B'));
      if (Math.abs(dist(a.M, mid(g.A, g.B)) - p.d) > tol) out.push(P('La distance de M au milieu de [AB] n’est pas celle demandée.', 'The distance from M to the midpoint of [AB] is not the one asked for.'));
      return out;
    },
    degen: (g, p) => (dist(g.A, g.B) < MIN ? R.close('A', 'B') : !(p.d >= MIN && p.d <= 100) ? R.param('d') : null),
    task: (p, ask, raw) => L((l) => (l === 'fr'
      ? `Construis un point M de la médiatrice du segment [AB] situé à la distance ${dataText(raw.d, l)} du milieu de [AB]. Il y a deux tels points : donne l'un des deux.`
      : `Construct a point M of the perpendicular bisector of the segment [AB] at distance ${dataText(raw.d, l)} from the midpoint of [AB]. There are two such points: give either one.`)),
    explain: (g, p, s, ask, all) => L((l) => (l === 'fr'
      ? `La médiatrice passe par le milieu I de [AB] et a pour direction un vecteur unitaire u orthogonal à AB ; les points cherchés sont I + d·u et I - d·u : ${all.map((x) => pointText('M', x.M, l)).join(' ou ')}.`
      : `The perpendicular bisector goes through the midpoint I of [AB] in the direction of a unit vector u orthogonal to AB; the points sought are I + d·u and I - d·u: ${all.map((x) => pointText('M', x.M, l)).join(' or ')}.`)),
  },
  'tangent-points': {
    title: P('Points de contact des tangentes issues d’un point', 'Tangent points from an outside point'), given: ['O', 'A'], asks: ['T', 'U'], params: ['r'], unordered: true,
    solve: (g, p) => {
      const D = dist(g.O, g.A), t = Math.atan2(g.A[1] - g.O[1], g.A[0] - g.O[0]), al = Math.acos(p.r / D);
      return { T: [g.O[0] + p.r * Math.cos(t + al), g.O[1] + p.r * Math.sin(t + al)], U: [g.O[0] + p.r * Math.cos(t - al), g.O[1] + p.r * Math.sin(t - al)] };
    },
    // Thales: a contact point is on the circle of diameter [OA]
    alt: (g, p) => { const [T, U] = circles(g.O, p.r, mid(g.O, g.A), dist(g.O, g.A) / 2); return [{ T, U }]; },
    props: (g, p, a, tol) => {
      const out = [];
      for (const k of ['T', 'U']) {
        if (!a[k]) continue;
        if (Math.abs(dist(a[k], g.O) - p.r) > tol) out.push(P(`${k} n’est pas sur le cercle.`, `${k} is not on the circle.`));
        else if (dist(a[k], g.A) > 1e-9 && Math.abs(dot(unit(sub(a[k], g.O)), unit(sub(a[k], g.A)))) * dist(a[k], g.A) > tol) out.push(W.notPerp(`O${k}`, `A${k}`));
      }
      if (a.T && a.U && dist(a.T, a.U) <= 2 * tol) out.push(W.twice('T', 'U'));
      return out;
    },
    degen: (g, p) => {
      if (!(p.r >= MIN && p.r <= 100)) return R.param('r');
      const D = dist(g.O, g.A);
      if (D - p.r < MIN) return P('Le point A est dans le disque ou trop près du cercle.', 'The point A is inside the disc or too close to the circle.');
      if (2 * p.r * Math.sqrt(1 - (p.r / D) ** 2) < MIN) return R.answersClose();
      return null;
    },
    intro: (raw) => L((l) => (l === 'fr' ? `Le cercle C a pour centre O et pour rayon ${dataText(raw.r, l)}.` : `The circle C has centre O and radius ${dataText(raw.r, l)}.`)),
    task: () => P('Les deux tangentes au cercle C qui passent par A touchent C en T et en U. Construis T et U ; tu peux les donner dans n’importe quel ordre.',
      'The two tangents to the circle C through A touch C at T and at U. Construct T and U; you may give them in either order.'),
    explain: (g, p, s) => L((l) => (l === 'fr'
      ? `Un point T du cercle est un point de contact quand (OT) et (AT) sont perpendiculaires : T est donc aussi sur le cercle de diamètre [OA]. L'angle entre [OA) et [OT) vérifie cos α = r / OA : ${pointText('T', s.T, l)} et ${pointText('U', s.U, l)}, dans n'importe quel ordre.`
      : `A point T of the circle is a contact point when (OT) and (AT) are perpendicular, so T also lies on the circle with diameter [OA]. The angle between [OA) and [OT) satisfies cos α = r / OA: ${pointText('T', s.T, l)} and ${pointText('U', s.U, l)}, in either order.`)),
  },
  'rotation-90': {
    title: P('Rotation d’un quart de tour', 'Quarter turn'), given: ['O', 'A'], asks: ['B'],
    solve: (g) => ({ B: [g.O[0] - (g.A[1] - g.O[1]), g.O[1] + (g.A[0] - g.O[0])] }),
    alt: (g) => [{ B: rotCS(g.O, g.A, Math.cos(Math.PI / 2), Math.sin(Math.PI / 2)) }],
    props: (g, p, a, tol) => rotationReasons(g, a.B, 90, tol),
    degen: (g) => (dist(g.O, g.A) < MIN ? R.close('O', 'A') : null),
    traps: (g) => [{ k: 'B', p: rotCS(g.O, g.A, 0, -1) }],
    task: () => P('Construis l’image B du point A par la rotation de centre O et d’angle 90° dans le sens direct (sens inverse des aiguilles d’une montre).',
      'Construct the image B of the point A under the rotation with centre O through 90° counterclockwise.'),
    explain: (g, p, s) => L((l) => (l === 'fr'
      ? `Le quart de tour direct envoie le vecteur OA = (a ; b) sur (-b ; a) : B = O + (-b ; a), d'où ${pointText('B', s.B, l)}.`
      : `The counterclockwise quarter turn maps the vector OA = (a ; b) to (-b ; a): B = O + (-b ; a), so ${pointText('B', s.B, l)}.`)),
  },
  rotation: {
    title: P('Rotation d’un angle donné', 'Rotation through a given angle'), given: ['O', 'A'], asks: ['B'], params: ['angle'],
    solve: (g, p) => { const t = p.angle * Math.PI / 180; return { B: rotCS(g.O, g.A, Math.cos(t), Math.sin(t)) }; },
    // the rotation by 15° (exact cosine and sine) applied angle / 15 times, as a power of a complex number
    alt: (g, p) => {
      const c15 = (Math.sqrt(6) + Math.sqrt(2)) / 4, s15 = (Math.sqrt(6) - Math.sqrt(2)) / 4, n = ((Math.round(p.angle / 15) % 24) + 24) % 24;
      let z = [1, 0];
      for (let i = 0; i < n; i++) z = [z[0] * c15 - z[1] * s15, z[0] * s15 + z[1] * c15];
      return [{ B: rotCS(g.O, g.A, z[0], z[1]) }];
    },
    props: (g, p, a, tol) => rotationReasons(g, a.B, p.angle, tol),
    traps: (g, p) => [{ k: 'B', p: rotCS(g.O, g.A, Math.cos(-p.angle * Math.PI / 180), Math.sin(-p.angle * Math.PI / 180)) }],
    degen: (g, p) => {
      if (!Number.isInteger(p.angle) || p.angle % 15 !== 0 || p.angle % 360 === 0 || Math.abs(p.angle) > 360) return R.param('angle');
      if (dist(g.O, g.A) < MIN) return R.close('O', 'A');
      if (dist(g.O, g.A) * 2 * Math.abs(Math.sin(p.angle * Math.PI / 360)) < MIN) return R.close('A', 'B');
      return null;
    },
    task: (p, ask, raw) => L((l) => {
      const a = dataText(raw.angle, l), neg = p.angle < 0;
      return l === 'fr'
        ? `Construis l'image B du point A par la rotation de centre O et d'angle ${a}° (${neg ? 'sens indirect, celui des aiguilles d’une montre' : 'sens direct, inverse des aiguilles d’une montre'}).`
        : `Construct the image B of the point A under the rotation with centre O through ${a}° (${neg ? 'clockwise' : 'counterclockwise'}).`;
    }),
    explain: (g, p, s, ask, all, raw) => L((l) => (l === 'fr'
      ? `Le vecteur OA = (a ; b) devient (a cos θ - b sin θ ; a sin θ + b cos θ) avec θ = ${dataText(raw.angle, l)}°, et B = O + ce vecteur : ${pointText('B', s.B, l)}.`
      : `The vector OA = (a ; b) becomes (a cos θ - b sin θ ; a sin θ + b cos θ) with θ = ${dataText(raw.angle, l)}°, and B = O + that vector: ${pointText('B', s.B, l)}.`)),
  },
  homothety: {
    title: P('Image par une homothétie', 'Image under a homothety'), given: ['O', 'A'], asks: ['B'], params: ['k'],
    solve: (g, p) => ({ B: add(g.O, mul(sub(g.A, g.O), p.k)) }),
    // B as the barycentre of (O, 1 - k) and (A, k)
    alt: (g, p) => [{ B: add(mul(g.O, 1 - p.k), mul(g.A, p.k)) }],
    props: (g, p, a, tol) => {
      const out = [], at = (k) => add(g.O, mul(sub(g.A, g.O), k));
      if (lineDist(a.B, g.O, g.A) > tol) out.push(W.notOnLine('B', 'OA'));
      else if (Math.abs(dist(a.B, g.O) - Math.abs(p.k) * dist(g.A, g.O)) > tol) out.push(P('La distance OB n’est pas |k| fois OA.', 'The distance OB is not |k| times OA.'));
      if (p.k !== 0 && Math.abs(p.k) !== 1 && dist(a.B, at(1 / p.k)) <= tol) out.push(P('Tu as peut-être utilisé le rapport 1/k au lieu de k.', 'You may have used the ratio 1/k instead of k.'));
      if (dist(a.B, at(-p.k)) <= tol) out.push(P('Vérifie le signe du rapport k : B et A sont du même côté de O quand k est positif.', 'Check the sign of the ratio k: B and A are on the same side of O when k is positive.'));
      return out;
    },
    degen: (g, p) => {
      if (!Number.isFinite(p.k) || p.k === 0 || p.k === 1 || Math.abs(p.k) > 10) return R.param('k');
      const D = dist(g.O, g.A);
      if (D < MIN) return R.close('O', 'A');
      if (Math.abs(p.k) * D < MIN) return R.close('O', 'B');
      if (Math.abs(p.k - 1) * D < MIN) return R.close('A', 'B');
      return null;
    },
    traps: (g, p) => [1 / p.k, -p.k].map((k) => ({ k: 'B', p: add(g.O, mul(sub(g.A, g.O), k)) })),
    task: (p, ask, raw) => L((l) => (l === 'fr'
      ? `Construis l'image B du point A par l'homothétie de centre O et de rapport ${dataText(raw.k, l)}.`
      : `Construct the image B of the point A under the homothety (enlargement) with centre O and ratio ${dataText(raw.k, l)}.`)),
    explain: (g, p, s, ask, all, raw) => L((l) => (l === 'fr'
      ? `L'homothétie de centre O et de rapport k envoie A sur le point B tel que OB = k·OA (vecteurs), avec k = ${dataText(raw.k, l)} : ${pointText('B', s.B, l)}.`
      : `The homothety with centre O and ratio k maps A to the point B with OB = k·OA (vectors), here k = ${dataText(raw.k, l)}: ${pointText('B', s.B, l)}.`)),
  },
  incentre: {
    title: P('Centre du cercle inscrit', 'Incentre of a triangle'), given: ['A', 'B', 'C'], asks: ['I'],
    solve: (g) => {
      const a = dist(g.B, g.C), b = dist(g.C, g.A), c = dist(g.A, g.B), s = a + b + c;
      return { I: [(a * g.A[0] + b * g.B[0] + c * g.C[0]) / s, (a * g.A[1] + b * g.B[1] + c * g.C[1]) / s] };
    },
    // the internal bisectors from A and B (sums of unit vectors along the sides), met by a cross product
    alt: (g) => {
      const dA = add(unit(sub(g.B, g.A)), unit(sub(g.C, g.A))), dB = add(unit(sub(g.A, g.B)), unit(sub(g.C, g.B)));
      return [{ I: add(g.A, mul(dA, cross(sub(g.B, g.A), dB) / cross(dA, dB))) }];
    },
    props: (g, p, a, tol) => {
      const out = [], d = [lineDist(a.I, g.B, g.C), lineDist(a.I, g.C, g.A), lineDist(a.I, g.A, g.B)];
      if (Math.max(...d) - Math.min(...d) > tol) out.push(P('I n’est pas à la même distance des trois côtés.', 'I is not at the same distance from the three sides.'));
      const side = (X, Y, Z) => Math.sign(cross(sub(Y, X), sub(a.I, X))) === Math.sign(cross(sub(Y, X), sub(Z, X)));
      if (!(side(g.A, g.B, g.C) && side(g.B, g.C, g.A) && side(g.C, g.A, g.B))) out.push(P('I n’est pas à l’intérieur du triangle.', 'I is not inside the triangle.'));
      return out;
    },
    degen: (g) => triangle(g, 'A', 'B', 'C'),
    traps: (g) => [centroidOf(g), DEFS.circumcentre.solve(g).O, DEFS['centroid-orthocentre'].solve(g).H].map((p) => ({ k: 'I', p })),
    task: () => P('Construis le centre I du cercle inscrit dans le triangle ABC.', 'Construct the centre I of the incircle of the triangle ABC.'),
    explain: (g, p, s) => L((l) => (l === 'fr'
      ? `Le centre du cercle inscrit est à égale distance des trois côtés : c'est l'intersection des bissectrices. Avec a = BC, b = CA et c = AB, I = (aA + bB + cC)/(a + b + c), d'où ${pointText('I', s.I, l)}.`
      : `The incentre is equidistant from the three sides: it is where the angle bisectors meet. With a = BC, b = CA and c = AB, I = (aA + bB + cC)/(a + b + c), so ${pointText('I', s.I, l)}.`)),
  },
};
function rotationReasons(g, B, angle, tol) {
  const out = [];
  if (Math.abs(dist(B, g.O) - dist(g.A, g.O)) > tol) out.push(P('Les distances OB et OA ne sont pas égales.', 'The distances OB and OA are not equal.'));
  const back = rotCS(g.O, g.A, Math.cos(-angle * Math.PI / 180), Math.sin(-angle * Math.PI / 180));
  if (dist(B, back) <= tol) out.push(P('Tu as tourné dans l’autre sens : vérifie le sens de rotation.', 'You turned the other way: check the direction of the rotation.'));
  else if (!out.length) out.push(P(`L'angle de O A vers O B n'est pas ${angle}°.`, `The angle from O A to O B is not ${angle}°.`));
  return out;
}

// ------------------------------------------------------------------ the public registry
const finite = (p) => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]);
function makeChecker(id, d) {
  const solveAll = (given, params) => { const g = pointsOf(given), p = paramsOf(params); return d.solveAll ? d.solveAll(g, p) : [d.solve(g, p)]; };
  return {
    id, title: d.title, given: d.given.slice(), asks: d.asks.slice(), params: (d.params || []).slice(), open: !!d.open, unordered: !!d.unordered,
    solve: (given, params) => d.solve(pointsOf(given), paramsOf(params)),
    solveAll,
    degenerate(given, params) {
      const g = pointsOf(given), p = paramsOf(params);
      for (const k of d.given) if (!finite(g[k])) return R.given(k);
      if (d.given.some((k) => g[k].some((v) => Math.abs(v) > GIVEN_MAX))) return R.big();
      for (const k of d.params || []) if (!Number.isFinite(p[k])) return R.param(k);
      const own = d.degen(g, p);
      if (own) return own;
      const all = solveAll(given, params);
      if (all.some((s) => d.asks.some((k) => !finite(s[k]) || s[k].some((v) => Math.abs(v) > ANSWER_MAX)))) return R.far();
      const pts = all.flatMap((s) => d.asks.map((k) => s[k]));
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (dist(pts[i], pts[j]) < MIN) return R.answersClose();
      return null;
    },
    /** answer { askId: [x, y] } (numbers), tol a number or a decimal string. */
    verify(given, params, answer, tol) {
      const g = pointsOf(given), p = paramsOf(params), t = num(tol), eps = 1e-9;
      const keys = d.asks.filter((k) => answer && answer[k] != null);
      if (!keys.length || (d.unordered && keys.length !== d.asks.length)) return { ok: false, reasons: [P('Il manque un point demandé.', 'A requested point is missing.')] };
      if (keys.some((k) => !finite(answer[k]))) return { ok: false, reasons: [P('Un point a des coordonnées qui ne sont pas des nombres finis.', 'A point has coordinates that are not finite numbers.')] };
      const a = Object.fromEntries(keys.map((k) => [k, answer[k]]));
      const near = (x, y) => dist(x, y) <= t + eps;
      const fits = (s) => {
        if (!d.unordered) return keys.every((k) => near(a[k], s[k]));
        const [k1, k2] = d.asks;
        return (near(a[k1], s[k1]) && near(a[k2], s[k2])) || (near(a[k1], s[k2]) && near(a[k2], s[k1]));
      };
      if (d.alt(g, p).some(fits)) return { ok: true, reasons: [] };
      const reasons = [];
      for (const k of keys) for (const x of d.given) if (dist(a[k], g[x]) <= t) reasons.push(W.isGiven(k, x));
      reasons.push(...d.props(g, p, a, t));
      if (!reasons.length) for (const k of keys) reasons.push(W.far(k, tol));
      return { ok: false, reasons };
    },
    /** Typical wrong answers that differ from every valid answer: [{ k, p }]. */
    traps(given, params) {
      const g = pointsOf(given), p = paramsOf(params), all = solveAll(given, params);
      // a given point is a trap too: an answer that nearly is a given point (without being it) passes by a mere guess
      const own = d.traps ? d.traps(g, p) : [], guesses = d.asks.flatMap((k) => d.given.map((x) => ({ k, p: g[x] })));
      return [...own, ...guesses].filter((t) => finite(t.p) && all.every((s) => !s[t.k] || dist(s[t.k], t.p) > 1e-6));
    },
    task: (params, ask) => d.task(paramsOf(params), ask || d.asks, params || {}),
    intro: d.intro ? (params) => d.intro(params || {}) : null,
    explain: (given, params, ask) => {
      const g = pointsOf(given), p = paramsOf(params);
      return d.explain(g, p, d.solve(g, p), ask || d.asks, d.solveAll ? d.solveAll(g, p) : [d.solve(g, p)], params || {});
    },
  };
}
export const CONSTRUCTIONS = Object.freeze(Object.fromEntries(Object.entries(DEFS).map(([id, d]) => [id, Object.freeze(makeChecker(id, d))])));
export const CONSTRUCTION_IDS = Object.keys(DEFS);

// ------------------------------------------------------------------ items
const PARAM_LABEL = { d: P('Distance au milieu de [AB]', 'Distance from the midpoint of [AB]'), r: P('Rayon du cercle C', 'Radius of the circle C'), angle: P('Angle de la rotation (en degrés)', 'Angle of the rotation (in degrees)'), k: P('Rapport de l’homothétie', 'Ratio of the homothety') };
const listText = (xs, lang) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${lang === 'fr' ? 'et' : 'and'} ${xs[xs.length - 1]}`);
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(36); };
/** The whole practice item of a construction: statement (frame, every datum, what to construct, the form and the
 *  tolerance), data list, format line and explanation, all bilingual. opts: { id?, params?, ask?, tol = '0.01', objective? }. */
export function constructItem(construct, given, opts = {}) {
  const C = CONSTRUCTIONS[construct];
  given = given || {};
  if (!C) throw new Error('unknown construction ' + construct);
  const params = opts.params || {}, ask = (opts.ask || C.asks).slice(), tol = opts.tol ?? '0.01';
  const coordText = (k, i, l) => (Array.isArray(given[k]) && given[k][i] != null ? dataText(given[k][i], l) : '?');
  const pt = (k, l) => `${k}(${coordText(k, 0, l)} ; ${coordText(k, 1, l)})`;
  const intro = C.intro ? C.intro(params) : null;
  const askText = (l) => listText(ask, l);
  const stem = L((l) => [
    l === 'fr' ? `Dans un repère orthonormé, on donne les points ${listText(C.given.map((k) => pt(k, l)), l)}.` : `In an orthonormal frame, consider the points ${listText(C.given.map((k) => pt(k, l)), l)}.`,
    intro ? intro[l] : '',
    C.task(params, ask)[l],
    l === 'fr' ? `Donne les coordonnées de ${askText(l)}.` : `Give the coordinates of ${askText(l)}.`,
    l === 'fr' ? `Écris les coordonnées sous la forme x ; y, à ${tolText(tol, l)} près.` : `Write the coordinates as x ; y, within ${tolText(tol, l)}.`,
  ].filter(Boolean).join(' '));
  // the tolerance is a distance between points: rounding each coordinate to `places` decimals always stays within it
  const tolValue = num(tol);
  let places = 0;
  while (places < 8 && 0.5 * 10 ** -places * Math.SQRT2 > tolValue) places++;
  const placesText = (l) => (l === 'fr' ? (places === 1 ? '1 décimale' : `${places} décimales`) : (places === 1 ? '1 decimal place' : `${places} decimal places`));
  const format = P(`Écris chaque point sous la forme x ; y, par exemple 2,5 ; -1, à ${tolText(tol, 'fr')} près : ton point est accepté si sa distance au point exact est au plus ${tolText(tol, 'fr')}, et arrondir chaque coordonnée à ${placesText('fr')} suffit (virgule ou point décimal, fractions a/b acceptées).`,
    `Write each point as x ; y, for example 2.5 ; -1, within ${tolText(tol, 'en')}: your point is accepted when its distance to the exact point is at most ${tolText(tol, 'en')}, and rounding each coordinate to ${placesText('en')} is enough (decimal point or comma, fractions a/b allowed).`);
  const data = [...C.given.map((k) => P(pt(k, 'fr'), pt(k, 'en'))), ...C.params.map((k) => P(`${PARAM_LABEL[k].fr} : ${dataText(params[k], 'fr')}`, `${PARAM_LABEL[k].en}: ${dataText(params[k], 'en')}`))];
  const id = opts.id || `construct-${construct}-${hash(JSON.stringify([given, params, ask, tol]))}`;
  let expl;
  try { expl = C.degenerate(given, params) ? P('Configuration dégénérée.', 'Degenerate configuration.') : C.explain(given, params, ask); } catch { expl = P('Configuration dégénérée.', 'Degenerate configuration.'); }
  const item = { id, kind: 'construct', construct, given, ask, tol, stem, format, data, expl };
  if (C.params.length) item.params = params;
  if (opts.objective) item.objective = opts.objective;
  return item;
}

/** One or more model items per construction, bilingual, used by the tests and as the pattern for laboratory or gallery sets. */
export function constructSamples() {
  return [
    constructItem('midpoint', { A: [1, 2], B: ['4,5', -3] }, { id: 'construct-demo-midpoint' }),
    constructItem('parallelogram', { A: [0, 0], B: [4, 1], C: ['5.5', 4] }, { id: 'construct-demo-parallelogram' }),
    constructItem('foot', { A: [2, 5], P: [-1, 0], Q: [5, 2] }, { id: 'construct-demo-foot' }),
    constructItem('reflection', { A: [2, 5], P: [-1, 0], Q: [5, 2] }, { id: 'construct-demo-reflection' }),
    constructItem('circumcentre', { A: [0, 0], B: [6, 0], C: [1, 4] }, { id: 'construct-demo-circumcentre' }),
    constructItem('centroid-orthocentre', { A: [0, 0], B: [6, 0], C: [1, 4] }, { id: 'construct-demo-centroid-orthocentre' }),
    constructItem('centroid-orthocentre', { A: [-2, 1], B: [5, -1], C: [0, 6] }, { id: 'construct-demo-orthocentre', ask: ['H'] }),
    constructItem('bisector-point', { A: [-3, 1], B: [3, 1] }, { id: 'construct-demo-bisector-point', params: { d: '5/2' } }),
    constructItem('tangent-points', { O: [0, 0], A: [5, 0] }, { id: 'construct-demo-tangent-points', params: { r: 3 } }),
    constructItem('rotation-90', { O: [1, 1], A: [4, 2] }, { id: 'construct-demo-rotation-90' }),
    constructItem('rotation', { O: [0, 0], A: [4, 0] }, { id: 'construct-demo-rotation', params: { angle: 45 } }),
    constructItem('rotation', { O: [2, -1], A: [-1, 3] }, { id: 'construct-demo-rotation-clockwise', params: { angle: -120 } }),
    constructItem('homothety', { O: [1, 2], A: [3, -2] }, { id: 'construct-demo-homothety', params: { k: '-3/2' } }),
    constructItem('incentre', { A: [0, 0], B: [4, 0], C: [0, 3] }, { id: 'construct-demo-incentre' }),
  ];
}
