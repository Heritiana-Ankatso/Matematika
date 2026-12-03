// Première generators, fifth file: chapter 03 (produit scalaire) in depth: projection, Al-Kashi, median theorem, level
// lines (circles and lines), tangents. Same contract and formats as templates-premiere-2.js; every answer is recomputed
// another way in ok(), most often from coordinates of an explicit figure.
import { F, val, M, fracTex, numTex, par, gcd, sqrtTex, sqrtParts } from './engine.js';
import { near, opt, mcq, xm } from './premiere-kit.js';
import { pt, vc } from './seconde-kit.js';

const C = 'premiere';
const V = (n) => `\\overrightarrow{${n}}`;
const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
const sub2 = (p, q) => [p[0] - q[0], p[1] - q[1]];
const sq = (n) => sqrtTex(n);                                         // exact square root of a positive integer
const isSq = (n) => n > 0 && Number.isInteger(Math.sqrt(n));
// f times a root: f = 1 gives \sqrt{3}, an integer n gives n\sqrt{3}, p/q gives \dfrac{p\sqrt{3}}{q}
const withRoot = (f, root) => (f.d === 1 ? `${f.n === 1 ? '' : f.n}\\sqrt{${root}}` : `\\dfrac{${f.n === 1 ? '' : f.n}\\sqrt{${root}}}{${f.d}}`);
// coefficient in front of a vector: 1 and -1 are not written
const kv = (f) => (f.d === 1 && f.n === 1 ? '' : f.d === 1 && f.n === -1 ? '-' : fracTex(f));
// ax + by + c = 0 with integer coefficients, no 1x, no +-
function lineEq(a, b, c) {
  const term = (k, v, first) => (k === 0 ? '' : `${first ? (k < 0 ? '-' : '') : k < 0 ? '-' : '+'}${Math.abs(k) === 1 ? '' : Math.abs(k)}${v}`);
  let s = term(a, 'x', true);
  s += term(b, 'y', s === '');
  if (c !== 0) s += s === '' ? `${c}` : c > 0 ? `+${c}` : `${c}`;
  return `${s}=0`;
}
const cosTex = { 60: '\\dfrac{1}{2}', 90: '0', 120: '\\left(-\\dfrac{1}{2}\\right)' };
const cosOf = { 60: F(1, 2), 90: F(0), 120: F(-1, 2) };
const rad = (d) => (d * Math.PI) / 180;

// Integer triangles with an angle of 60, 90 or 120 degrees at A: AC = b, AB = c, BC = a.
const NICE = [];
for (let b = 2; b <= 30; b++) for (let c = 2; c <= 30; c++) for (const th of [60, 90, 120]) {
  const a2 = b * b + c * c - 2 * b * c * val(cosOf[th]);
  if (isSq(a2) && (th !== 90 || (b <= 16 && c <= 16))) NICE.push({ b, c, a: Math.sqrt(a2), th });
}
// a triangle drawn from its three sides, A at the origin, B on the x axis: for the checks
const place = (a, b, c) => { const x = (b * b + c * c - a * a) / (2 * c); return { A: [0, 0], B: [c, 0], C: [x, Math.sqrt(Math.max(0, b * b - x * x))] }; };
const angleAt = (P, Q, R) => { const u = sub2(Q, P), v = sub2(R, P); return (Math.acos(dot(u, v) / (Math.hypot(...u) * Math.hypot(...v))) * 180) / Math.PI; };

export const premiere5 = [
  // ============================ 03 Produit scalaire: projection ============================
  { id: 'p-dot-proj', cls: C, chapter: 'premiere-03', domain: 'geometrie', skill: 'Produit scalaire par projection orthogonale', fast: true,
    make(r, level) {
      if (level === 1) {
        const square = r.next() < 0.4, p = 2 * r.int(1, 8); let q = square ? p : 2 * r.int(1, 8); if (!square && q === p) q = p + 2;
        const P = { A: [0, 0], B: [p, 0], C: [p, q], D: [0, q], O: [p / 2, q / 2], I: [p / 2, 0], J: [p, q / 2], K: [p / 2, q], L: [0, q / 2] };
        const NAMES = { O: 'O le centre', I: 'I le milieu de [AB]', J: 'J le milieu de [BC]', K: 'K le milieu de [CD]', L: 'L le milieu de [DA]' };
        const f = r.pick(['AB', 'AD', 'BA', 'DA', 'BC', 'DC']), s = r.pick(['AC', 'AO', 'CD', 'DB', 'AJ', 'AK', 'BD', 'OC', 'DJ', 'IC', 'BO', 'LC', 'KB', 'IL']);
        const u = sub2(P[f[1]], P[f[0]]), horiz = u[1] === 0, y0 = P[f[0]][1], x0 = P[f[0]][0];
        const proj = (X) => (horiz ? [X[0], y0] : [x0, X[1]]), name = (X) => Object.keys(P).find((k) => P[k][0] === X[0] && P[k][1] === X[1]);
        const p1 = name(proj(P[s[0]])), p2 = name(proj(P[s[1]])), value = dot(u, sub2(P[s[1]], P[s[0]]));
        const used = [...new Set([...s].filter((k) => NAMES[k]))].map((k) => NAMES[k]);
        const fig = square ? `${M('ABCD')} est un carré de côté ${M(p)}` : `${M('ABCD')} est un rectangle tel que ${M(`AB=${p}`)} et ${M(`AD=${q}`)}`;
        const note = used.length ? ` On note ${used.map((t) => t.replace(/^(\w) (.*)$/, (m0, a, b) => `${M(a)} ${b.replace(/\[(\w\w)\]/, (m1, seg) => M(`[${seg}]`))}`)).join(' et ')}.` : '';
        const lf = Math.hypot(...u), lp = Math.hypot(...sub2(P[p2], P[p1])), same = dot(u, sub2(P[p2], P[p1])) > 0;
        const tail = p1 === p2 ? `${V(f)}\\cdot${V(p1 + p2)}=0` : `${V(f)}\\cdot${V(p1 + p2)}=${same ? '' : '-'}${lf}\\times ${lp}=${value}`;
        return { q: `${fig}.${note} Calculer ${M(`${V(f)}\\cdot${V(s)}`)} par projection.`,
          a: `Les projetés orthogonaux de ${M(s[0])} et de ${M(s[1])} sur la droite ${M(`(${f})`)} sont ${M(p1)} et ${M(p2)}, donc ${M(`${V(f)}\\cdot${V(s)}=${tail}`)}${p1 === p2 ? ' (le vecteur projeté est nul)' : ''}.`,
          ok: () => { const v = sub2(P[s[1]], P[s[0]]), nv = Math.hypot(...v); const viaCos = nv === 0 ? 0 : lf * nv * Math.cos(Math.atan2(v[1], v[0]) - Math.atan2(u[1], u[0])); return near(viaCos, value, 1e-9) && (p1 === p2 ? value === 0 : value === (same ? 1 : -1) * lf * lp) && p1 && p2; } };
      }
      if (level === 2) {
        const c = r.int(4, 12), kind = r.pick(['in', 'beyond', 'before']), ch = r.int(2, 9);
        const h = kind === 'in' ? r.int(1, c - 1) : kind === 'beyond' ? r.int(c + 1, c + 6) : r.int(1, 6), x = kind === 'before' ? -h : h;
        const where = { in: `sur le segment ${M('[AB]')}`, beyond: `sur la demi-droite ${M('[AB)')}, au-delà de ${M('B')}`, before: `sur la demi-droite opposée à ${M('[AB)')}` }[kind];
        const v1 = c * x, v2 = c * (c - x), bh = Math.abs(c - x);
        const nat = (v) => (v > 0 ? 'aigu' : 'obtus');
        return { q: `Dans un triangle ${M('ABC')}, ${M(`AB=${c}`)}. Le pied ${M('H')} de la hauteur issue de ${M('C')} est ${where}, avec ${M(`AH=${h}`)} et ${M(`CH=${ch}`)}. Calculer ${M(`${V('AB')}\\cdot${V('AC')}`)} et ${M(`${V('BA')}\\cdot${V('BC')}`)}, puis dire si les angles ${M('\\widehat{BAC}')} et ${M('\\widehat{ABC}')} sont aigus ou obtus.`,
          a: `Le projeté orthogonal de ${M('C')} sur ${M('(AB)')} est ${M('H')}. ${M(`${V('AB')}\\cdot${V('AC')}=${V('AB')}\\cdot${V('AH')}=${v1 < 0 ? '-' : ''}${c}\\times ${h}=${v1}`)} et ${M(`${V('BA')}\\cdot${V('BC')}=${V('BA')}\\cdot${V('BH')}=${v2 < 0 ? '-' : ''}${c}\\times ${bh}=${v2}`)}. Le signe donne la nature : ${M('\\widehat{BAC}')} est ${nat(v1)} et ${M('\\widehat{ABC}')} est ${nat(v2)}. La hauteur ${M('CH')} ne sert pas.`,
          ok: () => { const A = [0, 0], B = [c, 0], Cc = [x, ch]; return dot(sub2(B, A), sub2(Cc, A)) === v1 && dot(sub2(A, B), sub2(Cc, B)) === v2 && (angleAt(A, B, Cc) < 90) === (v1 > 0) && (angleAt(B, A, Cc) < 90) === (v2 > 0) && v1 + v2 === c * c; } };
      }
      const a = 2 * r.int(1, 30), s3 = Math.sqrt(3);
      const P = { B: [0, 0], C: [a, 0], A: [a / 2, (a * s3) / 2], H: [a / 2, 0], K: [a / 4, (a * s3) / 4] };
      const items = [
        { f: 'AB', s: 'AC', v: F(a * a, 2), why: `le projeté orthogonal de ${M('C')} sur ${M('(AB)')} est le milieu ${M('K')} de ${M('[AB]')}, donc ${M(`${V('AB')}\\cdot${V('AC')}=AB\\times AK=${a}\\times ${numTex(F(a, 2))}`)}` },
        { f: 'BA', s: 'BH', v: F(a * a, 4), why: `le projeté orthogonal de ${M('A')} sur ${M('(BC)')} est ${M('H')}, donc ${M(`${V('BA')}\\cdot${V('BH')}=BH^{2}=${numTex(F(a, 2))}^{2}`)}` },
        { f: 'AB', s: 'AH', v: F(3 * a * a, 4), why: `le projeté orthogonal de ${M('B')} sur ${M('(AH)')} est ${M('H')}, donc ${M(`${V('AB')}\\cdot${V('AH')}=AH^{2}`)} avec ${M(`AH=${withRoot(F(a, 2), 3)}`)} (hauteur du triangle équilatéral)` },
        { f: 'BC', s: 'AH', v: F(0), why: `la hauteur ${M('(AH)')} est perpendiculaire à ${M('(BC)')}` },
        { f: 'CA', s: 'CB', v: F(a * a, 2), why: `le projeté orthogonal de ${M('A')} sur ${M('(CB)')} est ${M('H')}, donc ${M(`${V('CA')}\\cdot${V('CB')}=CB\\times CH=${a}\\times ${numTex(F(a, 2))}`)}` },
        { f: 'BC', s: 'CA', v: F(-a * a, 2), why: `${M(`${V('BC')}\\cdot${V('CA')}=-${V('CB')}\\cdot${V('CA')}`)} et le projeté orthogonal de ${M('A')} sur ${M('(CB)')} est ${M('H')}, donc ${M(`${V('CB')}\\cdot${V('CA')}=CB\\times CH=${numTex(F(a * a, 2))}`)}` },
      ];
      const it = r.pick(items);
      return { q: `${M('ABC')} est un triangle équilatéral de côté ${M(a)} et ${M('H')} est le milieu de ${M('[BC]')}. Calculer ${M(`${V(it.f)}\\cdot${V(it.s)}`)} par projection.`,
        a: `${it.why[0].toUpperCase()}${it.why.slice(1)}. Ainsi ${M(`${V(it.f)}\\cdot${V(it.s)}=${numTex(it.v)}`)}.`,
        ok: () => near(dot(sub2(P[it.f[1]], P[it.f[0]]), sub2(P[it.s[1]], P[it.s[0]])), val(it.v), 1e-9) && near(Math.hypot(...sub2(P.A, P.H)), (a * s3) / 2) };
    } },

  // ============================ 03 Al-Kashi ============================
  { id: 'p-alkashi', cls: C, chapter: 'premiere-03', domain: 'geometrie', skill: 'Formule d’Al-Kashi : longueur, angle, nature d’un triangle', fast: false,
    make(r, level) {
      if (level === 1) {
        const b = r.int(2, 12), c = r.int(2, 12), th = r.pick([60, 120]), a2 = b * b + c * c - 2 * b * c * val(cosOf[th]);
        return { q: `Dans un triangle ${M('ABC')}, ${M(`AB=${c}`)}, ${M(`AC=${b}`)} et ${M(`\\widehat{BAC}=${th}^{\\circ}`)}. Calculer la valeur exacte de ${M('BC')}.`,
          a: `Formule d’Al-Kashi : ${M(`BC^{2}=AB^{2}+AC^{2}-2\\times AB\\times AC\\times\\cos\\widehat{BAC}=${c * c}+${b * b}-2\\times ${c}\\times ${b}\\times ${cosTex[th]}=${a2}`)}, donc ${M(`BC=${sq(a2)}`)}.`,
          ok: () => { const T = { A: [0, 0], B: [c, 0], C: [b * Math.cos(rad(th)), b * Math.sin(rad(th))] }, [k, m] = sqrtParts(a2); return near(Math.hypot(...sub2(T.C, T.B)) ** 2, a2, 1e-9) && k * k * m === a2; } };
      }
      if (level === 2) {
        const t = r.pick(NICE), { a, b, c, th } = t, num = b * b + c * c - a * a, den = 2 * b * c, co = F(num, den);
        const area = th === 90 ? numTex(F(b * c, 2)) : withRoot(F(b * c, 4), 3);
        const [X, Y, Z] = r.pick([['A', 'B', 'C'], ['B', 'C', 'A'], ['C', 'A', 'B']]), ang = `\\widehat{${Y}${X}${Z}}`;   // the angle asked is at X
        return { q: `Dans un triangle ${M('ABC')}, ${M(`${X}${Y}=${c}`)}, ${M(`${X}${Z}=${b}`)} et ${M(`${Y}${Z}=${a}`)}. Déterminer la mesure exacte de l’angle ${M(ang)}, puis l’aire exacte du triangle.`,
          a: `${M(`\\cos${ang}=\\dfrac{${X}${Y}^{2}+${X}${Z}^{2}-${Y}${Z}^{2}}{2\\times ${X}${Y}\\times ${X}${Z}}=\\dfrac{${c * c}+${b * b}-${a * a}}{${den}}=${fracTex(co)}`)}, donc ${M(`${ang}=${th}^{\\circ}`)}. Aire : ${M(`\\dfrac{1}{2}\\times ${X}${Y}\\times ${X}${Z}\\times\\sin${ang}=\\dfrac{1}{2}\\times ${c}\\times ${b}\\times ${th === 90 ? '1' : '\\dfrac{\\sqrt{3}}{2}'}=${area}`)}.`,
          ok: () => { const T = place(a, b, c); return near(angleAt(T.A, T.B, T.C), th, 1e-7) && near(Math.abs(T.B[0] * T.C[1]) / 2, th === 90 ? (b * c) / 2 : (b * c * Math.sqrt(3)) / 4, 1e-9) && near(val(co), Math.cos(rad(th)), 1e-12); } };
      }
      let s; do { s = [r.int(2, 15), r.int(2, 15), r.int(2, 15)]; } while (!(s[0] < s[1] + s[2] && s[1] < s[0] + s[2] && s[2] < s[0] + s[1]) || new Set(s).size < 2);
      const [a, b, c] = s, L = Math.max(a, b, c);   // BC = a, CA = b, AB = c
      const opp = L === a ? { v: 'A', o: [b, c], n: ['AB', 'AC'], side: 'BC' } : L === b ? { v: 'B', o: [a, c], n: ['BA', 'BC'], side: 'CA' } : { v: 'C', o: [a, b], n: ['CA', 'CB'], side: 'AB' };
      const d = opp.o[0] ** 2 + opp.o[1] ** 2 - L * L, co = F(d, 2 * opp.o[0] * opp.o[1]), nat = d > 0 ? 'acutangle (ses trois angles sont aigus)' : d === 0 ? 'rectangle' : 'obtusangle';
      const angle = opp.v === 'A' ? '\\widehat{BAC}' : opp.v === 'B' ? '\\widehat{ABC}' : '\\widehat{ACB}';
      return { q: `Un triangle ${M('ABC')} a pour côtés ${M(`BC=${a}`)}, ${M(`CA=${b}`)} et ${M(`AB=${c}`)}. Ce triangle est-il acutangle, rectangle ou obtusangle ? Justifier à l’aide de la formule d’Al-Kashi et donner le cosinus de son plus grand angle.`,
        a: `Le plus grand côté est ${M(`${opp.side}=${L}`)} : seul l’angle opposé ${M(angle)} peut être droit ou obtus. ${M(`${opp.o[0]}^{2}+${opp.o[1]}^{2}-${L}^{2}=${d}`)}, donc ${M(`\\cos${angle}=\\dfrac{${d}}{2\\times ${opp.o[0]}\\times ${opp.o[1]}}=${fracTex(co)}`)}. Le triangle est ${nat}.`,
        ok: () => { const T = place(a, b, c), angs = [angleAt(T.A, T.B, T.C), angleAt(T.B, T.A, T.C), angleAt(T.C, T.A, T.B)], mx = Math.max(...angs); return near(angs[0] + angs[1] + angs[2], 180, 1e-9) && (d > 0 ? mx < 90 - 1e-9 : d === 0 ? near(mx, 90, 1e-7) : mx > 90 + 1e-9) && near(Math.cos(rad(mx)), val(co), 1e-9); } };
    } },

  { id: 'p-alkashi-qcm', cls: C, chapter: 'premiere-03', domain: 'geometrie', skill: 'QCM sur Al-Kashi et la médiane', fast: true,
    make(r, level) {
      if (level === 1) {
        let b, c; do { b = r.int(2, 11); c = r.int(2, 11); } while (b === c);
        const th = r.pick([60, 120]), s = th === 60 ? -1 : 1, base = b * b + c * c, right = base + s * b * c;
        return mcq(r, `Dans un triangle ${M('ABC')}, ${M(`AB=${c}`)}, ${M(`AC=${b}`)} et ${M(`\\widehat{BAC}=${th}^{\\circ}`)}. Alors ${M('BC^{2}')} vaut :`,
          opt(M(right), `${M(`BC^{2}=AB^{2}+AC^{2}-2\\,AB\\times AC\\cos\\widehat{BAC}`)}.`, { v: right }),
          [opt(M(base - s * b * c), 'se trompe de signe pour le cosinus.', { v: base - s * b * c }), opt(M(base), 'applique Pythagore sans angle droit.', { v: base }), opt(M(base + 2 * s * b * c), th === 60 ? 'oublie le cosinus.' : 'prend un cosinus égal à -1.', { v: base + 2 * s * b * c })],
          (o) => near(o.v, base - 2 * b * c * Math.cos(rad(th)), 1e-9));
      }
      if (level === 2) {
        const t = r.pick(NICE.filter((x) => x.th !== 90)), { a, b, c, th } = t;
        return mcq(r, `Un triangle ${M('ABC')} vérifie ${M(`AB=${c}`)}, ${M(`AC=${b}`)} et ${M(`BC=${a}`)}. L’angle ${M('\\widehat{BAC}')} mesure :`,
          opt(M(`${th}^{\\circ}`), `${M(`\\cos\\widehat{BAC}=\\dfrac{${c * c}+${b * b}-${a * a}}{${2 * b * c}}=${fracTex(cosOf[th])}`)}.`, { v: th }),
          [opt(M(`${180 - th}^{\\circ}`), 'se trompe de signe au numérateur.', { v: 180 - th }), opt(M(`${th === 60 ? 30 : 150}^{\\circ}`), 'confond cosinus et sinus.', { v: th === 60 ? 30 : 150 }), opt(M('90^{\\circ}'), 'suppose le triangle rectangle.', { v: 90 })],
          (o) => { const T = place(a, b, c); return near(angleAt(T.A, T.B, T.C), o.v, 1e-7); });
      }
      let a, b, c; do { a = 2 * r.int(2, 9); b = r.int(2, 16); c = b + 2 * r.int(-4, 4); } while (c < 2 || c === b || !(a < b + c && b < a + c && c < a + b));
      const n = (b * b + c * c) / 2 - (a * a) / 4, w1 = b * b + c * c - (a * a) / 2, w2 = (b * b + c * c) / 2 - (a * a) / 2, w3 = (b * b + c * c) / 2 + (a * a) / 4;
      const wr = [opt(M(sq(w1)), 'oublie de diviser par 2.', { v: Math.sqrt(w1) }), opt(M(sq(w3)), 'se trompe de signe devant le dernier terme.', { v: Math.sqrt(w3) })];
      if (w2 > 0) wr.splice(1, 0, opt(M(sq(w2)), `retranche ${M('\\dfrac{BC^{2}}{2}')} au lieu de ${M('\\dfrac{BC^{2}}{4}')}.`, { v: Math.sqrt(w2) }));
      wr.push(opt(M(numTex(F(a, 2))), `croit que ${M('AI=\\dfrac{BC}{2}')}, vrai seulement pour un angle droit en ${M('A')}.`, { v: a / 2 }));
      return mcq(r, `Dans un triangle ${M('ABC')}, ${M(`AB=${c}`)}, ${M(`AC=${b}`)}, ${M(`BC=${a}`)} et ${M('I')} est le milieu de ${M('[BC]')}. La longueur ${M('AI')} vaut :`,
        opt(M(sq(n)), `${M(`AB^{2}+AC^{2}=2AI^{2}+\\dfrac{BC^{2}}{2}`)} donne ${M(`AI^{2}=${n}`)}.`, { v: Math.sqrt(n) }), wr,
        (o) => { const T = place(a, b, c), I = [(T.B[0] + T.C[0]) / 2, (T.B[1] + T.C[1]) / 2]; return near(Math.hypot(...I), o.v, 1e-9); });
    } },

  // ============================ 03 Théorème de la médiane ============================
  { id: 'p-dot-median', cls: C, chapter: 'premiere-03', domain: 'geometrie', skill: 'Théorème de la médiane et identité du parallélogramme', fast: true,
    make(r, level) {
      if (level === 1) {
        let a, b, c; do { a = 2 * r.int(1, 9); b = r.int(2, 16); c = b + 2 * r.int(-5, 5); } while (c < 2 || !(a < b + c && b < a + c && c < a + b));
        const n = (b * b + c * c) / 2 - (a * a) / 4;
        return { q: `Dans un triangle ${M('ABC')}, ${M(`AB=${c}`)}, ${M(`AC=${b}`)} et ${M(`BC=${a}`)}. On note ${M('I')} le milieu de ${M('[BC]')}. Calculer la longueur de la médiane ${M('[AI]')}.`,
          a: `Théorème de la médiane : ${M(`AB^{2}+AC^{2}=2AI^{2}+\\dfrac{BC^{2}}{2}`)}, soit ${M(`${c * c}+${b * b}=2AI^{2}+${(a * a) / 2}`)}. Donc ${M(`AI^{2}=${n}`)} et ${M(`AI=${sq(n)}`)}.`,
          ok: () => { const T = place(a, b, c), I = [(T.B[0] + T.C[0]) / 2, (T.B[1] + T.C[1]) / 2]; return Number.isInteger(n) && near(Math.hypot(...I) ** 2, n, 1e-9); } };
      }
      if (level === 2) {
        let p, q, e; do { p = r.int(2, 12); q = r.int(2, 12); e = r.int(2, 22); } while (!(Math.abs(p - q) < e && e < p + q));
        const n = 2 * (p * p + q * q) - e * e;
        return { q: `Un parallélogramme ${M('ABCD')} vérifie ${M(`AB=${p}`)}, ${M(`AD=${q}`)} et ${M(`AC=${e}`)}. Calculer la longueur exacte de la diagonale ${M('[BD]')}.`,
          a: `${M(`${V('AC')}=${V('AB')}+${V('AD')}`)} et ${M(`${V('DB')}=${V('AB')}-${V('AD')}`)}. L’identité du parallélogramme donne ${M(`AC^{2}+BD^{2}=2\\left(AB^{2}+AD^{2}\\right)`)}, soit ${M(`${e * e}+BD^{2}=${2 * (p * p + q * q)}`)}. Donc ${M(`BD^{2}=${n}`)} et ${M(`BD=${sq(n)}`)}.`,
          ok: () => { const T = place(q, e, p), Dp = sub2(T.C, T.B); return n > 0 && near(Math.hypot(...sub2(T.B, Dp)) ** 2, n, 1e-9) && near(Math.hypot(...Dp), q, 1e-9); } };
      }
      let b, c, m, n; do { b = r.int(2, 14); c = r.int(2, 14); m = r.int(1, 13); n = 2 * (b * b + c * c) - 4 * m * m; } while (!(n > 0 && Math.abs(b - c) < Math.sqrt(n) && Math.sqrt(n) < b + c));
      return { q: `Dans un triangle ${M('ABC')}, ${M(`AB=${c}`)}, ${M(`AC=${b}`)} et la médiane issue de ${M('A')} mesure ${M(`AI=${m}`)}, où ${M('I')} est le milieu de ${M('[BC]')}. Calculer ${M('BC')}.`,
        a: `${M(`AB^{2}+AC^{2}=2AI^{2}+\\dfrac{BC^{2}}{2}`)} donne ${M(`${c * c}+${b * b}=${2 * m * m}+\\dfrac{BC^{2}}{2}`)}, donc ${M(`BC^{2}=2\\times ${c * c + b * b - 2 * m * m}=${n}`)} et ${M(`BC=${sq(n)}`)}.`,
        ok: () => { const T = place(Math.sqrt(n), b, c), I = [(T.B[0] + T.C[0]) / 2, (T.B[1] + T.C[1]) / 2]; return near(Math.hypot(...I), m, 1e-9) && near(Math.hypot(...sub2(T.C, T.B)) ** 2, n, 1e-9); } };
    } },

  // ============================ 03 Lignes de niveau ============================
  { id: 'p-dot-locus', cls: C, chapter: 'premiere-03', domain: 'geometrie', skill: 'Lignes de niveau : cercles et droites', fast: false,
    make(r, level) {
      const intro = (d) => `${M('A')} et ${M('B')} sont deux points tels que ${M(`AB=${d}`)} ; ${M('I')} est le milieu de ${M('[AB]')}.`;
      const verdict = (v) => (v > 0 ? `l’ensemble cherché est le cercle de centre ${M('I')} et de rayon ${M(sq(v))}` : v === 0 ? `l’ensemble cherché est réduit au point ${M('I')}` : `l’ensemble cherché est vide, car une distance au carré est positive ou nulle`);
      const caseOf = () => { const x = r.next(); return x < 0.7 ? 'circle' : x < 0.85 ? 'point' : 'empty'; };
      if (level === 1) {
        const d = 2 * r.int(1, 6), q = (d * d) / 4, cs = caseOf(), v = cs === 'circle' ? r.int(1, 40) : cs === 'point' ? 0 : -r.int(1, 10), k = v - q;
        return { q: `${intro(d)} Déterminer l’ensemble des points ${M('M')} du plan tels que ${M(`${V('MA')}\\cdot${V('MB')}=${k}`)}.`,
          a: `${M(`${V('MA')}\\cdot${V('MB')}=\\left(${V('MI')}+${V('IA')}\\right)\\cdot\\left(${V('MI')}-${V('IA')}\\right)=MI^{2}-\\dfrac{AB^{2}}{4}=MI^{2}-${q}`)}. L’égalité équivaut à ${M(`MI^{2}=${k}+${q}=${v}`)} : ${verdict(v)}.`,
          ok: () => { const A = [-d / 2, 0], B = [d / 2, 0], f = (X) => dot(sub2(A, X), sub2(B, X)); if (v > 0) { const R = Math.sqrt(v); return near(f([R * Math.cos(0.7), R * Math.sin(0.7)]), k, 1e-9) && !near(f([R + 0.5, 0]), k, 1e-9); } return v === 0 ? near(f([0, 0]), k) && f([0.3, 0.2]) > k : f([0, 0]) > k; } };
      }
      if (level === 2) {
        const m = r.int(1, 6), d = 2 * m, cs = caseOf(), v = cs === 'circle' ? r.int(1, 40) : cs === 'point' ? 0 : -r.int(1, 8), k = 2 * v + 2 * m * m;
        return { q: `${intro(d)} Déterminer l’ensemble des points ${M('M')} du plan tels que ${M(`MA^{2}+MB^{2}=${k}`)}.`,
          a: `Théorème de la médiane : ${M(`MA^{2}+MB^{2}=2MI^{2}+\\dfrac{AB^{2}}{2}=2MI^{2}+${2 * m * m}`)}. L’égalité équivaut à ${M(`MI^{2}=\\dfrac{${k}-${2 * m * m}}{2}=${v}`)} : ${verdict(v)}.`,
          ok: () => { const A = [-m, 0], B = [m, 0], f = (X) => dot(sub2(A, X), sub2(A, X)) + dot(sub2(B, X), sub2(B, X)); if (v > 0) { const R = Math.sqrt(v); return near(f([R * Math.cos(1.1), R * Math.sin(1.1)]), k, 1e-9); } return v === 0 ? near(f([0, 0]), k) : f([0, 0]) > k; } };
      }
      const d = r.int(2, 8);
      if (r.next() < 0.5) {
        const k = r.nz(-30, 30), co = F(k, d * d), ah = F(Math.abs(k), d);
        const side = k > 0 ? `sur la demi-droite ${M('[AB)')}` : `sur la demi-droite opposée à ${M('[AB)')}`;
        return { q: `${M('A')} et ${M('B')} sont deux points tels que ${M(`AB=${d}`)}. Déterminer l’ensemble des points ${M('M')} du plan tels que ${M(`${V('AB')}\\cdot${V('AM')}=${k}`)}.`,
          a: `Soit ${M('H')} le point de ${M('(AB)')} tel que ${M(`${V('AH')}=\\dfrac{${k}}{AB^{2}}${V('AB')}=${kv(co)}${V('AB')}`)} : ${M(`${V('AB')}\\cdot${V('AH')}=${k}`)}. Donc ${M(`${V('AB')}\\cdot${V('AM')}=${k}\\iff ${V('AB')}\\cdot${V('HM')}=0`)}. L’ensemble est la droite perpendiculaire à ${M('(AB)')} passant par ${M('H')}, avec ${M(`AH=${numTex(ah)}`)} et ${M('H')} ${side}.`,
          ok: () => { const A = [0, 0], B = [d, 0], H = [k / d, 0]; return near(dot(sub2(B, A), sub2([H[0], 3.7], A)), k, 1e-9) && !near(dot(sub2(B, A), sub2([H[0] + 0.5, 1], A)), k, 1e-9) && near(Math.abs(H[0]), val(ah)) && (H[0] > 0) === (k > 0); } };
      }
      const k = r.nz(-40, 40), ih = F(Math.abs(k), 2 * d), co = F(k, 2 * d * d);
      return { q: `${intro(d)} Déterminer l’ensemble des points ${M('M')} du plan tels que ${M(`MA^{2}-MB^{2}=${k}`)}. On pourra écrire ${M(`MA^{2}-MB^{2}=\\left(${V('MA')}-${V('MB')}\\right)\\cdot\\left(${V('MA')}+${V('MB')}\\right)`)}.`,
        a: `${M(`${V('MA')}-${V('MB')}=${V('BA')}`)} et ${M(`${V('MA')}+${V('MB')}=2${V('MI')}`)}, donc ${M(`MA^{2}-MB^{2}=2\\,${V('AB')}\\cdot${V('IM')}`)}. L’égalité équivaut à ${M(`${V('AB')}\\cdot${V('IM')}=${numTex(F(k, 2))}`)}, soit ${M(`${V('AB')}\\cdot${V('HM')}=0`)} avec ${M('H')} sur ${M('(AB)')} tel que ${M(`${V('IH')}=${kv(co)}${V('AB')}`)}. L’ensemble est la droite perpendiculaire à ${M('(AB)')} passant par ${M('H')}, avec ${M(`IH=${numTex(ih)}`)}, ${M('H')} étant du côté de ${M(k > 0 ? 'B' : 'A')}.`,
        ok: () => { const A = [-d / 2, 0], B = [d / 2, 0], x = k / (2 * d), f = (X) => dot(sub2(A, X), sub2(A, X)) - dot(sub2(B, X), sub2(B, X)); return near(f([x, 2.3]), k, 1e-9) && near(f([x, -5]), k, 1e-9) && !near(f([x + 0.4, 0]), k, 1e-9) && near(Math.abs(x), val(ih)); } };
    } },

  // ============================ 03 Tangentes ============================
  { id: 'p-dot-tangent', cls: C, chapter: 'premiere-03', domain: 'geometrie', skill: 'Tangente à un cercle et produit scalaire', fast: false,
    make(r, level) {
      if (level === 1) {
        const rr = r.int(2, 12), d = r.int(rr + 1, rr + 10), n = d * d - rr * rr;
        return { q: `Un cercle de centre ${M('\\Omega')} a pour rayon ${M(rr)}. Un point ${M('P')} vérifie ${M(`\\Omega P=${d}`)}. Une tangente au cercle issue de ${M('P')} le touche en ${M('T')}. Calculer ${M('PT')}, puis ${M(`${V('P\\Omega')}\\cdot${V('PT')}`)}.`,
          a: `La tangente en ${M('T')} est perpendiculaire à ${M('(\\Omega T)')} : le triangle ${M('\\Omega TP')} est rectangle en ${M('T')} et ${M(`PT^{2}=${d * d}-${rr * rr}=${n}`)}, donc ${M(`PT=${sq(n)}`)}. Le projeté orthogonal de ${M('\\Omega')} sur ${M('(PT)')} est ${M('T')}, donc ${M(`${V('P\\Omega')}\\cdot${V('PT')}=PT^{2}=${n}`)}.`,
          ok: () => { const Om = [0, 0], P = [d, 0], x = (rr * rr) / d, T = [x, Math.sqrt(rr * rr - x * x)]; return near(dot(sub2(Om, T), sub2(P, T)), 0, 1e-9) && near(dot(sub2(Om, P), sub2(T, P)), n, 1e-9); } };
      }
      const OFF = [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5], [1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [5, 0], [0, 5], [4, 0], [0, 3], [1, 1], [2, 2]];
      let Om, T, a, b, c;
      do {
        const o = r.pick(OFF), u = o[0] * r.sign(), v = o[1] * r.sign();
        Om = [r.int(-5, 5), r.int(-5, 5)]; T = [Om[0] + u, Om[1] + v];
        const g = gcd(u, v); a = u / g; b = v / g; if (a < 0 || (a === 0 && b < 0)) { a = -a; b = -b; } c = -(a * T[0] + b * T[1]);
      } while (level === 3 && a === 0);
      const u = T[0] - Om[0], v = T[1] - Om[1], R2 = u * u + v * v;
      const base = `Dans un repère orthonormé, le cercle ${M('\\mathcal{C}')} de centre ${M(`\\Omega${pt(...Om)}`)} passe par le point ${M(`T${pt(...T)}`)}.`;
      const work = `Un point ${M('M(x\\,;\\,y)')} est sur la tangente en ${M('T')} si et seulement si ${M(`${V('T\\Omega')}\\cdot${V('TM')}=0`)}, avec ${M(`${V('T\\Omega')}${vc(-u, -v)}`)} et ${M(`${V('TM')}${vc(T[0] === 0 ? 'x' : `x${T[0] < 0 ? '+' : '-'}${Math.abs(T[0])}`, T[1] === 0 ? 'y' : `y${T[1] < 0 ? '+' : '-'}${Math.abs(T[1])}`)}`)} : ${M(`${[u ? `${par(-u)}\\times ${xm(T[0], 'x')}` : '', v ? `${par(-v)}\\times ${xm(T[1], 'y')}` : ''].filter(Boolean).join('+')}=0`)}, soit ${M(lineEq(a, b, c))}.`;
      if (level === 2) {
        return { q: `${base} Déterminer le rayon de ${M('\\mathcal{C}')}, puis une équation cartésienne de la tangente à ${M('\\mathcal{C}')} en ${M('T')}.`,
          a: `Rayon : ${M(`\\Omega T=\\sqrt{${par(u)}^{2}+${par(v)}^{2}}=${sq(R2)}`)}. ${work}`,
          ok: () => a * T[0] + b * T[1] + c === 0 && a * v - b * u === 0 && near(Math.abs(a * Om[0] + b * Om[1] + c) / Math.hypot(a, b), Math.sqrt(R2), 1e-9) };
      }
      const x0 = F(-c, a);
      return { q: `${base} Déterminer une équation cartésienne de la tangente à ${M('\\mathcal{C}')} en ${M('T')}, puis les coordonnées de son point d’intersection ${M('E')} avec l’axe des abscisses. Vérifier que ${M(`${V('\\Omega T')}\\cdot${V('TE')}=0`)}.`,
        a: `${work} Avec ${M('y=0')} : ${M(`${a === 1 ? '' : a}x${c === 0 ? '' : c > 0 ? `+${c}` : c}=0`)}, donc ${M(`E\\left(${fracTex(x0)}\\,;\\,0\\right)`)}. Vérification : ${M(`${V('TE')}`)} a pour coordonnées ${M(`\\left(${fracTex(F(-c - a * T[0], a))}\\,;\\,${-T[1]}\\right)`)} et ${M(`${V('\\Omega T')}\\cdot${V('TE')}=${par(u)}\\times ${par(numTex(F(-c - a * T[0], a)))}+${par(v)}\\times ${par(-T[1])}=0`)}.`,
        ok: () => { const E = [val(x0), 0]; return near(dot([u, v], sub2(E, T)), 0, 1e-9) && a * T[0] + b * T[1] + c === 0 && near(Math.abs(a * Om[0] + b * Om[1] + c) / Math.hypot(a, b), Math.sqrt(R2), 1e-9); } };
    } },
];
