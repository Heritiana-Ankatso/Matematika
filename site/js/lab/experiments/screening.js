// Experiment `screening` (template figure): a screening test as areas. The unit square is the population; the left column, of
// width P(M), holds the sick people; the shaded top of each column is the share that tests positive (sensitivity on the left,
// false positive rate on the right). P_+(M) is the share of the shaded area that lies in the left column. Handles: the border
// between the columns (P(M)) and the two levels; state in whole percentages. Pure maths: models/screening.js. Linked from
// Première 5 (manifest `labs`, deck WIDGETS).
import * as M from "../models/screening.js";
import { clamp } from "../models/num.js";

const L = M.LIMITS;
const pc = (fmt, x, d = 1) => `${fmt.num(100 * x, d)} %`;
const fpc = (fmt, x, d = 1) => `${fmt.eq(100 * x, d)} ${pc(fmt, x, d)}`;

export default {
  id: "screening", template: "figure",
  symbol: "P₊(M)", group: ["Probabilités", "Probability"],
  title: ["Testé positif : malade ?", "Positive test: ill?"],
  short: ["Probabilités conditionnelles et dépistage", "Conditional probability and screening"],
  intro: [
    "Le carré représente la population, d’aire 1. La colonne de gauche, de largeur P(M), regroupe les personnes malades. Dans chaque colonne, la partie hachurée du haut est la part des tests positifs : P_M(+) à gauche, P_M̄(+) à droite. Parmi les positifs, la part des malades est la part de l’aire hachurée située à gauche.",
    "The square stands for the population, of area 1. The left column, of width P(M), groups the sick people. In each column the shaded top part is the share of positive tests: P_M(+) on the left, P_M̄(+) on the right. Among the positives, the share of sick people is the share of the shaded area that lies on the left.",
  ],
  duration: 10,
  level: ["Première", "Intermediate"],
  prereq: ["Fréquences, probabilité d’un événement", "Frequencies, probability of an event"],
  model: M,
  state: { p: 1, se: 99, fp: 2 },
  controls: {
    border: {
      kind: "handle", color: "ink", axis: "x", grid: 0.01, label: ["Frontière malades | non malades : P(M)", "Border sick | not sick: P(M)"],
      at: (s) => [s.p / 100, -0.07],
      drag: (s, x) => ({ p: clamp(Math.round(100 * x), ...L.p) }),
      valuetext: (s) => `P(M) = ${s.p} %`,
    },
    sens: {
      kind: "handle", color: "object", axis: "y", grid: 0.01, label: ["Niveau à gauche : P_M(+)", "Left level: P_M(+)"],
      at: (s) => [s.p / 200, 1 - s.se / 100],
      drag: (s, x, y) => ({ se: clamp(Math.round(100 * (1 - y)), ...L.se) }),
      valuetext: (s) => `P_M(+) = ${s.se} %`,
    },
    falsepos: {
      kind: "handle", color: "obj2", axis: "y", grid: 0.01, label: ["Niveau à droite : P_M̄(+)", "Right level: P_M̄(+)"],
      at: (s) => [(1 + s.p / 100) / 2, 1 - s.fp / 100],
      drag: (s, x, y) => ({ fp: clamp(Math.round(100 * (1 - y)), ...L.fp) }),
      valuetext: (s) => `P_M̄(+) = ${s.fp} %`,
    },
  },
  views: {
    panels: ["figure"],
    figure: {
      x: [-0.08, 1.08], y: [-0.2, 1.1], equal: true, axes: false, pad: [6, 6, 6, 6],
      scene(s, { fmt }) {
        const a = s.p / 100, top = 1, yS = 1 - s.se / 100, yF = 1 - s.fp / 100, sq = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
        const m = M.model(s);
        return {
          polys: [
            { pts: sq(0, a, yS, top), fill: "object", alpha: 0.55, color: "object", width: 1.5 },
            { pts: sq(a, 1, yF, top), fill: "obj2", alpha: 0.55, color: "obj2", width: 1.5 },
            { pts: sq(0, a, 0, yS), fill: "object", alpha: 0.1, color: "line", width: 1 },
            { pts: sq(a, 1, 0, yF), fill: "muted", alpha: 0.08, color: "line", width: 1 },
            { pts: sq(0, 1, 0, 1), color: "ink", width: 2 },
          ],
          lines: [{ a: [a, -0.03], b: [a, 1.02], color: "ink", width: 2 }],
          texts: [
            { at: [a / 2, 1.05], text: fmt.fr ? "M" : "M", anchor: "center", color: "object", size: 15 },
            { at: [(1 + a) / 2, 1.05], text: "M̄", anchor: "center", color: "muted", size: 15 },
            { at: [0.5, -0.15], text: `P(M) = ${pc(fmt, m.pM, 0)}`, anchor: "center", color: "ink", size: 14 },
            { at: [(1 + a) / 2, (yF + 1) / 2], text: s.fp >= 6 ? "+" : "", anchor: "center", color: "ink", size: 16 },
          ],
        };
      },
      measure(s, { fmt }) {
        const g = M.model(s).sickGivenPos;
        return { text: g === null ? (fmt.fr ? "aucun positif" : "no positive") : `P₊(M) ${fpc(fmt, g)}`, color: "object" };
      },
    },
    formula(s, { fmt }) {
      const m = M.model(s);
      return `P₊(M) = P(M ∩ +) / P(+) = ${fmt.num(m.sickPos, 4)} / ${fmt.num(m.pos, 4)}`;
    },
    readout(s, { fmt }) {
      const m = M.model(s);
      return [
        [["P(M ∩ +) = P(M) × P_M(+)", "P(M ∩ +) = P(M) × P_M(+)"], fmt.read(m.sickPos, 4)],
        [["P(+), probabilités totales", "P(+), total probability"], fmt.read(m.pos, 4)],
        [["P₊(M), malade si positif", "P₊(M), ill if positive"], m.sickGivenPos === null ? "·" : pc(fmt, m.sickGivenPos)],
      ];
    },
    table: {
      caption: ["Pour 10 000 personnes", "For 10,000 people"],
      head: [["Groupe", "Group"], ["Malades", "Ill"], ["Sains", "Healthy"], ["Total", "Total"]],
      data(s, { fmt }) {
        const m = M.model(s), n = (x) => fmt.num(Math.round(10000 * x), 0), pc = (x, t) => (t > 0 ? fmt.num((100 * x) / t, 1) + " %" : "/");
        const neg = 1 - m.pos;
        return { rows: [
          [fmt.fr ? "Tous" : "All", n(m.pM), n(1 - m.pM), n(1)],
          [fmt.fr ? "Test +" : "Test +", n(m.sickPos), n(m.wellPos), n(m.pos)],
          [fmt.fr ? "Test −" : "Test −", n(m.sickNeg), n(m.wellNeg), n(neg)],
          [fmt.fr ? "Parmi +" : "Among +", pc(m.sickPos, m.pos), pc(m.wellPos, m.pos), pc(m.pos, m.pos)],
          [fmt.fr ? "Parmi −" : "Among −", pc(m.sickNeg, neg), pc(m.wellNeg, neg), pc(neg, neg)],
        ], highlight: 3 };
      },
    },
  },
  missions: [
    {
      id: "open", kind: "predict", set: { p: 1, se: 99, fp: 2 }, correct: 0,
      scene: { title: ["Une maladie rare", "A rare disease"], caption: [
        "Une personne sur cent est malade ; le test détecte 99 % des malades et se trompe pour 2 % des personnes saines. Sur 10 000 personnes, 99 malades et 198 personnes saines sont positives.",
        "One person in a hundred is ill; the test detects 99% of the sick and is wrong for 2% of the healthy. Out of 10,000 people, 99 sick and 198 healthy people test positive.",
      ] },
      prompt: [
        "Une maladie touche 1 % de la population. Le test est positif pour 99 % des malades et pour 2 % des personnes saines. Une personne est testée positive. Quelle est, à peu près, la probabilité qu’elle soit malade ?",
        "A disease affects 1% of the population. The test is positive for 99% of the sick and for 2% of the healthy. A person tests positive. Roughly what is the probability that this person is ill?",
      ],
      choices: [["Environ 33 %.", "About 33%."], ["Environ 99 %.", "About 99%."], ["Environ 98 %.", "About 98%."], ["Environ 1 %.", "About 1%."]],
    },
    {
      id: "common", kind: "explore", set: { p: 1, se: 99, fp: 2 }, unlock: ["border"],
      prompt: [
        "Le test ne change pas. Déplace la frontière des colonnes jusqu’à ce qu’un test positif signifie « malade » avec une probabilité d’au moins 90 %.",
        "The test does not change. Move the border between the columns until a positive test means « ill » with probability at least 90%.",
      ],
      hint: [
        "Il faut que l’aire hachurée de gauche, 0,99 × P(M), vaille au moins neuf fois celle de droite, 0,02 × (1 − P(M)).",
        "The shaded area on the left, 0.99 × P(M), must be at least nine times the one on the right, 0.02 × (1 − P(M)).",
      ],
      goal: (s, m) => m.sickGivenPos !== null && m.sickGivenPos >= 0.9,
      done: [
        "Il faut P(M) ≥ 16 % environ. Le même test devient fiable dans un groupe où la maladie est fréquente : P₊(M) dépend de P(M), pas seulement de la qualité du test.",
        "P(M) must be about 16% or more. The same test becomes reliable in a group where the disease is common: P₊(M) depends on P(M), not only on the quality of the test.",
      ],
    },
    {
      id: "specific", kind: "explore", set: { p: 1, se: 99, fp: 2 }, unlock: ["falsepos"],
      prompt: [
        "La maladie reste rare (1 %). Abaisse le niveau de droite jusqu’à ce qu’un positif ait au moins une chance sur deux d’être malade.",
        "The disease stays rare (1%). Lower the right level until a positive has at least an even chance of being ill.",
      ],
      hint: [
        "Les deux aires hachurées doivent devenir égales : 0,99 × 0,01 = P_M̄(+) × 0,99.",
        "The two shaded areas must become equal: 0.99 × 0.01 = P_M̄(+) × 0.99.",
      ],
      goal: (s, m) => m.sickGivenPos !== null && m.sickGivenPos >= 0.5,
      done: [
        "Avec P_M̄(+) = 1 %, les deux aires hachurées sont égales et P₊(M) = 50 %. Pour une maladie rare, c’est le taux de faux positifs qui décide.",
        "With P_M̄(+) = 1% the two shaded areas are equal and P₊(M) = 50%. For a rare disease, the false positive rate is what decides.",
      ],
    },
    {
      id: "total", kind: "check", set: { p: 10, se: 90, fp: 5 }, quantity: "positive", answer: 0.135, tolerance: 0.001,
      scene: { title: ["Un test moyen, une maladie fréquente", "An average test, a common disease"], caption: [
        "P(M) = 10 %, P_M(+) = 90 % et P_M̄(+) = 5 % : sur 10 000 personnes, 900 malades et 450 personnes saines sont positives, et deux positifs sur trois sont malades.",
        "P(M) = 10%, P_M(+) = 90% and P_M̄(+) = 5%: out of 10,000 people, 900 sick and 450 healthy people test positive, and two positives in three are ill.",
      ] },
      prompt: [
        "P(M) = 0,1, P_M(+) = 0,9 et P_M̄(+) = 0,05. Calcule P(+), la probabilité qu’une personne prise au hasard soit testée positive.",
        "P(M) = 0.1, P_M(+) = 0.9 and P_M̄(+) = 0.05. Compute P(+), the probability that a person picked at random tests positive.",
      ],
      hint: ["Additionne les deux aires hachurées : P(M) × P_M(+) + P(M̄) × P_M̄(+).", "Add the two shaded areas: P(M) × P_M(+) + P(M̄) × P_M̄(+)."],
      because: [
        "M et M̄ partagent la population, donc P(+) = P(M ∩ +) + P(M̄ ∩ +) = 0,1 × 0,9 + 0,9 × 0,05 = 0,09 + 0,045 = 0,135.",
        "M and M̄ split the population, so P(+) = P(M ∩ +) + P(M̄ ∩ +) = 0.1 × 0.9 + 0.9 × 0.05 = 0.09 + 0.045 = 0.135.",
      ],
    },
    {
      id: "useless", kind: "explore", set: { p: 20, se: 80, fp: 30 }, unlock: ["sens", "falsepos"],
      prompt: [
        "Rends le test inutile : place les deux niveaux pour que savoir « positif » n’apprenne plus rien, c’est-à-dire P₊(M) = P(M).",
        "Make the test useless: place the two levels so that knowing « positive » tells nothing more, that is P₊(M) = P(M).",
      ],
      hint: [
        "Parmi les positifs, la part des malades est celle de toute la population quand les deux colonnes sont hachurées à la même hauteur.",
        "Among the positives, the share of sick people equals that of the whole population when both columns are shaded to the same height.",
      ],
      goal: (s, m) => m.pos > 0 && s.se === s.fp,
      done: [
        "Avec P_M(+) = P_M̄(+) = s, on a P(+) = s et P(M ∩ +) = P(M) × s = P(M) × P(+) : M et « positif » sont indépendants. Un test n’informe que si ses deux taux diffèrent.",
        "With P_M(+) = P_M̄(+) = s we get P(+) = s and P(M ∩ +) = P(M) × s = P(M) × P(+): M and « positive » are independent. A test informs only if its two rates differ.",
      ],
    },
    {
      id: "why", kind: "explain",
      prompt: [
        "Pourquoi P₊(M) est-il la part de l’aire hachurée située à gauche, et pourquoi un très bon test peut-il donner surtout des faux positifs ?",
        "Why is P₊(M) the share of the shaded area that lies on the left, and why can a very good test give mostly false positives?",
      ],
      argument: [
        "Chaque rectangle hachuré a pour aire une probabilité d’intersection : P(M ∩ +) = P(M) × P_M(+) à gauche, P(M̄ ∩ +) = P(M̄) × P_M̄(+) à droite. Leur somme est P(+) (probabilités totales), et par définition P₊(M) = P(M ∩ +) / P(+). Quand P(M) est petit, la colonne de gauche est étroite : même avec P_M̄(+) petit, la large colonne de droite fournit plus de positifs que l’étroite colonne de gauche.",
        "Each shaded rectangle has an intersection probability as its area: P(M ∩ +) = P(M) × P_M(+) on the left, P(M̄ ∩ +) = P(M̄) × P_M̄(+) on the right. Their sum is P(+) (total probability), and by definition P₊(M) = P(M ∩ +) / P(+). When P(M) is small the left column is narrow: even with P_M̄(+) small, the wide right column gives more positives than the narrow left one.",
      ],
    },
  ],
  conclusion: [
    "Dans un dépistage, P(+) = P(M) P_M(+) + P(M̄) P_M̄(+) (formule des probabilités totales) et P₊(M) = P(M) P_M(+) / P(+). La réponse dépend de la fréquence de la maladie autant que de la qualité du test : pour une maladie rare, la plupart des positifs peuvent être sains.",
    "In a screening, P(+) = P(M) P_M(+) + P(M̄) P_M̄(+) (law of total probability) and P₊(M) = P(M) P_M(+) / P(+). The answer depends on how common the disease is as much as on the quality of the test: for a rare disease, most positives can be healthy.",
  ],
  history: {
    title: ["Bayes · 1763", "Bayes · 1763"],
    story: [
      "L’essai de Thomas Bayes, publié après sa mort par Richard Price en 1763, traite de la probabilité d’une cause connaissant un effet observé. La formule qui porte son nom, P_B(A) = P(A) P_A(B) / P(B), relie les deux conditionnements, comme dans un dépistage.",
      "Thomas Bayes’s essay, published after his death by Richard Price in 1763, deals with the probability of a cause given an observed effect. The formula that bears his name, P_B(A) = P(A) P_A(B) / P(B), links the two conditionings, as in a screening.",
    ],
    source: "https://mathshistory.st-andrews.ac.uk/Biographies/Bayes/",
  },
};
