// Practice items built from the Erreurs records (errors-data.js). Pure, no DOM, no clock, no randomness.
//
//   errorItems(record)    the items of one record (ERRORS or DERIVATIONS), or [] when the record has none
//   allErrorItems()       every item of the collection
//   itemOfRecord(id, kind)  one item
//
// Nothing is written by hand: the right repair is the one that holds on the whole grid of the claim's domain
// (errors-model.js `checkRepair`), each wrong repair carries its counterexample as `why`, and the first false line of a
// derivation is the first line whose two sides differ (`evaluateDerivation`), whatever the value of a = b.
//   ERRORS       "choose the repair": choice (or multi when several repairs hold), the false claim, its domain and the repairs
//                in the statement
//   DERIVATIONS  "which line is wrong": choice of the first false line; "put the lines in order": order, one constraint
//                between two consecutive lines (each line follows from the one before)
// The statement names the claim, the letters with the integer values they take, and what is asked. The domain is the grid
// the check ran on, so what the item calls true is exactly what was verified, never a claim over all real numbers.
import { ERRORS, DERIVATIONS, checkRepair, evaluateDerivation } from '../errors-model.js';

// A number for a counterexample: exact when it has at most 4 decimals (no "≈" on 0,96), else rounded, with enough digits
// that the two sides printed together never look equal.
const fmt1 = (v, d, lang) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString(lang === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits: d }).replace('-', '−');
function showPair(u, v, lang) {
  const exact = (x) => Math.abs(x * 1e4 - Math.round(x * 1e4)) < 1e-6;
  const one = (x, d) => (exact(x) ? '' : '≈ ') + fmt1(x, exact(x) ? 4 : d, lang);
  for (const d of [4, 6, 9]) { const a = one(u, d), b = one(v, d); if (a.replace('≈ ', '') !== b.replace('≈ ', '') || d === 9) return [a, b]; }
}

const L2 = (v) => (Array.isArray(v) ? { fr: v[0], en: v[1] } : { fr: String(v), en: String(v) });
const REL = { '=': '=', '<=': '≤', '>=': '≥', '<': '<', '>': '>' };
const minus = (n) => String(n).replace('-', '−');

// Letters a record uses when they are not the `vars` x and y of the grid, and the unit of an angle.
export const LETTERS = {
  'integral-of-product': ['x'], 'pythagoras-sum': ['a', 'b'], 'sequence-index-shift': ['n'], 'arithmetic-geometric': ['n'], 'limit-infinity-difference': ['n'],
};
export const ANGLE = new Set(['modulus-of-sum']);   // the variable is a number of degrees
// Records with no item, and why (decided after the adversarial review; each reason is a fact about the record).
export const NO_ITEM = {
  'derivative-sign': 'the only true repair restates the definition of f; it does not repair the sign claim',
  'discriminant-sign': 'the only true repair is a factorisation unrelated to the sign claim, and Δ is not defined in the record',
  'divides-product': 'the only true repair is 2 × 3x = 6x (trivial), and the wrong options have no two sides to compare',
  'limit-infinity-difference': 'the only true repair is (n + 1) − n = 1, trivial, and the claim writes a limit as an equality',
  'correlation-cause': 'the right repair uses a non-lycée notation (intervention) and the letter x is both a parameter and a variable',
  'scalar-cancel': 'the right repair has the same constant on both sides, so nothing is computed',
  'primitive-of-product': 'the right repair uses an undefined constant C and the same lambda on both sides',
  'matrix-commute': 'the right repair is the same lambda on both sides and the matrices are written in programmer notation',
  'conjugate-product': 'notation conj(z) is not lycée notation and the right repair is the same lambda on both sides',
};
// A sentence the claim needs to be complete (data of the record that its claim text does not say).
export const EXTRA = {
  'conditional-swap': { fr: 'Il y a 36 issues équiprobables.', en: 'There are 36 equally likely outcomes.' },
  'reciprocal-order': { fr: 'x et y sont non nuls.', en: 'x and y are nonzero.' },
  'mean-of-means': { fr: 'On note m la moyenne globale.', en: 'Let m be the overall mean.' },
  'pythagoras-sum': { fr: 'a et b sont les côtés de l’angle droit.', en: 'a and b are the sides next to the right angle.' },
};
// Réviser objective (a generator of the exercise bank) that practises the same skill: only where one exists, in a chapter the record links to.
export const OBJECTIVE = {
  'square-of-sum': 's-expand', 'partial-distribution': 's-expand', 'lost-bracket-subtraction': 's-expand',
  'percentage-add': 's-successive', 'product-rule': 'p-deriv-error', 'chain-rule': 'p-deriv', 
  'exponential-sum': 'p-exp-simplify',
  'sequence-index-shift': 'p-seq-error', 'arithmetic-geometric': 'p-seq-error', 'conditional-swap': 'p-proba-cond',
  'draw-without-replacement': 'p-proba-cond', 'tree-branches-add': 'p-proba-cond', 'vector-distance-sum': 'p-dot-norms',
};

const rangeOf = (r, v) => `${minus(r[0])} ${v === 'en' ? 'to' : 'à'} ${minus(r[1])}`;
/** "x et y désignent des entiers de 1 à 9" with the letters and ranges of the grid. */
function domainText(rec, lang) {
  const letters = LETTERS[rec.id] || rec.vars, ranges = rec.vars.map((v) => rec.range[v]);
  const same = ranges.every((r) => r[0] === ranges[0][0] && r[1] === ranges[0][1]);
  const unit = ANGLE.has(rec.id) ? (lang === 'en' ? ' (measured in degrees)' : ' (mesuré en degrés)') : '';
  let s;
  if (lang === 'en') {
    s = letters.length === 1 ? `${letters[0]} stands for an integer from ${rangeOf(ranges[0], 'en')}${unit}`
      : same ? `${letters.join(' and ')} stand for integers from ${rangeOf(ranges[0], 'en')}${unit}`
        : letters.map((l, i) => `${l} stands for an integer from ${rangeOf(ranges[i], 'en')}`).join(' and ') + unit;
  } else {
    s = letters.length === 1 ? `${letters[0]} désigne un entier de ${rangeOf(ranges[0])}${unit}`
      : same ? `${letters.join(' et ')} désignent des entiers de ${rangeOf(ranges[0])}${unit}`
        : letters.map((l, i) => `${l} désigne un entier de ${rangeOf(ranges[i])}`).join(' et ') + unit;
  }
  return s + '.';
}
const hasHypothesis = (rec) => !!rec.when || rec.repairs.some((r) => r.when);
const assign = (rec, p, lang) => {
  const letters = LETTERS[rec.id] || rec.vars;
  const parts = rec.vars.map((v, i) => `${letters[i]} = ${minus(v === 'y' ? p.y : p.x)}`);
  return parts.join(lang === 'en' ? ' and ' : ' et ');
};

/** Repair item of a claim record, or null. */
function repairItem(rec) {
  if (!rec.repairs || rec.repairs.length < 2 || NO_ITEM[rec.id]) return null;
  const verdicts = rec.repairs.map((r) => ({ r, k: checkRepair(rec, r) }));
  const rightCount = verdicts.filter((v) => v.k.ok).length;
  if (!rightCount || rightCount === verdicts.length) return null;
  const claim = L2(rec.claim);
  const hyp = hasHypothesis(rec);
  const ex = EXTRA[rec.id] || { fr: '', en: '' };
  const stemFr = `Un élève écrit : « ${claim.fr} ». ${ex.fr ? ex.fr + ' ' : ''}${domainText(rec, 'fr')} ${hyp ? 'Seules comptent les valeurs qui vérifient l’hypothèse de l’énoncé, et chaque proposition est lue sous cette hypothèse. ' : ''}`
    + (rightCount === 1 ? 'Quelle proposition est vraie pour toutes ces valeurs ?' : 'Quelles propositions sont vraies pour toutes ces valeurs ?');
  const stemEn = `A student writes: “${claim.en}”. ${ex.en ? ex.en + ' ' : ''}${domainText(rec, 'en')} ${hyp ? 'Only the values that satisfy the hypothesis of the claim count, and each statement is read under that hypothesis. ' : ''}`
    + (rightCount === 1 ? 'Which statement is true for all these values?' : 'Which statements are true for all these values?');
  const choices = verdicts.map(({ r, k }, i) => {
    const t = L2(r.text);
    const c = { id: `r${i + 1}`, text: t };
    if (k.ok) c.ok = true;
    else {
      const cx = k.counterexample, sym = REL[r.rel || '='], [lf, rf] = showPair(cx.left, cx.right, 'fr'), [le, re] = showPair(cx.left, cx.right, 'en');
      c.why = {
        fr: `Faux pour ${assign(rec, cx, 'fr')} : le membre de gauche vaut ${lf} et le membre de droite vaut ${rf}, donc la relation « ${sym} » n’est pas vérifiée.`,
        en: `False for ${assign(rec, cx, 'en')}: the left side is ${le} and the right side is ${re}, so the relation “${sym}” does not hold.`,
      };
    }
    return c;
  });
  const why = L2(rec.why);
  why.fr = why.fr.replace(/\s*\(Ici x et y jouent les rôles de a et b\.\)/, ''); why.en = why.en.replace(/\s*\(Here x and y play the roles of a and b\.\)/, '');
  const item = {
    id: `err-repair-${rec.id}`, kind: rightCount === 1 ? 'choice' : 'multi', source: 'errors', record: rec.id,
    stem: { fr: stemFr, en: stemEn }, choices,
    expl: { fr: why.fr, en: why.en },
  };
  if (OBJECTIVE[rec.id]) item.objective = OBJECTIVE[rec.id];
  return item;
}

// ------------------------------------------------------------------ derivations
const TESTS = [1, 2, 3, 5];   // values of a = b
const lineText = (d, i, lang) => { const s = d.steps[i], say = L2(s.say); return `${lang === 'en' ? 'Line' : 'Ligne'} ${i + 1} : ${say[lang]} ${s.eq}`; };
/** The index of the first false line, the same for every tested value of a = b; -1 when there is none or it depends on the value. */
export function firstFalseLine(d) {
  const firsts = TESTS.map((t) => evaluateDerivation(d, t).firstFalse);
  return firsts.every((f) => f === firsts[0]) ? firsts[0] : -1;
}
const strip = (intro, lang) => L2(intro)[lang].replace(lang === 'en' ? /\s*Which line is wrong\?\s*$/ : /\s*Laquelle est fausse \?\s*$/, '').trim();

function lineItem(d) {
  const f = firstFalseLine(d);
  if (f < 0 || d.steps.length < 3) return null;
  const ev = evaluateDerivation(d, 2);
  const lines = (lang) => d.steps.map((_, i) => lineText(d, i, lang)).join('\n');
  const choices = d.steps.map((s, i) => {
    const eq = s.eq, c = { id: `l${i + 1}`, text: { fr: `Ligne ${i + 1} : ${eq}`, en: `Line ${i + 1}: ${eq}` } };
    if (i === f) c.ok = true;
    else if (i < f) {
      const v = ev.rows[i].left;
      c.why = { fr: `La ligne ${i + 1} est juste : pour a = b = 2, ses deux côtés valent ${fmt1(v, 4, 'fr')}.`, en: `Line ${i + 1} is correct: for a = b = 2 both of its sides equal ${fmt1(v, 4, 'en')}.` };
    } else c.why = {
      fr: `La ligne ${i + 1} est fausse aussi, mais seulement parce qu’elle suit la ligne ${f + 1}, déjà fausse. On demande la première ligne fausse.`,
      en: `Line ${i + 1} is also false, but only because it follows line ${f + 1}, which is already false. The question asks for the first false line.`,
    };
    return c;
  });
  const why = L2(d.why);
  const stem = (lang) => `${strip(d.intro, lang)}${lang === 'en' ? ' The lines are:' : ' Les lignes sont :'}\n${lines(lang)}\n${lang === 'en' ? 'Which is the first false line? Choose it.' : 'Quelle est la première ligne fausse ? Choisis-la.'}`;
  return { id: `err-line-${d.id}`, kind: 'choice', source: 'errors', record: d.id, stem: { fr: stem('fr'), en: stem('en') }, choices, expl: { fr: why.fr, en: why.en } };
}

function orderItem(d) {
  if (d.steps.length < 3) return null;
  const items = d.steps.map((s, i) => { const say = L2(s.say); return { id: `s${i + 1}`, text: { fr: `${say.fr} ${s.eq}`, en: `${say.en} ${s.eq}` } }; });
  const constraints = items.slice(1).map((x, i) => [items[i].id, x.id]);
  const title = L2(d.title);
  const why = L2(d.why);
  return {
    id: `err-order-${d.id}`, kind: 'order', source: 'errors', record: d.id,
    stem: { fr: `${strip(d.intro, 'fr')} Voici dans le désordre les ${d.steps.length} lignes de la « preuve » (${title.fr}). Remets-les dans l’ordre où elles sont écrites.`,
      en: `${strip(d.intro, 'en')} Here, shuffled, are the ${d.steps.length} lines of the “proof” (${title.en}). Put them in the order they are written.` },
    format: { fr: 'Place la première ligne en haut, avec les boutons Monter et Descendre. Chaque ligne est censée découler de la précédente.', en: 'Put the first line at the top, using the Move up and Move down buttons. Each line is meant to follow from the one before.' },
    items, constraints,
    expl: { fr: `Chaque ligne découle de la précédente, donc l’ordre est celui des étapes : ${d.steps.map((s) => L2(s.say).fr.replace(/\.$/, '').toLowerCase()).join(', puis ')}. ${why.fr}`,
      en: `Each line follows from the one before, so the order is that of the steps: ${d.steps.map((s) => L2(s.say).en.replace(/\.$/, '').toLowerCase()).join(', then ')}. ${why.en}` },
  };
}

export function errorItems(rec) {
  if (rec && rec.steps) return [lineItem(rec), orderItem(rec)].filter(Boolean);
  return [repairItem(rec)].filter(Boolean);
}
export const allErrorItems = () => [...ERRORS, ...DERIVATIONS].flatMap(errorItems);
export const itemById = (id) => allErrorItems().find((x) => x.id === id) || null;
/** The items to offer on the page of record `id`. */
export const itemsOfRecord = (id) => { const r = [...ERRORS, ...DERIVATIONS].find((e) => e.id === id); return r ? errorItems(r) : []; };
