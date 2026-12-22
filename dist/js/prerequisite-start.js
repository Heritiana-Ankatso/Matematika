// The chapter tab « Avant de commencer » (#chapter/<id>/demarrer), loaded on demand by chapter-sequence.js.
// Two steps before the lesson (owner request, 2 December 2026):
//   1. Évaluation diagnostique: one short question per prerequisite, answered and checked on the page, then a summary
//      that says, prerequisite by prerequisite, what is in place and what to reactivate. Nothing is marked or stored.
//   2. Réactiver: one card per prerequisite (where the site teaches it, a question to get going again, the lesson, the
//      exercises and the laboratory of that chapter), the ones the diagnostic found shaky first.
// The prerequisites come from the concept graph (prerequisite-paths.js); the questions are the bank's generators at level 1,
// converted to practice items (practice/convert.js). A prerequisite without a gradable question is still listed.
import { chapterPrerequisites, generatorsFor, chapterOf } from './prerequisite-paths.js';
import { TEMPLATES, instance } from './exercises/bank.js';
import { convertInstance } from './practice/convert.js';
import { mountPractice } from './practice/render.js';
import { typeset } from './exercises/ui-kit.js';
import { setChapter } from './teacher-state.js';

const P = (fr, en) => [fr, en];
const E = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COURSE = { seconde: 'Seconde', premiere: 'Première', terminale: 'Terminale', expertes: 'Maths expertes', stmg: 'Terminale STMG', t10: 'T10', t11s: 'T11 S', t12c: 'T12 C', t12d: 'T12 D' };
// The Malagasy classes have no generators of their own: their checked questions come from the French bank.
const MALAGASY = /^t1[0-2]/;
export const MAX_QUESTIONS = 6;

// A practice item for a prerequisite: level 1 of its generators, the first one that converts for this seed. Pure apart from
// the bank: the same (chapter, concept, round, role) always gives the same question.
export function itemFor(prereq, chapter, round = 0, role = 'diag') {
  const ids = generatorsFor(prereq, TEMPLATES);
  for (let k = 0; k < ids.length * 4; k++) {
    const t = TEMPLATES.find((x) => x.id === ids[(k + round) % ids.length]);
    const inst = instance(t, 1, `${role}|${chapter}|${prereq.concept}|${round}|${k}`);
    const r = convertInstance(inst);
    if (r.item) return { item: { ...r.item, id: `${role}.${prereq.concept}.${r.item.id}`.slice(0, 80) }, source: inst.chapter };
  }
  return null;
}

// Where a prerequisite is practised: its teaching chapter, else the chapter of its first diagnostic generator.
const practiceChapter = (p) => (p.source.kind === 'chapter' ? p.source.chapter : TEMPLATES.find((t) => t.id === p.diagnose[0])?.chapter || '');
const whereText = (p, L) => {
  if (p.source.kind === 'assumed') return P('Acquis attendu en entrant dans ce niveau', 'Expected on entering this level')[L];
  const c = chapterOf(p.source.chapter);
  return c ? `${P('Vu en', 'Seen in')[L]} ${COURSE[c.course] || c.course}, ${P('chapitre', 'chapter')[L]} ${c.number} : ${c.title[L] || c.title[0]}` : '';
};

export function prerequisiteStartHtml(c, L) {
  const list = chapterPrerequisites(c.id);
  if (!list.length) return `<p>${P('Aucun prérequis n’est déclaré pour ce chapitre.', 'No prerequisite is declared for this chapter.')[L]}</p>`;
  const asked = list.slice(0, MAX_QUESTIONS);
  return `<h2>${P('Évaluation diagnostique', 'Diagnostic check')[L]}</h2>
<p>${P('Avant d’ouvrir le cours, vérifie ce que tu sais déjà. Une question par prérequis, corrigée sur la page. Ce n’est pas noté et rien n’est enregistré : le bilan te dit seulement quoi réactiver.', 'Before opening the lesson, check what you already know. One question per prerequisite, checked on the page. It is not marked and nothing is saved: the summary only tells you what to reactivate.')[L]}</p>
<ol class="diag-list" id="diag-list">${asked.map((p, i) => `<li class="sequence-card diag-item" data-concept="${E(p.concept)}"><p class="muted diag-label">${P('Question', 'Question')[L]} ${i + 1} · ${E(p.label)}</p><div class="diag-host"></div></li>`).join('')}</ol>
<div class="diag-actions"><button type="button" class="btn" id="diag-summary">${P('Voir le bilan', 'See the summary')[L]}</button> <button type="button" class="btn btn-secondary" id="diag-new">${P('Autres questions', 'Other questions')[L]}</button></div>
<section class="diag-result" id="diag-result" aria-live="polite" hidden></section>
<h2 id="reactiver">${P('Réactiver les prérequis', 'Reactivate the prerequisites')[L]}</h2>
<p>${P('Avant la première notion nouvelle, remets en route ce que le chapitre réutilise. Commence par ce que le bilan signale.', 'Before the first new idea, get going again with what the chapter reuses. Start with what the summary points out.')[L]}</p>
<ul class="reactivate-list" id="reactivate-list">${list.map((p) => reactivateCard(p, L, c)).join('')}</ul>
${MALAGASY.test(c.course) ? '' : `<p class="diag-teacher muted">${P('En classe : ', 'In class: ')[L]}<a href="#automatismes/go" data-prereq-starter="${E(c.id)}">${P('projeter des automatismes sur ces prérequis', 'project starters on these prerequisites')[L]}</a>.</p>`}
<p><a class="btn" href="#chapter/${E(c.id)}/cours">${P('Commencer le cours', 'Start the lesson')[L]} →</a></p>`;
}

function reactivateCard(p, L, c) {
  // a Malagasy pupil is not sent to a French class for knowledge expected on entry
  const ch = MALAGASY.test(c.course) && p.source.kind === 'assumed' ? '' : practiceChapter(p), info = chapterOf(ch);
  const links = [];
  if (p.source.kind === 'chapter') links.push(`<a href="#chapter/${E(ch)}/cours">${P('Revoir la leçon', 'Review the lesson')[L]}</a>`);
  if (info) links.push(`<a href="#bank/${E(info.course)}/${E(ch)}">${P('S’entraîner', 'Practise')[L]}</a>`);
  for (const ref of (info?.labs || []).slice(0, 1)) links.push(`<a href="#lab/${E(ref)}">${P('Manipuler', 'Explore')[L]}</a>`);
  return `<li class="sequence-card reactivate-card" data-concept="${E(p.concept)}"><h3>${E(p.label)} <span class="reactivate-flag" hidden>${P('à réactiver en priorité', 'reactivate first')[L]}</span></h3><p class="muted">${E(whereText(p, L))}</p>
<details class="reactivate-try"><summary>${P('Une question pour se remettre en route', 'A question to get going again')[L]}</summary><div class="reactivate-host"></div></details>${links.length ? `<p class="reactivate-links">${links.join(' · ')}</p>` : ''}</li>`;
}

// Mounts the tab into `root` (its markup already drawn by prerequisiteStartHtml). Returns a destroy function.
export function mountPrerequisiteStart(root, c, L) {
  const lang = L ? 'en' : 'fr', list = chapterPrerequisites(c.id).slice(0, MAX_QUESTIONS);
  let round = 0, mounted = [];
  const results = new Map();
  const draw = () => {
    mounted.forEach((m) => m.destroy()); mounted = []; results.clear();
    root.querySelector('#diag-result').hidden = true;
    root.querySelectorAll('.reactivate-flag').forEach((f) => { f.hidden = true; });
    root.querySelectorAll('.reactivate-card').forEach((card) => card.classList.remove('is-weak'));
    list.forEach((p) => {
      const host = root.querySelector(`.diag-item[data-concept="${CSS.escape(p.concept)}"] .diag-host`);
      const got = itemFor(p, c.id, round);
      if (!got) { host.innerHTML = `<p class="muted">${P('Pas encore de question corrigée en ligne pour ce prérequis : ouvre sa carte « Réactiver » plus bas.', 'No question checked online yet for this prerequisite: open its "Reactivate" card below.')[L]}</p>`; results.set(p.concept, null); return; }
      host.innerHTML = '';
      mounted.push(mountPractice(host, got.item, { lang, typeset, seed: round, onResult: ({ result, attempt }) => { if (attempt === 1 && result.counts !== false) results.set(p.concept, result.ok); if (results.size === list.length) summary(); } }));
    });
    typeset(root.querySelector('#diag-list'));
  };
  const summary = () => {
    const box = root.querySelector('#diag-result');
    const line = (p) => {
      const r = results.get(p.concept);
      const [mark, text] = r === true ? ['✓', P('en place', 'in place')] : r === false ? ['✗', P('à réactiver', 'to reactivate')] : ['–', P('pas encore testé', 'not tested yet')];
      return `<li class="diag-${r === true ? 'ok' : r === false ? 'no' : 'none'}"><span aria-hidden="true">${mark}</span> <strong>${E(p.label)}</strong> : ${text[L]}</li>`;
    };
    const weak = list.filter((p) => results.get(p.concept) === false);
    box.innerHTML = `<h3>${P('Bilan', 'Summary')[L]}</h3><ul>${list.map(line).join('')}</ul><p>${weak.length ? P('Commence par réactiver les prérequis marqués ✗ (cartes ci-dessous, en tête de liste), puis ouvre le cours.', 'Start by reactivating the prerequisites marked ✗ (cards below, moved to the top), then open the lesson.')[L] : results.size ? P('Les prérequis testés sont en place : tu peux commencer le cours.', 'The prerequisites tested are in place: you can start the lesson.')[L] : ''}</p>`;
    box.hidden = false;
    const ul = root.querySelector('#reactivate-list');
    [...weak].reverse().forEach((p) => {
      const card = ul.querySelector(`.reactivate-card[data-concept="${CSS.escape(p.concept)}"]`);
      if (!card) return;
      card.classList.add('is-weak'); card.querySelector('.reactivate-flag').hidden = false; ul.prepend(card);
    });
  };
  const onClick = (e) => {
    if (e.target.closest('#diag-summary')) { summary(); root.querySelector('#diag-result').focus?.(); return; }
    if (e.target.closest('#diag-new')) { round++; draw(); return; }
    const starter = e.target.closest('[data-prereq-starter]');
    if (starter) { try { setChapter(starter.dataset.prereqStarter); } catch {} }
  };
  // A reactivation question is drawn when its card is first opened (another seed than the diagnostic).
  const onToggle = (e) => {
    const d = e.target;
    if (!d.classList?.contains('reactivate-try') || !d.open || d.dataset.done) return;
    d.dataset.done = '1';
    const p = chapterPrerequisites(c.id).find((x) => x.concept === d.closest('.reactivate-card').dataset.concept);
    const host = d.querySelector('.reactivate-host'), got = p && itemFor(p, c.id, 0, 'react');
    if (!got) { host.innerHTML = `<p class="muted">${P('Pas encore de question en ligne : utilise la leçon et les exercices indiqués.', 'No online question yet: use the lesson and exercises listed.')[L]}</p>`; return; }
    let n = 0;
    mounted.push(mountPractice(host, got.item, { lang, typeset, renew: () => itemFor(p, c.id, ++n, 'react')?.item || null }));
    typeset(host);
  };
  root.querySelector('#diag-result').tabIndex = -1;
  root.addEventListener('click', onClick);
  root.addEventListener('toggle', onToggle, true);
  draw();
  return () => { root.removeEventListener('click', onClick); root.removeEventListener('toggle', onToggle, true); mounted.forEach((m) => m.destroy()); };
}
