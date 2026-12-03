// Three experiments of the section « L'algorithme d'Euclide » (template figure): `euclid` (the algorithm drawn as squares cut
// from an a × b rectangle, the last square has side gcd(a, b)), `bezout` (the extended table and the integer points of the line
// a x + b y = c) and `modular` (multiplication by a on the dial of the residues modulo n, the inverse as the arrow that lands on
// 1). Pure maths: models/euclid.js, models/bezout.js, models/modular.js.
import * as E from "../models/euclid.js";
import * as B from "../models/bezout.js";
import * as MD from "../models/modular.js";
import { clamp } from "../models/num.js";

const minus = (n) => (n < 0 ? `−${-n}` : `${n}`);
const par = (n) => (n < 0 ? `(−${-n})` : `${n}`);
const STEP_COLORS = ["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8"];
const ROWS = 7;   // the longest chain shown (34 and 21: seven divisions) fits in seven rows; shorter ones are padded
const pad = (rows, width) => [...rows, ...Array.from({ length: Math.max(0, ROWS - rows.length) }, () => Array(width).fill("·"))].slice(0, ROWS);

const EUCLID_HISTORY = {
  title: ["Euclide · vers 300 avant notre ère", "Euclid · around 300 BCE"],
  story: [
    "Le livre VII des Éléments d’Euclide décrit le procédé : on retranche sans cesse le plus petit nombre du plus grand, jusqu’à ce qu’ils deviennent égaux ; ce nombre mesure les deux. C’est l’un des plus anciens algorithmes encore utilisés, au cœur du chiffrement RSA et de tous les logiciels de calcul exact.",
    "Book VII of Euclid’s Elements describes the procedure: keep subtracting the smaller number from the larger until they become equal; that number measures both. It is one of the oldest algorithms still in use, at the heart of RSA encryption and of every exact computation software.",
  ],
  source: "https://mathshistory.st-andrews.ac.uk/Biographies/Euclid/",
};

// ---------------------------------------------------------------------------------------------------------------- euclid
const euclid = {
  id: "euclid", template: "figure", section: "euclid",
  symbol: "▦", group: ["Arithmétique", "Arithmetic"],
  title: ["L’algorithme d’Euclide en carrés", "Euclid’s algorithm in squares"],
  short: ["Divisions successives et PGCD", "Successive divisions and the gcd"],
  intro: [
    "Dans un rectangle a × b, on découpe le plus grand carré possible, autant de fois qu’il entre, puis on recommence dans le rectangle qui reste. Chaque taille de carré est une division euclidienne ; le dernier carré, qui remplit exactement ce qui reste, a pour côté le PGCD de a et b.",
    "In an a × b rectangle, cut the largest possible square as many times as it fits, then start again in the rectangle that is left. Each size of square is one Euclidean division; the last square, which exactly fills what is left, has side the gcd of a and b.",
  ],
  duration: 12,
  level: ["Seconde · Maths expertes", "Foundation · Advanced"],
  prereq: ["Division euclidienne, diviseurs", "Euclidean division, divisors"],
  model: E,
  state: { a: 21, b: 13, grid: 0 },
  controls: {
    corner: {
      // the rectangle is centred on the origin, so its corner is (a/2 ; b/2) and a step of the grid changes a or b by 1
      kind: "handle", color: "object", grid: 0.5, label: ["Coin du rectangle (a ; b)", "Corner of the rectangle (a, b)"],
      at: (s) => [s.a / 2, s.b / 2],
      drag: (s, x, y) => ({ a: clamp(Math.round(2 * x), ...E.LIMITS.a), b: clamp(Math.round(2 * y), ...E.LIMITS.b) }),
      valuetext: (s, f) => f.pt(s.a, s.b),
    },
    grid: {
      kind: "choice", key: "grid", label: ["Dessin", "Drawing"],
      options: [{ value: 0, label: ["Les carrés d’Euclide", "Euclid’s squares"] }, { value: 1, label: ["Quadrillage de côté PGCD", "Grid of side gcd"] }],
    },
  },
  views: {
    panels: ["figure"],
    figure: {
      x: [-21.5, 21.5], y: [-15.6, 14.4], equal: true, axes: false, pad: [8, 8, 8, 8],
      scene(s) {
        const m = E.model(s), polys = [], lines = [], texts = [], ox = -s.a / 2, oy = -s.b / 2;
        for (const t of m.tiles) {
          const c = STEP_COLORS[t.step % STEP_COLORS.length], { side } = t, x = ox + t.x, y = oy + t.y;
          polys.push({ pts: [[x, y], [x + side, y], [x + side, y + side], [x, y + side]], fill: c, alpha: s.grid ? 0.12 : 0.3, color: c, width: 1.6 });
          if (side >= 3 && !s.grid) texts.push({ at: [x + side / 2, y + side / 2], text: `${side}`, anchor: "center", color: c, size: side >= 6 ? 15 : 12 });
        }
        if (s.grid) {
          const d = m.gcd;
          for (let i = 0; i <= s.a; i += d) lines.push({ a: [ox + i, oy], b: [ox + i, -oy], color: "ink", width: 1 });
          for (let j = 0; j <= s.b; j += d) lines.push({ a: [ox, oy + j], b: [-ox, oy + j], color: "ink", width: 1 });
        }
        polys.push({ pts: [[ox, oy], [-ox, oy], [-ox, -oy], [ox, -oy]], color: "ink", width: 2 });
        texts.push({ at: [0, oy - 1.1], text: `a = ${s.a}`, anchor: "center", color: "muted", size: 14 });
        texts.push({ at: [ox - 0.6, 0], text: `b = ${s.b}`, anchor: "right", color: "muted", size: 14 });
        return { polys, lines, texts };
      },
      measure(s, { fmt }) { return { text: `${fmt.fr ? "PGCD" : "gcd"} = ${E.gcd(s.a, s.b)}`, color: "object" }; },
    },
    formula(s, { fmt }) {
      const m = E.model(s), [n, d] = s.a >= s.b ? [s.a, s.b] : [s.b, s.a];
      return `${fmt.fr ? "PGCD" : "gcd"}(${n} ; ${d}) = ${m.steps.filter((x) => x.r).map((x) => `${fmt.fr ? "PGCD" : "gcd"}(${x.d} ; ${x.r})`).concat([`${m.gcd}`]).join(" = ")}`.replace(/ ; /g, fmt.fr ? " ; " : ", ");
    },
    readout(s) {
      const m = E.model(s);
      return [
        [["Divisions", "Divisions"], `${m.divisions}`],
        [["Carrés découpés", "Squares cut"], `${m.squares}`],
        [["Côté du dernier carré", "Side of the last square"], `${m.last}`],
      ];
    },
    table: {
      caption: ["Une ligne par taille de carré : une division euclidienne", "One row per size of square: one Euclidean division"],
      head: [["Étape", "Step"], ["Division", "Division"], ["Carrés", "Squares"]],
      data(s, { fmt }) {
        const m = E.model(s);
        const rows = m.steps.map((x, i) => [`${i + 1}`, `${x.n} = ${x.d} × ${x.q} + ${x.r}`, fmt.fr ? `${x.q} de côté ${x.d}` : `${x.q} of side ${x.d}`]);
        return { rows: pad(rows, 3), highlight: m.steps.length - 1 };
      },
    },
  },
  missions: [
    {
      id: "open", kind: "predict", set: { a: 21, b: 13, grid: 0 }, correct: 1,
      scene: { title: ["Le rectangle 21 × 13", "The 21 × 13 rectangle"], caption: ["Un carré 13, un carré 8, puis 5, 3, 2 et deux carrés 1 : six divisions, et le dernier carré a pour côté 1 = PGCD(21 ; 13).", "One 13 square, one 8 square, then 5, 3, 2 and two 1 squares: six divisions, and the last square has side 1 = gcd(21, 13)."] },
      prompt: [
        "Dans un rectangle 21 × 13, on découpe le plus grand carré possible, puis on recommence dans ce qui reste, jusqu’à ce que tout soit rempli. Que vaut toujours le côté du dernier carré ?",
        "In a 21 × 13 rectangle, cut the largest possible square, then start again in what is left, until everything is filled. What is the side of the last square, always?",
      ],
      choices: [
        ["Toujours 1.", "Always 1."],
        ["Le plus grand diviseur commun de a et b.", "The greatest common divisor of a and b."],
        ["La différence a − b.", "The difference a − b."],
      ],
    },
    {
      id: "six", kind: "explore", set: { a: 21, b: 13, grid: 0 }, unlock: ["corner"],
      prompt: [
        "Tire le coin du rectangle jusqu’à ce que le dernier carré ait pour côté 6.",
        "Drag the corner of the rectangle until the last square has side 6.",
      ],
      hint: ["Il faut que 6 divise a et b, et rien de plus grand : essaie 30 × 18, ou 24 × 18.", "6 must divide a and b, and nothing larger: try 30 × 18, or 24 × 18."],
      goal: (s, m) => m.gcd === 6,
      done: [
        "Le dernier carré a pour côté 6 : c’est le PGCD de a et b. Ce carré remplit exactement le rectangle qui reste, donc 6 divise le côté précédent, puis celui d’avant, jusqu’à a et b.",
        "The last square has side 6: it is the gcd of a and b. That square exactly fills the rectangle that is left, so 6 divides the previous side, then the one before, all the way up to a and b.",
      ],
    },
    {
      id: "count", kind: "check", set: { a: 35, b: 21, grid: 0 }, quantity: "squares", answer: 4,
      prompt: [
        "Rectangle 35 × 21 : combien de carrés faut-il en tout pour le remplir ? Compte-les sur la figure, puis retrouve ce nombre dans la colonne des quotients.",
        "Rectangle 35 × 21: how many squares are needed in all to fill it? Count them on the figure, then find this number again in the column of quotients.",
      ],
      hint: ["Chaque division a = b × q + r découpe q carrés.", "Each division a = b × q + r cuts q squares."],
      because: [
        "35 = 21 × 1 + 14, 21 = 14 × 1 + 7, 14 = 7 × 2 + 0 : 1 + 1 + 2 = 4 carrés, et le dernier a pour côté 7 = PGCD(35 ; 21).",
        "35 = 21 × 1 + 14, 21 = 14 × 1 + 7, 14 = 7 × 2 + 0: 1 + 1 + 2 = 4 squares, and the last has side 7 = gcd(35, 21).",
      ],
    },
    {
      id: "slow", kind: "contrast", set: { a: 34, b: 21, grid: 0 },
      scene: { title: ["Le pire cas : Fibonacci", "The worst case: Fibonacci"], caption: ["34 × 21 demande sept divisions, toutes de quotient 1 sauf la dernière : les restes successifs sont les nombres de Fibonacci 21, 13, 8, 5, 3, 2, 1.", "34 × 21 takes seven divisions, all with quotient 1 except the last: the successive remainders are the Fibonacci numbers 21, 13, 8, 5, 3, 2, 1."] },
      variants: [
        { label: ["Cas A : 34 × 21", "Case A: 34 × 21"], set: { a: 34, b: 21 } },
        { label: ["Cas B : 34 × 20", "Case B: 34 × 20"], set: { a: 34, b: 20 } },
      ],
      prompt: [
        "Deux rectangles presque égaux. Compare le nombre de divisions : lequel fait travailler l’algorithme le plus longtemps ?",
        "Two almost equal rectangles. Compare the number of divisions: which one makes the algorithm work longer?",
      ],
      done: [
        "34 × 21 demande 7 divisions, toutes de quotient 1 sauf la dernière : 34, 21, 13, 8, 5, 3, 2, 1 sont des nombres de Fibonacci. 34 × 20 n’en demande que 4. Les nombres de Fibonacci consécutifs sont le pire cas (théorème de Lamé) : même alors, le nombre de divisions reste au plus environ cinq fois le nombre de chiffres du plus petit nombre.",
        "34 × 21 takes 7 divisions, all with quotient 1 except the last: 34, 21, 13, 8, 5, 3, 2, 1 are Fibonacci numbers. 34 × 20 takes only 4. Consecutive Fibonacci numbers are the worst case (Lamé’s theorem): even then the number of divisions stays at most about five times the number of digits of the smaller number.",
      ],
    },
    {
      id: "why", kind: "explain", set: { a: 30, b: 18, grid: 1 },
      scene: { title: ["Le quadrillage du PGCD", "The grid of the gcd"], caption: ["Le rectangle 30 × 18 et le quadrillage de côté 6 = PGCD(30 ; 18) : chaque carré d’Euclide est fait de carreaux de ce quadrillage.", "The 30 × 18 rectangle and the grid of side 6 = gcd(30, 18): every square of Euclid is made of cells of this grid."] },
      prompt: [
        "Pourquoi le côté du dernier carré est-il exactement le PGCD de a et b ?",
        "Why is the side of the last square exactly the gcd of a and b?",
      ],
      argument: [
        "Si a = b q + r, tout diviseur commun de a et b divise r = a − b q, et tout diviseur commun de b et r divise a = b q + r : les couples (a ; b) et (b ; r) ont les mêmes diviseurs communs, donc le même PGCD. On passe ainsi d’un rectangle au suivant sans changer le PGCD, jusqu’au dernier reste non nul d, qui divise le côté précédent (reste 0) : PGCD(d ; 0) = d. Sur le dessin : un carré de côté k pave le rectangle exactement quand k divise a et b ; le quadrillage de côté PGCD est le plus grand qui convienne, et chaque carré d’Euclide en est fait.",
        "If a = b q + r, every common divisor of a and b divides r = a − b q, and every common divisor of b and r divides a = b q + r: the pairs (a, b) and (b, r) have the same common divisors, hence the same gcd. So we go from one rectangle to the next without changing the gcd, down to the last non-zero remainder d, which divides the previous side (remainder 0): gcd(d, 0) = d. On the drawing: a square of side k tiles the rectangle exactly when k divides a and b; the grid of side gcd is the largest that works, and every square of Euclid is made of it.",
      ],
    },
  ],
  conclusion: [
    "PGCD(a ; b) = PGCD(b ; r) : chaque division remplace le couple par un couple plus petit qui a les mêmes diviseurs communs. Le dernier reste non nul est le PGCD, et l’algorithme s’arrête vite, même pour de très grands nombres.",
    "gcd(a, b) = gcd(b, r): each division replaces the pair by a smaller pair with the same common divisors. The last non-zero remainder is the gcd, and the algorithm stops quickly, even for very large numbers.",
  ],
  history: EUCLID_HISTORY,
};

// ---------------------------------------------------------------------------------------------------------------- bezout
const pairLabel = ([a, b], fr) => (fr ? `${a}x + ${b}y` : `${a}x + ${b}y`);
export const bezout = {
  id: "bezout", template: "figure", section: "euclid",
  symbol: "u", group: ["Arithmétique", "Arithmetic"],
  title: ["Euclide étendu : les points entiers d’une droite", "Extended Euclid: the integer points of a line"],
  short: ["Bézout et équations ax + by = c", "Bézout and equations ax + by = c"],
  intro: [
    "Les solutions entières de ax + by = c sont les points à coordonnées entières de la droite d’équation ax + by = c. L’algorithme d’Euclide étendu écrit chaque reste sous la forme au + bv ; sa dernière ligne non nulle donne une solution, et les autres se suivent à pas réguliers.",
    "The integer solutions of ax + by = c are the points with integer coordinates on the line with equation ax + by = c. The extended Euclidean algorithm writes each remainder as au + bv; its last non-zero row gives one solution, and the others follow at regular steps.",
  ],
  duration: 15,
  level: ["Maths expertes · Terminale C", "Advanced"],
  prereq: ["Algorithme d’Euclide, équation de droite", "Euclid’s algorithm, equation of a line"],
  model: B,
  state: { pair: 0, a: 5, b: 3, c: 1, x: 0, y: 0 },
  controls: {
    P: {
      kind: "handle", color: "object", grid: 1, label: ["Point P (x ; y) à coordonnées entières", "Point P (x, y) with integer coordinates"],
      at: (s) => [s.x, s.y],
      drag: (s, x, y) => ({ x: clamp(Math.round(x), -B.RANGE, B.RANGE), y: clamp(Math.round(y), -B.RANGE, B.RANGE) }),
      valuetext: (s, f) => f.pt(s.x, s.y),
    },
    c: { kind: "slider", key: "c", label: ["Second membre c", "Right-hand side c"], min: -12, max: 12, step: 1 },
    pair: {
      kind: "choice", label: ["Équation", "Equation"],
      get: (s) => B.PAIRS.findIndex(([a, b]) => a === s.a && b === s.b),
      set: (s, i) => { const [a, b] = B.PAIRS[i]; return { pair: i, a, b }; },
      options: B.PAIRS.map((p, i) => ({ value: i, label: [`${pairLabel(p, true)} = c`, `${pairLabel(p, false)} = c`] })),
    },
  },
  views: {
    panels: ["figure"],
    figure: {
      x: [-B.RANGE - 0.5, B.RANGE + 0.5], y: [-B.RANGE - 0.5, B.RANGE + 0.5], equal: true,
      scene(s, { fmt }) {
        const m = B.model(s), lines = [], points = [];
        lines.push({ a: [0, s.c / s.b], b: [1, (s.c - s.a) / s.b], extend: true, color: "obj2", width: 2.5 });
        for (const [px, py] of m.points) points.push({ at: [px, py], r: 5, color: "pos" });
        if (m.points.length > 1) {
          const [p, q] = m.points;
          lines.push({ a: p, b: q, color: "obj3", width: 2.5, arrow: true });
        }
        points.push({ at: [s.x, s.y], r: 3, color: m.onLine ? "pos" : "neg", label: `P ${fmt.pt(s.x, s.y)}` });
        return { lines, points };
      },
      measure(s, { fmt }) {
        const m = B.model(s);
        return m.onLine ? { text: fmt.fr ? "P est solution" : "P is a solution", color: "pos" } : { text: fmt.fr ? "P n’est pas solution" : "P is not a solution", color: "ink" };
      },
    },
    formula(s, { fmt }) {
      const m = B.model(s), g = fmt.fr ? "PGCD" : "gcd";
      const atP = `${s.a} × ${par(s.x)} + ${s.b} × ${par(s.y)} = ${minus(m.value)}${m.onLine ? "" : ` ≠ ${minus(s.c)}`}`;
      const rel = `${s.a} × ${par(m.u)} + ${s.b} × ${par(m.v)} = ${m.d}`;
      return fmt.fr ? `En P : ${atP} ; Bézout : ${rel}${m.solvable ? "" : ` et ${g}(${s.a} ; ${s.b}) = ${m.d} ne divise pas ${minus(s.c)}`}`
        : `At P: ${atP}; Bézout: ${rel}${m.solvable ? "" : ` and ${g}(${s.a}, ${s.b}) = ${m.d} does not divide ${minus(s.c)}`}`;
    },
    readout(s, { fmt }) {
      const m = B.model(s);
      const sol = m.solvable ? (fmt.fr ? `(${minus(m.particular[0])} ; ${minus(m.particular[1])}), pas (${m.step[0]} ; ${minus(m.step[1])})` : `(${minus(m.particular[0])}, ${minus(m.particular[1])}), step (${m.step[0]}, ${minus(m.step[1])})`) : (fmt.fr ? "aucune" : "none");
      return [
        [[`PGCD(${s.a} ; ${s.b})`, `gcd(${s.a}, ${s.b})`], `${m.d}`],
        [["Solution tirée du tableau", "Solution from the table"], sol],
        [["Points entiers visibles", "Visible integer points"], m.solvable ? `${m.points.length}` : (fmt.fr ? "aucun" : "none")],
      ];
    },
    table: {
      caption: ["Euclide étendu : chaque reste r s’écrit a × u + b × v", "Extended Euclid: each remainder r is written a × u + b × v"],
      head: [["Reste r", "Remainder r"], ["Quotient q", "Quotient q"], ["u", "u"], ["v", "v"], ["a × u + b × v", "a × u + b × v"]],
      data(s) {
        const ext = B.model(s).ext;
        const rows = ext.rows.map((r) => [`${r.r}`, r.q === null ? "·" : `${r.q}`, minus(r.u), minus(r.v), `${s.a} × ${par(r.u)} + ${s.b} × ${par(r.v)} = ${r.r}`]);
        return { rows: pad(rows, 5), highlight: ext.rows.length - 2 };
      },
    },
  },
  missions: [
    {
      id: "open", kind: "predict", set: { pair: 3, a: 6, b: 4, c: 3, x: 0, y: 0 }, correct: 1,
      prompt: [
        "L’équation 6x + 4y = 3 a-t-elle des solutions avec x et y entiers ?",
        "Does the equation 6x + 4y = 3 have solutions with x and y whole numbers?",
      ],
      choices: [
        ["Oui, il suffit de chercher assez loin.", "Yes, you just have to search far enough."],
        ["Non : 6x + 4y est toujours pair.", "No: 6x + 4y is always even."],
        ["Oui, exactement une.", "Yes, exactly one."],
      ],
    },
    {
      id: "find", kind: "explore", set: { pair: 0, a: 5, b: 3, c: 1, x: 0, y: 0 }, unlock: ["P"],
      scene: { title: ["La droite 5x + 3y = 1", "The line 5x + 3y = 1"], caption: ["Ses points entiers, en vert, sont espacés de (3 ; −5) ; le tableau d’Euclide étendu donne 5 × (−1) + 3 × 2 = 1.", "Its integer points, in green, are spaced by (3, −5); the extended Euclid table gives 5 × (−1) + 3 × 2 = 1."] },
      prompt: [
        "Place P sur un point à coordonnées entières de la droite 5x + 3y = 1.",
        "Put P on a point with integer coordinates of the line 5x + 3y = 1.",
      ],
      hint: ["Lis la dernière ligne non nulle du tableau : 5 × u + 3 × v = 1.", "Read the last non-zero row of the table: 5 × u + 3 × v = 1."],
      goal: (s, m) => m.onLine,
      done: [
        "5 × 2 + 3 × (−3) = 1 : le tableau donne (u ; v) = (−1 ; 2), et ses voisins sur la droite sont (2 ; −3), (−4 ; 7)… Chaque ligne du tableau garde la relation r = 5u + 3v ; la dernière ligne non nulle donne une relation de Bézout.",
        "5 × 2 + 3 × (−3) = 1: the table gives (u, v) = (−1, 2), and its neighbours on the line are (2, −3), (−4, 7)… Each row of the table keeps the relation r = 5u + 3v; the last non-zero row gives a Bézout relation.",
      ],
    },
    {
      id: "read", kind: "check", set: { pair: 2, a: 13, b: 8, c: 1, x: 0, y: 0 }, quantity: "u", answer: -3,
      scene: { title: ["Fibonacci : 13x + 8y = 1", "Fibonacci: 13x + 8y = 1"], caption: ["Cinq divisions, toutes de quotient 1 sauf la dernière ; la ligne du reste 1 porte (u ; v) = (−3 ; 5).", "Five divisions, all with quotient 1 except the last; the row of remainder 1 carries (u, v) = (−3, 5)."] },
      prompt: [
        "Tableau d’Euclide étendu pour 13 et 8 : quel coefficient u porte la dernière ligne dont le reste n’est pas nul ?",
        "Extended Euclid table for 13 and 8: which coefficient u is on the last row whose remainder is not zero?",
      ],
      hint: ["Chaque ligne se calcule à partir des deux précédentes : u(k + 1) = u(k − 1) − q × u(k).", "Each row is computed from the two before it: u(k + 1) = u(k − 1) − q × u(k)."],
      because: [
        "Reste 1 sur la ligne (u ; v) = (−3 ; 5) : 13 × (−3) + 8 × 5 = −39 + 40 = 1. Le point (−3 ; 5) est sur la droite 13x + 8y = 1.",
        "Remainder 1 on the row (u, v) = (−3, 5): 13 × (−3) + 8 × 5 = −39 + 40 = 1. The point (−3, 5) is on the line 13x + 8y = 1.",
      ],
    },
    {
      id: "divides", kind: "contrast", set: { pair: 3, a: 6, b: 4, c: 2, x: 0, y: 0 },
      scene: { title: ["6x + 4y = c", "6x + 4y = c"], caption: ["PGCD(6 ; 4) = 2 : la droite passe par des points entiers quand c est pair, et entre eux tous quand c est impair.", "gcd(6, 4) = 2: the line goes through integer points when c is even, and between all of them when c is odd."] },
      variants: [
        { label: ["Cas A : 6x + 4y = 2", "Case A: 6x + 4y = 2"], set: { c: 2 } },
        { label: ["Cas B : 6x + 4y = 3", "Case B: 6x + 4y = 3"], set: { c: 3 } },
      ],
      prompt: [
        "Même direction de droite, deux seconds membres. Quand la droite passe-t-elle par des points entiers ?",
        "Same direction of line, two right-hand sides. When does the line go through integer points?",
      ],
      done: [
        "6x + 4y est toujours un multiple de PGCD(6 ; 4) = 2. Avec c = 2 il y a des points entiers, régulièrement espacés ; avec c = 3 la droite passe entre eux tous. Une équation ax + by = c a des solutions entières si et seulement si PGCD(a ; b) divise c.",
        "6x + 4y is always a multiple of gcd(6, 4) = 2. With c = 2 there are integer points, evenly spaced; with c = 3 the line passes between all of them. An equation ax + by = c has integer solutions if and only if gcd(a, b) divides c.",
      ],
    },
    {
      id: "next", kind: "explore", set: { pair: 0, a: 5, b: 3, c: 1, x: 2, y: -3 }, unlock: ["P"],
      prompt: [
        "P est sur la solution (2 ; −3) de 5x + 3y = 1. Déplace-le vers une autre solution, avec x négatif.",
        "P is on the solution (2, −3) of 5x + 3y = 1. Move it to another solution, with x negative.",
      ],
      hint: ["Ajoute à x un multiple de 3 et retranche à y le même multiple de 5.", "Add a multiple of 3 to x and subtract the same multiple of 5 from y."],
      goal: (s, m) => m.onLine && s.x < 0,
      done: [
        "(−1 ; 2), (−4 ; 7) : d’une solution à la suivante, x change de 3 et y de −5. La flèche tracée sur la droite est ce pas (b ; −a) divisé par le PGCD.",
        "(−1, 2), (−4, 7): from one solution to the next, x changes by 3 and y by −5. The arrow drawn on the line is that step (b, −a) divided by the gcd.",
      ],
    },
    {
      id: "why", kind: "explain", set: { pair: 0, a: 5, b: 3, c: 1, x: 2, y: -3 },
      prompt: [
        "Pourquoi toutes les solutions s’obtiennent-elles à partir d’une seule en avançant de (b ; −a) divisé par le PGCD ?",
        "Why are all the solutions obtained from one by stepping by (b, −a) divided by the gcd?",
      ],
      argument: [
        "Si (x ; y) et (x₀ ; y₀) sont solutions, en soustrayant : a(x − x₀) = −b(y − y₀). Avec d = PGCD(a ; b), a = d a′ et b = d b′ où a′ et b′ sont premiers entre eux : a′(x − x₀) = −b′(y − y₀). Donc b′ divise a′(x − x₀), et par le théorème de Gauss b′ divise x − x₀ : x = x₀ + k b′, puis y = y₀ − k a′. Réciproquement, ces points vérifient bien l’équation. Une solution existe dès que d divise c : l’algorithme étendu donne a u + b v = d, et (u c/d ; v c/d) convient.",
        "If (x, y) and (x₀, y₀) are solutions, subtracting gives a(x − x₀) = −b(y − y₀). With d = gcd(a, b), a = d a′ and b = d b′ where a′ and b′ are coprime: a′(x − x₀) = −b′(y − y₀). So b′ divides a′(x − x₀), and by Gauss’s theorem b′ divides x − x₀: x = x₀ + k b′, then y = y₀ − k a′. Conversely these points do satisfy the equation. A solution exists as soon as d divides c: the extended algorithm gives a u + b v = d, and (u c/d, v c/d) works.",
      ],
    },
  ],
  conclusion: [
    "L’algorithme d’Euclide étendu écrit le PGCD d sous la forme au + bv (relation de Bézout). L’équation ax + by = c a des solutions entières si et seulement si d divise c, et elles forment une suite régulière de points sur la droite, de pas (b/d ; −a/d).",
    "The extended Euclidean algorithm writes the gcd d as au + bv (Bézout’s relation). The equation ax + by = c has integer solutions if and only if d divides c, and they form an evenly spaced sequence of points on the line, with step (b/d, −a/d).",
  ],
  history: {
    title: ["Bachet · 1621, Bézout · 1779", "Bachet · 1621, Bézout · 1779"],
    story: [
      "Claude-Gaspard Bachet de Méziriac publie en 1621 la méthode pour résoudre ax − by = 1 en nombres entiers, en remontant l’algorithme d’Euclide. Étienne Bézout étend l’idée aux polynômes en 1779 ; le nom de « relation de Bézout » est resté pour les entiers.",
      "Claude-Gaspard Bachet de Méziriac published in 1621 the method for solving ax − by = 1 in whole numbers, by running Euclid’s algorithm backwards. Étienne Bézout extended the idea to polynomials in 1779; the name “Bézout’s identity” stayed for integers.",
    ],
    source: "https://mathshistory.st-andrews.ac.uk/Biographies/Bachet/",
  },
};

// ---------------------------------------------------------------------------------------------------------------- modular
const R = 4;   // radius of the dial
const angleOf = (k, n) => Math.PI / 2 - (2 * Math.PI * k) / n;
const posOf = (k, n, r = R) => [r * Math.cos(angleOf(k, n)), r * Math.sin(angleOf(k, n))];

export const modular = {
  id: "modular", template: "figure", section: "euclid",
  symbol: "≡", group: ["Arithmétique", "Arithmetic"],
  title: ["Multiplier sur un cadran", "Multiplying on a dial"],
  short: ["Inverse modulo n et PGCD", "Inverse modulo n and the gcd"],
  intro: [
    "Les restes 0, 1, …, n − 1 sont placés sur un cadran ; une flèche part de chaque k vers le reste de a × k modulo n. Quand chaque reste reçoit exactement une flèche, a a un inverse modulo n : c’est le reste dont la flèche arrive sur 1.",
    "The remainders 0, 1, …, n − 1 sit on a dial; an arrow goes from each k to the remainder of a × k modulo n. When every remainder receives exactly one arrow, a has an inverse modulo n: it is the remainder whose arrow lands on 1.",
  ],
  duration: 12,
  level: ["Maths expertes · Terminale C", "Advanced"],
  prereq: ["Congruences, PGCD", "Congruences, gcd"],
  model: MD,
  state: { n: 10, a: 3 },
  controls: {
    a: {
      kind: "handle", color: "object", grid: 0, label: ["Multiplicateur a, sur le cadran", "Multiplier a, on the dial"],
      at: (s) => posOf(s.a, s.n),
      drag(s, x, y) {
        const turn = ((Math.PI / 2 - Math.atan2(y, x)) / (2 * Math.PI)) * s.n, k = MD.mod(Math.round(turn), s.n);
        return { a: clamp(k, 1, s.n - 1) };
      },
      nudge: (s, dx, dy) => ({ a: clamp(s.a + (dx || dy), 1, s.n - 1) }),
      valuetext: (s) => `a = ${s.a}`,
    },
    n: {
      kind: "slider", label: ["Nombre de restes n", "Number of remainders n"], min: MD.N_RANGE[0], max: MD.N_RANGE[1], step: 1,
      get: (s) => s.n,
      set: (s, v) => { const n = clamp(Math.round(v), ...MD.N_RANGE); return { n, a: clamp(s.a, 1, n - 1) }; },
    },
  },
  views: {
    panels: ["figure"],
    figure: {
      x: [-6, 6], y: [-5.6, 5.6], equal: true, axes: false, pad: [8, 8, 8, 8],
      scene(s) {
        const m = MD.model(s), lines = [], points = [], texts = [], circles = [{ c: [0, 0], r: R, color: "grid", width: 1.5 }];
        const small = s.n > 20;
        m.image.forEach((j, k) => {
          if (j === k) return;
          const toOne = j === 1;
          // stop the arrow short of the target dot so that its head shows
          const p = posOf(k, s.n), q = posOf(j, s.n), L = Math.hypot(q[0] - p[0], q[1] - p[1]), cut = 0.22 / L;
          lines.push({ a: p, b: [q[0] - (q[0] - p[0]) * cut, q[1] - (q[1] - p[1]) * cut], arrow: true, color: toOne ? "pos" : "muted", width: toOne ? 2.6 : 1.3, alpha: toOne ? 1 : 0.7 });
        });
        for (let k = 0; k < s.n; k++) {
          const hit = m.hits[k] > 0;
          points.push({ at: posOf(k, s.n), r: small ? 4 : 5, color: k === 1 ? "pos" : hit ? "ink" : "neg", hollow: !hit });
          if (m.image[k] === k) circles.push({ c: posOf(k, s.n), r: 0.32, color: "obj3", width: 1.5 });
          texts.push({ at: posOf(k, s.n, R + 0.75), text: `${k}`, anchor: "center", color: hit ? "ink" : "neg", size: small ? 12 : 15 });
        }
        return { circles, lines, points, texts };
      },
      measure(s, { fmt }) {
        const m = MD.model(s);
        return m.inverse === null
          ? { text: fmt.fr ? `${s.a} n’a pas d’inverse modulo ${s.n}` : `${s.a} has no inverse modulo ${s.n}`, color: "neg" }
          : { text: `${s.a} × ${m.inverse} ≡ 1 [${s.n}]`, color: "pos" };
      },
    },
    formula(s, { fmt }) {
      const m = MD.model(s), g = fmt.fr ? "PGCD" : "gcd";
      return m.d === 1
        ? (fmt.fr ? `${g}(${s.a} ; ${s.n}) = 1 : chaque reste reçoit une seule flèche, et ${s.a} × ${m.inverse} = ${s.a * m.inverse} ≡ 1 modulo ${s.n}` : `${g}(${s.a}, ${s.n}) = 1: each remainder receives a single arrow, and ${s.a} × ${m.inverse} = ${s.a * m.inverse} ≡ 1 modulo ${s.n}`)
        : (fmt.fr ? `${g}(${s.a} ; ${s.n}) = ${m.d} : les flèches n’arrivent que sur les multiples de ${m.d}, donc jamais sur 1` : `${g}(${s.a}, ${s.n}) = ${m.d}: the arrows only land on multiples of ${m.d}, so never on 1`);
    },
    readout(s, { fmt }) {
      const m = MD.model(s);
      return [
        [["PGCD(a ; n)", "gcd(a, n)"], `${m.d}`],
        [["Restes atteints", "Remainders reached"], `${m.reached} / ${s.n}`],
        [["Inverse de a", "Inverse of a"], m.inverse === null ? (fmt.fr ? "aucun" : "none") : `${m.inverse}`],
      ];
    },
  },
  missions: [
    {
      id: "open", kind: "predict", set: { n: 10, a: 4 }, correct: 1,
      prompt: [
        "Sur un cadran de 10 restes, on multiplie chaque nombre par 4 modulo 10. Chaque reste reçoit-il exactement une flèche ?",
        "On a dial of 10 remainders, every number is multiplied by 4 modulo 10. Does every remainder receive exactly one arrow?",
      ],
      choices: [
        ["Oui, multiplier ne fait que mélanger les restes.", "Yes, multiplying only shuffles the remainders."],
        ["Non : les restes impairs n’en reçoivent aucune.", "No: the odd remainders receive none."],
        ["Non : seul 0 en reçoit.", "No: only 0 receives any."],
      ],
    },
    {
      id: "shuffle", kind: "explore", set: { n: 10, a: 4 }, unlock: ["a"],
      scene: { title: ["Multiplier par 4 modulo 10", "Multiplying by 4 modulo 10"], caption: ["Les flèches n’arrivent que sur les restes pairs, deux fois chacun : 4 et 10 ont le diviseur commun 2, et 4 n’a pas d’inverse.", "The arrows land only on the even remainders, twice each: 4 and 10 share the divisor 2, and 4 has no inverse."] },
      prompt: [
        "Déplace a sur le cadran jusqu’à ce que chaque reste reçoive exactement une flèche (avec a différent de 1).",
        "Move a on the dial until every remainder receives exactly one arrow (with a other than 1).",
      ],
      hint: ["Essaie un nombre sans diviseur commun avec 10.", "Try a number with no common divisor with 10."],
      goal: (s, m) => m.bijective && s.a > 1,
      done: [
        "Avec a = 3, 7 ou 9, premiers avec 10, la multiplication mélange les dix restes sans en oublier aucun. Une flèche verte arrive alors sur 1 : elle part de l’inverse de a.",
        "With a = 3, 7 or 9, coprime to 10, multiplication shuffles the ten remainders without missing any. A green arrow then lands on 1: it starts from the inverse of a.",
      ],
    },
    {
      id: "inverse", kind: "check", set: { n: 26, a: 7 }, quantity: "inverse", answer: 15,
      scene: { title: ["L’inverse de 7 modulo 26", "The inverse of 7 modulo 26"], caption: ["Chacun des 26 restes reçoit une flèche ; la verte part de 15 et arrive sur 1, car 7 × 15 = 105 = 4 × 26 + 1.", "Each of the 26 remainders receives one arrow; the green one starts at 15 and lands on 1, because 7 × 15 = 105 = 4 × 26 + 1."] },
      prompt: [
        "Cadran de 26, a = 7 : de quel reste part la flèche verte qui arrive sur 1 ? C’est l’inverse de 7 modulo 26.",
        "Dial of 26, a = 7: from which remainder does the green arrow that lands on 1 start? It is the inverse of 7 modulo 26.",
      ],
      hint: ["Cherche k tel que 7k = 27, 53, 79 ou 105.", "Look for k such that 7k = 27, 53, 79 or 105."],
      because: [
        "7 × 15 = 105 = 4 × 26 + 1. L’algorithme d’Euclide étendu le donne directement : 7 × (−11) + 26 × 3 = 1, et −11 ≡ 15 modulo 26. C’est la clé du chiffrement affine : on déchiffre en multipliant par 15.",
        "7 × 15 = 105 = 4 × 26 + 1. The extended Euclidean algorithm gives it directly: 7 × (−11) + 26 × 3 = 1, and −11 ≡ 15 modulo 26. It is the key of the affine cipher: you decrypt by multiplying by 15.",
      ],
    },
    {
      id: "contrast", kind: "contrast", set: { n: 12, a: 5 },
      scene: { title: ["5 et 8 modulo 12", "5 and 8 modulo 12"], caption: ["Avec 5, premier avec 12, les douze restes sont atteints ; avec 8, seuls 0, 4 et 8 le sont, quatre fois chacun.", "With 5, coprime to 12, all twelve remainders are reached; with 8, only 0, 4 and 8 are, four times each."] },
      variants: [
        { label: ["Cas A : 5 modulo 12", "Case A: 5 modulo 12"], set: { a: 5 } },
        { label: ["Cas B : 8 modulo 12", "Case B: 8 modulo 12"], set: { a: 8 } },
      ],
      prompt: [
        "Compare les flèches de 5 et de 8 sur un cadran de 12. Lesquels des restes sont atteints ?",
        "Compare the arrows of 5 and of 8 on a dial of 12. Which remainders are reached?",
      ],
      done: [
        "5 est premier avec 12 : tout reste est atteint une fois, et 5 × 5 = 25 ≡ 1, 5 est son propre inverse. Avec 8, PGCD(8 ; 12) = 4 : seuls 0, 4 et 8 sont atteints, chacun quatre fois ; 1 ne l’est jamais.",
        "5 is coprime to 12: every remainder is reached once, and 5 × 5 = 25 ≡ 1, 5 is its own inverse. With 8, gcd(8, 12) = 4: only 0, 4 and 8 are reached, four times each; 1 never is.",
      ],
    },
    {
      id: "prime", kind: "explore", set: { n: 12, a: 6 }, unlock: ["n"],
      prompt: [
        "a = 6 n’a pas d’inverse modulo 12. Change le nombre de restes n jusqu’à ce que 6 en ait un.",
        "a = 6 has no inverse modulo 12. Change the number of remainders n until 6 has one.",
      ],
      hint: ["Il faut que n n’ait aucun diviseur commun avec 6 : ni pair, ni multiple de 3.", "n must have no common divisor with 6: neither even nor a multiple of 3."],
      goal: (s, m) => s.a === 6 && m.inverse !== null,
      done: [
        "Avec n = 7, 11, 13, 17… premier avec 6, chaque reste est atteint une fois et 6 a un inverse (6 × 6 = 36 ≡ 1 modulo 7). Quand n est premier, tout reste non nul a un inverse.",
        "With n = 7, 11, 13, 17… coprime to 6, each remainder is reached once and 6 has an inverse (6 × 6 = 36 ≡ 1 modulo 7). When n is prime, every non-zero remainder has an inverse.",
      ],
    },
    {
      id: "why", kind: "explain", set: { n: 12, a: 8 },
      prompt: [
        "Pourquoi a a-t-il un inverse modulo n exactement quand PGCD(a ; n) = 1 ?",
        "Why does a have an inverse modulo n exactly when gcd(a, n) = 1?",
      ],
      argument: [
        "Si a u ≡ 1 modulo n, il existe v entier avec a u + n v = 1 ; tout diviseur commun de a et n divise alors 1, donc PGCD(a ; n) = 1. Réciproquement, si PGCD(a ; n) = 1, l’algorithme d’Euclide étendu donne u et v avec a u + n v = 1, donc a u ≡ 1 modulo n : u est l’inverse. Quand d = PGCD(a ; n) > 1, a × k est toujours un multiple de d modulo n : les flèches n’arrivent que sur les multiples de d, et jamais sur 1.",
        "If a u ≡ 1 modulo n, there is a whole number v with a u + n v = 1; every common divisor of a and n then divides 1, so gcd(a, n) = 1. Conversely, if gcd(a, n) = 1, the extended Euclidean algorithm gives u and v with a u + n v = 1, so a u ≡ 1 modulo n: u is the inverse. When d = gcd(a, n) > 1, a × k is always a multiple of d modulo n: the arrows only land on multiples of d, and never on 1.",
      ],
    },
  ],
  conclusion: [
    "Multiplier par a modulo n mélange les restes sans en perdre si et seulement si PGCD(a ; n) = 1. L’inverse de a se calcule par l’algorithme d’Euclide étendu, pas par essais : c’est ce qui rend utilisables les chiffrements affine et RSA.",
    "Multiplying by a modulo n shuffles the remainders without losing any if and only if gcd(a, n) = 1. The inverse of a is computed by the extended Euclidean algorithm, not by trial: that is what makes the affine and RSA ciphers usable.",
  ],
  history: {
    title: ["Gauss · 1801", "Gauss · 1801"],
    story: [
      "Dans les Disquisitiones arithmeticae (1801), Carl Friedrich Gauss introduit la notation a ≡ b (mod n) et fait des restes modulo n des nombres avec lesquels on calcule. Deux siècles plus tard, les inverses modulo n sont au cœur du chiffrement RSA (1977).",
      "In the Disquisitiones arithmeticae (1801), Carl Friedrich Gauss introduced the notation a ≡ b (mod n) and made remainders modulo n into numbers to compute with. Two centuries later, inverses modulo n are at the heart of RSA encryption (1977).",
    ],
    source: "https://mathshistory.st-andrews.ac.uk/Biographies/Gauss/",
  },
};

export default euclid;
export const euclidExperiments = [euclid, bezout, modular];
