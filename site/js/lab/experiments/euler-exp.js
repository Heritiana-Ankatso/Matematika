// Experiment `euler-exp` (template family): Euler's method for the function f with f′ = f and f(0) = 1. With n steps per unit
// (step h = 1/n) each step follows the tangent, so y is multiplied by 1 + h; the broken line reaches (1 + 1/n)ⁿ at x = 1 and
// approaches the curve of exp as n grows. State {n}; the handle is the first corner (h ; 1 + h), the slider sets n.
// Pure maths: models/euler-exp.js. Linked from Première 9 (manifest `labs`, deck WIDGETS).
import * as M from "../models/euler-exp.js";
import { clamp } from "../models/num.js";

const XR = [-0.35, 2.3], YR = [-0.6, 8.4], [NMIN, NMAX] = M.LIMITS.n;

export default {
  id: "euler-exp", template: "family",
  symbol: "eˣ", group: ["Analyse", "Calculus"],
  title: ["Suivre la tangente pas à pas", "Follow the tangent step by step"],
  short: ["Méthode d’Euler et fonction exponentielle", "Euler’s method and the exponential function"],
  intro: [
    "La fonction exponentielle est la fonction f telle que f′ = f et f(0) = 1. La ligne brisée part du point (0 ; 1) et suit la tangente sur un pas h : comme la pente vaut la valeur, chaque pas multiplie l’ordonnée par 1 + h. Le curseur n règle le nombre de pas par unité, h = 1/n.",
    "The exponential function is the function f with f′ = f and f(0) = 1. The broken line starts at (0, 1) and follows the tangent over a step h: since the slope equals the value, each step multiplies the y-coordinate by 1 + h. The slider n sets the number of steps per unit, h = 1/n.",
  ],
  duration: 8,
  level: ["Première", "Intermediate"],
  prereq: ["Tangente, suites géométriques", "Tangent line, geometric sequences"],
  model: M,
  state: { n: 2 },
  controls: {
    step: {
      kind: "handle", color: "obj2", axis: "x", grid: [0.02, 0.02], label: ["Premier coin (h ; 1 + h)", "First corner (h, 1 + h)"],
      at: (s) => [1 / s.n, 1 + 1 / s.n],
      drag: (s, x) => ({ n: clamp(Math.round(1 / Math.max(x, 1e-3)), NMIN, NMAX) }),
      nudge: (s, dx, dy) => ({ n: clamp(s.n - Math.sign(dx || dy), NMIN, NMAX) }),
      valuetext: (s, f) => `n = ${s.n}, h ${f.eq(1 / s.n, 3)} ${f.num(1 / s.n, 3)}`,
    },
    n: { kind: "slider", min: NMIN, max: NMAX, step: 1, key: "n", label: ["n (pas par unité)", "n (steps per unit)"] },
  },
  views: {
    panels: ["graph"],
    graph: {
      x: XR, y: YR, xTicks: [0, 0.5, 1, 1.5, 2], yTicks: [0, 1, 2, 3, 4, 5, 6, 7, 8],
      scene(s, { fmt }) {
        const m = M.model(s), pts = m.corners;
        return {
          curves: [{ f: Math.exp, from: XR[0], to: XR[1], color: "object", width: 3 }],
          polys: [{ pts, close: false, color: "obj2", width: 2.4 }],
          lines: [{ a: [1, 0], b: [1, Math.E], color: "muted", width: 1.4, dash: [5, 5] }],
          points: [
            ...(s.n <= 25 ? pts.slice(2).map((p) => ({ at: p, color: "obj2", r: 3 })) : []),
            { at: [0, 1], color: "ink", r: 4.5, label: fmt.pt(0, 1), dx: -64, dy: -6 },
            { at: [1, m.value], color: "obj2", r: 5.5, label: fmt.read(m.value, 3), dx: 12, dy: 18 },
            { at: [1, Math.E], color: "object", r: 5, label: `e ${fmt.fr ? "≈ 2,718" : "≈ 2.718"}`, dx: 12, dy: -12 },
          ],
        };
      },
    },
    formula(s, { fmt }) {
      return `yₖ₊₁ = (1 + h) yₖ${fmt.fr ? " ; " : "; "}y(1) = (1 + 1/${s.n})${toSup(s.n)} ${fmt.eq(M.atOne(s.n), 4)} ${fmt.num(M.atOne(s.n), 4)}`;
    },
    readout(s, { fmt }) {
      const m = M.model(s);
      return [
        [["Pas h = 1/n", "Step h = 1/n"], fmt.read(m.h, 3)],
        [["Valeur atteinte en x = 1", "Value reached at x = 1"], fmt.read(m.value, 4)],
        [["Écart avec e ≈ 2,71828", "Gap to e ≈ 2.71828"], fmt.read(m.gap, 4)],
      ];
    },
    table: {
      caption: ["Les premiers coins de la ligne brisée", "The first corners of the broken line"],
      head: [["k", "k"], ["xₖ = k h", "xₖ = k h"], ["yₖ = (1 + h)ᵏ", "yₖ = (1 + h)ᵏ"]],
      data(s, { fmt }) {
        // always five rows (a drag never adds or removes a row): the corners k = 0 to 4, even beyond the drawn range when n is small
        const h = 1 / s.n, rows = [0, 1, 2, 3, 4].map((k) => [String(k), fmt.read(k * h, 3), fmt.read((1 + h) ** k, 4)]);
        return { rows, highlight: s.n <= 4 ? s.n : -1 };
      },
    },
  },
  missions: [
    {
      id: "open", kind: "predict", set: { n: 2 }, correct: 0,
      scene: { title: ["Deux pas par unité", "Two steps per unit"], caption: [
        "Avec h = 0,5, la ligne brisée passe par (0,5 ; 1,5) puis (1 ; 2,25) : elle reste sous la courbe, car la tangente d’une courbe qui monte de plus en plus vite passe dessous.",
        "With h = 0.5 the broken line goes through (0.5, 1.5) then (1, 2.25): it stays below the curve, since the tangent of a curve that rises faster and faster lies below it.",
      ] },
      prompt: [
        "Avec n pas par unité, la ligne brisée atteint (1 + 1/n)ⁿ en x = 1 : 2 pour n = 1, 2,25 pour n = 2. Que fait cette valeur quand n augmente ?",
        "With n steps per unit the broken line reaches (1 + 1/n)ⁿ at x = 1: 2 for n = 1, 2.25 for n = 2. What does this value do as n grows?",
      ],
      choices: [
        ["Elle augmente et se rapproche d’un nombre proche de 2,718.", "It increases and approaches a number close to 2.718."],
        ["Elle reste égale à 2,25.", "It stays equal to 2.25."],
        ["Elle dépasse n’importe quel nombre.", "It exceeds any number."],
      ],
    },
    {
      id: "close", kind: "explore", set: { n: 2 }, unlock: ["step", "n"],
      prompt: [
        "Rapproche le premier coin de l’axe des ordonnées (ou augmente n) jusqu’à ce que la valeur atteinte en x = 1 soit à moins de 0,05 de e.",
        "Move the first corner towards the y-axis (or increase n) until the value reached at x = 1 is within 0.05 of e.",
      ],
      hint: [
        "L’écart diminue à peu près comme e/(2n) : il faut un peu plus de 25 pas par unité.",
        "The gap shrinks roughly like e/(2n): a little more than 25 steps per unit are needed.",
      ],
      goal: (s, m) => m.gap < 0.05,
      done: [
        "À partir de n = 27, (1 + 1/n)ⁿ est à moins de 0,05 de e. La ligne brisée colle à la courbe : plus le pas est petit, plus suivre la tangente est précis. Elle reste pourtant toujours un peu en dessous.",
        "From n = 27 on, (1 + 1/n)ⁿ is within 0.05 of e. The broken line hugs the curve: the smaller the step, the more accurate following the tangent is. It still always stays a little below.",
      ],
    },
    {
      id: "ten", kind: "check", set: { n: 10 }, quantity: "atOne", answer: 2.5937424601, tolerance: 0.001,
      scene: { title: ["Dix pas par unité", "Ten steps per unit"], caption: [
        "Avec h = 0,1, chaque pas multiplie l’ordonnée par 1,1 : la ligne brisée atteint 1,1¹⁰ ≈ 2,594 en x = 1, encore à environ 0,12 de e.",
        "With h = 0.1 each step multiplies the y-coordinate by 1.1: the broken line reaches 1.1¹⁰ ≈ 2.594 at x = 1, still about 0.12 away from e.",
      ] },
      prompt: [
        "Avec n = 10, quelle valeur la ligne brisée atteint-elle en x = 1 ? Donne-la à 0,001 près, en la calculant à partir de la relation yₖ₊₁ = 1,1 yₖ.",
        "With n = 10, which value does the broken line reach at x = 1? Give it to within 0.001, computing it from the relation yₖ₊₁ = 1.1 yₖ.",
      ],
      hint: ["Dix pas, chacun multiplie par 1,1 : y(1) = 1,1¹⁰.", "Ten steps, each multiplies by 1.1: y(1) = 1.1¹⁰."],
      because: [
        "y₀ = 1 et yₖ₊₁ = 1,1 yₖ : la suite (yₖ) est géométrique de raison 1,1, donc y₁₀ = 1,1¹⁰ ≈ 2,5937.",
        "y₀ = 1 and yₖ₊₁ = 1.1 yₖ: the sequence (yₖ) is geometric with ratio 1.1, so y₁₀ = 1.1¹⁰ ≈ 2.5937.",
      ],
    },
    {
      id: "why", kind: "explain",
      prompt: [
        "Pourquoi chaque pas multiplie-t-il l’ordonnée par 1 + h, et pourquoi la ligne brisée ne prouve-t-elle pas, à elle seule, que exp(1) ≈ 2,718 ?",
        "Why does each step multiply the y-coordinate by 1 + h, and why does the broken line not prove, on its own, that exp(1) ≈ 2.718?",
      ],
      argument: [
        "Au point d’abscisse x, l’approximation par la tangente donne f(x + h) ≈ f(x) + h f′(x). Comme f′ = f, cela vaut f(x) + h f(x) = (1 + h) f(x) : la méthode remplace la fonction par une suite géométrique de raison 1 + h. La figure montre que (1 + 1/n)ⁿ semble se stabiliser près de 2,718, mais une observation n’est pas une preuve : le cours admet l’existence de exp, et la convergence de (1 + 1/n)ⁿ vers e se démontre en Terminale.",
        "At the point with x-coordinate x, the tangent approximation gives f(x + h) ≈ f(x) + h f′(x). Since f′ = f this is f(x) + h f(x) = (1 + h) f(x): the method replaces the function by a geometric sequence with ratio 1 + h. The figure shows that (1 + 1/n)ⁿ seems to settle near 2.718, but an observation is not a proof: the course admits that exp exists, and the convergence of (1 + 1/n)ⁿ to e is proved in Terminale.",
      ],
    },
  ],
  conclusion: [
    "La méthode d’Euler construit, pas à pas, une ligne brisée qui suit la tangente : pour f′ = f et f(0) = 1, chaque pas de longueur h multiplie l’ordonnée par 1 + h. Avec n pas par unité, la valeur atteinte en x = 1 est (1 + 1/n)ⁿ ; elle augmente avec n et semble tendre vers e ≈ 2,718. Le cours admet l’existence de la fonction exp et en démontre les propriétés.",
    "Euler’s method builds, step by step, a broken line that follows the tangent: for f′ = f and f(0) = 1, each step of length h multiplies the y-coordinate by 1 + h. With n steps per unit the value reached at x = 1 is (1 + 1/n)ⁿ; it increases with n and seems to tend to e ≈ 2.718. The course admits that the function exp exists and proves its properties.",
  ],
  history: {
    title: ["Euler · 1768", "Euler · 1768"],
    story: [
      "Leonhard Euler décrit dans ses Institutiones calculi integralis (1768) la méthode qui porte son nom : remplacer une courbe inconnue par de petits segments de tangente. Il avait déjà noté le nombre e et l’avait exprimé, dans son Introductio de 1748, comme limite de (1 + 1/n)ⁿ.",
      "Leonhard Euler describes in his Institutiones calculi integralis (1768) the method that bears his name: replace an unknown curve by short pieces of tangent. He had already named the number e and expressed it, in his Introductio of 1748, as the limit of (1 + 1/n)ⁿ.",
    ],
    source: "https://mathshistory.st-andrews.ac.uk/Biographies/Euler/",
  },
};

function toSup(n) { const d = "⁰¹²³⁴⁵⁶⁷⁸⁹"; return String(n).split("").map((c) => d[+c]).join(""); }
