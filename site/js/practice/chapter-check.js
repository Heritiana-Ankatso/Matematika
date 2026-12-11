// « Tester mes connaissances » on the Exercices tab of a chapter page (#chapter/<id>/exercices): a self-check series
// drawn from the bank generators tagged with the chapter (exercises/bank.js `chapter`), converted to graded items
// (convert.js) and answered on the page (render.js: immediate check, the reason, the solution on request). Loaded on
// demand by chapter-sequence.js, so a chapter page carries none of the bank until this tab opens; every module is in the
// offline shell (sw.js), so a series works offline once the site has been opened.
//   checkSeries(chapter, seed)                       pure: [{inst, level}] one per generator that converts, easiest first
//   mountChapterCheck(host, chapter, opts)           opts { lang, typeset, store, seed }; returns { count, destroy }
// The score counts first attempts only and lives in the page (nothing stored, nothing sent); the first item of each
// slot records into Réviser like the bank's own series (review-link.js), only for an objective the visitor enrolled.
import { TEMPLATES, instance } from '../exercises/bank.js';
import { practicable, mountBankPractice } from './bank-practice.js';

export const MAX_CHECK = 10;

export function checkSeries(chapter, seed = 'check') {
  const out = [];
  for (const t of TEMPLATES.filter((g) => g.chapter === chapter)) {
    for (const level of [1, 2, 3]) {
      const inst = instance(t, level, `${seed}|${chapter}`);
      if (practicable(inst)) { out.push({ inst, level: inst.level }); break; }
    }
  }
  out.sort((a, b) => a.level - b.level);
  if (out.length <= MAX_CHECK) return out;
  // keep the spread of levels: evenly spaced picks over the sorted list
  return Array.from({ length: MAX_CHECK }, (_, k) => out[Math.floor((k * out.length) / MAX_CHECK)]);
}

export function mountChapterCheck(host, chapter, opts = {}) {
  const doc = host.ownerDocument, lang = opts.lang === 'en' ? 'en' : 'fr';
  const L = (fr, en) => (lang === 'en' ? en : fr);
  let series = 0, mounted = [], score = [];
  const make = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const section = make('section', 'chapter-check'); section.setAttribute('aria-labelledby', `check-${chapter}-h`);
  const h = make('h2', '', L('Tester mes connaissances', 'Test what I know')); h.id = `check-${chapter}-h`;
  const intro = make('p', '', L('Réponds directement sur la page : chaque réponse est vérifiée tout de suite, avec la raison. Les nombres changent à chaque série. Rien n’est noté ni envoyé.', 'Answer right on the page: each answer is checked at once, with the reason. The numbers change with every series. Nothing is graded or sent.'));
  const status = make('p', 'chapter-check-score'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const list = make('ol', 'chapter-check-list');
  const again = make('button', 'secondary chapter-check-new', L('Nouvelle série', 'New series')); again.type = 'button';
  section.append(h, intro, list, status, again);

  function say() {
    const done = score.filter((x) => x != null), ok = done.filter(Boolean).length, n = mounted.length;
    status.textContent = done.length
      ? L(`Réussi du premier coup : ${ok} sur ${done.length} question${done.length > 1 ? 's' : ''} répondue${done.length > 1 ? 's' : ''} (${n} dans la série).`, `Right first time: ${ok} of ${done.length} question${done.length > 1 ? 's' : ''} answered (${n} in the series).`)
      : '';
  }
  function draw() {
    mounted.forEach((m) => m?.destroy()); list.textContent = '';
    const seed = `${opts.seed ?? 'check'}|${series}`;
    const items = checkSeries(chapter, seed);
    score = items.map(() => null);
    mounted = items.map(({ inst }, k) => {
      const li = make('li', 'chapter-check-item'); list.appendChild(li);
      return mountBankPractice(li, inst, {
        lang, typeset: opts.typeset, store: opts.store, seed: `${seed}|${k}`,
        // a renewed item starts its slot again; only a first attempt counts
        onResult: ({ result, attempt }) => { if (attempt === 1) { score[k] = !!result.ok; say(); } },
      });
    });
    say();
    return items.length;
  }
  const count = draw();
  if (!count) return { count: 0, destroy() {} };
  again.addEventListener('click', () => { series++; draw(); list.querySelector('input, select, button')?.focus(); });
  host.replaceChildren(section);
  return { count, destroy() { mounted.forEach((m) => m?.destroy()); section.remove(); } };
}
