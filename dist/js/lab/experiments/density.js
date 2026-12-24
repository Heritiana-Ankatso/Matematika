// Experiment `density` (template family): a density f, the area between a and b as a probability, and the effect of the
// parameters of the uniform law on [0 ; 4], the exponential law and the normal law. State {law, mu, sigma, rate, a, b}.
// Pure maths: models/density.js.
import * as D from "../models/density.js";
import { clamp } from "../models/num.js";

const { model, pdf } = D;
const XR = [-4, 12];
const SUPPORT_END = 12;

export default {
  id: "density", template: "family",
  symbol: "f", group: ["Données & hasard", "Data & chance"],
  title: ["Densité : l’aire est une probabilité", "Density: area is probability"],
  short: ["Lois à densité", "Continuous distributions"],
  intro: [
    "Une variable aléatoire continue est décrite par une densité f : la probabilité que X soit entre a et b est l’aire sous la courbe entre a et b. On compare la loi uniforme sur [0 ; 4], la loi exponentielle et la loi normale, et l’on voit l’effet de leurs paramètres.",
    "A continuous random variable is described by a density f: the probability that X lies between a and b is the area under the curve between a and b. We compare the uniform law on [0, 4], the exponential law and the normal law, and see the effect of their parameters.",
  ],
  duration: 10,
  level: ["Terminale", "Advanced"],
  prereq: ["Intégrale et aire, fonction exponentielle, espérance", "Integrals and area, exponential function, expectation"],
  model: D,
  state: { law: "normal", mu: 5, sigma: 1, rate: 0.5, a: 4, b: 6 },
  ease: ["a", "b"],
  controls: {
    upper: {
      kind: "handle", soft: true, color: "object", axis: "x", grid: [0.25, 0], label: ["Borne b", "Bound b"],
      at: (s) => [s.b, 0],
      drag: (s, wx) => ({ b: clamp(wx, s.a + 0.25, 11) }),
      valuetext: (s, fm) => `b = ${fm.num(s.b)}`,
    },
    lower: {
      kind: "handle", soft: true, color: "obj3", axis: "x", grid: [0.25, 0], label: ["Borne a", "Bound a"],
      at: (s) => [s.a, 0],
      drag: (s, wx) => ({ a: clamp(wx, -3, s.b - 0.25) }),
      valuetext: (s, fm) => `a = ${fm.num(s.a)}`,
    },
    mu: { kind: "slider", key: "mu", min: 2, max: 8, step: 0.5, label: ["μ : espérance (loi normale)", "μ: expectation (normal law)"] },
    sigma: { kind: "slider", key: "sigma", min: 0.5, max: 2.5, step: 0.25, label: ["σ : écart type (loi normale)", "σ: standard deviation (normal law)"] },
    rate: { kind: "slider", key: "rate", min: 0.25, max: 1, step: 0.25, label: ["λ : paramètre (loi exponentielle)", "λ: rate (exponential law)"] },
    law: {
      kind: "choice", label: ["Loi", "Law"], key: "law",
      options: [
        { value: "uniform", label: ["Uniforme sur [0 ; 4]", "Uniform on [0, 4]"] },
        { value: "exponential", label: ["Exponentielle", "Exponential"] },
        { value: "normal", label: ["Normale", "Normal"] },
      ],
    },
  },
  views: {
    panels: ["graph"],
    graph: {
      x: XR, y: [-0.12, 1.1], xTicks: [-4, -2, 0, 2, 4, 6, 8, 10, 12], yTicks: [0, 0.25, 0.5, 0.75, 1],
      scene(s) {
        const f = (x) => pdf(s, x);
        const [lo, hi] = s.law === "uniform" ? [D.UNIFORM.lo, D.UNIFORM.hi] : s.law === "exponential" ? [0, SUPPORT_END] : [XR[0], XR[1]];
        const peak = f(s.law === "normal" ? s.mu : 0);
        const scene = {
          areas: [{ f, from: Math.max(s.a, lo), to: Math.min(s.b, hi), color: "object", alpha: 0.3 }],
          curves: [{ f, from: lo, to: hi, color: "object", width: 3 }],
          lines: [],
          texts: [
            { at: [s.a, 0], text: "a", dy: 26, anchor: "center", color: "obj3" },
            { at: [s.b, 0], text: "b", dy: 26, anchor: "center", color: "object" },
          ],
        };
        if (s.law !== "normal") {
          const first = pdf(s, lo + 1e-9);
          scene.lines.push({ a: [lo, 0], b: [lo, first], color: "object", width: 2, dash: [5, 4] });
          if (s.law === "uniform") scene.lines.push({ a: [hi, 0], b: [hi, first], color: "object", width: 2, dash: [5, 4] });
        }
        scene.lines.push({ a: [mean(s), 0], b: [mean(s), peak * 0.9], color: "muted", width: 1.5, dash: [3, 5] });
        return scene;
      },
    },
    formula(s, { fmt }) {
      const m = model(s), num = fmt.num;
      const area = fmt.fr ? "Aire sous la courbe de a à b" : "Area under the curve from a to b";
      return `${area} = P(${num(s.a)} ≤ X ≤ ${num(s.b)}) ${fmt.eq(m.prob, 4)} ${num(m.prob, 4)}`;
    },
    readout(s, { fmt }) {
      const m = model(s);
      return [
        [["P(a ≤ X ≤ b)", "P(a ≤ X ≤ b)"], fmt.read(m.prob, 4)],
        [["Espérance E(X)", "Expectation E(X)"], fmt.read(m.mean, 4)],
        [["Écart type σ(X)", "Standard deviation σ(X)"], fmt.read(m.sd, 4)],
      ];
    },
    table: {
      caption: ["Part de l’aire à distance au plus kσ de l’espérance", "Share of the area within kσ of the expectation"],
      head: [["k", "k"], ["Intervalle", "Interval"], ["Probabilité", "Probability"]],
      data(s, { fmt }) {
        const ks = [1, 1.96, 2, 2.58, 3], m = D.mean(s), sd = D.sd(s);
        return { rows: ks.map((k) => [fmt.num(k), fmt.iv(m - k * sd, m + k * sd), fmt.read(D.within(s, k), 4)]) };
      },
    },
  },
  missions: [
    {
      id: "open", kind: "predict", set: { law: "normal", mu: 5, sigma: 1, a: 4, b: 6 }, correct: 1,
      scene: {
        title: ["De μ − σ à μ + σ", "From μ − σ to μ + σ"],
        caption: [
          "Sous la courbe en cloche de la loi normale, l’aire totale vaut 1. Entre μ − σ et μ + σ, on trouve environ 68 % de cette aire : c’est la règle 68 - 95 - 99,7.",
          "Under the bell curve of the normal law, the total area is 1. Between μ − σ and μ + σ lies about 68% of that area: this is the 68-95-99.7 rule.",
        ],
      },
      prompt: [
        "La loi normale de paramètres μ = 5 et σ = 1 a pour densité la cloche tracée, d’aire totale 1. Quelle part de l’aire se trouve entre μ − σ = 4 et μ + σ = 6 ?",
        "The normal law with μ = 5 and σ = 1 has the bell curve as its density, with total area 1. What share of the area lies between μ − σ = 4 and μ + σ = 6?",
      ],
      choices: [["Environ 50 %.", "About 50%."], ["Environ 68 %.", "About 68%."], ["Environ 95 %.", "About 95%."]],
    },
    {
      id: "band", kind: "explore", set: { law: "normal", mu: 5, sigma: 1, a: 4, b: 6 }, unlock: ["lower", "upper"],
      prompt: [
        "Déplace les bornes a et b pour que l’aire entre a et b dépasse 0,95. Jusqu’où faut-il s’écarter de μ = 5 ?",
        "Move the bounds a and b so that the area between a and b exceeds 0.95. How far from μ = 5 must you go?",
      ],
      hint: ["Lis la ligne P(a ≤ X ≤ b) : elle doit dépasser 0,95.", "Watch the line P(a ≤ X ≤ b): it must exceed 0.95."],
      goal: (s, m) => m.prob >= 0.95,
      done: [
        "À deux écarts types de la moyenne, de 3 à 7, on atteint 0,9545. Plus précisément, 95 % de l’aire se trouve à moins de 1,96 σ de μ, et 99 % à moins de 2,58 σ.",
        "Within two standard deviations of the mean, from 3 to 7, we reach 0.9545. More precisely, 95% of the area lies within 1.96 σ of μ and 99% within 2.58 σ.",
      ],
    },
    {
      id: "shape", kind: "contrast", set: { law: "normal", mu: 5, sigma: 0.5, a: 4, b: 6 }, unlock: ["mu"],
      scene: {
        title: ["Effet de σ et de μ", "Effect of σ and μ"],
        caption: [
          "Augmenter σ aplatit et élargit la cloche, mais l’aire totale reste 1 : la part entre 4 et 6 diminue (0,9545 pour σ = 0,5, 0,3829 pour σ = 2). Changer μ translate la cloche sans la déformer.",
          "Increasing σ flattens and widens the bell, but the total area stays 1: the share between 4 and 6 decreases (0.9545 for σ = 0.5, 0.3829 for σ = 2). Changing μ slides the bell without deforming it.",
        ],
      },
      variants: [
        { label: ["σ = 0,5 : cloche étroite", "σ = 0.5: narrow bell"], set: { sigma: 0.5 } },
        { label: ["σ = 2 : cloche large", "σ = 2: wide bell"], set: { sigma: 2 } },
      ],
      prompt: [
        "Compare les deux cloches pour l’intervalle fixe de 4 à 6, puis fais glisser μ avec le curseur. Que change σ ? Que change μ ?",
        "Compare the two bells over the fixed interval from 4 to 6, then slide μ with the slider. What does σ change? What does μ change?",
      ],
      done: [
        "σ règle la dispersion : plus il est grand, plus la cloche est basse et large, et moins l’intervalle [4 ; 6] contient d’aire. μ règle la position du centre de symétrie, sans changer la forme.",
        "σ sets the spread: the larger it is, the lower and wider the bell, and the less area the interval [4, 6] holds. μ sets the position of the axis of symmetry, without changing the shape.",
      ],
    },
    {
      id: "rate", kind: "explore", set: { law: "exponential", rate: 0.5, a: 0, b: 2 }, unlock: ["rate"],
      prompt: [
        "Pour la loi exponentielle de paramètre λ, l’espérance vaut 1/λ. Choisis λ pour que E(X) = 4.",
        "For the exponential law of rate λ, the expectation is 1/λ. Choose λ so that E(X) = 4.",
      ],
      hint: ["Lis la ligne « Espérance E(X) ».", "Watch the “Expectation E(X)” line."],
      goal: (s, m) => Math.abs(m.mean - 4) < 1e-9,
      done: [
        "λ = 0,25 donne E(X) = 1/λ = 4. Un paramètre plus petit étale la loi vers la droite : la durée moyenne est plus longue.",
        "λ = 0.25 gives E(X) = 1/λ = 4. A smaller rate spreads the law to the right: the mean waiting time is longer.",
      ],
    },
    {
      id: "expo", kind: "check", set: { law: "exponential", rate: 0.5, a: 0, b: 2 }, quantity: "prob", answer: 0.6321, tolerance: 0.005,
      scene: {
        title: ["Aire exponentielle de 0 à 2", "Exponential area from 0 to 2"],
        caption: [
          "Pour λ = 0,5, P(0 ≤ X ≤ 2) = 1 − e^(−1) ≈ 0,6321. L’aire sous la densité λe^(−λx) est calculée par une primitive.",
          "For λ = 0.5, P(0 ≤ X ≤ 2) = 1 − e^(−1) ≈ 0.6321. The area under the density λe^(−λx) is computed with an antiderivative.",
        ],
      },
      prompt: [
        "Pour la loi exponentielle de paramètre λ = 0,5, quelle est la probabilité P(0 ≤ X ≤ 2) ? Lis l’aire ombrée, arrondie à 0,01 près.",
        "For the exponential law with rate λ = 0.5, what is the probability P(0 ≤ X ≤ 2)? Read the shaded area, rounded to within 0.01.",
      ],
      hint: ["Calcule 1 − e^(−λ × 2).", "Compute 1 − e^(−λ × 2)."],
      because: ["1 − e^(−0,5 × 2) = 1 − e^(−1) ≈ 0,6321.", "1 − e^(−0.5 × 2) = 1 − e^(−1) ≈ 0.6321."],
    },
    {
      id: "why", kind: "explain",
      prompt: [
        "Pourquoi, pour une variable à densité, P(X = a) = 0 alors que P(a ≤ X ≤ b) peut valoir 0,95 ?",
        "Why, for a variable with a density, is P(X = a) = 0 while P(a ≤ X ≤ b) can be 0.95?",
      ],
      argument: [
        "La probabilité est une aire sous la courbe. Pour a = b, la région est un segment, d’aire nulle : P(X = a) = ∫ₐᵃ f = 0. Pourtant les segments sont en nombre infini : l’aire d’un intervalle [a ; b] est l’intégrale de f entre a et b, qui est positive dès que f l’est. C’est pourquoi on peut écrire P(a ≤ X ≤ b) = P(a < X < b), et pourquoi 0 probabilité ne signifie pas impossible.",
        "Probability is an area under the curve. For a = b the region is a segment, with zero area: P(X = a) = ∫ₐᵃ f = 0. Yet there are infinitely many points: the area over an interval [a, b] is the integral of f between a and b, which is positive as soon as f is. This is why P(a ≤ X ≤ b) = P(a < X < b), and why probability 0 does not mean impossible.",
      ],
    },
  ],
  conclusion: [
    "Une densité est une fonction f positive d’intégrale 1. P(a ≤ X ≤ b) = ∫ₐᵇ f(t) dt. Loi uniforme sur [α ; β] : f = 1/(β − α), E(X) = (α + β)/2. Loi exponentielle : f(t) = λe^(−λt), P(X ≤ x) = 1 − e^(−λx), E(X) = 1/λ. Loi normale N(μ ; σ²) : environ 68 %, 95 % et 99,7 % de l’aire à moins de 1, 2 et 3 σ de μ ; exactement 95 % à moins de 1,96 σ et 99 % à moins de 2,58 σ.",
    "A density is a nonnegative function f with integral 1. P(a ≤ X ≤ b) = ∫ₐᵇ f(t) dt. Uniform law on [α, β]: f = 1/(β − α), E(X) = (α + β)/2. Exponential law: f(t) = λe^(−λt), P(X ≤ x) = 1 − e^(−λx), E(X) = 1/λ. Normal law N(μ, σ²): about 68%, 95% and 99.7% of the area within 1, 2 and 3 σ of μ; exactly 95% within 1.96 σ and 99% within 2.58 σ.",
  ],
  history: {
    title: ["Gauss, de Moivre et la cloche", "Gauss, de Moivre and the bell curve"],
    story: [
      "De Moivre rencontra la courbe en cloche en 1733 en approchant les lancers de pièces ; Gauss l’utilisa vers 1809 pour modéliser les erreurs de mesure en astronomie.",
      "De Moivre met the bell curve in 1733 when approximating coin tosses; Gauss used it around 1809 to model measurement errors in astronomy.",
    ],
    source: "https://mathshistory.st-andrews.ac.uk/Biographies/Gauss/",
  },
};

function mean(s) { return D.mean(s); }
