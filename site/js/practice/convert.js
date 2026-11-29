// Converter from the exercise bank to practice items (site/js/practice/grade.js schema). Pure, no DOM, no clock.
//
//   convertInstance(inst)  inst = one result of bank.js `instance(template, level, seed)` (or an item of buildStarter / the
//                          parts of buildSheet that carry q, a, s and the template id).
//   -> { item }            a practice item with a complete statement, a `format` line and `expl`
//   -> { skip: reason }    the answer cannot be graded without ambiguity yet; the reason is one of SKIP_REASONS
//
// Rule: convert only what a grader can decide without guessing what the author meant. Everything else is skipped and
// counted by reason (docs: HANDOFF.md, "Batch 2 outcome"). Shapes handled:
//   qcm (bank `mcq`)             choice, the wrong options keep the typical error they come from as `why`
//   tf  (bank `tf`)              choice Vrai / Faux
//   spot (bank `spot`)           choice of the line that holds the error
//   plain answers                number (exact, rounded to a stated place, with a unit), numbers and interval (solution sets of
//                                "Résoudre"), expression (Développer, Factoriser, derivative)
// The answer of a plain item is read from the LAST value of the chain printed in `a` (\(A=B=C\)); every other side of the chain
// that can be evaluated is checked against it (`chainConsistent`), so a misread answer is skipped, never taught. A question that
// asks for an equation, a function or a written form is skipped (its last value is not the answer). Solution sets ("Résoudre
// dans R") are checked against the relation of the statement (every value solves it, no sign change is missed, an interval
// agrees on a grid and at its endpoints); Développer, Factoriser and derivative answers against the expression of the statement.
import { hashSeed } from '../exercises/engine.js';
import { evaluate, compile, samplePoints, inIntervalSet, intervalEnds } from './grade.js';
import { validId } from '../review-model.js';

export const SKIP_REASONS = ['figure', 'several-answers', 'several-asks', 'proof-or-explain', 'answer-not-a-value', 'rounding-unclear', 'percent-unclear', 'unit-unknown', 'unreadable-tex', 'inconsistent-chain', 'not-a-choice', 'duplicate-choices', 'other'];
const skip = (reason) => ({ skip: reason });
const P = (fr, en) => ({ fr, en });

// ------------------------------------------------------------------ LaTeX reading
const strip = (s) => String(s).replace(/\\[ ,;:!]|~/g, '').replace(/\s+/g, ' ').trim();
const segmentsOf = (a) => [...String(a).matchAll(/\\\((.*?)\\\)/gs)].map((m) => m[1]);
const outerOf = (a) => String(a).replace(/\\\((.*?)\\\)/gs, '§');
/** Split a formula at its top-level `=` and `\approx`: { parts, ops } (null when it holds a relation that is not an equality). */
function chainOf(tex) {
  if (/\\(iff|Rightarrow|Leftrightarrow|leq|geq|leqslant|geqslant|neq|equiv|in|subset|ne|lt|gt)\b|[<>]|\\text\{\s*(ou|et|donc|soit|avec|si|car)\b/.test(tex)) return null;
  const parts = [], ops = [];
  let depth = 0, cur = '';
  for (let i = 0; i < tex.length; i++) {
    const c = tex[i];
    if (c === '{' || c === '(' || c === '[') depth++;
    if (c === '}' || c === ')' || c === ']') depth--;
    if (depth === 0 && c === '=') { parts.push(cur); ops.push('='); cur = ''; continue; }
    if (depth === 0 && tex.startsWith('\\approx', i)) { parts.push(cur); ops.push('≈'); cur = ''; i += 6; continue; }
    cur += c;
  }
  parts.push(cur);
  return { parts: parts.map((p) => p.trim()), ops };
}
// top-level separators between several results: `;` or a comma that is not the decimal {,}
const hasSeveral = (tex) => /(^|[^{]),(?!\})|\\\s*;|;/.test(tex.replace(/\{,\}/g, ''));

const SAFE_UNITS = { '€': '€', cm: 'cm', mm: 'mm', m: 'm', km: 'km', g: 'g', kg: 'kg', s: 's', min: 'min', h: 'h', L: 'L', 'cl': 'cl', 'mL': 'mL', '°C': '°C', 'm/s': 'm/s', 'km/h': 'km/h', ha: 'ha' };
/** A final value: { answer: '12,5' | '3/4', decimals, fraction, unit } or null. */
function readValue(tex) {
  let t = String(tex).trim().replace(/\.$/, '');
  let unit = '';
  let m = t.match(/^(.*?)(?:\\[ ,;:!]|~)*\\(?:text|mathrm)\{([^{}]*)\}(?:\^\{?([23])\}?)?$/);
  if (m) {
    const u = m[2].trim(), sq = m[3] ? (m[3] === '2' ? '²' : '³') : '';
    if (!Object.prototype.hasOwnProperty.call(SAFE_UNITS, u)) return { unitUnknown: true };
    unit = SAFE_UNITS[u] + sq; t = m[1];
  } else if ((m = t.match(/^(.*?)(?:\\[ ,;:!]|~)*\\%$/))) { unit = '%'; t = m[1]; }
  t = strip(t);
  let r;
  if ((r = t.match(/^(-?)(\d+)(?:\{,\}(\d+))?$/))) {
    const dec = r[3] || '';
    return { answer: `${r[1]}${r[2]}${dec ? ',' + dec : ''}`, decimals: dec.length, fraction: false, unit, text: t };
  }
  if ((r = t.match(/^(-?)\\d?frac\{(\d+)\}\{(\d+)\}$/)) && Number(r[3]) > 0) {
    const n = BigInt(r[2]), d = BigInt(r[3]);
    return { answer: `${r[1]}${r[2]}/${r[3]}`, decimals: -1, fraction: true, terminates: terminating(d), unit, text: t, n, d };
  }
  return null;
}
function terminating(d) { while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d === 1n; }

// LaTeX to the plain syntax the expression grader reads. Returns null when something is left that it cannot read.
export function texToPlain(tex) {
  let s = String(tex).trim().replace(/\.$/, '');
  s = s.replace(/\\left|\\right/g, '').replace(/\\[ ,;:!]|~/g, '').replace(/\{,\}/g, '.');
  for (let k = 0; k < 6; k++) s = s.replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))');
  for (let k = 0; k < 6; k++) s = s.replace(/\\sqrt\{([^{}]*)\}/g, 'sqrt($1)').replace(/\^\{([^{}]*)\}/g, '^($1)').replace(/_\{[^{}]*\}/g, '');
  s = s.replace(/\|([^|]*)\|/g, 'abs($1)');   // |x| (not nested)
  s = s.replace(/\\times|\\cdot/g, '*').replace(/\\mathrm\{e\}/g, 'e').replace(/\\(ln|exp|sin|cos|tan)\b/g, '$1').replace(/\\pi\b/g, 'pi');
  if (/[\\{}_]/.test(s)) return null;
  return s;
}
/** Consistency of a chain A = B = C (≈ for a rounding): every pair of neighbouring sides that can both be evaluated must agree. */
function chainConsistent(chain, finalValue) {
  const vals = chain.parts.map((p) => { const plain = texToPlain(p.replace(/^[A-Za-z][A-Za-z0-9_']*(?:\([^)]*\))?$/, '§')); return plain && !/§/.test(plain) ? evaluate(plain) : NaN; });
  for (let i = 0; i + 1 < vals.length; i++) {
    const a = vals[i], b = vals[i + 1];
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    const tol = chain.ops[i] === '≈' ? 0.5 * Math.pow(10, -Math.max(0, finalValue.decimals)) * 1.0001 : 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
    if (Math.abs(a - b) > tol) return false;
  }
  return true;
}

// ------------------------------------------------------------------ rounding places named in a statement
const PLACES = [[/au\s+millième/i, 3], [/au\s+centième/i, 2], [/au\s+dixième/i, 1], [/à\s+l[’']unité(?:\s+près)?|à\s+l[’']entier|à\s+l[’']unité/i, 0], [/(\d)\s+décimales?/i, null], [/10\^\{-(\d)\}/, null], [/10\^-(\d)/, null]];
const ROUND_WORDS = /arrondi|valeur approchée|valeur approchee|près|décimales?|troncature|tronqué|chiffres? significatifs|à\s+\\\(10/i;
function placeOf(q) {
  if (/troncature|tronqu|significatifs|dizaine|centaine|millier/i.test(q)) return NaN;
  const found = new Set();
  for (const [re, k] of PLACES) { const m = re.exec(q); if (m) found.add(k === null ? Number(m[1]) : k); }
  return found.size === 1 ? [...found][0] : found.size === 0 ? undefined : NaN;
}

// ------------------------------------------------------------------ statement guards
const PROOF = /justifi|démontr|montrer|vérifi|expliqu|prouv|interpr|commente|trac(?:er|e)\b|construi|compl[ée]t|dress|pourquoi|en déduire|déduire|puis\b|ensuite|écrire sous forme|représent|conjectur|argument/i;
const ASKS = /(?:calculer|déterminer|donner|trouver|exprimer|résoudre|écrire)[^.?]*\bet\b[^.?]*(?:calculer|déterminer|donner|trouver|exprimer|résoudre|écrire)|(?:moyenne|médiane|variance|étendue|écart)[^.?]*\bet\b|\\\([^)]*\\\)\s*,\s*\\\(|[?].*[?]/i;
// the question asks for an equation, a function or a written form: its last printed value is not the answer (4x+3y+18=0
// read as 0, e^8 x e^-8 = e^k read as 1, the affine function f(x)=-7 read as -7)
const ASKS_NOT_A_VALUE = /(?:une|l[’']|d[’'])\s*équations?\s+(?:cartésienne|réduite|paramétrique|du|de|d[’'])|\b(?:déterminer|donner|trouver|exprimer)\s+(?:la|une)\s+(?:fonction|expression)|sous\s+la\s+forme|sous\s+forme\s+(?:canonique|factorisée|développée|exponentielle|trigonométrique)/i;
const OUTER_OK = /^\s*(?:(?:par linéarité|réponse|résultat|on trouve|donc|d’où|soit|ainsi|alors)\s*:?\s*)?§\s*\.?\s*$/i;

// ------------------------------------------------------------------ text helpers
const noDash = (t) => String(t).replace(/\s*[—–]\s*/g, ' : ');
const idOf = (inst, kind) => `bank-${String(inst.id).replace(/[^A-Za-z0-9._-]/g, '-')}-${hashSeed(`${inst.q}|${kind}`).toString(36)}`.slice(0, 80);
const explOf = (inst) => noDash([inst.a, inst.s].filter(Boolean).join(' '));

// ------------------------------------------------------------------ choice kinds
function convertQcm(inst) {
  const choices = inst.choices.map((t, i) => ({ id: `c${i}`, text: String(t), ok: i === inst.correct }));
  const whys = {};
  const m = /Erreurs des autres choix\s*:\s*(.*)$/s.exec(inst.a);
  if (m) m[1].replace(/\.\s*$/, '').split(/\s;\s(?=\([A-D]\))/).forEach((chunk) => { const r = /^\(([A-D])\)\s*(.*)$/s.exec(chunk.trim()); if (r) whys[r[1]] = r[2].trim(); });
  choices.forEach((c, i) => { const w = whys['ABCD'[i]]; if (w && !c.ok) c.why = noDash(w.charAt(0).toUpperCase() + w.slice(1) + (/[.!?]$/.test(w) ? '' : '.')); });
  const right = /^Réponse \([A-D]\)\s*:\s*(.*?)(?:\s*Erreurs des autres choix.*)?$/s.exec(inst.a);
  const expl = noDash((right ? right[1] : inst.a).trim());
  if (new Set(choices.map((c) => c.text.replace(/\s+/g, ''))).size !== choices.length) return skip('duplicate-choices');
  return { item: { id: idOf(inst, 'choice'), kind: 'choice', stem: noDash(inst.stem), choices, expl } };
}
function convertTf(inst) {
  const claim = /^Vrai ou faux \? Justifier\. « (.*) »$/s.exec(inst.q), verdict = /^(Vrai|Faux)\.\s*(.*)$/s.exec(inst.a);
  if (!claim || !verdict) return skip('not-a-choice');
  const truth = verdict[1] === 'Vrai';
  return { item: { id: idOf(inst, 'tf'), kind: 'choice', stem: noDash(`Vrai ou faux ? ${claim[1]}`), choices: [{ id: 'v', text: 'Vrai', ok: truth }, { id: 'f', text: 'Faux', ok: !truth }], expl: noDash(`${verdict[1]}. ${verdict[2]} ${inst.s || ''}`.trim()) } };
}
function convertSpot(inst) {
  const m = /^(.*?) Voici sa rédaction : (.*)\. Une seule ligne contient l’erreur, (.*?) Laquelle \? Corriger et donner le résultat juste\.$/s.exec(inst.q), bad = /^La ligne \(L(\d+)\) est fausse/.exec(inst.a);
  if (!m || !bad) return skip('not-a-choice');
  const lines = m[2].split(/ ; (?=\(L\d+\) )/).map((l) => l.replace(/^\(L\d+\) /, ''));
  const k = Number(bad[1]);
  if (lines.length < 2 || k < 1 || k > lines.length) return skip('not-a-choice');
  const stem = `${m[1]} Voici sa rédaction, ligne par ligne : ${lines.map((l, i) => `(L${i + 1}) ${l}`).join(' ; ')}. Une seule ligne contient l’erreur, ${m[3]} Quelle ligne contient l’erreur ?`;
  return { item: { id: idOf(inst, 'spot'), kind: 'choice', stem: noDash(stem), choices: lines.map((l, i) => ({ id: `l${i + 1}`, text: `Ligne ${i + 1}`, ok: i + 1 === k })), expl: noDash(inst.a) } };
}

// ------------------------------------------------------------------ plain answers
const FORMATS = {
  integer: P('Écris un nombre entier.', 'Write a whole number.'),
  decimal: P('Écris le résultat exact sous forme décimale (virgule ou point) ou de fraction.', 'Write the exact result as a decimal (comma or point) or a fraction.'),
  fraction: P('Écris le résultat exact sous forme de fraction irréductible, par exemple 5/8 ; pas de valeur approchée.', 'Write the exact result as a fraction in lowest terms, for example 5/8; no approximation.'),
  fractionOrDecimal: P('Écris le résultat sous forme de fraction irréductible (par exemple 5/8) ou de nombre décimal exact.', 'Write the result as a fraction in lowest terms (for example 5/8) or an exact decimal.'),
};
const roundedFormat = (k) => {
  const nameFr = { 0: 'à l’unité', 1: 'au dixième', 2: 'au centième', 3: 'au millième' }[k] || `à \\(10^{-${k}}\\)`, nameEn = { 0: 'to the nearest unit', 1: 'to the nearest tenth', 2: 'to the nearest hundredth', 3: 'to the nearest thousandth' }[k] || `to 10^-${k}`;
  return P(`Écris la valeur arrondie ${nameFr}, avec ${k} décimale${k > 1 ? 's' : ''} ; virgule ou point.`.replace('avec 0 décimale', 'sans décimale'), `Write the value rounded ${nameEn}; comma or point.`);
};
const withUnit = (f, unit) => (unit ? P(`${f.fr} L’unité ${unit} est facultative.`, `${f.en} The unit ${unit} is optional.`) : f);

function convertNumber(inst, final, chain, q) {
  const place = placeOf(q), asksRounding = ROUND_WORDS.test(q), approx = chain.ops.includes('≈');
  if (final.unitUnknown) return skip('unit-unknown');
  if (ASKS_NOT_A_VALUE.test(q)) return skip('answer-not-a-value');
  if (/\bcombien\b/i.test(q) && final.answer.startsWith('-')) return skip('other');   // a count is never negative: the generator went wrong
  if (/%|pourcent/i.test(q) !== (final.unit === '%') && (final.unit === '%' || /pourcent|en\s*\\?%/i.test(q))) return skip('percent-unclear');
  let format;
  if (asksRounding) {
    if (place === undefined || Number.isNaN(place) || final.fraction || final.decimals !== place) return skip('rounding-unclear');
    format = roundedFormat(place);
  } else {
    if (approx) return skip('rounding-unclear');
    format = final.fraction ? (final.terminates ? FORMATS.fractionOrDecimal : FORMATS.fraction) : final.decimals === 0 ? FORMATS.integer : FORMATS.decimal;
  }
  const item = { id: idOf(inst, 'number'), kind: 'number', stem: noDash(q), format: withUnit(format, final.unit), expl: explOf(inst), answer: final.answer, ...(final.unit ? { unit: final.unit } : {}), ...(final.fraction ? { reduced: true } : {}) };
  return { item };
}
function convertSolutionSet(inst, rhs, q) {
  // only "Résoudre dans R" with one relation in x that can be read: every set is checked against the statement
  const rel = /^Résoudre dans \\\(\\mathbb\{R\}\\\)/.test(q) ? relationOf(q) : null;
  if (!rel) return skip('other');
  let m;
  if ((m = /^\\\{\s*(.*?)\s*\\\}$/s.exec(rhs))) {   // the elements may hold braces: \{-3 ; \dfrac{7}{2}\}
    const els = m[1].split(/\\[ ,;:!]*;\\[ ,;:!]*|\s*;\s*/).map((x) => readValue(x.trim()));
    if (!els.length || els.some((e) => !e || e.unit)) return skip('answer-not-a-value');
    const exact = els.map((e) => e.answer);
    if (new Set(exact).size !== exact.length) return skip('other');
    const rounded = els.some((e) => !e.fraction && e.decimals > 0) && ROUND_WORDS.test(q);
    if (rounded || ROUND_WORDS.test(q)) return skip('rounding-unclear');
    if (rel.op !== '=' || !solvesEquation(rel, exact)) return skip('inconsistent-chain');
    return { item: { id: idOf(inst, 'numbers'), kind: 'numbers', stem: noDash(q), format: P('Écris les solutions réelles, dans n’importe quel ordre, séparées par un point-virgule (par exemple 4 ; -1), sous forme entière, décimale ou de fraction irréductible ; une seule solution : écris-la seule.', 'Write the real solutions, in any order, separated by a semicolon (for example 4 ; -1), as whole numbers, decimals or fractions in lowest terms; a single solution: write it alone.'), expl: explOf(inst), answer: exact } };
  }
  if (/^\\(?:varnothing|emptyset)$/.test(rhs) && !(rel.op === '=' ? solvesEquation(rel, []) : solvesInequality(rel, 'vide'))) return skip('inconsistent-chain');
  if (/^\\(?:varnothing|emptyset)$/.test(rhs)) return { item: { id: idOf(inst, 'numbers'), kind: 'numbers', stem: noDash(q), format: P('Écris les solutions séparées par un point-virgule ; s’il n’y en a aucune, écris « aucune ».', 'Write the solutions separated by a semicolon; if there are none, write “none”.'), expl: explOf(inst), answer: [] } };
  if (/^[[\]]|^\\mathbb\{R\}$/.test(rhs)) {
    const plain = /^\\mathbb/.test(rhs) ? ']-inf;+inf[' : intervalPlain(rhs);
    if (!plain) return skip('answer-not-a-value');
    if (rel.op === '=' || !solvesInequality(rel, plain)) return skip('inconsistent-chain');
    return { item: { id: idOf(inst, 'interval'), kind: 'interval', stem: noDash(q), format: P('Écris l’ensemble solution comme un intervalle (ou une réunion d’intervalles avec ∪), avec des crochets et ∞ pour l’infini, par exemple ]-∞ ; 3] ; bornes entières, décimales ou fractions a/b.', 'Write the solution set as an interval (or a union of intervals with ∪), with square brackets and ∞ for infinity, for example ]-∞ ; 3]; whole, decimal or a/b fraction endpoints.'), expl: explOf(inst), answer: plain } };
  }
  return skip('answer-not-a-value');
}
// ------------------------------------------------------------------ checks against the statement
const numOf = (v) => { const [n, d] = String(v).replace(',', '.').split('/'); return d ? Number(n) / Number(d) : Number(n); };
const RELS = [['\\leqslant', '<='], ['\\geqslant', '>='], ['\\leq', '<='], ['\\geq', '>='], ['<', '<'], ['>', '>'], ['=', '=']];
/** The relation written in the last formula of a "Résoudre" statement: { f: x -> lhs - rhs, op } or null. */
function relationOf(q) {
  const segs = segmentsOf(q);
  if (segs.length !== 2) return null;
  const tex = segs[1];
  const found = RELS.map(([t, op]) => ({ op, i: tex.indexOf(t), t })).filter((r) => r.i >= 0);
  // exactly one relation sign (\leqslant also contains no other one; '<' and '>' are not in the LaTeX names)
  const signs = (tex.match(/\\leqslant|\\geqslant|\\leq|\\geq|<|>|=|\\neq|\\ne\b/g) || []);
  if (signs.length !== 1 || !found.length) return null;
  const r = found.sort((a, b) => b.t.length - a.t.length)[0];
  const lhs = texToPlain(tex.slice(0, r.i)), rhs = texToPlain(tex.slice(r.i + r.t.length));
  const L = lhs && compile(lhs), R = rhs && compile(rhs);
  if (!L || !R) return null;
  const f = (x) => L({ x }) - R({ x });
  // zero at x: small against the values of lhs - rhs a little to each side (both sides of e^-3x >= e^-2x-4 are tiny near 12,
  // their difference is not zero there)
  const zero = (x) => { const v = f(x), near = Math.max(...[f(x - 0.01), f(x + 0.01)].filter(Number.isFinite).map(Math.abs), 0); return Number.isFinite(v) && Math.abs(v) <= 1e-9 * near; };
  return { op: r.op, f, zero };
}
const GRID = Array.from({ length: 8001 }, (_, k) => -12 + k * 0.003 + 0.00013);   // off the round numbers; a wider range would meet e^-40, read as 0
/** Every listed value solves the equation, and every sign change of lhs - rhs on [-12, 12] is near a listed value. */
function solvesEquation(rel, values) {
  const xs = values.map(numOf);
  if (xs.some((x) => !rel.zero(x))) return false;
  let prev = NaN;
  for (const t of GRID) {
    const v = rel.f(t);
    if (Number.isFinite(v) && Number.isFinite(prev) && (v === 0 || v * prev < 0) && !xs.some((x) => Math.abs(x - t) < 0.01)) return false;
    prev = v;
  }
  return true;
}
const holds = (rel, x) => { const v = rel.f(x); if (!Number.isFinite(v)) return false; if (rel.zero(x)) return rel.op.endsWith('='); return rel.op[0] === '<' ? v < 0 : v > 0; };
/** The interval answer agrees with the inequality on a grid of [-12, 12] and at every finite endpoint. */
function solvesInequality(rel, plain) {
  const ends = intervalEnds(plain);
  if (!ends) return false;
  for (const e of ends) if (inIntervalSet(plain, e) !== holds(rel, numOf(e))) return false;
  return GRID.every((t) => ends.some((e) => Math.abs(numOf(e) - t) < 1e-5) || inIntervalSet(plain, t) === holds(rel, t));
}
/** Développer / Factoriser: the answer equals the expression of the statement; derivative: the answer is f' (central differences). */
function agreesWithStatement(q, plain, kind) {
  const seg = segmentsOf(q).find((x) => (kind === 'derivative' ? /^f\(x\)=/.test(x) : true));
  if (!seg) return false;
  const src = texToPlain(seg.replace(/^[A-Za-z]\(x\)\s*=/, '')), A = compile(plain);
  const F = src && compile(src);
  if (!F || !A) return false;
  let compared = 0;
  for (const env of samplePoints(['x'])) {
    const x = env.x, a = A(env);
    let ref;
    if (kind === 'derivative') {
      const d = (h) => (F({ x: x + h }) - F({ x: x - h })) / (2 * h), d1 = d(1e-4), d2 = d(5e-5);
      if (!Number.isFinite(F(env)) || !Number.isFinite(d1) || !Number.isFinite(d2) || Math.abs(d1 - d2) > 1e-6 * Math.max(1, Math.abs(d2))) continue;   // too close to an edge of the domain
      ref = d2;
    } else ref = F(env);
    if (!Number.isFinite(ref)) continue;
    if (!Number.isFinite(a)) return false;
    const tol = kind === 'derivative' ? 1e-4 * Math.max(1, Math.abs(ref)) : 1e-9 * Math.max(1, Math.abs(ref));
    if (Math.abs(a - ref) > tol) return false;
    compared++;
  }
  return compared >= 8;
}
function intervalPlain(tex) {
  const parts = tex.split(/\\cup/).map((p) => p.trim());
  const out = [];
  for (const p of parts) {
    const m = /^([[\]])(.*?)\\[ ,;:!]*;\\[ ,;:!]*(.*?)([[\]])$/.exec(p);
    if (!m) return null;
    const bound = (b) => { const t = strip(b); if (/^[+-]?\\infty$/.test(t)) return t.replace('\\infty', 'inf'); const v = readValue(t); return v && !v.unit ? v.answer : null; };
    const lo = bound(m[2]), hi = bound(m[3]);
    if (lo === null || hi === null) return null;
    out.push(`${m[1]}${lo};${hi}${m[4]}`);
  }
  return out.join('U');
}
const VARS_OK = /^[A-Za-z0-9+\-*/^().]*$/;
function convertExpression(inst, rhs, q, kind) {
  const plain = texToPlain(rhs);
  if (plain === null || !VARS_OK.test(plain.replace(/sqrt|ln|exp|sin|cos|tan|pi/g, ''))) return skip('unreadable-tex');
  const syntax = P('Écris avec la lettre x ; le produit s’écrit * ou se lit par juxtaposition (2x), la puissance avec ^ (x^2), une fraction avec des parenthèses ((x+1)/(x-1)).', 'Write with the letter x; a product is * or juxtaposition (2x), a power uses ^ (x^2), a fraction needs parentheses ((x+1)/(x-1)).');
  let item;
  if (kind === 'expand') item = { form: 'expanded', reduced: true, format: P('Écris la forme développée et réduite : une somme de termes sans parenthèses, sans termes semblables séparés. ' + syntax.fr, 'Write the expanded and reduced form: a sum of terms with no parentheses and no like terms left apart. ' + syntax.en) };
  else if (kind === 'factor') item = { form: 'factored', full: true, format: P('Écris la forme factorisée : un produit de facteurs, aucun facteur ne devant encore se factoriser. ' + syntax.fr, 'Write the factored form: a product of factors, none of which can be factored further. ' + syntax.en) };
  else item = { format: P('Écris l’expression de la dérivée (toute forme équivalente est acceptée). ' + syntax.fr, 'Write the expression of the derivative (any equivalent form is accepted). ' + syntax.en) };
  if (!agreesWithStatement(q, plain, kind)) return skip('inconsistent-chain');
  return { item: { id: idOf(inst, 'expression'), kind: 'expression', stem: noDash(q), expl: explOf(inst), answer: plain, ...item } };
}

function convertPlain(inst) {
  if (inst.figure) return skip('figure');
  const q = String(inst.q), a = String(inst.a);
  if (PROOF.test(q)) return skip('proof-or-explain');
  const segs = segmentsOf(a);
  if (segs.length !== 1) return skip(segs.length ? 'several-answers' : 'answer-not-a-value');
  if (!OUTER_OK.test(outerOf(a))) return skip('answer-not-a-value');
  if (ASKS.test(q)) return skip('several-asks');
  const tex = segs[0];
  const set = /^Résoudre/.test(q) && /^\s*S\s*=([^=]*)$/s.exec(tex);
  if (set) return convertSolutionSet(inst, set[1].replace(/\\left|\\right/g, '').trim(), q);
  if (hasSeveral(tex)) return skip('several-answers');
  const chain = chainOf(tex);
  if (!chain) return skip('answer-not-a-value');
  const rhs = chain.parts[chain.parts.length - 1];
  if (/^Développer/.test(q) && !/\\(?:mathbb|begin)/.test(q)) return convertExpression(inst, rhs, q, 'expand');
  if (/^Factoriser/.test(q)) return convertExpression(inst, rhs, q, 'factor');
  if (/^Calculer la dérivée de \\\(f\(x\)=/.test(q) && /^f'\(x\)$/.test(chain.parts[0]) && !/sur l’intervalle|\\mathbb|\\\(I\\\)/.test(q.replace(/sur l’intervalle où elle est définie\.?/, ''))) return convertExpression(inst, rhs, q, 'derivative');
  const final = readValue(rhs);
  if (!final) return skip('answer-not-a-value');
  if (!chainConsistent(chain, final)) return skip('inconsistent-chain');
  return convertNumber(inst, final, chain, q);
}

export function convertInstance(inst) {
  if (!inst || typeof inst.q !== 'string' || typeof inst.a !== 'string') return skip('other');
  const r = inst.kind === 'qcm' ? convertQcm(inst) : /^Vrai ou faux \?/.test(inst.q) ? convertTf(inst) : /Voici sa rédaction/.test(inst.q) ? convertSpot(inst) : convertPlain(inst);
  if (r.item && validId(inst.id)) r.item.objective = inst.id;   // Réviser objectives are the generator ids
  return r;
}
