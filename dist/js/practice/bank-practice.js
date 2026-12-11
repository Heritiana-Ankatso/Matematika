// Practice on the generator pages (#bank quick series, #automatismes list, #sheets): turns a bank instance into a practice
// item (convert.js) and mounts it (render.js) with the page's typeset and Réviser's store. Items the converter cannot grade
// without ambiguity are not touched: the page keeps its statement and its folded answer.
//   practicable(inst)                      the converted item, or null
//   mountBankPractice(host, inst, opts)    opts { lang, typeset, store, seed, now, onResult }; null when nothing is mounted
// "Nouvelles valeurs" draws the same generator at the same level with another seed; the first item of the series alone
// records into Réviser (objective = generator id, only when the visitor enrolled it).
import { TEMPLATES, instance } from '../exercises/bank.js';
import { convertInstance } from './convert.js';
import { mountPractice } from './render.js';

export const practicable = (inst) => { const r = convertInstance(inst); return r.item || null; };

export function mountBankPractice(host, inst, opts = {}) {
  const first = practicable(inst);
  if (!first) return null;
  const tpl = TEMPLATES.find((t) => t.id === inst.id);
  let n = 0, last = first.stem;
  const renew = tpl && Number.isInteger(inst.level) ? () => {
    for (let k = 0; k < 12; k++) {
      const next = practicable(instance(tpl, inst.level, `${opts.seed ?? 'practice'}|${inst.id}|r${++n}`));
      if (next && next.stem !== last) { last = next.stem; return next; }
    }
    return null;
  } : undefined;
  return mountPractice(host, first, { lang: opts.lang, typeset: opts.typeset, store: opts.store, now: opts.now, seed: opts.seed, onResult: opts.onResult, renew });
}
