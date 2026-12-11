// The book's own exercises on a chapter page that has no generator (the Malagasy chapters: bank-mada.js, generated from
// the author's TeX books), shown in the Exercices sheet of the copybook (v8/copybook.js) with each solution folded, to
// open after searching. Loaded on demand, only when the chapter has no self-check series (practice/chapter-check.js).
//   bookExercises(chapter)                          pure: the worked exercises of the chapter, easiest first (bank-select.js)
//   mountChapterBook(host, chapter, { lang, typeset })   fills the host; returns the number of exercises shown
import { exercisesOf } from '../exercises/bank-select.js';
import { html as H } from '../exercises/export.js';

const E = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const bookExercises = (chapter) => exercisesOf(chapter).filter((e) => !e.make && (e.parts || []).length);

export function mountChapterBook(host, chapter, { lang = 'fr', typeset } = {}) {
  const list = bookExercises(chapter);
  if (!list.length) return 0;
  const L = (fr, en) => (lang === 'en' ? en : fr);
  host.innerHTML = `<section class="chapter-book" aria-labelledby="book-${E(chapter)}-h"><h3 id="book-${E(chapter)}-h">${L('Les exercices du livre', 'The book’s exercises')}</h3>`
    + `<p>${L('Cherche d’abord sur ton cahier, puis ouvre la correction pour comparer.', 'Work it out in your notebook first, then open the solution to compare.')}</p>`
    + `<ol class="chapter-book-list">${list.map((e) => `<li><p class="v8-where">${E(e.title)}</p>${e.intro ? `<div class="v8-text" data-math>${H(e.intro)}</div>` : ''}`
      + e.parts.map((p) => `<div class="v8-text" data-math>${H(p.q)}</div>${p.a ? `<details data-solution><summary>${L('Correction', 'Solution')}</summary><div class="v8-text" data-math>${H(p.a)}</div></details>` : ''}`).join('')
      + `</li>`).join('')}</ol></section>`;
  if (typeset) Promise.resolve(typeset(host)).catch(() => {});
  return list.length;
}
