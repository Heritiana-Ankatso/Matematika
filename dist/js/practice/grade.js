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
//   numbers     answer [..], tol?                several numbers, written separated by ; (or "et" / "and"), any order
//   expression  answer, vars?, form?, unsimplified?   equal as functions at fixed points, never a text comparison;
//               form 'expanded' | 'factored' also checks the shape of what was typed; unsimplified lists refused spellings
//   order       items [{id, text}] in the right order, constraints? [[before, after]]
//   match       pairs [{id, left, right}]        one right-hand text per left-hand text
// RESULT  { ok, counts, error?, note?, answerText }
//   counts false: the answer could not be read, or is right but not in the asked form: not an attempt.

const KINDS = ['choice', 'multi', 'number', 'numbers', 'expression', 'order', 'match'];
const NEEDS_FORMAT = ['number', 'numbers', 'expression', 'order', 'match'];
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
  let s = normText(raw);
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
const UNIT = /^[A-Za-z°µΩ%²³·/.]+[23]?(?:\s+[A-Za-z°µΩ%²³·/.]+[23]?)*$/;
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

const SEP = /\s*;\s*|\s+(?:et|and)\s+/i;
function gradeNumbers(item, given, lang) {
  const exp = item.answer.map(exactOf), answerText = exp.length ? exp.map((r) => ratText(r, lang, item.unit || '')).join(' ; ') : msg('none', lang);
  const text = normText(given ?? '');
  if (!text) return { ...fail(lang, 'empty'), answerText };
  if (/^(?:s\s*=\s*)?(?:aucune?(?:\s+solution)?|no\s+solution|none|vide|∅|\{\s*\})$/i.test(text)) return { ok: exp.length === 0, counts: true, answerText };
  let got;
  try { got = text.split(SEP).filter((x) => x.trim() !== '').map((x) => readNumber(item, x, lang).value); } catch (e) {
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
      eat(); const node = { t: 'bin', op: '^', a: base, b: expo() };
      // 2^3x, e^2x: the reader may mean 2^(3x): ask for parentheses (x^2y is the usual product and stays allowed)
      if (first && first.t === 'num' && startsAtom(peek())) throw new ExprError('ambiguous');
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
  if (ok && (item.unsimplified || []).some((u) => canon(u) === canon(given))) return { ...fail(lang, 'unsimplified'), answerText };
  return { ok, counts: true, answerText };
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

/** Grade one answer. `given`: a string (number, numbers, expression), an id (choice), ids (multi, order), {leftId: rightId} (match). */
export function grade(item, given, lang = 'fr') {
  switch (item.kind) {
    case 'number': return gradeNumber(item, given, lang);
    case 'numbers': return gradeNumbers(item, given, lang);
    case 'expression': return gradeExpression(item, given, lang);
    case 'choice': case 'multi': return gradeChoice(item, given, lang);
    case 'order': return gradeOrder(item, given, lang);
    case 'match': return gradeMatch(item, given, lang);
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
    } else if (item.kind === 'expression') {
      const vars = item.vars || ['x'];
      if (informativePoints(item.answer, vars) < 8) e.push('answer defined at fewer than 8 sample points');
      (item.unsimplified || []).forEach((u) => parseExpr(u, vars));
      if (item.form && !['expanded', 'factored'].includes(item.form)) e.push('unknown form');
      if (item.form && !formOk(item.form, parseExpr(item.answer, vars))) e.push('the answer is not in its own form');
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
const FIGURE_WORDS = /\b(la|cette|le|ce|les|ces)\s+(figure|graphique|courbe|schéma|schema|diagramme|tableau|repère)s?\b|\b(figure|diagram|graph|chart|table|plot)\s+(above|below|opposite|ci-contre)\b|\bthe\s+(figure|diagram|graph|chart|plot)\b|ci-dessus|ci-dessous|ci-contre/i;
const ROUNDING = /arrondi|près|décimale|chiffre|précision|round|decimal|nearest|accuracy|significant|approxim/i;
/** Reasons an item is not self-sufficient. An empty list means the text can be read without any figure. */
export function clarityIssues(item) {
  const out = [], stem = tx(item.stem), format = tx(item.format), expl = tx(item.expl);
  const both = (f) => (item[f] && typeof item[f] === 'object' ? [item[f].fr, item[f].en] : [tx(item[f])]);
  for (const f of ['stem', 'format', 'expl']) if (both(f).some((t) => /[—–]/.test(t || ''))) out.push('dash');
  if (both('stem').some((t) => (t || '').trim().length < 15)) out.push('stem-short');
  if (NEEDS_FORMAT.includes(item.kind) && !format.trim()) out.push('no-format');
  if (!expl.trim()) out.push('no-expl');
  const refersToFigure = item.figure || both('stem').some((t) => FIGURE_WORDS.test(t || ''));
  if (refersToFigure && !(Array.isArray(item.data) && item.data.length && item.data.every((d) => present(d)))) out.push('figure-without-data');
  if (item.kind === 'number' || item.kind === 'numbers') {
    const exact = (() => { try { return tolOf(item).n === 0n; } catch { return true; } })();
    const texts = ['fr', 'en'].filter((l) => typeof item.stem === 'object' || l === 'fr').map((l) => `${tx(item.stem, l)} ${tx(item.format, l)}`);
    if (!exact && texts.some((t) => !ROUNDING.test(t))) out.push('tolerance-not-told');
    const esc = (u) => String(u).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (item.unit && texts.some((t) => !new RegExp(`(^|[^A-Za-zµ°])${esc(item.unit)}($|[^A-Za-z0-9²³])`, 'i').test(t))) out.push('unit-not-told');
  }
  return out;
}

/** Réviser grade for a first attempt: 2 (bien) when right, 0 (raté) when wrong. */
export const reviewGradeFor = (result) => (result && result.ok ? 2 : 0);
