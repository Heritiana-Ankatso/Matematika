// The numeric answer of a Défi checked by the shared grader (grade.js kind `number`). Pure, no DOM.
//
//   exactAnswer(n)                 the exact text of a computed answer: an integer as itself, a fraction as a/b (denominator up to 10^6)
//   challengeItem({id, prompt, answer, solution})   a `number` item: the statement of the challenge, the form of the answer, the solution
//   checkChallenge(item, raw, lang) { ok, counts, error }  grade.js `grade` plus what the page used to accept: a trailing separator ("12.")
// The answer of a challenge is still computed by its own `maths.js` (`variant.answer(q)`), which its tests check by an independent
// method; this file only changes how the typed text is read and compared: exact rational arithmetic instead of floating point.
import { grade } from './grade.js';

const P = (a) => (Array.isArray(a) ? { fr: a[0], en: a[1] } : a);
/** Continued fraction: the fraction a/b closest to x with b <= 1e6, when it equals x to 2e-15 (relative: double rounding only). */
function fractionOf(x) {
  let h1 = 1, h0 = 0, k1 = 0, k0 = 1, v = Math.abs(x);
  for (let i = 0; i < 40; i++) {
    const a = Math.floor(v), h2 = a * h1 + h0, k2 = a * k1 + k0;
    if (k2 > 1e6) return null;
    h0 = h1; h1 = h2; k0 = k1; k1 = k2;
    if (Math.abs(h1 / k1 - Math.abs(x)) <= 2e-15 * Math.max(1, Math.abs(x))) return `${x < 0 ? '-' : ''}${h1}/${k1}`;
    const f = v - a; if (f < 1e-15) break; v = 1 / f;
  }
  return null;
}
export function exactAnswer(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) throw new Error('a challenge answer must be a finite number');
  if (Math.abs(n - Math.round(n)) < 1e-9) n = Math.round(n);   // 44.99999999999 from a square root is 45
  if (Number.isInteger(n)) return Number.isSafeInteger(n) ? String(n) : BigInt(n).toString();
  const f = fractionOf(n);
  if (!f) throw new Error(`no exact fraction for ${n}`);
  return f;
}
export function challengeItem({ id, prompt, answer, solution }) {
  const a = exactAnswer(answer), whole = !a.includes('/');
  const item = {
    id: `defi-${id}`, kind: 'number', source: 'challenge', answer: a,
    stem: P(prompt),
    format: whole ? { fr: 'Écris un nombre entier, par exemple 12.', en: 'Write a whole number, for example 12.' }
      : { fr: 'Écris une fraction ou un nombre décimal, par exemple 3/4 ou 0,75. Une valeur à 0,000001 près est acceptée.', en: 'Write a fraction or a decimal number, for example 3/4 or 0.75. A value within 0.000001 is accepted.' },
    expl: P(solution),
  };
  if (!whole) item.tol = '0.000001';   // a decimal cannot write 3000/301: the earlier check accepted 6 decimals
  return item;
}
/** What the page accepted before the shared grader: "12." and "12," (a separator with no decimals) read as 12. */
export function checkChallenge(item, raw, lang = 'fr') {
  const s = String(raw ?? '').trim().replace(/^([+-]?\d+)[.,]$/, '$1');
  return grade(item, s, lang);
}
