// Entry knowledge of the lycée (taught before Seconde, assumed by the courses in content/data/prerequisites.json): integer
// powers, elementary probability, loops with an accumulator, the cosine in a right triangle. These four concepts had no
// generator, so the tab « Avant de commencer » of the chapters that reuse them (Première suites, exponentielle, produit
// scalaire, trigonométrie; Terminale dénombrement, loi binomiale; STMG) could ask no checked question. Placed in the
// Seconde review chapter (seconde-05, « Bilan, remédiation »). Same contract as the class files: four-choice questions with
// one typical error behind each wrong option; every `truth` recomputes the answer another way (numerical evaluation,
// enumeration of outcomes, running the loop, Pythagoras and the side ratio). Each id has its line in competencies.js.
import { F, eq, M, fracTex } from './engine.js';
import { qcmNum } from './seconde-kit-2.js';

const C = 'seconde', CH = 'seconde-05';
const distinct = (good, bads, key = (v) => JSON.stringify(v)) => {
  const seen = new Set([key(good)]);
  return bads.filter(([v]) => { const k = key(v); if (seen.has(k)) return false; seen.add(k); return true; });
};
const frT = (f) => M(fracTex(f));
// a power written as in a textbook: exponent 1 and 0 are not written as such
const pw = (b) => (w) => M(w === 1 ? b : w === 0 ? '1' : `${b}^{${w}}`);

export const entree = [
  { id: 'e0-powers-qcm', cls: C, chapter: CH, domain: 'nombres', skill: 'Puissances entières : produit, quotient, puissance de puissance', fast: true,
    make(r, level) {
      const kind = r.pick(level === 1 ? ['prod', 'pow'] : ['prod', 'pow', 'quot', 'ten']);
      const m = r.int(2, 7);
      let n = r.int(2, 6); if (n === m) n += 1;
      if (kind === 'prod') {
        // x^m × x^n: the exponents add; checked by evaluating at x = 2 and x = 3
        return qcmNum(r, `Pour tout réel ${M('x')} non nul, ${M(`x^{${m}}\\times x^{${n}}`)} est égal à :`, [m + n, `on ajoute les exposants : ${M(`${m}+${n}=${m + n}`)}.`],
          distinct(m + n, [[m * n, 'multiplie les exposants au lieu de les ajouter.'], [Math.abs(m - n), 'soustrait les exposants.'], [m + n + 1, 'compte un facteur de trop.'], [m ** n, 'élève un exposant à la puissance de l’autre.']]),
          pw('x'), (w) => [2, 3].every((x) => x ** m * x ** n === x ** w));
      }
      if (kind === 'pow') {
        return qcmNum(r, `Pour tout réel ${M('x')} non nul, ${M(`\\left(x^{${m}}\\right)^{${n}}`)} est égal à :`, [m * n, `on multiplie les exposants : ${M(`${m}\\times ${n}=${m * n}`)}.`],
          distinct(m * n, [[m + n, 'ajoute les exposants au lieu de les multiplier.'], [m ** n, 'élève l’exposant à la puissance au lieu de multiplier.'], [m * n - 1, 'oublie un des facteurs.'], [n ** m, 'élève le second exposant à la puissance du premier.']]),
          pw('x'), (w) => [2, 3].every((x) => (x ** m) ** n === x ** w));
      }
      if (kind === 'quot') {
        const [a, b] = m > n ? [m, n] : [n, m];
        return qcmNum(r, `Pour tout réel ${M('x')} non nul, ${M(`\\dfrac{x^{${a}}}{x^{${b}}}`)} est égal à :`, [a - b, `on soustrait les exposants : ${M(`${a}-${b}=${a - b}`)}.`],
          distinct(a - b, [[a + b, 'ajoute les exposants.'], [b - a, 'soustrait les exposants dans le mauvais ordre.'], [a * b, 'multiplie les exposants.'], [a - b + 1, 'se trompe d’une unité.']]),
          pw('x'), (w) => [2, 3].every((x) => Math.abs(x ** a / x ** b - x ** w) < 1e-12));
      }
      // 10^m × 10^-n written as a power of ten
      return qcmNum(r, `${M(`10^{${m}}\\times 10^{-${n}}`)} est égal à :`, [m - n, `on ajoute les exposants : ${M(`${m}+(-${n})=${m - n}`)}.`],
        distinct(m - n, [[m + n, 'oublie le signe moins de l’exposant.'], [-m * n, 'multiplie les exposants.'], [n - m, 'change le signe du résultat.'], [-(m + n), 'met le signe moins sur toute la somme.']]),
        pw('10'), (w) => Math.abs(10 ** m * 10 ** -n - 10 ** w) < 1e-9 * 10 ** Math.abs(w));
    } },

  { id: 'e0-proba-qcm', cls: C, chapter: CH, domain: 'stats-proba', skill: 'Probabilités élémentaires : situation d’équiprobabilité', fast: true,
    make(r, level) {
      if (level === 1 || r.next() < 0.5) {
        // an urn: P(colour) = favourable / total, checked by listing every ball
        const a = r.int(2, 8), b = r.int(1, 8), c = r.int(1, 6), total = a + b + c, good = F(a, total);
        const balls = [...Array(a).fill('R'), ...Array(b).fill('B'), ...Array(c).fill('V')];
        return qcmNum(r, `Une urne contient ${a} boules rouges, ${b} boules bleues et ${c} boules vertes, indiscernables au toucher. On tire une boule au hasard. La probabilité qu’elle soit rouge est :`,
          [good, `${a} cas favorables sur ${total} boules, toutes équiprobables.`],
          distinct(good, [[F(a, b + c), 'divise par le nombre des autres boules au lieu du total.'], [F(1, 3), 'compte les couleurs au lieu des boules.'], [F(b + c, total), 'calcule la probabilité de l’événement contraire.'], [F(a, total + 1), 'compte une boule de trop.']], (v) => `${v.n}/${v.d}`),
          frT, (w) => eq(w, F(balls.filter((x) => x === 'R').length, balls.length)));
      }
      // a fair die: P(multiple of k)
      const k = r.pick([2, 3, 4, 5]), fav = [1, 2, 3, 4, 5, 6].filter((x) => x % k === 0).length, good = F(fav, 6);
      return qcmNum(r, `On lance un dé équilibré à six faces numérotées de 1 à 6. La probabilité d’obtenir un multiple de ${k} est :`,
        [good, `les issues favorables sont ${[1, 2, 3, 4, 5, 6].filter((x) => x % k === 0).join(', ')} : ${fav} sur 6.`],
        distinct(good, [[F(1, k), `confond « multiple de ${k} » et « une chance sur ${k} ».`], [F(6 - fav, 6), 'calcule la probabilité de l’événement contraire.'], [F(fav + 1, 6), 'compte une issue de trop.'], [F(fav, 5), 'oublie une face du dé.']], (v) => `${v.n}/${v.d}`),
        frT, (w) => eq(w, F([1, 2, 3, 4, 5, 6].filter((x) => x % k === 0).length, 6)));
    } },

  { id: 'e0-loop-qcm', cls: C, chapter: CH, domain: 'nombres', skill: 'Boucle et accumulateur : valeur finale d’une variable', fast: true,
    make(r, level) {
      const n = r.int(3, level === 1 ? 6 : 9);
      // the answer is found by running the loop; the statement says the whole algorithm in words
      const run = (init, step) => { let s = init; for (let i = 0; i < n; i++) s = step(s); return s; };
      if (level === 1 || r.next() < 0.5) {
        const a = r.int(0, 9), b = r.int(2, 9), good = a + n * b;
        return qcmNum(r, `On exécute l’algorithme suivant : la variable ${M('s')} prend la valeur ${M(a)}, puis on répète ${M(n)} fois l’instruction « ${M('s')} prend la valeur ${M(`s+${b}`)} ». La valeur finale de ${M('s')} est :`,
          [good, `${M(a)} augmenté ${M(n)} fois de ${M(b)} : ${M(`${a}+${n}\\times ${b}=${good}`)}.`],
          distinct(good, [[a + (n - 1) * b, 'compte une répétition de moins.'], [a + (n + 1) * b, 'compte une répétition de plus.'], [n * b, 'oublie la valeur de départ.'], [(a + b) * n, 'ajoute la valeur de départ à chaque tour.']]),
          M, (w) => w === run(a, (s) => s + b));
      }
      const q = r.int(2, 3), good = q ** n;
      return qcmNum(r, `On exécute l’algorithme suivant : la variable ${M('p')} prend la valeur ${M(1)}, puis on répète ${M(n)} fois l’instruction « ${M('p')} prend la valeur ${M(`${q}\\times p`)} ». La valeur finale de ${M('p')} est :`,
        [good, `${M(1)} multiplié ${M(n)} fois par ${M(q)} : ${M(`${q}^{${n}}=${good}`)}.`],
        distinct(good, [[q * n, 'ajoute au lieu de multiplier.'], [q ** (n - 1), 'compte une répétition de moins.'], [q ** (n + 1), 'compte une répétition de plus.'], [n ** q, 'inverse la base et l’exposant.']]),
        M, (w) => w === run(1, (p) => q * p));
    } },

  { id: 'e0-cos-qcm', cls: C, chapter: CH, domain: 'geometrie', skill: 'Cosinus d’un angle aigu dans un triangle rectangle', fast: true,
    make(r, level) {
      const [x, y, z] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]]), k = level === 1 ? 1 : r.int(1, 3);
      const [ab, bc, ac] = r.next() < 0.5 ? [x * k, y * k, z * k] : [y * k, x * k, z * k];
      // ABC right-angled at B: cos(Â) = AB / AC; checked by Pythagoras (the hypotenuse is the longest side) and the ratio
      const truth = (w) => ab * ab + bc * bc === ac * ac && eq(w, F(ab, ac));
      if (level < 3) {
        return qcmNum(r, `Le triangle ${M('ABC')} est rectangle en ${M('B')}, avec ${M(`AB=${ab}`)}, ${M(`BC=${bc}`)} et ${M(`AC=${ac}`)}. Le cosinus de l’angle ${M('\\widehat{BAC}')} est :`,
          [F(ab, ac), `côté adjacent sur hypoténuse : ${M(`\\dfrac{AB}{AC}=\\dfrac{${ab}}{${ac}}`)}.`],
          distinct(F(ab, ac), [[F(bc, ac), 'prend le côté opposé : c’est le sinus.'], [F(ab, bc), 'divise par le côté opposé : c’est la tangente.'], [F(ac, ab), 'inverse le rapport (un cosinus est au plus 1).'], [F(bc, ab), 'divise l’opposé par l’adjacent.']], (v) => `${v.n}/${v.d}`),
          frT, truth);
      }
      // level 3: from the cosine and the hypotenuse back to the adjacent side
      const good = ab, cosT = fracTex(F(ab, ac));
      return qcmNum(r, `Le triangle ${M('ABC')} est rectangle en ${M('B')}, avec ${M(`AC=${ac}`)} et ${M(`\\cos\\widehat{BAC}=${cosT}`)}. La longueur ${M('AB')} est :`,
        [good, `${M(`AB=AC\\times\\cos\\widehat{BAC}=${ac}\\times ${cosT}=${ab}`)}.`],
        distinct(good, [[bc, 'calcule le côté opposé.'], [ac, 'prend l’hypoténuse.'], [Math.round((ac * ac) / ab), 'divise par le cosinus au lieu de multiplier.'], [ab + bc, 'additionne les deux côtés de l’angle droit.']]),
        M, (w) => w * w + bc * bc === ac * ac && w === ab);
    } },
];
