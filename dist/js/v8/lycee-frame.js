// The one frame of every page of the Lycée world (docs/DESIGN_V8.md section 5, PR of 11 December 2026): the top bar of
// kit.js (brand, worlds, « En classe », language, search) and under it `lyceeTabs`, one row of the places a teacher
// goes to (En classe, Chapitres, Exercices, Diaporamas, Préparer, Réviser), each keeping the remembered class. Chrome in
// the interface face and the world's tokens; the copybook ruling and the pen stay for reading. Pure: strings in, markup
// out (no storage, no network); the page passes the remembered class.
import { E } from './kit.js';

const P = (fr, en) => [fr, en];
// pages: the route names (app.js `route().page`) that light the tab; byClass: the remembered class is appended
export const LYCEE_TABS = [
  { id: 'teacher', label: P('En classe', 'In class'), href: '#teacher', pages: ['teacher'] },
  { id: 'resources', label: P('Chapitres', 'Chapters'), href: '#resources', pages: ['resources', 'chapter'], byClass: true },
  { id: 'bank', label: P('Exercices', 'Exercises'), href: '#bank', pages: ['bank'], byClass: true },
  { id: 'slides', label: P('Diaporamas', 'Slides'), href: '#slides', pages: ['slides'], byClass: true },
  { id: 'prepare', label: P('Préparer', 'Prepare'), href: '#prepare', pages: ['prepare', 'quick'] },
  { id: 'review', label: P('Réviser', 'Review'), href: '#review', pages: ['review'] },
];

export const tabOfPage = (page) => LYCEE_TABS.find((x) => x.pages.includes(page))?.id || '';

// `page`: the route's page; `course`: the remembered class ('' when none)
export function lyceeTabs({ t, page, course = '' }) {
  const here = tabOfPage(page);
  return `<nav class="v8-tabs" aria-label="${E(t(['Le lycée', 'The lycée']))}"><div class="v8-wrap">`
    + LYCEE_TABS.map((x) => `<a href="${E(x.byClass && course ? `${x.href}/${course}` : x.href)}"${x.id === here ? ' aria-current="page"' : ''}>${E(t(x.label))}</a>`).join('')
    + '</div></nav>';
}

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
