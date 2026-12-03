// Euclid's algorithm and the extended algorithm (Maths expertes chapter 07, Seconde chapter 01): the extended table filled
// line by line, the number of divisions (Fibonacci pairs at level 3, Lamé), every Bézout pair and the smallest one, the
// classic sign error of the extended table to find, the modular inverse as a four-choice item, true/false on Bézout's
// relation; in Seconde, an irreducible fraction through Euclid and the gcd by successive subtractions. Laboratory
// companions: #lab/euclid, #lab/bezout, #lab/modular. Every ok() recomputes the answer another way (brute force, plain
// gcd, substitution).
import { M, par, gcd } from './engine.js';
import { tf, spot } from './premiere-kit.js';
import { qcmNum } from './seconde-kit-2.js';
import { egcd, posMod } from './expertes-kit.js';

const E = 'expertes', S = 'seconde';

// the extended table on (a, b), in this order: rows { r, q, u, v } with r = a u + b v; the quotient of a row divides it by the next
function table(a, b) {
  const rows = [{ r: a, q: null, u: 1, v: 0 }, { r: b, q: null, u: 0, v: 1 }];
  while (rows.at(-1).r !== 0) {
    const [p, c] = rows.slice(-2), q = Math.floor(p.r / c.r);
    c.q = q;
    rows.push({ r: p.r - q * c.r, q: null, u: p.u - q * c.u, v: p.v - q * c.v });
  }
  return rows;
}
const divisionsOf = (a, b) => { let n = 0, x = Math.max(a, b), y = Math.min(a, b); while (y > 0) { [x, y] = [y, x % y]; n++; } return n; };
const quotientsOf = (a, b) => { const out = []; let x = Math.max(a, b), y = Math.min(a, b); while (y > 0) { out.push(Math.floor(x / y)); [x, y] = [y, x % y]; } return out; };
const fib = (n) => { let x = 1, y = 1; for (let i = 2; i < n; i++) [x, y] = [y, x + y]; return n <= 2 ? 1 : y; };
const rel = (a, b, u, v, d) => M(`${a}\\times ${par(u)}+${b}\\times ${par(v)}=${d}`);
const arrayTex = (rows) => `\\begin{array}{c|c|c|c}r&q&u&v\\\\\\hline ${rows.map((w) => `${w.r}&${w.q ?? ''}&${w.u}&${w.v}`).join('\\\\')}\\end{array}`;
const RANGES = { 1: [[30, 99], [12, 60]], 2: [[100, 400], [30, 250]], 3: [[400, 2000], [100, 1500]] };

export const euclidBank = [
  // ============================ Maths expertes 07: PGCD, Bézout, Gauss ============================
  { id: 'eu-ext-table', cls: E, chapter: 'expertes-07', domain: 'arithmetique', skill: 'Algorithme d’Euclide étendu : le tableau', fast: false,
    make(r, level) {
      const [[a0, a1], [b0, b1]] = RANGES[level] || RANGES[2], a = r.int(a0, a1), b = r.int(b0, Math.min(b1, a - 1));
      const rows = table(a, b);
      if (rows.length < 5 || rows.length > 9 || a % b === 0) return this.make(r, level);
      const last = rows.at(-2), d = last.r;
      return { q: `Appliquer l’algorithme d’Euclide étendu à ${M(a)} et ${M(b)} : dresser le tableau des restes ${M('r')}, des quotients ${M('q')} et des coefficients ${M('u')}, ${M('v')} tels que ${M(`r=${a}u+${b}v`)} (chaque nouvelle ligne est l’avant-dernière moins ${M('q')} fois la dernière, où ${M('q')} est le quotient de leurs restes). En déduire ${M(`\\text{PGCD}(${a},${b})`)} et une relation de Bézout.`,
        a: `${M(arrayTex(rows))} Le dernier reste non nul est ${M(d)}, donc ${M(`\\text{PGCD}(${a},${b})=${d}`)}, et sa ligne donne ${rel(a, b, last.u, last.v, d)}.`,
        s: 'On commence par les lignes (a, 1, 0) et (b, 0, 1).',
        ok: () => rows.every((w) => a * w.u + b * w.v === w.r) && d === gcd(a, b) && a * last.u + b * last.v === d && rows.slice(0, -2).every((w, i) => w.r === rows[i + 1].q * rows[i + 1].r + rows[i + 2].r) };
    } },

  { id: 'eu-steps', cls: E, chapter: 'expertes-07', domain: 'arithmetique', skill: 'Nombre de divisions de l’algorithme d’Euclide', fast: true,
    make(r, level) {
      if (level < 3) {
        const [[a0, a1], [b0, b1]] = RANGES[level], a = r.int(a0, a1), b = r.int(b0, Math.min(b1, a - 1)), n = divisionsOf(a, b), qs = quotientsOf(a, b);
        if (n < 3) return this.make(r, level);
        return { q: `Combien de divisions euclidiennes l’algorithme d’Euclide effectue-t-il pour calculer ${M(`\\text{PGCD}(${a},${b})`)} (la dernière, de reste nul, comprise) ?`,
          a: `${M(n)} divisions, de quotients successifs ${M(qs.join(',\\ '))} ; le PGCD est ${M(gcd(a, b))}.`,
          ok: () => { let x = a, y = b, k = 0; while (y) { const t = x - Math.floor(x / y) * y; x = y; y = t; k++; } return k === n && qs.length === n && x === gcd(a, b); } };
      }
      const n = r.int(6, 24), k = r.int(1, 9), A = k * fib(n + 1), B = k * fib(n), steps = divisionsOf(A, B), qs = quotientsOf(A, B);
      return { q: `On note ${M('F_1=F_2=1')} et ${M('F_{n+2}=F_{n+1}+F_n')} (suite de Fibonacci). Combien de divisions l’algorithme d’Euclide effectue-t-il sur ${M(`${A}=${k === 1 ? '' : `${k}\\times `}F_{${n + 1}}`)} et ${M(`${B}=${k === 1 ? '' : `${k}\\times `}F_{${n}}`)} ? Quels sont les quotients et le PGCD ?`,
        a: `Chaque division s’écrit ${M('F_{m+1}=F_m\\times 1+F_{m-1}')} jusqu’à ${M('F_3=F_2\\times 2+0')} : ${M(steps)} divisions, ${M(steps - 1)} quotients égaux à ${M(1)} puis un quotient ${M(2)}, et ${M(`\\text{PGCD}=${k}`)} (deux termes consécutifs sont premiers entre eux). Ce sont les entiers les plus petits pour un tel nombre de divisions (théorème de Lamé).`,
        ok: () => steps === n - 1 && qs.slice(0, -1).every((q) => q === 1) && qs.at(-1) === 2 && gcd(A, B) === k };
    } },

  { id: 'eu-bezout-all', cls: E, chapter: 'expertes-07', domain: 'arithmetique', skill: 'Tous les couples de Bézout', fast: false,
    make(r, level) {
      const g = level === 1 ? 1 : r.pick([1, 2, 3, 4, 6]), p = r.int(5, level === 3 ? 60 : 30), q = r.int(3, p - 1);
      if (gcd(p, q) !== 1) return this.make(r, level);
      const a = g * p, b = g * q, [d, u, v] = egcd(a, b), u0 = posMod(u, q), v0 = (d - a * u0) / b;
      return { q: `L’algorithme d’Euclide étendu donne ${rel(a, b, u, v, d)}. Déterminer tous les couples ${M('(u,v)')} d’entiers tels que ${M(`${a}u+${b}v=${d}`)}, puis celui pour lequel ${M(`0\\leqslant u<${q}`)}.`,
        a: `Par différence, ${M(`${a}(u-${par(u)})=-${b}(v-${par(v)})`)} ; en divisant par ${M(d)}, ${M(p)} divise ${M(`${q}(v-${par(v)})`)} et est premier avec ${M(q)}, donc (Gauss) ${M(`u=${u}+${q}k`)} et ${M(`v=${v}-${p}k`)}, ${M('k\\in\\mathbb{Z}')} ; ces couples conviennent. Avec ${M(`0\\leqslant u<${q}`)} : ${M(`(u,v)=(${u0},${v0})`)}.`,
        ok: () => [-2, -1, 0, 3].every((k) => a * (u + q * k) + b * (v - p * k) === d) && d === gcd(a, b) && Number.isInteger(v0)
          && Array.from({ length: q }, (_, x) => x).filter((x) => (d - a * x) % b === 0).join() === `${u0}` };
    } },

  { id: 'eu-ext-error', cls: E, chapter: 'expertes-07', domain: 'arithmetique', skill: 'Trouver l’erreur de signe dans l’algorithme d’Euclide étendu', fast: false,
    make(r, level) {
      const a = r.int(level === 1 ? 40 : 90, level === 1 ? 99 : 300), b = r.int(20, a - 5), rows = table(a, b), steps = rows.slice(2, -1);
      if (steps.length < 3 || steps.length > 4) return this.make(r, level);
      const bad = r.int(0, steps.length - 1);
      // written lines: the remainders r2, r3, ... with their coefficients; the bad line adds q times instead of subtracting, the next ones redo the rule on it
      const shown = rows.slice(0, 2).map((w) => ({ ...w }));
      for (let i = 0; i < steps.length; i++) {
        const [x, y] = shown.slice(-2), q = rows[i + 1].q, plus = i === bad;
        shown.push({ r: steps[i].r, u: plus ? x.u + q * y.u : x.u - q * y.u, v: plus ? x.v + q * y.v : x.v - q * y.v });
      }
      const lines = shown.slice(2), d = rows.at(-2).r, good = steps[bad], wrong = lines[bad], last = lines.at(-1);
      return { ...spot(`Un élève applique l’algorithme d’Euclide étendu à ${M(a)} et ${M(b)} pour écrire chaque reste sous la forme ${M(`${a}u+${b}v`)}.`, lines.map((w) => M(`${w.r}=${a}\\times ${par(w.u)}+${b}\\times ${par(w.v)}`)), bad,
        `${M(`${a}\\times ${par(wrong.u)}+${b}\\times ${par(wrong.v)}=${a * wrong.u + b * wrong.v}`)} et non ${M(wrong.r)} : il faut retrancher ${M(rows[bad + 1].q)} fois la ligne précédente, pas l’ajouter.`,
        M(`${good.r}=${a}\\times ${par(good.u)}+${b}\\times ${par(good.v)}`), rel(a, b, rows.at(-2).u, rows.at(-2).v, d),
        () => lines.slice(0, bad).every((w) => a * w.u + b * w.v === w.r) && a * wrong.u + b * wrong.v !== wrong.r && a * good.u + b * good.v === good.r
          && a * rows.at(-2).u + b * rows.at(-2).v === d && d === gcd(a, b) && last.r === d && lines.length <= 5) };
    } },

  { id: 'eu-inv-qcm', cls: E, chapter: 'expertes-07', domain: 'arithmetique', skill: 'QCM : inverse modulaire par Euclide étendu', fast: true,
    make(r, level) {
      const n = r.int(level === 1 ? 7 : 15, level === 3 ? 97 : 40), a = r.int(2, n - 2);
      if (gcd(a, n) !== 1) return this.make(r, level);
      const [, u, v] = egcd(a, n), inv = posMod(u, n);
      if (inv === 1 || inv === n - 1) return this.make(r, level);
      const truth = (x) => Number.isInteger(x) && x >= 0 && x < n && (a * x) % n === 1;
      try {
        return qcmNum(r, `On sait que ${rel(a, n, u, v, 1)}. L’inverse de ${M(a)} modulo ${M(n)}, écrit entre ${M(0)} et ${M(n - 1)}, est :`,
          [inv, `${M(`${a}\\times ${par(u)}\\equiv 1\\ [${n}]`)} et ${M(`${u}\\equiv ${inv}\\ [${n}]`)} ; vérification : ${M(`${a}\\times ${inv}=${a * inv}=${n}\\times ${Math.floor((a * inv) / n)}+1`)}.`],
          [[u, 'garde le coefficient sans le ramener entre 0 et n - 1.'], [posMod(v, n), 'prend le coefficient de n au lieu de celui de a.'], [n - inv, 'se trompe de signe.'], [posMod(-v, n), 'prend l’opposé du coefficient de n.'], [inv + 1, 'se trompe d’une unité.']],
          M, truth);
      } catch { return this.make(r, level); }
    } },

  { id: 'eu-ext-tf', cls: E, chapter: 'expertes-07', domain: 'arithmetique', skill: 'Vrai ou faux sur la relation de Bézout', fast: true,
    make(r, level) {
      const kind = r.pick(level === 1 ? ['two', 'one'] : ['two', 'one', 'unique', 'gcd']);
      const a = r.int(5, 40), b = r.int(3, 30);
      if (a === b || gcd(a, b) !== 1) return this.make(r, level);
      const [, u, v] = egcd(a, b);
      if (kind === 'two') return tf({ s: `${rel(a, b, 2 * u, 2 * v, 2)}, donc ${M(`\\text{PGCD}(${a},${b})=2`)}.`, v: false,
        c: () => a * 2 * u + b * 2 * v === 2 && gcd(a, b) === 1,
        j: `Une égalité ${M('au+bv=d')} dit seulement que le PGCD divise ${M('d')}. Ici ${M(`\\text{PGCD}(${a},${b})=1`)}, comme le montre ${rel(a, b, u, v, 1)}.` });
      if (kind === 'one') return tf({ s: `${rel(a, b, u, v, 1)}, donc ${M(a)} et ${M(b)} sont premiers entre eux.`, v: true,
        c: () => a * u + b * v === 1 && gcd(a, b) === 1,
        j: `Tout diviseur commun de ${M(a)} et ${M(b)} divise ${M(`${a}u+${b}v=1`)} : c’est le théorème de Bézout (réciproque).` });
      if (kind === 'unique') return tf({ s: `Le couple ${M(`(${u},${v})`)} est le seul couple d’entiers ${M('(x,y)')} tel que ${M(`${a}x+${b}y=1`)}.`, v: false,
        c: () => a * u + b * v === 1 && a * (u + b) + b * (v - a) === 1,
        j: `${rel(a, b, u + b, v - a, 1)} aussi : on ajoute ${M(b)} à ${M('u')} et on retranche ${M(a)} à ${M('v')}.` });
      const k = r.int(2, 6);
      return tf({ s: `${M(`\\text{PGCD}(${k * a},${k * b})=${k}`)}, et ${rel(k * a, k * b, u, v, k)}.`, v: true,
        c: () => gcd(k * a, k * b) === k && k * a * u + k * b * v === k,
        j: `On multiplie ${rel(a, b, u, v, 1)} par ${M(k)}, et ${M(`\\text{PGCD}(${k}\\times ${a},${k}\\times ${b})=${k}\\times\\text{PGCD}(${a},${b})=${k}`)}.` });
    } },

  // ============================ Seconde 01: nombres et calculs ============================
  { id: 'eu2-frac', cls: S, chapter: 'seconde-01', domain: 'nombres', skill: 'Fraction irréductible par l’algorithme d’Euclide', fast: true,
    make(r, level) {
      const g = r.int(2, level === 1 ? 12 : 40), p = r.int(2, level === 3 ? 90 : 30), q = r.int(2, level === 3 ? 90 : 30);
      if (p === q || gcd(p, q) !== 1) return this.make(r, level);
      const num = g * p, den = g * q, [x, y] = [Math.max(num, den), Math.min(num, den)], divs = [];
      let s = x, t = y; while (t) { divs.push([s, t, Math.floor(s / t), s % t]); [s, t] = [t, s % t]; }
      return { q: `Calculer ${M(`\\text{PGCD}(${num},${den})`)} par l’algorithme d’Euclide, puis écrire ${M(`\\dfrac{${num}}{${den}}`)} sous forme irréductible.`,
        a: `${divs.map(([n, d, qq, rr]) => M(`${n}=${d}\\times ${qq}+${rr}`)).join(' ; ')}. Le dernier reste non nul est ${M(g)}, donc ${M(`\\dfrac{${num}}{${den}}=\\dfrac{${num}\\div ${g}}{${den}\\div ${g}}=\\dfrac{${p}}{${q}}`)}.`,
        ok: () => s === g && num * q === den * p && Array.from({ length: Math.min(p, q) - 1 }, (_, i) => i + 2).every((m) => p % m !== 0 || q % m !== 0) };
    } },

  { id: 'eu2-sub', cls: S, chapter: 'seconde-01', domain: 'nombres', skill: 'PGCD par soustractions successives', fast: true,
    make(r, level) {
      const g = r.int(2, level === 1 ? 12 : 25), p = r.int(3, level === 1 ? 8 : 12), q = r.int(1, p - 1);
      if (gcd(p, q) !== 1) return this.make(r, level);
      const pairs = []; let x = g * p, y = g * q;
      while (x !== y) { pairs.push([x, y]); if (x > y) x -= y; else y -= x; }
      if (pairs.length < 3 || pairs.length > 11) return this.make(r, level);
      return { q: `On remplace le plus grand de deux nombres par leur différence jusqu’à obtenir deux nombres égaux. Appliquer cette méthode à ${M(g * p)} et ${M(g * q)} et en déduire leur PGCD.`,
        a: `${pairs.map(([m, n]) => M(`(${m},${n})`)).join(', ')}, ${M(`(${x},${x})`)}. Une différence garde les diviseurs communs, donc ${M(`\\text{PGCD}(${g * p},${g * q})=${x}`)}.`,
        ok: () => x === g && gcd(g * p, g * q) === x && pairs.every(([m, n]) => gcd(m, n) === g) };
    } },
];
