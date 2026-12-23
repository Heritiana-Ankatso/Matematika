// What a chapter builds on, read from the concept graph (content/data/prerequisites.json, published as the generated
// prerequisite-data.js). Pure: no DOM. Used by the chapter page (tab « Avant de commencer »: diagnostic assessment and
// reactivation) and by the starters (#automatismes, « sur les prérequis »).
//
// The prerequisites of a chapter are the concepts required by the concepts it teaches, plus the explicit `reactivate`
// list of its course profile (chapters that teach no new concept, such as a review chapter), minus what the chapter
// teaches itself. Each one is placed where the site teaches it: an earlier chapter of the same course, a chapter of an
// inherited course (Seconde for Première...), or the entry knowledge the course assumes. A concept that the course
// teaches only later, or nowhere, is left out: the page never asks for what has not been taught.
// This is the site's own progression, not a statement about an official programme.
import { prerequisites as SPEC } from './prerequisite-data.js';
import { discoveryChapters } from './catalogue-data.js';

const chapterOf = (id) => discoveryChapters.find((c) => c.id === id) || null;

// The course profiles to search, nearest first: the course itself, then what it inherits (depth first).
function lineage(course, seen = new Set()) {
  if (!SPEC.profiles[course] || seen.has(course)) return [];
  seen.add(course);
  return [course, ...SPEC.profiles[course].inherits.flatMap((p) => lineage(p, seen))];
}

// Where `concept` comes from for a learner at `chapter` of `course`: {kind:'chapter', chapter} or {kind:'assumed'}, or null.
export function sourceOf(concept, course, chapter) {
  const here = chapterOf(chapter);
  for (const p of lineage(course)) {
    const at = SPEC.profiles[p].teaches[concept];
    if (at) {
      if (p === course) {
        const c = chapterOf(at);
        if (!c || !here || c.number >= here.number) return null;   // taught here or later: not a prerequisite yet
      }
      return { kind: 'chapter', chapter: at };
    }
    if (SPEC.profiles[p].assumes.includes(concept)) return { kind: 'assumed' };
  }
  return null;
}

// The concepts a chapter teaches (its own course profile only).
export const taughtBy = (chapter, course) => Object.entries(SPEC.profiles[course]?.teaches || {}).filter(([, ch]) => ch === chapter).map(([c]) => c);

// [{ concept, label, source: {kind, chapter?}, diagnose: [generator ids] }] in teaching order (entry knowledge first,
// then older courses, then earlier chapters). Empty for a course without a profile.
export function chapterPrerequisites(chapter) {
  const c = chapterOf(chapter);
  if (!c || !SPEC.profiles[c.course]) return [];
  const taught = new Set(taughtBy(chapter, c.course));
  const wanted = [...new Set([...[...taught].flatMap((k) => SPEC.concepts[k]?.requires || []), ...(SPEC.profiles[c.course].reactivate[chapter] || [])])]
    .filter((k) => !taught.has(k) && SPEC.concepts[k]);
  const order = lineage(c.course).reverse();
  const rank = (s) => (s.kind === 'assumed' ? -1 : order.indexOf(chapterOf(s.chapter)?.course) * 1000 + (chapterOf(s.chapter)?.number || 0));
  return wanted.map((k) => ({ concept: k, label: SPEC.concepts[k].label, source: sourceOf(k, c.course, chapter), diagnose: SPEC.concepts[k].diagnose || [] }))
    .filter((p) => p.source)
    .sort((a, b) => rank(a.source) - rank(b.source));
}

// Generator ids that exercise a prerequisite: its declared `diagnose` list, else every generator of the chapter that teaches it.
export function generatorsFor(prereq, templates) {
  const declared = prereq.diagnose.filter((id) => templates.some((t) => t.id === id));
  if (declared.length) return declared;
  return prereq.source.kind === 'chapter' ? templates.filter((t) => t.chapter === prereq.source.chapter).map((t) => t.id) : [];
}

// Generator ids for starters on the prerequisites of some chapters (union, without repeats): the declared ones and every
// generator of the teaching chapter, since a starter keeps only short questions and the declared ones are often four-choice.
export function prerequisiteGenerators(chapters, templates) {
  const all = (p) => [...generatorsFor(p, templates), ...(p.source.kind === 'chapter' ? templates.filter((t) => t.chapter === p.source.chapter).map((t) => t.id) : [])];
  return [...new Set(chapters.flatMap((ch) => chapterPrerequisites(ch).flatMap(all)))];
}

// The name of the section: the Malagasy classes read it in Malagasy (owner's wording, 23 December 2026) where the
// French classes read « Avant de commencer »; the English interface keeps its own.
export const MALAGASY_BEFORE = 'Alohan’ny hanombohana';
export const beforeLabel = (course) => [/^t1[0-2]/.test(course || '') ? MALAGASY_BEFORE : 'Avant de commencer', 'Before you start'];

export { chapterOf };
