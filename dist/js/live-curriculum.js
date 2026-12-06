// Publication scope only. The complete catalogues and archived resources stay intact.
import { courses, discoveryChapters } from './catalogue-data.js';
import { pathways } from './pathways-data.js';
import { FULL_EDITION } from './edition-scope.js';
// Two editions of the same code, chosen by the build from editions/<id>/scope.json (js/edition-scope.js). false: the
// French lycée site. true: the complete edition with the Malagasy, international, university and Olympiad content
// (Matematika). Everything else that differs follows this flag, and the site name (written by build/mxbuild/site.py).
export { FULL_EDITION };
// Order of every curriculum list (owner, 21 November 2026): Malagasy, Olympiads (own page), University, French, International.
const PATHWAY_ORDER = ['mg', 'university', 'fr', 'int'];
export const livePathways = FULL_EDITION ? [...pathways].sort((a, b) => PATHWAY_ORDER.indexOf(a.id) - PATHWAY_ORDER.indexOf(b.id)) : pathways.filter(p => p.id === 'fr');

export const liveCourses = FULL_EDITION ? courses : courses.filter(c => c.curriculum === 'fr');
export const isLiveCourse = id => liveCourses.some(c => c.id === id);
const chapters = discoveryChapters.filter(c => isLiveCourse(c.course));
const chapterIds = new Set(chapters.map(c => c.id));
// Course of a live chapter id, '' when the id is unknown or not published.
export const liveChapterCourse = id => chapters.find(c => c.id === id)?.course || '';
export const liveLibraryCourses = FULL_EDITION ? courses : courses.filter(c => c.curriculum === 'fr' || c.curriculum === 'shared');
const isLiveLibraryCourse = id => liveLibraryCourses.some(c => c.id === id);
const libraryChapterIds = new Set(discoveryChapters.filter(c => isLiveLibraryCourse(c.course)).map(c => c.id));

export function liveCompanionCatalog(catalog) {
  return {
    ...catalog,
    chapters: catalog.chapters.filter(c => isLiveCourse(c.course)),
    supplements: catalog.supplements.filter(c => isLiveCourse(c.course)),
  };
}

// Also used for the asynchronously loaded PDF catalogue and pack downloads.
export function liveCatalog(catalog) {
  return {
    ...catalog,
    courses: catalog.courses.filter(c => isLiveLibraryCourse(c.id)),
    chapters: catalog.chapters.filter(c => isLiveLibraryCourse(c.course)),
    resources: catalog.resources.filter(r => isLiveLibraryCourse(r.course)),
  };
}

export function isLiveRoute({ page, id, tab }) {
  if (FULL_EDITION && ['pathways', 'university'].includes(page)) return true;
  if (page === 'automatismes') return !id || id === 'go' || id === 'list';
  if (['home', 'teacher', 'prepare', 'quick', 'relax', 'review', 'sources', 'sheets'].includes(page)) return !id;
  if (page === 'search') return true;
  if (page === 'resources' || page === 'slides') return !id || isLiveCourse(id);
  if (page === 'chapter') return chapterIds.has(id);
  if (page === 'library') return !id || libraryChapterIds.has(id) || id.startsWith('@');
  if (page === 'pack') return !id || isLiveLibraryCourse(id) || libraryChapterIds.has(id);
  if (page === 'bank' && id === 'annales') return true;
  if (page === 'bank') return (!id || isLiveCourse(id)) && (!tab || chapters.some(c => c.id === tab && c.course === id));
  if (['lab', 'gallery', 'topics', 'basics', 'history', 'biographies', 'stories', 'challenges'].includes(page)) return true;
  if (page === 'olympiad') return FULL_EDITION;
  if (page === 'contests') return FULL_EDITION;
  if (page === 'workshop') return FULL_EDITION || id === 'quadratic';
  if (page === 'errors') return true;
  if (page === 'intuition') return !id;
  if (page === 'fractals') return !id;
  if (page === 'musee') return !id;   // the Musée hall (design v8), the main hall of the museum strip
  return false;
}

export function isLiveHash(hash) {
  const [page, id, tab] = hash.replace(/^#/, '').split('/');
  return isLiveRoute({ page, id, tab });
}

export function liveDiscovery(index) {
  const visible = index.filter(item => isLiveHash(item.route));
  const routes = new Set(visible.map(item => item.route));
  return visible.map(item => ({ ...item, related: item.related.filter(route => routes.has(route)) }));
}
