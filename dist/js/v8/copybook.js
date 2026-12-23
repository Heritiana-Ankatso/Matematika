// Design v8, the chapter page of the Lycée (#chapter/<id> under ?v8; docs/DESIGN_V8.md sections 4 and 5,
// docs/REBUILD_PLAN.md stage 5): the course text written on the copybook with the outline in the margin; everything
// else on demand: Exercices (side sheet, solutions one by one or all), Le chapitre (objectives, booklets, things to
// handle, frequent errors), Projeter (the slide player, which keeps "Fond clair / Fond sombre"). The text is the chapter
// deck (content/slides/<id>.json, read through sequence-model.js), as on the current chapter page, until the TeX
// converter of stage 5 gives each course its full web text; notions sit in a green frame, proofs are folded under
// « Démonstration ». « Avant de commencer » (French courses with declared prerequisites): the diagnostic check and the
// reactivation of prerequisites in a sheet (../prerequisite-start.js, loaded when it first opens; #chapter/<id>/demarrer opens it).
import { resourceCatalog as completeCatalog } from '../resources-data.js';
import { liveCompanionCatalog, liveCourses } from '../live-curriculum.js';
import { editionFor } from '../resource-editions.js';
import { assetHref } from '../data-loader.js';
import { sequenceModel, goalFields } from '../sequence-model.js';
import { errorsFor } from '../errors-model.js';
import { resolveLine } from '../lab/lines.js';
import { typeset } from '../mathjax.js';
import { keepOnRuling, align } from '../seyes-rhythm.js';
import { mountReadingTools } from './reading-tools.js';
import { topBar, bindMenu, bindSheets, sheet, sayer, E } from './kit.js';
import { chapterPrerequisites, beforeLabel, MALAGASY_BEFORE } from '../prerequisite-paths.js';
import { chapterSplit, lessonBySeance, KIND_LABEL } from '../sequence-split.js';
import { getTools } from '../teacher-state.js';
import { MADA_CHAPTERS } from '../exercises/bank-mada-index.js';
import { workshopHosts, lazyWorkshop } from '../interactives/registry.js';

const P = (fr, en) => [fr, en];
const catalog = liveCompanionCatalog(completeCatalog);
export const chapterById = (id) => catalog.chapters.find((c) => c.id === id) || null;
const KINDS = { chapter: P('Livret élève', 'Student booklet'), teacher: P('Corrigés et guide professeur', 'Solutions and teacher guide'), fluency: P('Automatismes', 'Fluency'), 'fluency-solutions': P('Corrigés des automatismes', 'Fluency solutions') };

// the text of a slide in the reader's language, the French one when the chapter has no English text
const pick = (pairOrText, L) => (Array.isArray(pairOrText) ? pairOrText[L] || pairOrText[0] || '' : pairOrText || '');
function body(slide, id, L) {
  if (slide.k === 'code') return `<pre class="v8-code"><code>${E(pick(slide.b, L).replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&'))}</code></pre>`;
  const figs = (slide.f || []).map((p) => `<figure class="v8-figure"><img loading="lazy" src="./slides/fig/${E(id)}-${E(p[L] || p[0])}${L && p[1] ? '-en' : ''}.svg" alt="${E(pick(slide.t, L))}"></figure>`).join('');
  return `<div class="v8-text" data-math>${pick(slide.b, L)}</div>${figs}`;
}

export function fileLink(f, L, s) {
  const own = editionFor(f, L ? 'en' : 'fr'), edition = own || editionFor(f, 'fr');
  if (!edition) return '';
  const label = s(KINDS[f.kind] || P('Document', 'Document'));
  const note = own ? '' : ` · ${s(P('en français', 'in French'))}`;
  return `<li><a href="./${E(assetHref(edition.path.replace(/^\.\//, '')))}" target="_blank" rel="noopener">${label}</a> <small>PDF · ${edition.pages} p.${note}</small></li>`;
}

// « Avant de commencer », marked as Malagasy when it is written in Malagasy (screen readers then say it properly)
const before = (s, course) => { const text = s(P(...beforeLabel(course))); return text === MALAGASY_BEFORE ? `<span lang="mg">${text}</span>` : text; };

export function copybookPage({ t, lang, siteName, id }) {
  const s = sayer(lang), c = chapterById(id);
  const course = liveCourses.find((x) => x.id === c?.course);
  if (!c) return `<div class="v8">${topBar({ t, world: 'lycee', siteName, lang })}<main id="main" tabindex="-1" class="v8-wrap v8-copybook"><h1>${s(P('Page introuvable', 'Page not found'))}</h1><p><a href="#resources">${s(P('Retour aux cahiers', 'Back to the notebooks'))}</a></p></main></div>`;
  const L = lang === 'fr' ? 0 : 1;
  const same = catalog.chapters.filter((x) => x.course === c.course);
  const prev = same.find((x) => x.number === c.number - 1), next = same.find((x) => x.number === c.number + 1);
  return `<div class="v8">${topBar({ t, world: 'lycee', siteName, lang })}<main id="main" tabindex="-1" class="v8-wrap v8-copybook v8-chapter" data-chapter="${E(c.id)}">`
    + `<p class="v8-where"><a href="#resources/${E(c.course)}">${E(pick(course?.title, 0) || c.course)}</a> · ${s(P('Chapitre', 'Chapter'))} ${c.number}</p>`
    + `<h1>${E(pick(c.title, L))}</h1>`
    + `<p class="v8-actions">${chapterPrerequisites(c.id).length ? `<button class="v8-btn" type="button" data-sheet-open="v8-before">${before(s, c.course)}</button> ` : ''}<button class="v8-btn" type="button" data-sheet-open="v8-exercises">${s(P('Exercices', 'Exercises'))}</button> <button class="v8-btn" type="button" data-sheet-open="v8-about">${s(P('Le chapitre', 'The chapter'))}</button> <a class="v8-btn" href="${E(assetHref('./slides/player.html'))}&amp;deck=${E(c.id)}" target="_blank" rel="noopener">${s(P('Projeter', 'Project'))}</a></p>`
    + `<nav class="v8-margin" aria-label="${s(P('Plan du chapitre', 'Chapter outline'))}" data-v8-margin></nav>`
    + `<div class="v8-course" data-v8-course aria-busy="true"><p role="status">${s(P('Chargement du cours…', 'Loading the lesson…'))}</p></div>`
    + `<nav class="v8-next" aria-label="${s(P('Ordre des chapitres', 'Chapter order'))}">${prev ? `<a href="#chapter/${E(prev.id)}">← ${E(pick(prev.title, L))}</a>` : '<span></span>'}${next ? `<a href="#chapter/${E(next.id)}">${E(pick(next.title, L))} →</a>` : ''}</nav>`
    + `</main>`
    + (chapterPrerequisites(c.id).length ? sheet({ id: 'v8-before', title: before(s, c.course), body: `<p role="status">${s(P('Chargement…', 'Loading…'))}</p>`, t }) : '')
    + sheet({ id: 'v8-exercises', title: s(P('Exercices', 'Exercises')), body: `<p role="status">${s(P('Chargement…', 'Loading…'))}</p>`, t })
    + sheet({ id: 'v8-about', title: s(P('Le chapitre', 'The chapter')), body: aboutBody(c, L, s, []), t })
    + `</div>`;
}

function aboutBody(c, L, s, goals) {
  const files = c.files.map((f) => fileLink(f, L, s)).join('');
  const labs = (c.labs || []).map((ref) => { const x = resolveLine(ref); return x ? `<li><a href="#lab/${E(x.ref)}">${E(pick(x.line.title, L))}</a></li>` : ''; }).join('');
  const errors = errorsFor('#chapter/' + c.id).map((e) => `<li><a href="#errors/${E(e.id)}">${E(pick(e.title, L))}</a></li>`).join('');
  return (goals.length ? `<h3>${s(P('Objectifs et prérequis', 'Objectives and prerequisites'))}</h3>${goals.map((g) => `<h4>${E(g.label)}</h4><div data-math>${g.body}</div>`).join('')}` : '')
    + (files ? `<h3>${s(P('Les livrets', 'The booklets'))}</h3><ul>${files}</ul>` : '')
    + (labs ? `<h3>${s(P('À manipuler', 'To handle'))}</h3><ul>${labs}</ul>` : '')
    + (errors ? `<h3>${s(P('Erreurs fréquentes', 'Common errors'))}</h3><ul>${errors}</ul>` : '');
}

// The course: one section per notion (title in red pen, notion in a green frame, proofs folded, examples with their
// solution folded, points to watch). With the chapter deck, the notions are written séance by séance, as in a pupil's
// cahier: a line opens each séance (the split of sequence-split.js, the one of Séance rapide and the teacher note), and a
// notion cut between two séances goes on under the next line, its first part keeping the address v8-n-<n>.
// Returns the markup and the outline entries (séance lines and notions).
export function courseText(model, c, L, s, deck = null, memo = {}) {
  const split = deck ? chapterSplit(deck, memo) : null;
  const groups = split && split.count > 1 ? lessonBySeance(model, deck, split) : [{ n: 1, kind: 'single', parts: model.lessons.map((x, i) => ({ i, first: true, last: true, ...x })) }];
  const N = split && split.count > 1 ? split.count : 1, sections = [];
  const part = (p, sn) => {
    const n = model.lessons[p.i], id = p.first ? `v8-n-${p.i + 1}` : `v8-n-${p.i + 1}-${sn}`;
    const mark = p.first && p.last ? '' : ` <small class="v8-part">${s(p.first ? P('(début)', '(start)') : P('(suite)', '(continued)'))}</small>`;
    sections.push({ id, num: String(p.i + 1), title: E(pick(n.title, L)) + (p.first ? '' : ` ${s(P('(suite)', '(continued)'))}`) });
    return `<section id="${id}" aria-labelledby="${id}-h"><h2 id="${id}-h"><span class="v8-num">${p.i + 1}.</span> ${E(pick(n.title, L))}${mark}</h2>`
      + p.statements.map((x) => (x.k === 'proof'
        ? `<details class="v8-proof"><summary>${s(P('Démonstration', 'Proof'))}</summary>${body(x, c.id, L)}</details>`
        : x.k === 'method' ? `<h3>${s(P('Méthode', 'Method'))}</h3>${body(x, c.id, L)}`
          : x.k === 'concept' ? `<div class="v8-frame-def">${body(x, c.id, L)}</div>` : body(x, c.id, L))).join('')
      + p.examples.map((x) => `<h3>${s(P('Exemple', 'Example'))}</h3>${body(x, c.id, L)}${x.a ? `<details class="v8-proof"><summary>${s(P('Solution', 'Solution'))}</summary><div class="v8-text" data-math>${pick(x.a, L)}</div></details>` : ''}`).join('')
      + p.warnings.map((x) => `<h3 class="v8-watch">${s(P('Attention', 'Watch out'))}</h3>${body(x, c.id, L)}`).join('')
      + `</section>`;
  };
  const html = groups.map((g) => {
    if (N === 1) return g.parts.map((p) => part(p, 1)).join('');
    const label = `${s(P('Séance', 'Séance'))} ${g.n} ${s(P('sur', 'of'))} ${N} · ${s(P(...KIND_LABEL[g.kind]))}`;
    sections.push({ id: `v8-s-${g.n}`, seance: true, title: label });
    const empty = g.kind === 'synthesis' ? s(P('On fait le point sur tout le chapitre : la feuille Exercices et son bilan.', 'Taking stock of the whole chapter: the Exercises sheet and its review.'))
      : g.kind === 'practice' ? s(P('Entraînement sur tout ce qui a été vu : la feuille Exercices.', 'Practice on everything seen so far: the Exercises sheet.')) : '';
    return `<p class="v8-seance" id="v8-s-${g.n}" role="heading" aria-level="2">${label}</p>${g.parts.length ? g.parts.map((p) => part(p, g.n)).join('') : `<p>${empty}</p>`}`;
  }).join('');
  // the chapter's laboratory, drawn live at the end of the lesson (owner review, 22 November 2026: a chapter of drawings
  // must show them); the first reference is mounted when it nears the viewport, the others are links
  const refs = (c.labs || []).map((ref) => resolveLine(ref)).filter(Boolean);
  // a chapter workshop (interactives/registry.js) comes first: figure, guided activity and self-check in one place
  const ws = workshopHosts(c.id);
  let shop = '', m = model.lessons.length + 1;
  if (ws) {
    const head = s(P('Atelier : manipuler et s’évaluer', 'Workshop: handle and self-check'));
    shop = `<section id="v8-n-${m}" class="v8-handle" aria-labelledby="v8-n-${m}-h"><h2 id="v8-n-${m}-h"><span class="v8-num">${m}.</span> ${head}</h2>${ws}</section>`;
    sections.push({ id: `v8-n-${m}`, num: String(m), title: head });
    m++;
  }
  if (!refs.length) return { html: html + shop, sections };
  const n = m, title = s(P('Voir et manipuler', 'See and handle'));
  const lab = `<section id="v8-n-${n}" class="v8-handle" aria-labelledby="v8-n-${n}-h"><h2 id="v8-n-${n}-h"><span class="v8-num">${n}.</span> ${title}</h2>`
    + `<p>${s(P('La figure suit le cours : on déplace les points, on change les réglages, et ce qui reste vrai apparaît.', 'The figure follows the lesson: move the points, change the settings, and what stays true shows.'))}</p>`
    + `<div class="v8-lab-host" data-rhythm-off data-lab-ref="${E(refs[0].ref)}"></div>`
    + `<ul>${refs.map((x) => `<li><a href="#lab/${E(x.ref)}">${E(pick(x.line.title, L))}</a></li>`).join('')}</ul></section>`;
  sections.push({ id: `v8-n-${n}`, num: String(n), title });
  return { sections, html: html + shop + lab };
}

// the laboratory of the chapter: its code is fetched only when the host comes into view, destroyed with the page
function lazyLab(host, lang) {
  let api = null, observer = null, gone = false;
  const start = () => { if (gone || api) return; import('../lab/mount.js').then((m) => { if (!gone && !api) api = m.mountExperiment(host, host.dataset.labRef, { mode: 'inline', lang }); }).catch(() => {}); };
  if (typeof IntersectionObserver === 'function') { observer = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { observer.disconnect(); start(); } }, { rootMargin: '200px 0px' }); observer.observe(host); } else start();
  return () => { gone = true; observer?.disconnect(); api?.destroy(); api = null; };
}

// What a chapter has beyond its deck: the numbered chapters of the five French courses have bank generators (a self-check
// series answered on the page, practice/chapter-check.js); the Malagasy chapters have the exercises of the author's books
// (practice/chapter-book.js). Both are filled into [data-chapter-practice] by bindCopybook, and both have a bank page.
const GENERATED = ['seconde', 'premiere', 'terminale', 'expertes', 'stmg'];
export const chapterPractice = (c) => (GENERATED.includes(c.course) && /-\d+$/.test(c.id) ? 'check' : (MADA_CHAPTERS[c.course] || []).includes(c.id) ? 'book' : '');

export function exercisesText(model, c, L, s) {
  const kind = chapterPractice(c);
  const slot = kind ? `<div data-chapter-practice="${kind}"></div>` : '';
  const bank = kind ? `<p><a href="#bank/${E(c.course)}/${E(c.id)}">${s(P('Exercices corrigés dans la banque', 'Worked exercises in the bank'))} →</a></p>` : '';
  const all = `<p><button class="v8-btn" type="button" data-all-solutions aria-pressed="false">${s(P('Montrer toutes les solutions', 'Show all solutions'))}</button></p>`;
  if (!model.tasks.length) return kind ? slot + (kind === 'book' ? all : '') + bank : `<p>${s(P('Les exercices de ce chapitre sont dans le livret élève, complet et corrigé.', 'The exercises of this chapter are in the student booklet, complete with solutions.'))}</p>`;
  return slot + (kind === 'check' ? `<h3>${s(P('Exercices du cours', 'Lesson exercises'))}</h3>` : '') + all + `<ol class="v8-exercises">`
    + model.tasks.map((x) => `<li><p class="v8-where">${E(pick(x.lesson, L))}</p>${body(x, c.id, L)}${(x.hints || []).map((h, i) => `<details><summary>${s(P(`Indice ${i + 1}`, `Hint ${i + 1}`))}</summary><div class="v8-text" data-math>${pick(h, L)}</div></details>`).join('')}${x.a ? `<details data-solution><summary>${s(P('Solution', 'Solution'))}</summary><div class="v8-text" data-math>${pick(x.a, L)}</div></details>` : ''}</li>`).join('')
    + `</ol>` + bank;
}

// The self-check series, or the book's exercises with their written questions (practice/item-check.js), in the
// Exercices sheet; loaded on demand. Returns what destroys it.
async function fillPractice(slot, c, lang, gone) {
  if (!slot) return null;
  const set = (el) => typeset(el).catch(() => {});
  try {
    if (slot.dataset.chapterPractice === 'check') {
      const [m, store] = await Promise.all([import('../practice/chapter-check.js'), import('../review-state.js')]);
      if (gone() || !slot.isConnected) return null;
      const api = m.mountChapterCheck(slot, c.id, { lang: lang === 'fr' ? 'fr' : 'en', typeset: set, store, seed: `${c.id}|${Date.now()}` });
      if (!api.count) { slot.remove(); return null; }
      return () => api.destroy();
    }
    // the book's exercises, with written questions above them where the chapter has some (exercises/mada-qcm.js)
    const [m, q, ic] = await Promise.all([import('../practice/chapter-book.js'), import('../exercises/mada-qcm.js'), import('../practice/item-check.js')]);
    if (gone() || !slot.isConnected) return null;
    const lg = lang === 'fr' ? 'fr' : 'en', quiz = slot.ownerDocument.createElement('div'), book = slot.ownerDocument.createElement('div');
    slot.replaceChildren(quiz, book);
    const api = ic.mountItemCheck(quiz, q.qcmOf(c.id), { lang: lg, typeset: set, seed: `${c.id}|${Date.now()}`, id: c.id });
    if (!api.count) quiz.remove();
    if (!m.mountChapterBook(book, c.id, { lang: lg, typeset: set })) book.remove();
    if (!slot.childElementCount) { slot.remove(); return null; }
    return api.count ? () => api.destroy() : null;
  } catch { slot.remove(); }
  return null;
}

export function bindCopybook(root, { lang }) {
  const page = root.querySelector('.v8-chapter');
  const stops = [bindMenu(root), bindSheets(root)];
  if (!page) return () => stops.forEach((stop) => stop());
  const s = sayer(lang), L = lang === 'fr' ? 0 : 1, c = chapterById(page.dataset.chapter);
  const controller = new AbortController();
  let cancelled = false;
  stops.push(() => { cancelled = true; controller.abort(); });
  const courseBox = page.querySelector('[data-v8-course]');
  // « Avant de commencer »: filled on first opening; the address #chapter/<id>/demarrer opens it at once
  const before = root.querySelector('#v8-before');
  if (before) {
    let started = false;
    const start = async () => {
      if (started) return; started = true;
      try {
        const m = await import('../prerequisite-start.js');
        if (cancelled) return;
        const host = before.querySelector('.v8-sheet-body');
        host.innerHTML = m.prerequisiteStartHtml(c, L);
        stops.push(m.mountPrerequisiteStart(host, c, L));
      } catch { before.querySelector('.v8-sheet-body').innerHTML = `<p>${s(P('Cette partie ne peut pas être chargée.', 'This part could not be loaded.'))}</p>`; }
    };
    root.querySelector('[data-sheet-open="v8-before"]')?.addEventListener('click', start);
    if (location.hash.split('/')[2] === 'demarrer') { start(); before.showModal?.() ?? before.setAttribute('open', ''); }
  }
  (async () => {
    try {
      const r = await fetch(assetHref(`./slides/data/${encodeURIComponent(c.id)}.json`), { signal: controller.signal });
      if (!r.ok) throw Error(r.status);
      const deck = await r.json(), model = sequenceModel(deck);
      if (cancelled) return;
      let memo = {}; try { memo = getTools().quick?.[c.id] || {}; } catch { /* storage blocked: the proposal */ }
      const { html, sections } = courseText(model, c, L, s, deck, memo);
      courseBox.innerHTML = html;
      courseBox.setAttribute('aria-busy', 'false');
      courseBox.querySelectorAll('.v8-lab-host').forEach((h) => stops.push(lazyLab(h, lang === 'fr' ? 'fr' : 'en')));
      courseBox.querySelectorAll('[data-ix]').forEach((h) => stops.push(lazyWorkshop(h)));
      page.querySelector('[data-v8-margin]').innerHTML = `<ol>${sections.map((x) => x.seance ? `<li class="v8-margin-seance"><a href="#${x.id}" data-outline="${x.id}"><span>${x.title}</span></a></li>` : `<li><a href="#${x.id}" data-outline="${x.id}"><span class="v8-num">${x.num}</span><span>${x.title}</span></a></li>`).join('')}</ol>`;
      root.querySelector('#v8-exercises .v8-sheet-body').innerHTML = exercisesText(model, c, L, s);
      // the self-check series and the book's exercises load only when the Exercices sheet nears the screen (page budget)
      const practiceSlot = root.querySelector('#v8-exercises [data-chapter-practice]');
      const loadPractice = () => fillPractice(practiceSlot, c, lang, () => cancelled).then((stop) => { if (stop) stops.push(stop); });
      if (practiceSlot && typeof IntersectionObserver === 'function') {
        const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near.disconnect(); loadPractice(); } }, { rootMargin: '300px 0px' });
        near.observe(practiceSlot); stops.push(() => near.disconnect());
      } else loadPractice();
      root.querySelector('#v8-about .v8-sheet-body').innerHTML = aboutBody(c, L, s, goalFields(model.goals, L));
      // the outline in the margin scrolls to its notion and marks the one being read
      const links = [...page.querySelectorAll('[data-outline]')];
      const tools = mountReadingTools(page, courseBox, { L });
      stops.push(() => tools.destroy());
      links.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const target = page.querySelector('#' + CSS.escape(a.dataset.outline)); if (!target) return; tools.reveal(target); target.scrollIntoView({ block: 'start' }); }));
      if (typeof IntersectionObserver === 'function') {
        const seen = new Set();
        const io = new IntersectionObserver((entries) => {
          entries.forEach((e) => (e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id)));
          const first = links.find((a) => seen.has(a.dataset.outline));
          if (first) links.forEach((a) => (a === first ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
        }, { rootMargin: '-20% 0px -60% 0px' });
        courseBox.querySelectorAll('section[id]').forEach((x) => io.observe(x));
        stops.push(() => io.disconnect());
      }
      // solutions one by one, or all at once
      const all = root.querySelector('[data-all-solutions]');
      all?.addEventListener('click', () => {
        const on = all.getAttribute('aria-pressed') !== 'true';
        all.setAttribute('aria-pressed', String(on));
        all.textContent = on ? s(P('Masquer les solutions', 'Hide the solutions')) : s(P('Montrer toutes les solutions', 'Show all solutions'));
        root.querySelectorAll('#v8-exercises [data-solution]').forEach((d) => { d.open = on; });
      });
      // formulas in a sheet are typeset when it opens
      root.querySelectorAll('[data-sheet-open]').forEach((b) => b.addEventListener('click', () => typeset(root.querySelector('#' + CSS.escape(b.dataset.sheetOpen))).catch(() => {})));
      const typed = typeset(courseBox).catch(() => {});
      // the reading tools keep the page on the ruling (unless the reader chose plain text); once more when formulas are set
      typed.then(() => { if (!cancelled && !root.querySelector('.v8[data-reading="plain"]')) align(page); });
      const open = (e) => { if (e.target.open) typeset(e.target).catch(() => {}); };
      root.addEventListener('toggle', open, true);
      stops.push(() => root.removeEventListener('toggle', open, true));
    } catch (e) {
      if (cancelled) return;
      courseBox.setAttribute('aria-busy', 'false');
      courseBox.innerHTML = `<p>${s(P('Le cours de ce chapitre ne peut pas être chargé. Les livrets restent disponibles :', 'The lesson of this chapter could not be loaded. The booklets remain available:'))}</p><ul>${c.files.map((f) => fileLink(f, L, s)).join('')}</ul>`;
      stops.push(keepOnRuling(page));
    }
  })();
  return () => stops.forEach((stop) => stop());
}
