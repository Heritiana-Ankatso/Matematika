// The one frame of every page of the Lycée world (docs/DESIGN_V8.md section 5, PR of 11 December 2026): the top bar of
// kit.js (brand, worlds, « En classe », language, search) and under it `lyceeTabs`, one row of the places a teacher
// goes to (En classe, Chapitres, Exercices, Diaporamas, Préparer, Réviser), each keeping the remembered class. Chrome in
// the interface face and the world's tokens; the copybook ruling and the pen stay for reading. Pure: strings in, markup
// out (no storage, no network); the page passes the remembered class.
import { LYCEE_TABS, lyceeTabs, tabOfPage } from './kit.js';

export { LYCEE_TABS, lyceeTabs, tabOfPage };

// « Reprendre » of the landing: the class and chapter En classe remembers, as `{ href, label }` or null.
// `chapters`: the live chapter lines ({ id, course, title }), `courses`: the live courses ({ id, title }).
export function resumeOf({ course = '', chapter = '' }, { chapters, courses }, L = 0) {
  const ch = chapter && chapters.find((x) => x.id === chapter);
  const co = courses.find((x) => x.id === (ch ? ch.course : course));
  if (!ch && !co) return null;
  const cls = co ? co.title[L] || co.title[0] : '';
  return ch
    ? { href: `#chapter/${ch.id}`, label: [cls, ch.title[L] || ch.title[0]].filter(Boolean).join(' · ') }
    : { href: `#resources/${co.id}`, label: cls };
}
