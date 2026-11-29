// Practice items: one schema, one pure grader per kind. No DOM, no storage, no clock, no randomness.
//
// ITEM  { id, kind, stem, format, expl, ...kind fields }  text fields are a string or { fr, en }.
//   stem    the whole question: every datum, what is asked, how the answer is written. A figure only helps.
//   format  how to write the answer (required for number, numbers, expression, order, match)
//   expl    why the answer is right (shown after the check)
//   data    list of the facts a figure shows, required whenever the item has a `figure` or the stem refers to one
//   objective  optional id of a Réviser objective (see review-link.js)
// KINDS
//   choice      choices [{id, text, ok, why?}]  exactly one ok
//   multi       choices                          at least one ok and at least one not ok; exact set required
//   number      answer, tol?, unit?, reduced?    exact rational arithmetic (BigInt); decimal comma or point, a/b, 1 234
//   numbers     answer [..], tol?                several numbers, written separated by ; (or "et", "ou", "and", "or"), any order;
//                                                S = {..} and x = .. are read as the bare list
//   expression  answer, vars?, form?, unsimplified?   equal as functions at fixed points, never a text comparison;
//               form 'expanded' | 'factored' also checks the shape of what was typed; reduced: true also refuses like terms
//               left apart (x+x, 2x+3x, 2*3x), a quotient left uncomputed (6x/2, 14/4) and x^0, x^1; full: true refuses a factor that
//               can still be factored (2(3x+6), x(x+x^2), 4(16x^2-9): a factor of degree 2 with real roots or of degree 3); unsimplified lists refused spellings
//   interval    answer written ]-inf;-9/2[ or [1;3]U]5;+inf[ (or vide, or R): a union of intervals, compared as a set of reals
//   order       items [{id, text}] in the right order, constraints? [[before, after]]
//   match       pairs [{id, left, right}]        one right-hand text per left-hand text
//   construct   construct, given {A: [x, y]}, ask [ids], tol, params?   a geometric construction (checkers in construct.js):
//               the answer {M: '3 ; 4'} (or one string for one point): "x ; y", "(x ; y)", decimal comma or point, a/b;
//               accepted when within tol of a valid answer, recomputed by the checker's second method (verify)
// RESULT  { ok, counts, error?, note?, answerText }
//   counts false: the answer could not be read, or is right but not in the asked form: not an attempt.

import { CONSTRUCTIONS, pointText } from './construct.js';

const KINDS = ['choice', 'multi', 'number', 'numbers', 'interval', 'expression', 'order', 'match', 'construct'];
const NEEDS_FORMAT = ['number', 'numbers', 'interval', 'expression', 'order', 'match', 'construct'];
const ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;
export const KINDS_LIST = KINDS.slice();

// ------------------------------------------------------------------ messages
const MSG = {
  empty: { fr: 'Écris une réponse.', en: 'Write an answer.' },
  nothingPicked: { fr: 'Choisis au moins une réponse.', en: 'Pick at least one answer.' },
  unreadableNumber: { fr: 'Nombre illisible : écris par exemple 12, -3,5 ou 3/4.', en: 'Unreadable number: write for example 12, -3.5 or 3/4.' },
  twoSeparators: { fr: 'Écris un seul séparateur décimal.', en: 'Use a single decimal separator.' },
  zeroDen: { fr: 'Le dénominateur ne peut pas être nul.', en: 'The denominator cannot be zero.' },
  wrongUnit: { fr: 'Unité attendue : ', en: 'Expected unit: ' },
  noUnit: { fr: 'Écris seulement le nombre, sans unité ni lettre.', en: 'Write the number only, without unit or letter.' },
  reduce: { fr: 'Ta fraction est juste mais pas simplifiée : simplifie-la.', en: 'Your fraction is right but not in lowest terms: simplify it.' },
  sign: { fr: 'Vérifie le signe.', en: 'Check the sign.' },
  inverse: { fr: 'Tu as peut-être donné l’inverse.', en: 'You may have given the reciprocal.' },
  count: { fr: 'Le nombre de réponses ne correspond pas.', en: 'The number of answers does not match.' },
  once: { fr: 'Écris chaque valeur une seule fois.', en: 'Write each value once.' },
  badExpr: { fr: 'Expression illisible : ', en: 'Unreadable expression: ' },
  ambiguous: { fr: 'Ajoute des parenthèses : cette écriture avec « / » est ambiguë.', en: 'Add parentheses: this writing with “/” is ambiguous.' },
  ambiguousPow: { fr: 'Ajoute des parenthèses autour de l’exposant : cette écriture avec « ^ » est ambiguë, par exemple 2^(3x) ou (2^3)x.', en: 'Add parentheses around the exponent: this writing with “^” is ambiguous, for example 2^(3x) or (2^3)x.' },
  unknownSymbol: { fr: 'Symbole inconnu : ', en: 'Unknown symbol: ' },
  needParen: { fr: 'Des parenthèses sont attendues après ', en: 'Parentheses are expected after ' },
  wrongForm: { fr: 'C’est équivalent, mais pas dans la forme demandée : ', en: 'That is equivalent, but not in the requested form: ' },
  expanded: { fr: 'forme développée, sans produit de sommes ni puissance d’une somme.', en: 'expanded form, with no product of sums and no power of a sum.' },
  factored: { fr: 'forme factorisée, un produit (ou une puissance) et non une somme.', en: 'factored form: a product (or a power), not a sum.' },
  unsimplified: { fr: 'Cette écriture est équivalente mais n’est pas la forme demandée : relis la consigne.', en: 'This is equivalent but not the requested form: reread the instructions.' },
  tooMany: { fr: 'Expression trop longue.', en: 'Expression too long.' },
  orderRules: { fr: 'Certaines lignes sont avant une ligne qui devrait les précéder.', en: 'Some lines come before a line that should precede them.' },
  orderPlaced: { fr: 'bien placés', en: 'in the right place' },
  matchWrong: { fr: 'Certaines associations sont fausses.', en: 'Some pairs are wrong.' },
  matchMissing: { fr: 'Associe chaque élément.', en: 'Match every item.' },
  none: { fr: 'aucune', en: 'none' },
  badInterval: { fr: 'Intervalle illisible : écris par exemple ]-∞ ; 3] ou [1 ; 2[ ∪ ]5 ; +∞[.', en: 'Unreadable interval: write for example ]-∞ ; 3] or [1 ; 2[ ∪ ]5 ; +∞[.' },
  infClosed: { fr: 'Le crochet est toujours ouvert du côté de ∞.', en: 'The bracket is always open on the ∞ side.' },
  brackets: { fr: 'Vérifie les crochets : la borne est-elle incluse ou exclue ?', en: 'Check the brackets: is the endpoint included or excluded?' },
  notFull: { fr: 'C’est équivalent, mais pas entièrement factorisé : un facteur peut encore se factoriser.', en: 'That is equivalent, but not fully factored: a factor can still be factored.' },
  pointMissing: { fr: 'Donne les coordonnées de ', en: 'Give the coordinates of ' },
  badPoint: { fr: 'Point illisible : écris ses deux coordonnées séparées par un point-virgule, par exemple 3 ; -1,5.', en: 'Unreadable point: write its two coordinates separated by a semicolon, for example 3 ; -1.5.' },
  farPoint: { fr: 'Coordonnée beaucoup trop grande : le point cherché est près des points donnés, vérifie ton calcul.', en: 'Coordinate far too large: the point sought is near the given points, check your calculation.' },
  notReduced: { fr: 'C’est équivalent, mais pas réduit : regroupe les termes semblables et calcule les produits de nombres.', en: 'That is equivalent but not reduced: collect like terms and compute products of numbers.' },
};
export const msg = (key, lang = 'fr') => (MSG[key] || {})[lang] ?? (MSG[key] || {}).fr ?? key;
/** A text field as a string in `lang` (a plain string is the same in both). */
export const tx = (v, lang = 'fr') => (v && typeof v === 'object' ? (v[lang] ?? v.fr ?? '') : v == null ? '' : String(v));

// ------------------------------------------------------------------ exact numbers
const big = (x) => BigInt(x);
const babs = (a) => (a < 0n ? -a : a);
const bgcd = (a, b) => { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a; };
const rat = (n, d = 1n) => { if (d === 0n) throw new Error('zero'); if (d < 0n) { n = -n; d = -d; } const g = bgcd(n, d) || 1n; return { n: n / g, d: d / g }; };
const rsub = (a, b) => rat(a.n * b.d - b.n * a.d, a.d * b.d);
const rneg = (a) => ({ n: -a.n, d: a.d });
const rabs = (a) => ({ n: babs(a.n), d: a.d });
const rle = (a, b) => a.n * b.d <= b.n * a.d;
const req = (a, b) => a.n === b.n && a.d === b.d;
const SPACES = /[   ]/g;
const normText = (s) => String(s).replace(SPACES, ' ').replace(/[−–—]/g, '-').trim();

/** Parse one number: integer, decimal (comma or point), fraction a/b, thousands in groups of three. Throws a message key. */
function parseBody(raw, lang = 'fr') {
  let s = normText(raw).replace(/^([+-])\s+(?=\d|[.,]\d)/, '$1');   // "- 3/2" is -3/2
  if (lang === 'en' && /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');   // 1,234.5 in English
  if (!s) throw new Error('empty');
  let m = s.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
  if (m) { const d = big(m[2]); if (d === 0n) throw new Error('zeroDen'); return { value: rat(big(m[1]), d), fraction: true, num: big(m[1]), den: d }; }
  if (/[.,]/.test(s) && s.includes('.') && s.includes(',')) throw new Error('twoSeparators');
  let t = s;
  if (/^[+-]?\d{1,3}( \d{3})+([.,]\d+)?$/.test(t)) t = t.replace(/ /g, '');
  m = t.match(/^([+-]?)(\d*)(?:[.,](\d+))?$/);
  if (!m || (!m[2] && !m[3])) throw new Error('unreadableNumber');
  const frac = m[3] || '';
  const n = big((m[2] || '0') + frac) * (m[1] === '-' ? -1n : 1n);
  return { value: rat(n, 10n ** big(frac.length)), fraction: false };
}
const unitKey = (u) => String(u).toLowerCase().replace(/\s+/g, '').replace(/²/g, '2').replace(/³/g, '3').replace(/\./g, '');
/** Split "12,5 cm" into the number text and the unit text. */
const UNIT = /^[A-Za-z°µΩ%²³·/.€$]+[23]?(?:\s+[A-Za-z°µΩ%²³·/.€$]+[23]?)*$/;
function splitUnit(raw) {
  const s = normText(raw);
  const m = s.match(/^([+-]?[\d\s.,/]*\d[\d\s.,/]*|[+-]?[.,]\d+)\s*(.*)$/);
  if (!m) return { body: s, unit: '' };
  const unit = m[2].trim();
  if (unit && (!UNIT.test(unit) || /^e\d/i.test(unit))) throw new Error('unreadableNumber');   // digits or signs after the number are not a unit
  return { body: m[1].trim(), unit };
}
/** Exact value of an author-written number: string, integer, or {n,d}. */
export function exactOf(v) {
  if (v && typeof v === 'object' && 'n' in v) return rat(big(v.n), big(v.d ?? 1));
  if (typeof v === 'number') { if (!Number.isSafeInteger(v)) throw new Error('write a decimal or a huge number as a string'); return rat(big(v)); }
  return parseBody(String(v)).value;
}
function ratText(r, lang, unit = '') {
  const sign = r.n < 0n ? '-' : '';
  let text;
  if (r.d === 1n) text = String(babs(r.n));
  else {
    let d = r.d, a = 0, b = 0;
    while (d % 2n === 0n) { d /= 2n; a++; }
    while (d % 5n === 0n) { d /= 5n; b++; }
    if (d === 1n) {
      const k = Math.max(a, b), scaled = babs(r.n) * 10n ** big(k) / r.d, digits = String(scaled).padStart(k + 1, '0');
      text = digits.slice(0, -k) + (lang === 'en' ? '.' : ',') + digits.slice(-k);
    } else text = `${babs(r.n)}/${r.d}`;
  }
  return (sign ? '−' : '') + text + (unit ? ' ' + unit : '');
}

function readNumber(item, given, lang) {
  const { body, unit } = splitUnit(given);
  if (unit) {
    if (!item.unit) throw new Error('noUnit');
    if (unitKey(unit) !== unitKey(item.unit)) throw new Error('wrongUnit');
  }
  return parseBody(body, lang);
}
const tolOf = (item) => (item.tol == null ? { n: 0n, d: 1n } : exactOf(item.tol));
const fail = (lang, key, extra = '') => ({ ok: false, counts: false, error: msg(key, lang) + extra });

function gradeNumber(item, given, lang) {
  const answerText = ratText(exactOf(item.answer), lang, item.unit || '');
  if (!String(given ?? '').trim()) return { ...fail(lang, 'empty'), answerText };
  let g;
  try { g = readNumber(item, given, lang); } catch (e) {
    const key = MSG[e.message] ? e.message : 'unreadableNumber';
    return { ...fail(lang, key, key === 'wrongUnit' ? item.unit : ''), answerText };
  }
  const a = exactOf(item.answer), tol = tolOf(item);
  const ok = rle(rabs(rsub(g.value, a)), tol);
  if (ok && item.reduced && g.fraction && g.num !== 0n && bgcd(g.num, g.den) !== 1n) return { ...fail(lang, 'reduce'), answerText };
  const res = { ok, counts: true, answerText };
  if (!ok && a.n !== 0n) {
    if (req(g.value, rneg(a))) res.note = msg('sign', lang);
    else if (g.value.n !== 0n && req(g.value, rat(a.d, a.n))) res.note = msg('inverse', lang);
  }
  return res;
}

const SEP = /\s*;\s*|\s+(?:et|and|ou|or)\s+/i;
function gradeNumbers(item, given, lang) {
  const exp = item.answer.map(exactOf), answerText = exp.length ? exp.map((r) => ratText(r, lang, item.unit || '')).join(' ; ') : msg('none', lang);
  const text = normText(given ?? '');
  if (!text) return { ...fail(lang, 'empty'), answerText };
  if (/^(?:s\s*=\s*)?(?:aucune?(?:\s+solution)?|no\s+solution|none|vide|∅|\{\s*\})$/i.test(text)) return { ok: exp.length === 0, counts: true, answerText };
  // S = {2 ; 3}, x = 2 ou x = 3: the usual ways of writing a solution set are read as the bare list
  const list = text.replace(/^s\s*=\s*/i, '').replace(/^\{\s*(.*?)\s*\}$/, '$1');
  let got;
  try { got = list.split(SEP).filter((x) => x.trim() !== '').map((x) => readNumber(item, x.trim().replace(/^x\s*=\s*/i, ''), lang).value); } catch (e) {
    const key = MSG[e.message] ? e.message : 'unreadableNumber';
    return { ...fail(lang, key, key === 'wrongUnit' ? item.unit : ''), answerText };
  }
  const tol = tolOf(item);
  const used = new Array(got.length).fill(false);
  let matched = 0;
  for (const e of exp) {
    const j = got.findIndex((g, i) => !used[i] && rle(rabs(rsub(g, e)), tol));
    if (j >= 0) { used[j] = true; matched++; }
  }
  const ok = matched === exp.length && got.length === exp.length;
  const res = { ok, counts: true, answerText };
  if (!ok) {
    if (got.some((g, i) => got.some((h, k) => k !== i && req(g, h)))) res.note = msg('once', lang);
    else if (got.length !== exp.length) res.note = msg('count', lang);
  }
  return res;
}

// ------------------------------------------------------------------ intervals
// Bounds are exact rationals or ±Infinity ({inf: -1|1}); an interval is {lo, hi, lc, hc} (closed flags).
const isInf = (b) => b && b.inf !== undefined;
const bcmp = (a, b) => (isInf(a) || isInf(b) ? (isInf(a) ? a.inf : 0) - (isInf(b) ? b.inf : 0) : a.n * b.d < b.n * a.d ? -1 : a.n * b.d > b.n * a.d ? 1 : 0);
function readBound(txt) {
  const t = normText(txt), compact = t.replace(/\s+/g, '').replace(/\\infty|∞|infini|infinity/gi, 'inf');
  const m = compact.match(/^([+-]?)inf$/i);
  if (m) return { inf: m[1] === '-' ? -1 : 1, unsigned: m[1] === '' };
  return parseBody(t).value;
}
/** Parse a union of intervals (or "vide") into a canonical list; throws a message key. */
function parseIntervals(raw) {
  const s = normText(raw).replace(/\\cup/g, '∪').replace(/\s+/g, ' ');
  if (/^(?:vide|aucune?|∅|\\varnothing|\\emptyset|empty|none)$/i.test(s)) return [];
  if (/^(?:ℝ|R|\\mathbb\{R\}|\\R)$/.test(s)) return [{ lo: { inf: -1 }, hi: { inf: 1 }, lc: false, hc: false }];   // the whole line
  const re = /([[\]])\s*([^;[\]]+?)\s*;\s*([^;[\]]+?)\s*([[\]])/g;
  const parts = []; let m, last = 0, glue = true;
  while ((m = re.exec(s))) {
    if (!/^\s*(?:∪|U|u|\bou\b|\bor\b)?\s*$/.test(s.slice(last, m.index)) || (parts.length && !/\S/.test(s.slice(last, m.index)))) glue = false;
    if (!parts.length && s.slice(last, m.index).trim()) glue = false;
    let lo, hi;
    try { lo = readBound(m[2]); hi = readBound(m[3]); } catch { throw new Error('badInterval'); }
    const lc = m[1] === '[', hc = m[4] === ']';
    if ((isInf(lo) && lc) || (isInf(hi) && hc)) throw new Error('infClosed');
    if (isInf(lo) && lo.inf > 0 && lo.unsigned === false) throw new Error('badInterval');
    if (isInf(lo) && lo.inf !== -1) throw new Error('badInterval');
    if (isInf(hi) && hi.inf !== 1) throw new Error('badInterval');
    const c = bcmp(lo, hi);
    if (c > 0 || (c === 0 && !(lc && hc))) throw new Error('badInterval');
    parts.push({ lo, hi, lc, hc }); last = m.index + m[0].length;
  }
  if (!parts.length || !glue || s.slice(last).trim()) throw new Error('badInterval');
  parts.sort((a, b) => bcmp(a.lo, b.lo) || (b.lc ? 1 : 0) - (a.lc ? 1 : 0));
  const out = [];
  for (const p of parts) {
    const q = out[out.length - 1];
    const c = q ? bcmp(q.hi, p.lo) : -1;
    if (q && (c > 0 || (c === 0 && (q.hc || p.lc)))) {            // overlap or touching without a hole
      const h = bcmp(p.hi, q.hi);
      if (h > 0) { q.hi = p.hi; q.hc = p.hc; } else if (h === 0) q.hc = q.hc || p.hc;
    } else out.push({ ...p });
  }
  return out;
}
const sameIntervals = (a, b) => a.length === b.length && a.every((x, i) => bcmp(x.lo, b[i].lo) === 0 && bcmp(x.hi, b[i].hi) === 0 && x.lc === b[i].lc && x.hc === b[i].hc);
const sameEnds = (a, b) => a.length === b.length && a.every((x, i) => bcmp(x.lo, b[i].lo) === 0 && bcmp(x.hi, b[i].hi) === 0);
function gradeInterval(item, given, lang) {
  const answerText = item.answerText ?? String(item.answer).replace(/\+?inf/g, '∞').replace(/-∞/g, '-∞').replace(/;/g, ' ; ').replace(/U/g, ' ∪ ');
  if (!String(given ?? '').trim()) return { ...fail(lang, 'empty'), answerText };
  let g;
  try { g = parseIntervals(given); } catch (e) { return { ...fail(lang, MSG[e.message] ? e.message : 'badInterval'), answerText }; }
  const a = parseIntervals(item.answer);
  const ok = sameIntervals(g, a), res = { ok, counts: true, answerText };
  if (!ok && sameEnds(g, a)) res.note = msg('brackets', lang);
  return res;
}

// ------------------------------------------------------------------ expressions
const FUNCS = { sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, ln: Math.log, sin: Math.sin, cos: Math.cos, tan: Math.tan };
const CONSTS = { pi: Math.PI, e: Math.E };
const MAX_EXPR = 300;
class ExprError extends Error { constructor(key, extra = '') { super(key); this.key = key; this.extra = extra; } }

function tokenize(src, vars) {
  const s = normText(src).replace(/²/g, '^2').replace(/³/g, '^3').replace(/[×·∗]/g, '*').replace(/÷/g, '/').replace(/π/g, ' pi ');
  const out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    let m;
    if ((m = /^\d+(?:[.,]\d+)?|^[.,]\d+/.exec(s.slice(i)))) { out.push({ t: 'num', v: Number(m[0].replace(',', '.')) }); i += m[0].length; continue; }
    if ((m = /^[A-Za-z]+/.exec(s.slice(i)))) {
      let w = m[0];
      i += w.length;
      const names = Object.keys(FUNCS).sort((a, b) => b.length - a.length);
      while (w) {
        const lw = w.toLowerCase(), fn = names.find((n) => lw.startsWith(n));
        if (fn) { out.push({ t: 'fn', v: fn }); w = w.slice(fn.length); }
        else if (lw.startsWith('pi')) { out.push({ t: 'num', c: true, v: Math.PI }); w = w.slice(2); }
        else if (vars.includes(w[0])) { out.push({ t: 'var', v: w[0] }); w = w.slice(1); }
        else if (vars.includes(w[0].toLowerCase())) { out.push({ t: 'var', v: w[0].toLowerCase() }); w = w.slice(1); }
        else if (w[0] === 'e') { out.push({ t: 'num', c: true, v: Math.E }); w = w.slice(1); }
        else throw new ExprError('unknownSymbol', w);
      }
      continue;
    }
    if (c === '√') { out.push({ t: 'fn', v: 'sqrt' }); i++; continue; }
    if ('+-*/^()'.includes(c)) { out.push({ t: c }); i++; continue; }
    throw new ExprError('unknownSymbol', c);
  }
  return out;
}

function parseExpr(src, vars) {
  if (normText(src).length > MAX_EXPR) throw new ExprError('tooMany');
  const tk = tokenize(src, vars);
  let p = 0;
  const peek = () => tk[p], eat = () => tk[p++];
  const startsAtom = (x) => x && (x.t === 'num' || x.t === 'var' || x.t === 'fn' || x.t === '(');
  function sum() {
    let a = term();
    while (peek() && (peek().t === '+' || peek().t === '-')) { const op = eat().t; a = { t: 'bin', op, a, b: term() }; }
    return a;
  }
  function term() {
    let a = unary(), lastOp = null;
    for (;;) {
      const x = peek();
      if (x && (x.t === '*' || x.t === '/')) { eat(); lastOp = x.t; a = { t: 'bin', op: x.t, a, b: unary() }; continue; }
      if (startsAtom(x)) {
        if (lastOp === '/') throw new ExprError('ambiguous');
        const prev = tk[p - 1];
        if (prev && prev.t === 'num' && !prev.c && x.t === 'num' && !x.c) throw new ExprError('badExpr');   // "2 3" is not a product
        if (x.t === 'num' && !x.c && prev && (prev.t === 'var' || prev.c || prev.t === ')')) throw new ExprError('badExpr');   // "x2" is neither 2x nor x^2
        a = { t: 'bin', op: '*', a, b: power() }; continue;
      }
      return a;
    }
  }
  function unary() {
    const x = peek();
    if (x && x.t === '-') { eat(); return { t: 'neg', a: unary() }; }
    if (x && x.t === '+') { eat(); return unary(); }
    return power();
  }
  function power() {
    const first = peek(), base = atom();
    if (peek() && peek().t === '^') {
      eat(); const braced = peek() && peek().t === '(', node = { t: 'bin', op: '^', a: base, b: expo() };
      // 2^3x, e^2x: the reader may mean 2^(3x): ask for parentheses (x^2y is the usual product and stays allowed;
      // e^(x)e^2 has its exponent in parentheses and is read as a product)
      if (first && first.t === 'num' && !braced && startsAtom(peek())) throw new ExprError('ambiguousPow');
      return node;
    }
    return base;
  }
  function expo() {
    const x = peek();
    if (x && x.t === '-') { eat(); return { t: 'neg', a: expo() }; }
    if (x && x.t === '+') { eat(); return expo(); }
    return power();
  }
  function atom() {
    const x = eat();
    if (!x) throw new ExprError('badExpr');
    if (x.t === 'num') return { t: 'num', v: x.v };
    if (x.t === 'var') return { t: 'var', v: x.v };
    if (x.t === 'fn') {
      if (!peek() || peek().t !== '(') {
        if (x.v === 'sqrt') { const a = atom(); if (startsAtom(peek()) || (peek() && peek().t === '^')) throw new ExprError('ambiguous'); return { t: 'fn', v: 'sqrt', a }; }
        throw new ExprError('needParen', x.v);
      }
      eat(); const a = sum();
      if (!peek() || eat().t !== ')') throw new ExprError('badExpr');
      return { t: 'fn', v: x.v, a };
    }
    if (x.t === '(') {
      const a = sum();
      if (!peek() || eat().t !== ')') throw new ExprError('badExpr');
      return a;
    }
    throw new ExprError('badExpr');
  }
  const tree = sum();
  if (p !== tk.length) throw new ExprError('badExpr');
  return tree;
}
function evalTree(n, env) {
  switch (n.t) {
    case 'num': return n.v;
    case 'var': return env[n.v];
    case 'neg': return -evalTree(n.a, env);
    case 'fn': return FUNCS[n.v](evalTree(n.a, env));
    default: {
      const a = evalTree(n.a, env), b = evalTree(n.b, env);
      return n.op === '+' ? a + b : n.op === '-' ? a - b : n.op === '*' ? a * b : n.op === '/' ? a / b : Math.pow(a, b);
    }
  }
}
// murmur3 finalizer: spreads consecutive integers, so the variables of one point do not follow each other
const mix = (h) => { h >>>= 0; h ^= h >>> 16; h = Math.imul(h, 0x85EBCA6B) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35) >>> 0; h ^= h >>> 16; return h >>> 0; };
/** The fixed points where two expressions are compared: 40 distinct assignments, independent for every variable
 *  (a deterministic hash, values in [-6, 6] with six decimals, never a round number). */
export function samplePoints(vars) {
  const pts = [];
  for (let j = 0; j < 40; j++) {
    const env = {};
    vars.forEach((v, k) => { env[v] = (mix((j + 1) * 0x9E3779B1 + (k + 1) * 0x85EBCA6B) / 4294967296) * 12 - 6; });
    pts.push(env);
  }
  return pts;
}
/** Value of a constant expression written in the plain syntax (NaN when unreadable): used to cross-check printed answers. */
export function evaluate(src, vars = []) { try { return evalTree(parseExpr(src, vars), {}); } catch { return NaN; } }
/** Value of an expression in the plain syntax at one point (NaN when unreadable or undefined there): used by the converter
 *  to check a printed answer against the statement. */
export function evaluateAt(src, vars, env) { const f = compile(src, vars); return f ? f(env) : NaN; }
/** The plain-syntax expression as a function of an environment {x: ...}, or null when it cannot be read. */
export function compile(src, vars = ['x']) { let tree; try { tree = parseExpr(src, vars); } catch { return null; } return (env) => { try { return evalTree(tree, env); } catch { return NaN; } }; }
/** Whether t (a float, rounded to 1e-6, or an exact number written as a string such as "-1/6") lies in a union of intervals
 *  written as an `interval` answer; null when either is unreadable. */
export function inIntervalSet(text, t) {
  let set, x;
  try { set = parseIntervals(text); x = typeof t === 'string' ? parseBody(t).value : rat(big(Math.round(t * 1e6)), 1000000n); } catch { return null; }
  return set.some((p) => { const l = bcmp(p.lo, x), h = bcmp(x, p.hi); return (l < 0 || (l === 0 && p.lc)) && (h < 0 || (h === 0 && p.hc)); });
}
/** The finite endpoints of a union of intervals, as exact strings a/b (for checks at the endpoints). */
export function intervalEnds(text) {
  try { return parseIntervals(text).flatMap((p) => [p.lo, p.hi]).filter((b) => !isInf(b)).map((r) => `${r.n}/${r.d}`); } catch { return null; }
}
/** How many of the sample points the reference expression is defined at (items need at least 8). */
export function informativePoints(answer, vars = ['x']) {
  const tree = parseExpr(answer, vars);
  return samplePoints(vars).filter((env) => Number.isFinite(evalTree(tree, env))).length;   // points are distinct, so this counts distinct points
}
const hasSum = (n) => n.t === 'bin' ? (n.op === '+' || n.op === '-' || hasSum(n.a) || hasSum(n.b)) : n.t === 'neg' || n.t === 'fn' ? hasSum(n.a) : false;
const sumInProduct = (n) => {
  if (n.t === 'bin') {
    if ((n.op === '*' || n.op === '/') && (hasSum(n.a) || hasSum(n.b))) return true;
    if (n.op === '^' && hasSum(n.a)) return true;
    if (n.op === '-' && hasSum(n.b)) return true;       // a-(b+c)
    return sumInProduct(n.a) || sumInProduct(n.b);
  }
  if (n.t === 'neg') return hasSum(n.a) || sumInProduct(n.a);   // -(x+3)
  return n.t === 'fn' ? sumInProduct(n.a) : false;
};
const root = (n) => (n.t === 'neg' ? root(n.a) : n);
const isOne = (n) => n.t === 'num' && n.v === 1;
const factorsOf = (n) => (n.t === 'bin' && n.op === '*' ? factorsOf(n.a).concat(factorsOf(n.b)) : [n]);
/** 'expanded': no sum inside a product, quotient, power or subtraction. 'factored': a product or power with a sum inside,
 *  no factor equal to 1, no exponent 1, no division by 1. */
function formOk(form, tree) {
  if (form === 'expanded') return !sumInProduct(tree);
  if (form !== 'factored') return true;
  const r = root(tree);
  if (r.t !== 'bin' || !hasSum(r)) return false;
  if (r.op === '*') return !factorsOf(r).some(isOne) && !factorsOf(r).some((f) => f.t === 'bin' && f.op === '^' && isOne(f.b));
  if (r.op === '^') return !isOne(r.b) && hasSum(r.a);
  if (r.op === '/') return !isOne(r.b);
  return false;
}

/** Terms of a sum and, for each, its numeric factors and its letter factors (with the power): the reading behind the
 *  `reduced` and `full` options. A power of a sum, a quotient by a letter or a nested sum is one opaque atom. */
const termsOf = (n) => (n.t === 'bin' && (n.op === '+' || n.op === '-') ? termsOf(n.a).concat(termsOf(n.b)) : n.t === 'neg' ? termsOf(n.a) : [n]);
const hasVar = (n) => n.t === 'var' || (n.a ? hasVar(n.a) : false) || (n.b ? hasVar(n.b) : false);
const plainNum = (n) => (n.t === 'num' && !n.c ? n.v : n.t === 'neg' && n.a.t === 'num' && !n.a.c ? -n.a.v : null);
function analyse(term) {
  const nums = [], atoms = [], dens = [];
  let odd = false;   // a writing that is never reduced: x^0, x^1, a number to a power, a quotient by a computed number
  const walk = (n) => {
    if (n.t === 'neg') return walk(n.a);
    if (n.t === 'bin' && n.op === '*') { walk(n.a); walk(n.b); return; }
    if (n.t === 'bin' && n.op === '/') {
      walk(n.a);
      const d = plainNum(n.b);
      if (d !== null) dens.push(d);   // a division by a number is part of one rational coefficient
      else if (!hasVar(n.b)) odd = true;   // x/(2*3), x/(-(1+1))
      else atoms.push({ key: 'div:' + JSON.stringify(n.b), pow: 1 });
      return;
    }
    if (n.t === 'num' && !n.c) { nums.push(n.v); return; }
    if (n.t === 'bin' && n.op === '^' && n.b.t === 'num' && !n.b.c && Number.isInteger(n.b.v) && n.b.v >= 0) {
      if ((n.a.t === 'num' && !n.a.c) || n.b.v <= 1) { odd = true; return; }
      atoms.push({ key: JSON.stringify(n.a), pow: n.b.v }); return;
    }
    atoms.push({ key: JSON.stringify(n), pow: 1 });
  };
  walk(term);
  return { nums, atoms, dens, odd };
}
const igcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
/** Like terms left apart: two terms with the same letters and powers, a product of several numbers, a repeated letter (x*x). */
function reducedOk(tree) {
  const sigs = termsOf(tree).map((t) => {
    const { nums, atoms, dens, odd } = analyse(t), keys = atoms.map((x) => x.key);
    if (odd || nums.length > 1 || dens.length > 1 || new Set(keys).size !== keys.length) return null;
    if (dens.length) {   // one rational coefficient c/d: d a whole number above 1, c whole and prime to d (6x/2, 14/4, x/(-1) refused)
      const c = nums.length ? nums[0] : 1, d = dens[0];
      if (!Number.isInteger(d) || d < 2 || !Number.isInteger(c) || igcd(c, d) !== 1) return null;
    }
    return atoms.map((x) => `${x.key}^${x.pow}`).sort().join('*');
  });
  return !sigs.includes(null) && new Set(sigs).size === sigs.length;
}
/** A product that cannot be factored further by hand: one numeric factor at most, and no sum factor whose terms share a number
 *  greater than 1 or a letter (2(3x+6), x(x+1)(x+2)... checked inside each sum factor). */
function fullyFactored(tree, vars = ['x']) {
  let r = root(tree);
  if (r.t === 'bin' && r.op === '/' && plainNum(r.b) !== null) r = root(r.a);   // (2x-16)^2/4: the numerator is read
  const fs = r.t === 'bin' && r.op === '*' ? factorsOf(r) : [r];
  if (fs.filter((f) => root(f).t === 'num').length > 1) return false;
  for (const f0 of fs) {
    let f = root(f0);
    if (f.t === 'bin' && f.op === '^') f = root(f.a);
    if (!hasSum(f) || !(f.t === 'bin' && (f.op === '+' || f.op === '-'))) continue;
    const info = termsOf(f).map(analyse);
    const ints = info.map((x) => x.nums.reduce((p, v) => p * v, 1));
    if (ints.every((v) => Number.isInteger(v)) && ints.reduce(igcd, 0) > 1) return false;
    if (info.every((x) => x.atoms.length) && info[0].atoms.some((a) => info.every((x) => x.atoms.some((b) => b.key === a.key)))) return false;
    if (vars.length === 1 && splitsOverReals(f, vars[0])) return false;   // 16x^2-9, x^2+2x+1: a factor with real roots
  }
  return true;
}
/** A sum factor that is a polynomial of degree 2 with a real root, or of degree 3, in the one letter: it still factors over the reals. */
function splitsOverReals(f, v) {
  const at = (t) => evalTree(f, { [v]: t });
  const ts = [-1, 0, 1, 2], ys = ts.map(at);
  if (!ys.every(Number.isFinite)) return false;
  // cubic through four points (Lagrange), checked at other points: anything else (degree 4, ln, e^x) is left alone
  const P = (t) => ts.reduce((s, ti, i) => s + ys[i] * ts.reduce((p, tj, j) => (j === i ? p : p * (t - tj) / (ti - tj)), 1), 0);
  for (const t of [-2.7, -0.35, 0.6, 3.3, 5.1]) { const y = at(t); if (!Number.isFinite(y) || Math.abs(y - P(t)) > 1e-7 * Math.max(1, Math.abs(y))) return false; }
  // coefficients from the values at -1, 0, 1, 2
  const [ym, y0, y1, y2] = ys;
  const a3 = (y2 - 3 * y1 + 3 * y0 - ym) / 6, a2 = (y1 + ym) / 2 - y0, a1 = (y1 - ym) / 2 - a3, a0 = y0;
  const scale = Math.max(Math.abs(a0), Math.abs(a1), Math.abs(a2), Math.abs(a3), 1) * 1e-9;
  if (Math.abs(a3) > scale) return true;
  if (Math.abs(a2) <= scale) return false;
  return a1 * a1 - 4 * a2 * a0 >= -scale;
}
const canon = (s) => normText(s).toLowerCase().replace(/\s+/g, '').replace(/,/g, '.');

function gradeExpression(item, given, lang) {
  const vars = item.vars || ['x'], answerText = item.answerText ?? String(item.answer);
  if (!String(given ?? '').trim()) return { ...fail(lang, 'empty'), answerText };
  let g, a;
  try { g = parseExpr(given, vars); } catch (e) {
    if (!(e instanceof ExprError)) throw e;
    return { ...fail(lang, e.key === 'badExpr' ? 'badExpr' : e.key, e.extra || (e.key === 'badExpr' ? String(given).slice(0, 40) : '')), answerText };
  }
  a = parseExpr(item.answer, vars);
  let compared = 0, ok = true;
  for (const env of samplePoints(vars)) {
    const ref = evalTree(a, env), val = evalTree(g, env);
    if (!Number.isFinite(ref)) { if (Number.isFinite(val)) { ok = false; break; } continue; }   // ln(x) is not ln(x^2)/2: same domain too
    compared++;
    if (!Number.isFinite(val) || Math.abs(val - ref) > 1e-9 * Math.max(1, Math.abs(ref), Math.abs(val))) { ok = false; break; }
  }
  if (ok && compared < 8) ok = false;
  if (ok && item.form && !formOk(item.form, g)) return { ...fail(lang, 'wrongForm', msg(item.form, lang)), answerText };
  if (ok && item.reduced && !reducedOk(g)) return { ...fail(lang, 'notReduced'), answerText };
  if (ok && item.full && !fullyFactored(g, vars)) return { ...fail(lang, 'notFull'), answerText };
  if (ok && (item.unsimplified || []).some((u) => canon(u) === canon(given))) return { ...fail(lang, 'unsimplified'), answerText };
  return { ok, counts: true, answerText };
}

// ------------------------------------------------------------------ constructions
const escRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ratFloat = (r) => Number(r.n) / Number(r.d);
/** An author-written decimal: a string, or a number (0.5 is read through its shortest spelling). */
const exactDec = (v) => exactOf(typeof v === 'number' ? String(v) : v);
/** One typed point "x ; y", "(x ; y)", "M = (x ; y)" or "M(x ; y)": [x, y] as numbers; throws a message key. */
function readPoint(raw, label, lang) {
  let s = normText(raw).replace(/\{,\}/g, ',');
  s = s.replace(new RegExp(`^${escRe(label)}\\s*(?:[=:]\\s*)?(?=\\()|^${escRe(label)}\\s*[=:]\\s*`), '');
  const m = s.match(/^\(\s*(.*?)\s*\)$/);
  if (m) s = m[1];
  const parts = s.split(';');
  if (parts.length !== 2 || /[()]/.test(s)) throw new Error('badPoint');
  return parts.map((x) => {
    let v;
    // read as in French whatever the language: "0,125" is the decimal 0.125 (the format line allows a decimal comma), never
    // the English thousands grouping 125
    try { v = ratFloat(parseBody(x.trim(), 'fr').value); } catch (e) { throw new Error(e.message === 'zeroDen' ? 'zeroDen' : 'badPoint'); }
    if (!Number.isFinite(v) || Math.abs(v) > 1e6) throw new Error('farPoint');
    return v;
  });
}
const pointsFloat = (given) => Object.fromEntries(Object.entries(given || {}).map(([k, v]) => [k, Array.isArray(v) && v.length === 2 ? v.map((x) => ratFloat(exactDec(x))) : null]));
/** The expected answer of a construction item, written for the correction (rounded to 4 decimals, ≈ when rounded). */
function constructAnswerText(item, lang) {
  const C = CONSTRUCTIONS[item.construct], ask = item.ask || C.asks, all = C.solveAll(pointsFloat(item.given), item.params);
  const one = (s) => ask.map((k) => pointText(k, s[k], lang)).join(C.unordered ? (lang === 'en' ? ' and ' : ' et ') : ', ');
  return all.map(one).join(lang === 'en' ? ' or ' : ' ou ') + (C.unordered ? (lang === 'en' ? ' (in either order)' : ' (dans n’importe quel ordre)') : '');
}
function gradeConstruct(item, given, lang) {
  const C = CONSTRUCTIONS[item.construct], ask = item.ask || C.asks, answerText = constructAnswerText(item, lang);
  const map = typeof given === 'string' ? (ask.length === 1 ? { [ask[0]]: given } : {}) : Array.isArray(given) ? Object.fromEntries(ask.map((k, i) => [k, given[i]])) : given && typeof given === 'object' ? given : {};
  if (typeof given === 'string' && ask.length > 1 && given.trim()) return { ...fail(lang, 'count'), answerText };
  const filled = (k) => Object.prototype.hasOwnProperty.call(map, k) && String(map[k] ?? '').trim() !== '';
  if (Object.keys(map).some((k) => !ask.includes(k) && filled(k))) return { ...fail(lang, 'count'), answerText };
  const missing = ask.filter((k) => !filled(k));
  if (missing.length) return { ...fail(lang, missing.length === ask.length && ask.length === 1 ? 'empty' : 'pointMissing', missing.length === ask.length && ask.length === 1 ? '' : missing.join(', ') + '.'), answerText };
  const pts = {};
  for (const k of ask) {
    try { pts[k] = readPoint(map[k], k, lang); } catch (e) { return { ...fail(lang, MSG[e.message] ? e.message : 'badPoint'), answerText, error: `${k}${lang === 'en' ? ':' : ' :'} ${msg(MSG[e.message] ? e.message : 'badPoint', lang)}` }; }
  }
  const v = C.verify(pointsFloat(item.given), item.params, pts, ratFloat(exactDec(item.tol)));
  const res = { ok: v.ok, counts: true, answerText };
  if (!v.ok && v.reasons.length) res.note = v.reasons.map((r) => tx(r, lang)).join(' ');
  return res;
}
const isDecimal3 = (v) => { if (typeof v !== 'number' && typeof v !== 'string') return false; const r = exactDec(v); return 1000n % r.d === 0n; };
function validateConstruct(item, e) {
  const C = CONSTRUCTIONS[item.construct];
  if (!C) { e.push('unknown construction'); return; }
  const g = item.given;
  if (!g || typeof g !== 'object' || Array.isArray(g)) { e.push('no given points'); return; }
  for (const k of C.given) {
    const p = g[k];
    if (!Object.prototype.hasOwnProperty.call(g, k) || !Array.isArray(p) || p.length !== 2 || !p.every(isDecimal3)) e.push(`given ${k}: two decimals with at most 3 places`);
  }
  for (const k of Object.keys(g)) if (!C.given.includes(k)) e.push(`given ${k}: not a point of this construction`);
  for (const k of C.params) { if (!item.params || !Object.prototype.hasOwnProperty.call(item.params, k) || item.params[k] == null) e.push(`param ${k} missing`); else exactDec(item.params[k]); }
  if (item.params != null && (typeof item.params !== 'object' || Array.isArray(item.params) || Object.keys(item.params).some((k) => !C.params.includes(k)))) e.push('params: only ' + (C.params.join(', ') || 'none'));
  const ask = item.ask;
  if (!Array.isArray(ask) || !ask.length || new Set(ask).size !== ask.length || ask.some((k) => !C.asks.includes(k))) e.push('ask: a subset of ' + C.asks.join(', '));
  else if (C.unordered && ask.length !== C.asks.length) e.push('ask: an unordered construction asks every point');
  let tol;
  try { tol = exactDec(item.tol); } catch { e.push('tol unreadable'); return; }
  if (tol.n <= 0n || 1000000n % tol.d !== 0n || ratFloat(tol) > 0.1) e.push('tol: a positive exact decimal, at most 0.1');
  if (e.length) return;
  const pts = pointsFloat(g), t = ratFloat(tol), bad = C.degenerate(pts, item.params);
  if (bad) { e.push('degenerate: ' + bad.en); return; }
  const sol = C.solve(pts, item.params), answer = Object.fromEntries(ask.map((k) => [k, sol[k]]));
  if (!C.verify(pts, item.params, answer, t / 10).ok) e.push('the solved answer fails its own verification');
  // a typical wrong answer (the centroid for the incentre, the ratio 1/k...) must not pass: farther than 2 tol from the answer
  for (const trap of C.traps(pts, item.params)) {
    if (!ask.includes(trap.k)) continue;
    if (C.solveAll(pts, item.params).some((s) => Math.hypot(s[trap.k][0] - trap.p[0], s[trap.k][1] - trap.p[1]) <= 2 * t)) { e.push(`ill-conditioned: a typical wrong answer for ${trap.k} is within 2 tol of the answer`); return; }
  }
  for (const k of ask) for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, moved = { ...answer, [k]: [sol[k][0] + 3 * t * Math.cos(a), sol[k][1] + 3 * t * Math.sin(a)] };
    if (C.verify(pts, item.params, moved, t).ok) { e.push(`ill-conditioned: ${k} moved by 3 tol is accepted`); return; }
  }
}
/** Every spelling of an exact decimal coordinate in a statement: 3,5 or 3.5 or 3{,}5, minus sign - or −; not inside a longer number. */
function coordinateTold(v, text) {
  const r = exactDec(v), neg = r.n < 0n, a = babs(r.n);
  let k = 0; while ((10n ** big(k)) % r.d !== 0n) k++;
  const digits = String(a * 10n ** big(k) / r.d).padStart(k + 1, '0'), int = k ? digits.slice(0, -k) : digits, frac = k ? digits.slice(-k).replace(/0+$/, '') : '';
  const body = frac ? `${int}[.,]${frac}0*(?!\\d)` : `${int}(?![\\d]|[.,]\\d)`;
  const sign = neg ? '(?<![\\d.,])[-−]\\s?' : '(?<![\\d.,]|[-−]\\s?)';
  return new RegExp(sign + body).test(text.replace(/\{,\}/g, ','));
}
const TOL_WORDS = /près|tol[ée]rance|within|accuracy|distance|arrondi|precision|précision/i;
const FRAME_WORDS = { fr: /rep[èe]re\s+orthonorm/i, en: /orthonormal\s+(?:frame|basis|coordinate)/i };
function constructClarity(item, out) {
  const langs = typeof item.stem === 'object' ? ['fr', 'en'] : ['fr'];
  for (const l of langs) {
    const stem = tx(item.stem, l), data = (Array.isArray(item.data) ? item.data : []).map((d) => tx(d, l)).join(' ');
    const told = `${stem} ${tx(item.format, l)}`;
    let tolValueTold = false;
    try { tolValueTold = coordinateTold(item.tol, told) || normText(told).includes(normText(String(item.tol))); } catch { tolValueTold = false; }
    if (!TOL_WORDS.test(told) || !tolValueTold) out.push('tolerance-not-told');
    if (!FRAME_WORDS[l].test(stem) && !(langs.length === 1 && FRAME_WORDS.en.test(stem))) out.push('frame-not-named');
    const where = `${stem} ${data}`;
    try {
      const coords = Object.values(item.given || {}).flat();
      if (coords.some((v) => !coordinateTold(v, where))) out.push('data-not-told');
      if (Object.values(item.params || {}).some((v) => !normText(where).replace(/\s+/g, '').replace(/\{,\}/g, ',').includes(normText(String(v)).replace(/\s+/g, '').replace(l === 'en' ? ',' : '.', l === 'en' ? '.' : ',')))) out.push('param-not-told');
    } catch { out.push('data-not-told'); }
  }
}

// ------------------------------------------------------------------ choice, multi, order, match
function gradeChoice(item, given, lang) {
  const right = item.choices.filter((c) => c.ok), answerText = right.map((c) => tx(c.text, lang)).join(' ; ');
  const picked = item.kind === 'multi' ? [].concat(given ?? []) : given == null || given === '' ? [] : [given];
  if (!picked.length) return { ...fail(lang, 'nothingPicked'), answerText };
  if (picked.some((id) => !item.choices.some((c) => c.id === id))) return { ...fail(lang, 'empty'), answerText };
  const set = new Set(picked);
  const ok = set.size === right.length && right.every((c) => set.has(c.id));
  const res = { ok, counts: true, answerText };
  if (!ok) { const why = item.choices.filter((c) => set.has(c.id) && !c.ok && c.why).map((c) => tx(c.why, lang)); if (why.length) res.note = why.join(' '); }
  return res;
}
function gradeOrder(item, given, lang) {
  const answerText = item.items.map((x, i) => `${i + 1}. ${tx(x.text, lang)}`).join(' ');
  const ids = [].concat(given ?? []);
  if (ids.length !== item.items.length || new Set(ids).size !== ids.length || ids.some((id) => !item.items.some((x) => x.id === id))) return { ...fail(lang, 'empty'), answerText };
  const pos = Object.fromEntries(ids.map((id, i) => [id, i]));
  let ok, placed;
  if (item.constraints && item.constraints.length) {
    const bad = item.constraints.filter(([a, b]) => pos[a] > pos[b]);
    ok = bad.length === 0; placed = item.items.length - new Set(bad.flat()).size;
  } else {
    placed = item.items.filter((x, i) => ids[i] === x.id).length; ok = placed === item.items.length;
  }
  const res = { ok, counts: true, answerText, placed };
  if (!ok) res.note = item.constraints && item.constraints.length ? msg('orderRules', lang) : `${placed} / ${item.items.length} ${msg('orderPlaced', lang)}`;
  return res;
}
function gradeMatch(item, given, lang) {
  const answerText = item.pairs.map((p) => `${tx(p.left, lang)} → ${tx(p.right, lang)}`).join(' ; ');
  const map = given && typeof given === 'object' ? given : {};
  const has = (id) => Object.prototype.hasOwnProperty.call(map, id) && map[id];
  if (item.pairs.some((p) => !has(p.id))) return { ...fail(lang, 'matchMissing'), answerText };
  const wrong = item.pairs.filter((p) => map[p.id] !== p.id).map((p) => p.id);
  const res = { ok: wrong.length === 0, counts: true, answerText, wrong };
  if (wrong.length) res.note = msg('matchWrong', lang);
  return res;
}

/** Grade one answer. `given`: a string (number, numbers, expression), an id (choice), ids (multi, order), {leftId: rightId} (match),
 *  {pointId: 'x ; y'} (construct; one string for one point). */
export function grade(item, given, lang = 'fr') {
  switch (item.kind) {
    case 'number': return gradeNumber(item, given, lang);
    case 'numbers': return gradeNumbers(item, given, lang);
    case 'interval': return gradeInterval(item, given, lang);
    case 'expression': return gradeExpression(item, given, lang);
    case 'choice': case 'multi': return gradeChoice(item, given, lang);
    case 'order': return gradeOrder(item, given, lang);
    case 'match': return gradeMatch(item, given, lang);
    case 'construct': return gradeConstruct(item, given, lang);
    default: throw new Error('unknown kind ' + item.kind);
  }
}
/** The correct answer written for the correction (same text as `answerText` of every result). */
export function answerText(item, lang = 'fr') { return grade(item, item.kind === 'multi' || item.kind === 'choice' ? [] : '', lang).answerText; }

// ------------------------------------------------------------------ schema
const present = (v) => tx(v).trim() !== '';
const bothLangs = (v) => !(v && typeof v === 'object') || (present(v.fr) && present(v.en));
/** Structural problems of an item: an empty list means the grader can run. */
export function validateItem(item) {
  const e = [];
  if (!item || typeof item !== 'object') return ['not an object'];
  if (!ID.test(String(item.id || ''))) e.push('bad id');
  const okId = (x) => ID.test(String(x)) && !['__proto__', 'constructor', 'prototype', 'toString', 'hasOwnProperty'].includes(String(x));
  if (!KINDS.includes(item.kind)) return e.concat('unknown kind');
  for (const f of ['stem', 'expl', 'format']) if (item[f] !== undefined && !bothLangs(item[f])) e.push(`${f}: one language missing`);
  if (!present(item.stem)) e.push('no stem');
  if (!present(item.expl)) e.push('no expl');
  if (NEEDS_FORMAT.includes(item.kind) && !present(item.format)) e.push('no format');
  try {
    if (item.kind === 'choice' || item.kind === 'multi') {
      const c = item.choices;
      if (!Array.isArray(c) || c.length < 2) e.push('fewer than two choices');
      else {
        if (new Set(c.map((x) => x.id)).size !== c.length || c.some((x) => !okId(x.id))) e.push('choice ids');
        if (c.some((x) => x.ok !== undefined && typeof x.ok !== 'boolean') || c.some((x) => !bothLangs(x.text) || (x.why !== undefined && !bothLangs(x.why)))) e.push('choice fields');
        if (new Set(c.map((x) => tx(x.text).replace(/\s+/g, ''))).size !== c.length || c.some((x) => !present(x.text))) e.push('choice texts');
        const k = c.filter((x) => x.ok).length;
        if (item.kind === 'choice' && k !== 1) e.push('choice needs exactly one right answer');
        if (item.kind === 'multi' && (k < 1 || k === c.length)) e.push('multi needs some right and some wrong answers');
      }
    } else if (item.kind === 'number') {
      exactOf(item.answer); const t = tolOf(item); if (t.n < 0n) e.push('negative tol');
    } else if (item.kind === 'numbers') {
      if (!Array.isArray(item.answer)) e.push('answer must be a list'); else { item.answer.forEach(exactOf); if (new Set(item.answer.map((v) => { const r = exactOf(v); return `${r.n}/${r.d}`; })).size !== item.answer.length) e.push('duplicate answers'); }
      tolOf(item);
    } else if (item.kind === 'interval') {
      parseIntervals(item.answer);
    } else if (item.kind === 'expression') {
      const vars = item.vars || ['x'];
      if (informativePoints(item.answer, vars) < 8) e.push('answer defined at fewer than 8 sample points');
      (item.unsimplified || []).forEach((u) => parseExpr(u, vars));
      if (item.form && !['expanded', 'factored'].includes(item.form)) e.push('unknown form');
      if (item.form && !formOk(item.form, parseExpr(item.answer, vars))) e.push('the answer is not in its own form');
      if (item.reduced && !reducedOk(parseExpr(item.answer, vars))) e.push('the answer is not reduced');
      if (item.full && !fullyFactored(parseExpr(item.answer, vars), vars)) e.push('the answer is not fully factored');
    } else if (item.kind === 'order') {
      const it = item.items;
      if (!Array.isArray(it) || it.length < 3) e.push('order needs at least three items');
      else {
        if (new Set(it.map((x) => x.id)).size !== it.length || it.some((x) => !okId(x.id))) e.push('order ids');
        if (it.some((x) => !present(x.text) || !bothLangs(x.text))) e.push('order texts');
        if (new Set(it.map((x) => tx(x.text))).size !== it.length) e.push('order texts');
        const ids = new Set(it.map((x) => x.id));
        const cons = item.constraints || [];
        for (const [a, b] of cons) if (!ids.has(a) || !ids.has(b) || a === b) e.push('constraint ids');
        // a cycle of constraints cannot be satisfied: look for an order of all items that respects them
        const left = new Set(ids), before = (x) => cons.filter(([, b]) => b === x).map(([a]) => a);
        for (let n = 0; n <= ids.size && left.size; n++) { const free = [...left].filter((x) => before(x).every((a) => !left.has(a))); if (!free.length) { e.push('constraint cycle'); break; } free.forEach((x) => left.delete(x)); }
      }
    } else if (item.kind === 'construct') {
      validateConstruct(item, e);
    } else if (item.kind === 'match') {
      const p = item.pairs;
      if (!Array.isArray(p) || p.length < 3) e.push('match needs at least three pairs');
      else {
        if (new Set(p.map((x) => x.id)).size !== p.length || p.some((x) => !okId(x.id))) e.push('pair ids');
        if (p.some((x) => !present(x.left) || !present(x.right) || !bothLangs(x.left) || !bothLangs(x.right))) e.push('pair fields');
        if (new Set(p.map((x) => tx(x.left))).size !== p.length || new Set(p.map((x) => tx(x.right))).size !== p.length) e.push('pair texts must be distinct');
      }
    }
  } catch (err) { e.push('answer unreadable: ' + (err.message || err)); }
  return e;
}

// ------------------------------------------------------------------ clarity rubric (owner rule: the text explains the item entirely)
const FIGURE_WORDS = /\b(la|cette|le|ce|les|ces)\s+(?:(figure|graphique|schéma|schema|diagramme|tableau|repère)s?\b|courbes?\b(?!\s+(?:de|d’|d'|représentative|d’équation|d'équation|\\\()))|\b(figure|diagram|graph|chart|table|plot)\s+(above|below|opposite|ci-contre)\b|\bthe\s+(figure|diagram|graph|chart|plot)\b|ci-dessus|ci-dessous|ci-contre/i;
const ROUNDING = /arrondi|près|décimale|chiffre|précision|round|decimal|nearest|accuracy|significant|approxim/i;
/** Reasons an item is not self-sufficient. An empty list means the text can be read without any figure. */
export function clarityIssues(item) {
  const out = [], stem = tx(item.stem), format = tx(item.format), expl = tx(item.expl);
  const both = (f) => (item[f] && typeof item[f] === 'object' ? [item[f].fr, item[f].en] : [tx(item[f])]);
  for (const f of ['stem', 'format', 'expl']) if (both(f).some((t) => /[—–]/.test(t || ''))) out.push('dash');
  if (both('stem').some((t) => (t || '').trim().length < 15)) out.push('stem-short');
  if (NEEDS_FORMAT.includes(item.kind) && !format.trim()) out.push('no-format');
  if (!expl.trim()) out.push('no-expl');
  // a table or a matrix written inside the statement (\begin{array}) is text: it needs no separate data list
  const refersToFigure = item.figure || both('stem').some((t) => FIGURE_WORDS.test(/\\begin\{array\}/.test(t || '') ? (t || '').replace(/\\begin\{array\}[\s\S]*?\\end\{array\}/g, ' ').replace(/\btableaux?\b/gi, ' ') : t || ''));
  if (refersToFigure && !(Array.isArray(item.data) && item.data.length && item.data.every((d) => present(d)))) out.push('figure-without-data');
  if (item.kind === 'number' || item.kind === 'numbers') {
    const exact = (() => { try { return tolOf(item).n === 0n; } catch { return true; } })();
    const texts = ['fr', 'en'].filter((l) => typeof item.stem === 'object' || l === 'fr').map((l) => `${tx(item.stem, l)} ${tx(item.format, l)}`);
    if (!exact && texts.some((t) => !ROUNDING.test(t))) out.push('tolerance-not-told');
    const esc = (u) => String(u).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (item.unit && texts.some((t) => !new RegExp(`(^|[^A-Za-zµ°])${esc(item.unit)}($|[^A-Za-z0-9²³])`, 'i').test(t))) out.push('unit-not-told');
  }
  if (item.kind === 'construct') constructClarity(item, out);
  return out;
}

/** Réviser grade for a first attempt: 2 (bien) when right, 0 (raté) when wrong. */
export const reviewGradeFor = (result) => (result && result.ok ? 2 : 0);
